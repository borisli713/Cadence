import React, { useMemo, useState } from 'react';
import { Check, Flag, Plus, X } from 'lucide-react';
import { Shift, ShiftReport, StaffDirectoryEntry, UserProfile } from '../types';
import { computeDurationHours } from '../utils/fairness';
import { submitShiftReportRecord, verifyOrFlagShiftReport } from '../services/firestoreService';
import { useLanguage } from '../i18n/LanguageContext';

interface ShiftReportsViewProps {
  profile: UserProfile;
  shifts: Shift[];
  shiftReports: ShiftReport[];
  staffDirectory: StaffDirectoryEntry[];
  showModalInitially?: boolean;
  onCloseInitialModal?: () => void;
  onNotifyBanner: (msg: string) => void;
}

export const ShiftReportsView: React.FC<ShiftReportsViewProps> = ({
  profile,
  shifts,
  shiftReports,
  staffDirectory,
  showModalInitially = false,
  onCloseInitialModal,
  onNotifyBanner,
}) => {
  const { t } = useLanguage();
  const isManager = profile.role === 'manager';
  const [filter, setFilter] = useState<'all' | 'submitted' | 'verified' | 'flagged'>('all');
  const [showCreate, setShowCreate] = useState(showModalInitially);
  const [busy, setBusy] = useState(false);

  const myOpenShifts = useMemo(
    () => shifts.filter((s) => s.assignedUid === profile.uid && s.status !== 'completed'),
    [shifts, profile.uid]
  );

  const [selectedShiftId, setSelectedShiftId] = useState('');
  const [shiftTitle, setShiftTitle] = useState('');
  const [department, setDepartment] = useState(profile.department || 'Operations');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [actualStart, setActualStart] = useState('09:00');
  const [actualEnd, setActualEnd] = useState('17:00');
  const [breakMinutes, setBreakMinutes] = useState(30);
  const [handoffNotes, setHandoffNotes] = useState('');

  const modalOpen = showCreate || showModalInitially;

  const closeModal = () => {
    setShowCreate(false);
    onCloseInitialModal?.();
  };

  const handleSelectShift = (shiftId: string) => {
    setSelectedShiftId(shiftId);
    const s = myOpenShifts.find((item) => item.id === shiftId);
    if (s) {
      setShiftTitle(s.title);
      setDepartment(s.department);
      setDate(s.date);
      setActualStart(s.startTime);
      setActualEnd(s.endTime);
    }
  };

  const previewWorkedHours = useMemo(
    () => computeDurationHours(actualStart, actualEnd, breakMinutes),
    [actualStart, actualEnd, breakMinutes]
  );

  const filteredReports = useMemo(() => {
    return shiftReports.filter((r) => {
      if (filter !== 'all' && r.status !== filter) return false;
      return true;
    });
  }, [shiftReports, filter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shiftTitle.trim()) return;
    setBusy(true);
    try {
      await submitShiftReportRecord({
        shiftId: selectedShiftId,
        shiftTitle,
        staffUid: profile.uid,
        staffName: profile.displayName,
        department,
        date,
        actualStartTime: actualStart,
        actualEndTime: actualEnd,
        breakMinutes,
        handoffNotes,
      });
      setShiftTitle('');
      setHandoffNotes('');
      setSelectedShiftId('');
      closeModal();
      onNotifyBanner(t('vm_banner_report_submitted'));
    } finally {
      setBusy(false);
    }
  };

  const handleDecision = async (report: ShiftReport, decision: 'verified' | 'flagged') => {
    if (!isManager) return;
    setBusy(true);
    try {
      await verifyOrFlagShiftReport(report, decision, profile, staffDirectory);
      onNotifyBanner(
        decision === 'verified'
          ? t('vm_banner_report_verified', [
              report.staffName,
              report.workedHours.toFixed(2),
            ])
          : t('vm_banner_report_flagged', [report.staffName])
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            {t('shift_reports_title')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('shift_reports_subtitle')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-lg hover:bg-blue-800 dark:hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t('btn_log_report_short')}
        </button>
      </div>

      {/* Filter Bar */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
        {(
          [
            { key: 'all', label: t('web_all_count', { count: shiftReports.length }) },
            {
              key: 'submitted',
              label: t('web_pending_verification_count', {
                count: shiftReports.filter((r) => r.status === 'submitted').length,
              }),
            },
            {
              key: 'verified',
              label: t('web_verified_count', {
                count: shiftReports.filter((r) => r.status === 'verified').length,
              }),
            },
            {
              key: 'flagged',
              label: t('web_flagged_count', {
                count: shiftReports.filter((r) => r.status === 'flagged').length,
              }),
            },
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

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">{t('web_col_shift_staff')}</th>
                <th className="py-3 px-4">{t('web_col_date_actual')}</th>
                <th className="py-3 px-4 text-right">{t('web_col_break')}</th>
                <th className="py-3 px-4 text-right">{t('web_col_net_hours')}</th>
                <th className="py-3 px-4">{t('web_col_handoff')}</th>
                <th className="py-3 px-4">{t('web_col_status')}</th>
                {isManager && <th className="py-3 px-4 text-right">{t('web_col_review')}</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filteredReports.length === 0 ? (
                <tr>
                  <td colSpan={isManager ? 7 : 6} className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    {t('web_reports_empty')}
                  </td>
                </tr>
              ) : (
                filteredReports.map((rep) => (
                  <tr key={rep.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{rep.shiftTitle}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {rep.staffName} · {rep.department}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {rep.date} · {rep.actualStartTime}–{rep.actualEndTime}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-right text-slate-600 dark:text-slate-400">
                      {rep.breakMinutes}m
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-right font-semibold text-slate-900 dark:text-slate-100">
                      {rep.workedHours.toFixed(2)}h
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 max-w-xs truncate" title={rep.handoffNotes}>
                      {rep.handoffNotes || t('web_no_handoff_notes')}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">
                      {rep.status === 'verified' ? (
                        <span className="text-emerald-700 dark:text-emerald-400">{t('report_status_verified')}</span>
                      ) : rep.status === 'flagged' ? (
                        <span className="text-red-700 dark:text-red-400">{t('report_status_flagged')}</span>
                      ) : (
                        <span className="text-amber-700 dark:text-amber-400">{t('web_pending_review')}</span>
                      )}
                    </td>
                    {isManager && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {rep.status === 'submitted' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDecision(rep, 'verified')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-emerald-700 rounded-md hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              {t('web_verify')}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDecision(rep, 'flagged')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-red-700 dark:text-red-400 bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 rounded-md hover:bg-red-50 dark:hover:bg-red-950/50 disabled:opacity-50 cursor-pointer"
                            >
                              <Flag className="w-3.5 h-3.5" />
                              {t('btn_flag')}
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 dark:text-slate-500">{t('web_reviewed')}</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Submit Shift Report */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 dark:bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{t('dialog_log_report')}</h2>
              <button
                type="button"
                onClick={closeModal}
                className="p-1 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                aria-label={t('web_close_modal')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {myOpenShifts.length > 0 && (
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('link_scheduled_shift_optional')}
                  </label>
                  <select
                    value={selectedShiftId}
                    onChange={(e) => handleSelectShift(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
                  >
                    <option value="">{t('custom_unlinked_shift')}</option>
                    {myOpenShifts.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title} ({s.date} {s.startTime}–{s.endTime})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('shift_title_label')}</label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={shiftTitle}
                    onChange={(e) => setShiftTitle(e.target.value)}
                    placeholder={t('default_shift_morning')}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-800 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('department_label')}</label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-800 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-1 col-span-2 sm:col-span-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('date_label')}</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs font-mono border border-slate-200 dark:border-slate-800 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('clock_in_hhmm')}</label>
                  <input
                    type="time"
                    required
                    value={actualStart}
                    onChange={(e) => setActualStart(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs font-mono border border-slate-200 dark:border-slate-800 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('clock_out_hhmm')}</label>
                  <input
                    type="time"
                    required
                    value={actualEnd}
                    onChange={(e) => setActualEnd(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs font-mono border border-slate-200 dark:border-slate-800 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('break_minutes_range')}</label>
                  <input
                    type="number"
                    min={0}
                    max={180}
                    value={breakMinutes}
                    onChange={(e) => setBreakMinutes(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-2 text-xs font-mono border border-slate-200 dark:border-slate-800 rounded-lg"
                  />
                </div>
              </div>

              <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-lg flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">{t('web_calc_net_hours')}</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  {previewWorkedHours.toFixed(2)} {t('web_unit_hours')}
                </span>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('web_handoff_incident_notes')}
                </label>
                <textarea
                  rows={3}
                  maxLength={600}
                  value={handoffNotes}
                  onChange={(e) => setHandoffNotes(e.target.value)}
                  placeholder={t('web_handoff_placeholder')}
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-800 rounded-lg"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-lg hover:bg-blue-800 dark:hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {busy ? t('web_submitting') : t('submit_report')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
