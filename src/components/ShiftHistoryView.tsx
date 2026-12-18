import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  History,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  ScheduleChangeRequest,
  TimeOffRequest,
  UserProfile,
} from '../types';
import {
  formatDateTimeCompact,
  formatTimestampHuman,
  getTimestampMillis,
} from '../utils/timestamps';
import { useLanguage } from '../i18n/LanguageContext';

interface ShiftHistoryViewProps {
  profile: UserProfile;
  scheduleChanges: ScheduleChangeRequest[];
  timeOffRequests: TimeOffRequest[];
  onNotifyBanner: (msg: string) => void;
}

type DecisionFilter = 'all' | 'approved' | 'denied';
type SourceFilter = 'all' | 'shift_change' | 'time_off';

interface UnifiedHistoryItem {
  key: string;
  id: string;
  source: 'shift_change' | 'time_off';
  kindLabel: string;
  title: string;
  department: string;
  staffName: string;
  scheduleSummary: string;
  reason: string;
  decision: 'approved' | 'denied';
  reviewedByName: string;
  reviewNote: string;
  submittedAt: unknown;
  decidedAt: unknown;
  decidedMillis: number;
}

function escapeCsvCell(value: string): string {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

export const ShiftHistoryView: React.FC<ShiftHistoryViewProps> = ({
  profile,
  scheduleChanges,
  timeOffRequests,
  onNotifyBanner,
}) => {
  const { t, bcp47 } = useLanguage();
  const isManager = profile.role === 'manager';
  const [decisionFilter, setDecisionFilter] = useState<DecisionFilter>('all');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [search, setSearch] = useState('');

  const changeTypeLabels: Record<ScheduleChangeRequest['type'], string> = useMemo(
    () => ({
      time_change: t('change_type_time_change'),
      swap: t('change_type_swap'),
      drop: t('change_type_drop'),
      claim: t('change_type_claim'),
    }),
    [t]
  );

  const allResolvedItems = useMemo<UnifiedHistoryItem[]>(() => {
    const items: UnifiedHistoryItem[] = [];

    for (const chg of scheduleChanges) {
      if (chg.status !== 'approved' && chg.status !== 'denied') continue;
      if (
        !isManager &&
        chg.requesterUid !== profile.uid &&
        chg.proposedAssigneeUid !== profile.uid
      ) {
        continue;
      }

      const currentSlot = `${chg.currentDate} ${chg.currentStartTime}–${chg.currentEndTime}`;
      const proposedSlot = `${chg.proposedDate} ${chg.proposedStartTime}–${chg.proposedEndTime}`;
      const assigneeInfo =
        (chg.type === 'swap' || chg.type === 'claim') && chg.proposedAssigneeName
          ? ` → ${chg.proposedAssigneeName}`
          : '';

      const decidedAt = chg.updatedAt || chg.createdAt;
      items.push({
        key: `chg_${chg.id}`,
        id: chg.id,
        source: 'shift_change',
        kindLabel: changeTypeLabels[chg.type] || t('status_pending_change'),
        title: chg.shiftTitle,
        department: '',
        staffName: chg.requesterName,
        scheduleSummary:
          currentSlot === proposedSlot
            ? `${currentSlot}${assigneeInfo}`
            : `${currentSlot} → ${proposedSlot}${assigneeInfo}`,
        reason: chg.reason,
        decision: chg.status,
        reviewedByName: chg.reviewedByName || t('role_manager'),
        reviewNote: chg.reviewNote || '',
        submittedAt: chg.createdAt,
        decidedAt,
        decidedMillis: getTimestampMillis(decidedAt) || getTimestampMillis(chg.createdAt),
      });
    }

    for (const pto of timeOffRequests) {
      if (pto.status !== 'approved' && pto.status !== 'denied') continue;
      if (!isManager && pto.staffUid !== profile.uid) continue;

      const dateRange =
        pto.startDate === pto.endDate
          ? pto.startDate
          : t('web_date_range_to', { start: pto.startDate, end: pto.endDate });

      const decidedAt = pto.updatedAt || pto.createdAt;
      items.push({
        key: `pto_${pto.id}`,
        id: pto.id,
        source: 'time_off',
        kindLabel: t('web_time_off_request_kind'),
        title: t('web_unavailable_dates', { range: dateRange }),
        department: pto.department,
        staffName: pto.staffName,
        scheduleSummary: dateRange,
        reason: pto.reason,
        decision: pto.status,
        reviewedByName: pto.reviewedByName || t('role_manager'),
        reviewNote: pto.reviewNote || '',
        submittedAt: pto.createdAt,
        decidedAt,
        decidedMillis: getTimestampMillis(decidedAt) || getTimestampMillis(pto.createdAt),
      });
    }

    items.sort(
      (a, b) => b.decidedMillis - a.decidedMillis || b.id.localeCompare(a.id)
    );
    return items;
  }, [scheduleChanges, timeOffRequests, isManager, profile.uid, changeTypeLabels, t]);

  const counts = useMemo(() => {
    const sourceScoped =
      sourceFilter === 'all'
        ? allResolvedItems
        : allResolvedItems.filter((item) => item.source === sourceFilter);

    return {
      total: sourceScoped.length,
      approved: sourceScoped.filter((item) => item.decision === 'approved').length,
      denied: sourceScoped.filter((item) => item.decision === 'denied').length,
    };
  }, [allResolvedItems, sourceFilter]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allResolvedItems.filter((item) => {
      if (sourceFilter !== 'all' && item.source !== sourceFilter) return false;
      if (decisionFilter !== 'all' && item.decision !== decisionFilter) return false;
      if (q) {
        const hit =
          item.title.toLowerCase().includes(q) ||
          item.staffName.toLowerCase().includes(q) ||
          item.kindLabel.toLowerCase().includes(q) ||
          item.reviewedByName.toLowerCase().includes(q) ||
          item.scheduleSummary.toLowerCase().includes(q) ||
          item.reason.toLowerCase().includes(q) ||
          item.reviewNote.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [allResolvedItems, sourceFilter, decisionFilter, search]);

  const handleExportCsv = () => {
    if (filteredItems.length === 0) {
      onNotifyBanner(t('web_banner_no_history_export'));
      return;
    }

    const header = [
      'ID',
      t('web_col_request_staff'),
      t('web_col_staff_member'),
      t('shift_title_label'),
      t('web_col_schedule_window'),
      t('web_col_decision'),
      t('web_col_reviewed_note'),
      t('web_col_decision_timestamp'),
      t('web_col_submitted_at'),
      t('reason_label'),
      t('web_col_notes'),
    ];

    const pendingTs = t('pending_timestamp');
    const rows = filteredItems.map((item) => [
      item.id,
      item.kindLabel,
      item.staffName,
      item.title,
      item.scheduleSummary,
      item.decision === 'approved' ? t('approval_approved') : t('status_rejected'),
      item.reviewedByName,
      formatDateTimeCompact(item.decidedAt, pendingTs),
      formatDateTimeCompact(item.submittedAt, pendingTs),
      item.reason,
      item.reviewNote,
    ]);

    const csv = [header, ...rows]
      .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cadence-shift-history-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    onNotifyBanner(t('web_banner_exported_csv', { count: filteredItems.length }));
  };

  const resetFilters = () => {
    setDecisionFilter('all');
    setSourceFilter('all');
    setSearch('');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            {t('web_history_title')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isManager ? t('history_subtitle_manager') : t('history_subtitle_staff')}
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          {t('web_export_history_csv')}
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1.5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('web_resolved_requests')}</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {counts.total}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {isManager ? t('web_across_all_team') : t('web_involving_your_shifts')}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1.5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('kpi_approved_requests')}</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
            {counts.approved}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {t('applied_to_schedule')}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1.5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('kpi_rejected_requests')}</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-red-700 dark:text-red-400">
            {counts.denied}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {t('declined_by_manager')}
          </div>
        </div>
      </div>

      {/* Toolbar: Decision Tabs, Type Tabs, Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(
              [
                { key: 'all', label: t('web_all_count', { count: counts.total }) },
                { key: 'approved', label: t('web_approved_count', { count: counts.approved }) },
                {
                  key: 'denied',
                  label: t('filter_count_format', [t('filter_rejected'), counts.denied]),
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setDecisionFilter(tab.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  decisionFilter === tab.key
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(
              [
                { key: 'all', label: t('web_all_requests') },
                { key: 'shift_change', label: t('web_shift_changes') },
                { key: 'time_off', label: t('web_time_off') },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSourceFilter(tab.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sourceFilter === tab.key
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('search_history_label')}
          className="w-full lg:w-72 px-3 py-1.5 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
      </div>

      {/* Resolved Requests Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {filteredItems.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <History className="w-6 h-6 text-slate-300 mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {allResolvedItems.length === 0
                  ? t('empty_history_none_title')
                  : t('empty_history_filtered_title')}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {allResolvedItems.length === 0
                  ? t('empty_history_none_subtitle')
                  : t('empty_history_filtered_subtitle')}
              </p>
            </div>
            {allResolvedItems.length > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t('web_reset_filters')}
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">{t('web_col_request_staff')}</th>
                  <th className="py-3 px-4">{t('web_col_schedule_window')}</th>
                  <th className="py-3 px-4">{t('web_col_decision')}</th>
                  <th className="py-3 px-4">{t('web_col_reviewed_note')}</th>
                  <th className="py-3 px-4 text-right">{t('web_col_decision_timestamp')}</th>
                  <th className="py-3 px-4 text-right">{t('web_col_submitted_at')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filteredItems.map((item) => (
                  <tr key={item.key} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors">
                    <td className="py-3.5 px-4 align-top">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{item.title}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.kindLabel} · {item.staffName}
                        {item.department ? ` · ${item.department}` : ''}
                      </div>
                      {item.reason && (
                        <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-sm">
                          {item.reason}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-top font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {item.scheduleSummary}
                    </td>

                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      {item.decision === 'approved' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{t('approval_approved')}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400">
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{t('status_rejected')}</span>
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-top max-w-xs">
                      <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                        {item.reviewedByName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.reviewNote || t('web_no_review_note')}
                      </div>
                    </td>

                    <td
                      className="py-3.5 px-4 align-top text-right font-mono tabular-nums text-xs text-slate-900 dark:text-slate-100 whitespace-nowrap"
                      title={formatTimestampHuman(item.decidedAt, bcp47, t('web_awaiting_server_sync'))}
                    >
                      {formatDateTimeCompact(item.decidedAt, t('pending_timestamp'))}
                    </td>

                    <td
                      className="py-3.5 px-4 align-top text-right font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap"
                      title={formatTimestampHuman(item.submittedAt, bcp47, t('web_awaiting_server_sync'))}
                    >
                      {formatDateTimeCompact(item.submittedAt, t('pending_timestamp'))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
