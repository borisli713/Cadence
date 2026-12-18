import React, { useMemo, useState } from 'react';
import { CalendarOff, Check, Plus, Trash2, X } from 'lucide-react';
import { TimeOffRequest, TimeOffStatus, UserProfile } from '../types';
import {
  deleteTimeOffRequest,
  reviewTimeOffRequest,
  submitTimeOffRequest,
} from '../services/firestoreService';
import { formatIsoDateLocal, parseIsoDateLocal } from '../utils/calendarExport';
import { useLanguage } from '../i18n/LanguageContext';

interface TimeOffRequestsViewProps {
  profile: UserProfile;
  timeOffRequests: TimeOffRequest[];
  onNotifyBanner: (msg: string) => void;
}

function countInclusiveDays(startDate: string, endDate: string): number {
  const start = parseIsoDateLocal(startDate);
  const end = parseIsoDateLocal(endDate >= startDate ? endDate : startDate);
  const diffMs = end.getTime() - start.getTime();
  return Math.max(1, Math.round(diffMs / 86400000) + 1);
}

export const TimeOffRequestsView: React.FC<TimeOffRequestsViewProps> = ({
  profile,
  timeOffRequests,
  onNotifyBanner,
}) => {
  const { t } = useLanguage();
  const isManager = profile.role === 'manager';
  const [filter, setFilter] = useState<'all' | TimeOffStatus>('pending');
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  // Request Time Off Modal State
  const [showModal, setShowModal] = useState(false);
  const [startDate, setStartDate] = useState(() => formatIsoDateLocal(new Date()));
  const [endDate, setEndDate] = useState(() => formatIsoDateLocal(new Date()));
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const visibleRequests = useMemo(() => {
    const scoped = isManager
      ? timeOffRequests
      : timeOffRequests.filter((r) => r.staffUid === profile.uid);

    if (filter === 'all') return scoped;
    return scoped.filter((r) => r.status === filter);
  }, [timeOffRequests, isManager, profile.uid, filter]);

  const counts = useMemo(() => {
    const scoped = isManager
      ? timeOffRequests
      : timeOffRequests.filter((r) => r.staffUid === profile.uid);
    return {
      pending: scoped.filter((r) => r.status === 'pending').length,
      approved: scoped.filter((r) => r.status === 'approved').length,
      denied: scoped.filter((r) => r.status === 'denied').length,
      all: scoped.length,
    };
  }, [timeOffRequests, isManager, profile.uid]);

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !reason.trim()) return;
    const effectiveEnd = endDate >= startDate ? endDate : startDate;

    setSubmitting(true);
    try {
      await submitTimeOffRequest({
        staffUid: profile.uid,
        staffName: profile.displayName,
        department: profile.department,
        startDate,
        endDate: effectiveEnd,
        reason,
      });
      setShowModal(false);
      setReason('');
      onNotifyBanner(t('vm_banner_time_off_submitted'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = async (
    request: TimeOffRequest,
    decision: 'approved' | 'denied'
  ) => {
    if (!isManager) return;
    setBusyId(request.id);
    try {
      const note = notesById[request.id] || '';
      await reviewTimeOffRequest(request, decision, profile, note);
      onNotifyBanner(
        decision === 'approved'
          ? t('vm_banner_time_off_approved', [request.staffName])
          : t('vm_banner_time_off_denied', [request.staffName])
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelPending = async (request: TimeOffRequest) => {
    setBusyId(request.id);
    try {
      await deleteTimeOffRequest(request.id);
      onNotifyBanner(t('vm_banner_time_off_withdrawn'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            {t('time_off_title')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('time_off_subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const today = formatIsoDateLocal(new Date());
            setStartDate(today);
            setEndDate(today);
            setShowModal(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-lg hover:bg-blue-800 dark:hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t('btn_request')}
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
        {(
          [
            { key: 'pending', label: t('web_pending_count', { count: counts.pending }) },
            { key: 'approved', label: t('web_approved_count', { count: counts.approved }) },
            { key: 'denied', label: t('web_denied_count', { count: counts.denied }) },
            { key: 'all', label: t('web_all_count', { count: counts.all }) },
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

      {!isManager && (
        <div className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
          {t('web_timeoff_staff_notice')}
        </div>
      )}

      {/* Requests List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
        {visibleRequests.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <CalendarOff className="w-6 h-6 text-slate-300 mx-auto" />
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t('web_no_timeoff_found', {
                filter:
                  filter === 'all'
                    ? ''
                    : filter === 'approved'
                    ? t('approval_approved').toLowerCase()
                    : filter === 'denied'
                    ? t('approval_denied').toLowerCase()
                    : t('approval_pending').toLowerCase(),
              })}
            </p>
          </div>
        ) : (
          visibleRequests.map((item) => {
            const days = countInclusiveDays(item.startDate, item.endDate);
            const dateLabel =
              item.startDate === item.endDate
                ? item.startDate
                : t('web_date_range_to', { start: item.startDate, end: item.endDate });

            return (
              <div
                key={item.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.staffName}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-slate-500 dark:text-slate-400">{item.department}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-mono tabular-nums font-medium text-slate-800 dark:text-slate-200">
                      {dateLabel} ({days} {days === 1 ? t('web_days_singular') : t('web_days_plural')})
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span
                      className={`font-medium ${
                        item.status === 'approved'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : item.status === 'denied'
                          ? 'text-red-700 dark:text-red-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {item.status === 'approved'
                        ? t('web_approved_off_day')
                        : item.status === 'denied'
                        ? t('approval_denied')
                        : t('web_pending_review')}
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {t('web_reason_prefix')} {item.reason}
                  </p>

                  {item.status !== 'pending' && (
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {t('reviewed_by_format', [item.reviewedByName || t('role_manager')])}
                      {item.reviewNote ? ` · "${item.reviewNote}"` : ''}
                    </div>
                  )}
                </div>

                {item.status === 'pending' && isManager ? (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                    <input
                      type="text"
                      value={notesById[item.id] || ''}
                      onChange={(e) =>
                        setNotesById((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))
                      }
                      placeholder={t('optional_review_note')}
                      maxLength={300}
                      className="px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg w-full sm:w-44 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleReview(item, 'denied')}
                      className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-400 bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/50 disabled:opacity-50 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      {t('btn_deny')}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleReview(item, 'approved')}
                      className="inline-flex items-center justify-center gap-1 px-3.5 py-1.5 text-xs font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {t('btn_approve')}
                    </button>
                  </div>
                ) : (
                  item.status === 'pending' &&
                  item.staffUid === profile.uid && (
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleCancelPending(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 disabled:opacity-50 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {t('btn_withdraw_request')}
                    </button>
                  )
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Modal: Request Time Off */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 dark:bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {t('dialog_request_time_off')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t('web_timeoff_modal_desc')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                aria-label={t('web_close_modal')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateRequest} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('start_date_iso')}
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => {
                      const next = e.target.value;
                      setStartDate(next);
                      if (endDate < next) setEndDate(next);
                    }}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('end_date_iso')}
                  </label>
                  <input
                    type="date"
                    required
                    min={startDate}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {(() => {
                  const daysCount = countInclusiveDays(startDate, endDate);
                  return t('web_duration_days_off', {
                    count: daysCount,
                    unit: daysCount === 1 ? t('web_days_singular') : t('web_days_plural'),
                  });
                })()}
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('web_reason_notes')}
                </label>
                <textarea
                  required
                  rows={3}
                  maxLength={400}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={t('web_timeoff_reason_placeholder')}
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting || !reason.trim()}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-lg hover:bg-blue-800 dark:hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? t('web_submitting') : t('web_submit_time_off_btn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
