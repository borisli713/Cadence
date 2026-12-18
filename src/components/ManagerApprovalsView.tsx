import React, { useMemo, useState } from 'react';
import { Check, CheckCheck, ShieldAlert, X } from 'lucide-react';
import {
  ScheduleChangeRequest,
  Shift,
  StaffDirectoryEntry,
  UserProfile,
} from '../types';
import {
  acceptAllPendingChanges,
  reconcileDayOpenSlotsInFirestore,
  reviewSingleScheduleChange,
} from '../services/firestoreService';
import { buildStaffFairnessMetrics, computeDurationHours } from '../utils/fairness';
import { useLanguage } from '../i18n/LanguageContext';

interface ManagerApprovalsViewProps {
  profile: UserProfile;
  scheduleChanges: ScheduleChangeRequest[];
  shifts: Shift[];
  staffDirectory: StaffDirectoryEntry[];
  onNotifyBanner: (msg: string) => void;
}

export const ManagerApprovalsView: React.FC<ManagerApprovalsViewProps> = ({
  profile,
  scheduleChanges,
  shifts,
  staffDirectory,
  onNotifyBanner,
}) => {
  const { t } = useLanguage();
  const isManager = profile.role === 'manager';
  const [filter, setFilter] = useState<'pending' | 'approved' | 'denied' | 'all'>('pending');
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [batchBusy, setBatchBusy] = useState(false);

  const changeTypeLabel = (type: ScheduleChangeRequest['type']) => {
    if (type === 'swap') return t('change_type_swap');
    if (type === 'drop') return t('change_type_drop');
    if (type === 'claim') return t('change_type_claim');
    return t('change_type_time_change');
  };

  const pendingRequests = useMemo(
    () => scheduleChanges.filter((c) => c.status === 'pending'),
    [scheduleChanges]
  );

  const metricsMap = useMemo(() => {
    const m = buildStaffFairnessMetrics(staffDirectory, shifts);
    return new Map(m.map((item) => [item.uid, item]));
  }, [staffDirectory, shifts]);

  const filteredRequests = useMemo(() => {
    return scheduleChanges.filter((c) => {
      if (filter !== 'all' && c.status !== filter) return false;
      return true;
    });
  }, [scheduleChanges, filter]);

  const handleReviewOne = async (
    change: ScheduleChangeRequest,
    decision: 'approved' | 'denied'
  ) => {
    if (!isManager) return;
    setBusyId(change.id);
    try {
      await reviewSingleScheduleChange(
        change,
        decision,
        profile,
        reviewNotes[change.id] || '',
        shifts
      );
      if (decision === 'approved') {
        const simulatedShifts = shifts.map((s) => {
          if (s.id !== change.shiftId) return s;
          const nextAssignedUid = change.proposedAssigneeUid || s.assignedUid;
          const nextAssignedName = change.proposedAssigneeName || s.assignedName;
          return {
            ...s,
            date: change.proposedDate,
            startTime: change.proposedStartTime,
            endTime: change.proposedEndTime,
            durationHours: computeDurationHours(
              change.proposedStartTime,
              change.proposedEndTime,
              0
            ),
            assignedUid: nextAssignedUid,
            assignedName: nextAssignedName,
            status: 'scheduled' as const,
          };
        });
        const datesToSync = Array.from(
          new Set([change.currentDate, change.proposedDate].filter(Boolean))
        );
        for (const date of datesToSync) {
          await reconcileDayOpenSlotsInFirestore(
            date,
            simulatedShifts.filter((s) => s.date === date),
            profile.uid
          );
        }
      }
      onNotifyBanner(
        decision === 'approved'
          ? t('vm_banner_change_approved', [change.requesterName])
          : t('vm_banner_change_denied', [change.requesterName])
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleAcceptAll = async () => {
    if (!isManager || pendingRequests.length === 0) return;
    setBatchBusy(true);
    try {
      const approvedCount = await acceptAllPendingChanges(
        pendingRequests,
        shifts,
        profile
      );
      const changeByShiftId = new Map(pendingRequests.map((c) => [c.shiftId, c]));
      const simulatedShifts = shifts.map((s) => {
        const change = changeByShiftId.get(s.id);
        if (!change) return s;
        const nextAssignedUid = change.proposedAssigneeUid || s.assignedUid;
        const nextAssignedName = change.proposedAssigneeName || s.assignedName;
        return {
          ...s,
          date: change.proposedDate,
          startTime: change.proposedStartTime,
          endTime: change.proposedEndTime,
          durationHours: computeDurationHours(
            change.proposedStartTime,
            change.proposedEndTime,
            0
          ),
          assignedUid: nextAssignedUid,
          assignedName: nextAssignedName,
          status: 'scheduled' as const,
        };
      });
      const datesToSync = Array.from(
        new Set(
          pendingRequests.flatMap((c) => [c.currentDate, c.proposedDate]).filter(Boolean)
        )
      );
      for (const date of datesToSync) {
        await reconcileDayOpenSlotsInFirestore(
          date,
          simulatedShifts.filter((s) => s.date === date),
          profile.uid
        );
      }
      onNotifyBanner(t('vm_banner_accept_all_done', [approvedCount]));
    } finally {
      setBatchBusy(false);
    }
  };

  const localizedFilterName =
    filter === 'pending'
      ? t('approval_pending').toLowerCase()
      : filter === 'approved'
      ? t('approval_approved').toLowerCase()
      : filter === 'denied'
      ? t('approval_denied').toLowerCase()
      : '';

  return (
    <div className="space-y-6">
      {/* Header with One-Click Accept All */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            {t('approvals_title_manager')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('approvals_subtitle_manager')}
          </p>
        </div>

        {isManager && (
          <button
            type="button"
            disabled={batchBusy || pendingRequests.length === 0}
            onClick={handleAcceptAll}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CheckCheck className="w-4 h-4" />
            {batchBusy
              ? t('web_accepting_all')
              : t('accept_all_count', [pendingRequests.length])}
          </button>
        )}
      </div>

      {!isManager && (
        <div className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex items-start gap-3 text-xs text-slate-700 dark:text-slate-300">
          <ShieldAlert className="w-4 h-4 text-slate-600 dark:text-slate-400 shrink-0 mt-0.5" />
          <span>{t('web_approvals_staff_notice')}</span>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
        {(
          [
            { key: 'pending', label: t('web_pending_count', { count: pendingRequests.length }) },
            {
              key: 'approved',
              label: t('web_approved_count', {
                count: scheduleChanges.filter((c) => c.status === 'approved').length,
              }),
            },
            {
              key: 'denied',
              label: t('web_denied_count', {
                count: scheduleChanges.filter((c) => c.status === 'denied').length,
              }),
            },
            { key: 'all', label: t('web_all_count', { count: scheduleChanges.length }) },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              filter === tab.key
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Approval Queue */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
        {filteredRequests.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t('web_no_schedule_requests', { filter: localizedFilterName }).replace(/\s+/g, ' ').trim()}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('web_approvals_empty_hint')}
            </p>
          </div>
        ) : (
          filteredRequests.map((req) => {
            const requesterMetric = metricsMap.get(req.requesterUid);
            const targetMetric = req.proposedAssigneeUid
              ? metricsMap.get(req.proposedAssigneeUid)
              : undefined;
            const isRowBusy = busyId === req.id || batchBusy;

            return (
              <div key={req.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                      {req.shiftTitle}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{changeTypeLabel(req.type)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{t('web_requested_by', { name: req.requesterName })}</span>
                    {requesterMetric && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {requesterMetric.effectiveTotalHours.toFixed(1)}h/{requesterMetric.weeklyHoursTarget}h
                        </span>
                      </>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-lg">
                      <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{t('web_current_slot_label')}</div>
                      <div className="font-mono tabular-nums text-slate-800 dark:text-slate-200 mt-0.5">
                        {req.currentDate} · {req.currentStartTime}–{req.currentEndTime}
                      </div>
                    </div>
                    <div className="p-2.5 bg-blue-50/50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-lg">
                      <div className="text-[11px] font-medium text-blue-800 dark:text-blue-300">{t('web_proposed_change_label')}</div>
                      <div className="font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                        {req.proposedDate} · {req.proposedStartTime}–{req.proposedEndTime}
                        {req.proposedAssigneeName ? (
                          <span className="font-sans">
                            {' '}
                            · {req.proposedAssigneeName}
                            {targetMetric
                              ? ` (${t('web_hours_load', { hours: targetMetric.effectiveTotalHours.toFixed(1) })})`
                              : ''}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    <span className="font-medium text-slate-900 dark:text-slate-100">{t('web_reason_prefix')}</span> {req.reason}
                  </p>

                  {req.status !== 'pending' && (
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      <span
                        className={`font-semibold ${
                          req.status === 'approved' ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {req.status === 'approved' ? t('approval_approved') : t('approval_denied')}
                      </span>
                      {req.reviewedByName ? ` ${t('web_by_reviewer', { name: req.reviewedByName })}` : ''}
                      {req.reviewNote ? ` — ${req.reviewNote}` : ''}
                    </div>
                  )}
                </div>

                {/* Manager Action Controls */}
                {isManager && req.status === 'pending' && (
                  <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0 lg:w-64">
                    <input
                      type="text"
                      maxLength={300}
                      value={reviewNotes[req.id] || ''}
                      onChange={(e) =>
                        setReviewNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder={t('optional_review_note')}
                      className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <div className="flex items-center gap-2 w-full sm:w-auto lg:w-full justify-end">
                      <button
                        type="button"
                        disabled={isRowBusy}
                        onClick={() => handleReviewOne(req, 'denied')}
                        className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-400 bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/50 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        {t('btn_deny')}
                      </button>
                      <button
                        type="button"
                        disabled={isRowBusy}
                        onClick={() => handleReviewOne(req, 'approved')}
                        className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {t('btn_approve')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
