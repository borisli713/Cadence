import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Scale,
} from 'lucide-react';
import {
  PushNotificationRecord,
  ScheduleChangeRequest,
  Shift,
  ShiftReport,
  StaffDirectoryEntry,
  UserProfile,
} from '../types';
import { detectOverlaps } from '../utils/fairness';
import { useLanguage } from '../i18n/LanguageContext';
import { WeeklySummaryCard } from './WeeklySummaryCard';
import { useSeasonalActive } from '../utils/seasonal';
import { HollySprigIcon } from './ChristmasDecor';

interface OverviewViewProps {
  profile: UserProfile;
  shifts: Shift[];
  scheduleChanges: ScheduleChangeRequest[];
  shiftReports: ShiftReport[];
  notifications: PushNotificationRecord[];
  staffDirectory: StaffDirectoryEntry[];
  onNavigate: (tab: 'overview' | 'my_schedule' | 'schedule' | 'reports' | 'approvals' | 'timeoff' | 'history' | 'notifications' | 'team') => void;
  onOpenNewReport: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  profile,
  shifts,
  scheduleChanges,
  shiftReports,
  notifications,
  staffDirectory,
  onNavigate,
  onOpenNewReport,
}) => {
  const { t } = useLanguage();
  const seasonalActive = useSeasonalActive();
  const isManager = profile.role === 'manager';
  const myStaffRecord = staffDirectory.find((s) => s.uid === profile.uid);
  const myShifts = shifts.filter((s) => s.assignedUid === profile.uid && s.status !== 'completed');
  const pendingChanges = scheduleChanges.filter((c) => c.status === 'pending');
  const overlapSummary = detectOverlaps(shifts);
  const unreadNotifs = notifications.filter((n) => n.recipientUid === profile.uid && !n.isRead);
  const myScheduledHours = myShifts.reduce((acc, s) => acc + s.durationHours, 0);
  const myWorkedHours = myStaffRecord?.totalHoursWorked ?? 0;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            {t('web_overview_title')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <span>
              {profile.displayName} · {profile.department} · {isManager ? t('web_manager_access') : t('staff_member')}
            </span>
            {seasonalActive && (
              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                <span aria-hidden="true" className="text-slate-300">·</span>
                <HollySprigIcon className="w-4 h-3.5 shrink-0" />
                <span>{t('web_seasonal_greeting')}</span>
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenNewReport}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-lg hover:bg-blue-800 dark:hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ClipboardList className="w-4 h-4" />
            {t('btn_log_shift_report')}
          </button>
          {isManager && pendingChanges.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('approvals')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('btn_review_approvals_format', [pendingChanges.length])}
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 4-Column Operational KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('web_kpi_my_verified_scheduled')}</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {(myWorkedHours + myScheduledHours).toFixed(1)}h
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {t('web_kpi_my_hours_breakdown', {
              worked: myWorkedHours.toFixed(1),
              upcoming: myScheduledHours.toFixed(1),
              target: profile.weeklyHoursTarget,
            })}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('my_schedule')}
            className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            {t('web_view_my_assigned_schedule')}
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('web_pending_schedule_changes')}</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {pendingChanges.length}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('approvals')}
            className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            {isManager ? t('web_open_approval_queue') : t('web_view_change_requests')}
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('web_multi_person_overlaps')}</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {overlapSummary.totalOverlappingShifts}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('schedule')}
            className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            {overlapSummary.totalOverlappingShifts > 0
              ? t('web_arrange_by_fairness')
              : t('web_all_slots_balanced')}
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('web_unread_shift_alerts')}</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {unreadNotifs.length}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('notifications')}
            className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            {t('web_open_push_center')}
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Current Week Summary Card with Progress Bar */}
      <WeeklySummaryCard
        profile={profile}
        shifts={shifts}
        staffDirectory={staffDirectory}
        onNavigateToSchedule={() => onNavigate('schedule')}
      />

      {/* Main Split Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upcoming Shifts Table */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t('section_active_team_schedule')}</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              {t('web_manage_schedule')}
            </button>
          </div>

          {shifts.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-400">{t('empty_no_shifts_title')}</p>
              <button
                type="button"
                onClick={() => onNavigate('schedule')}
                className="px-4 py-2 text-xs font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-200 cursor-pointer"
              >
                {t('web_create_first_shift')}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {shifts.slice(0, 6).map((shift) => (
                <div
                  key={shift.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {shift.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {shift.date} · {shift.startTime}–{shift.endTime} · {shift.durationHours.toFixed(1)}h ·{' '}
                      <span className="font-sans">{shift.assignedName || t('web_unassigned')}</span>
                    </div>
                  </div>
                  <div className="shrink-0 text-xs font-medium">
                    {shift.status === 'open' || !shift.assignedUid ? (
                      <span className="text-slate-500 dark:text-slate-400">{t('status_open')}</span>
                    ) : shift.status === 'conflict' || shift.candidateUids.length > 1 ? (
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                        <Scale className="w-3.5 h-3.5" />
                        {t('web_overlap_count_short', { count: shift.candidateUids.length })}
                      </span>
                    ) : shift.status === 'pending_change' ? (
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                        <AlertCircle className="w-3.5 h-3.5" />
                        {t('status_pending_change')}
                      </span>
                    ) : shift.status === 'completed' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {t('status_completed')}
                      </span>
                    ) : (
                      <span className="text-slate-600 dark:text-slate-400">{t('status_scheduled')}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Feed: Recent Shift Reports & Push Notifications */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t('section_recent_status_updates')}</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('notifications')}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
              >
                {t('web_view_all')}
              </button>
            </div>
            {notifications.filter((n) => n.recipientUid === profile.uid).length === 0 ? (
              <div className="p-6 text-xs text-slate-500 dark:text-slate-400 text-center">
                {t('web_status_updates_empty')}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {notifications
                  .filter((n) => n.recipientUid === profile.uid)
                  .slice(0, 4)
                  .map((n) => (
                    <div key={n.id} className="px-5 py-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">{n.title}</span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {n.isRead ? t('web_notif_read') : t('web_notif_new')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{n.message}</p>
                    </div>
                  ))}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t('section_latest_shift_reports')}</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
              >
                {t('web_all_reports')}
              </button>
            </div>
            {shiftReports.length === 0 ? (
              <div className="p-6 text-xs text-slate-500 dark:text-slate-400 text-center">
                {t('empty_no_reports_title')}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {shiftReports.slice(0, 3).map((rep) => (
                  <div key={rep.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {rep.shiftTitle}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {rep.staffName} · {rep.date} · {rep.workedHours.toFixed(2)}h
                      </div>
                    </div>
                    <span
                      className={`text-xs font-medium shrink-0 ${
                        rep.status === 'verified'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : rep.status === 'flagged'
                          ? 'text-red-700 dark:text-red-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {rep.status === 'verified'
                        ? t('report_status_verified')
                        : rep.status === 'flagged'
                        ? t('report_status_flagged')
                        : t('report_status_submitted')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
