import React, { useMemo } from 'react';
import { ArrowRight, CalendarDays } from 'lucide-react';
import { Shift, StaffDirectoryEntry, UserProfile } from '../types';
import {
  formatIsoDateLocal,
  getMondayOfWeek,
  getWeekDates,
} from '../utils/calendarExport';
import { useLanguage } from '../i18n/LanguageContext';

interface WeeklySummaryCardProps {
  profile: UserProfile;
  shifts: Shift[];
  staffDirectory: StaffDirectoryEntry[];
  onNavigateToSchedule: () => void;
}

interface ProgressBarProps {
  label: string;
  summaryText: string;
  completedValue: number;
  upcomingValue: number;
  targetValue: number;
  footnote?: string;
}

const WeeklyProgressBar: React.FC<ProgressBarProps> = ({
  label,
  summaryText,
  completedValue,
  upcomingValue,
  targetValue,
  footnote,
}) => {
  const safeTarget = Math.max(1, targetValue);
  const totalValue = completedValue + upcomingValue;
  const rawPct = Math.round((totalValue / safeTarget) * 100);
  const completedWidth = Math.min(100, (completedValue / safeTarget) * 100);
  const upcomingWidth = Math.min(100 - completedWidth, (upcomingValue / safeTarget) * 100);
  const isOverTarget = totalValue > safeTarget + 0.05;

  return (
    <div className="space-y-2">
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">{label}</span>
        <span className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">{summaryText}</span>
      </div>

      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(100, rawPct)}
        className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-md overflow-hidden flex"
      >
        {completedWidth > 0 && (
          <div
            style={{ width: `${completedWidth}%` }}
            className="h-full bg-slate-900 dark:bg-slate-200 transition-all duration-200"
          />
        )}
        {upcomingWidth > 0 && (
          <div
            style={{ width: `${upcomingWidth}%` }}
            className={`h-full transition-all duration-200 ${
              isOverTarget ? 'bg-amber-600' : 'bg-blue-700 dark:bg-blue-600'
            }`}
          />
        )}
      </div>

      {footnote && (
        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">{footnote}</div>
      )}
    </div>
  );
};

export const WeeklySummaryCard: React.FC<WeeklySummaryCardProps> = ({
  profile,
  shifts,
  staffDirectory,
  onNavigateToSchedule,
}) => {
  const { t, formatDate } = useLanguage();

  const summary = useMemo(() => {
    const todayIso = formatIsoDateLocal(new Date());
    const mondayIso = getMondayOfWeek(todayIso);
    const weekDates = getWeekDates(mondayIso);
    const sundayIso = weekDates[weekDates.length - 1];

    const startLabel = formatDate(mondayIso, {
      month: 'short',
      day: 'numeric',
    });
    const endLabel = formatDate(sundayIso, {
      month: 'short',
      day: 'numeric',
    });

    const weekShifts = shifts.filter(
      (s) => s.date >= mondayIso && s.date <= sundayIso
    );

    const upcomingTeamShifts = weekShifts.filter(
      (s) =>
        s.date >= todayIso &&
        s.status !== 'completed' &&
        s.status !== 'open' &&
        Boolean(s.assignedUid)
    );
    const completedTeamShifts = weekShifts.filter(
      (s) => s.status === 'completed'
    );
    const openUpcomingShifts = weekShifts.filter(
      (s) => s.date >= todayIso && (s.status === 'open' || !s.assignedUid)
    );

    const myUpcomingShifts = upcomingTeamShifts.filter(
      (s) => s.assignedUid === profile.uid
    );
    const myCompletedShifts = completedTeamShifts.filter(
      (s) => s.assignedUid === profile.uid
    );

    const teamUpcomingHours = upcomingTeamShifts.reduce(
      (acc, s) => acc + s.durationHours,
      0
    );
    const teamCompletedHours = completedTeamShifts.reduce(
      (acc, s) => acc + s.durationHours,
      0
    );
    const openUpcomingHours = openUpcomingShifts.reduce(
      (acc, s) => acc + s.durationHours,
      0
    );

    const myUpcomingHours = myUpcomingShifts.reduce(
      (acc, s) => acc + s.durationHours,
      0
    );
    const myCompletedHours = myCompletedShifts.reduce(
      (acc, s) => acc + s.durationHours,
      0
    );

    const myTarget = Math.max(1, profile.weeklyHoursTarget || 40);
    const teamTarget = Math.max(
      myTarget,
      staffDirectory.reduce((acc, m) => acc + (m.weeklyHoursTarget || 40), 0)
    );

    return {
      rangeLabel: `${startLabel} – ${endLabel}`,
      totalWeekShifts: weekShifts.length,
      upcomingTeamCount: upcomingTeamShifts.length,
      upcomingTeamHours: teamUpcomingHours,
      completedTeamCount: completedTeamShifts.length,
      completedTeamHours: teamCompletedHours,
      openUpcomingCount: openUpcomingShifts.length,
      openUpcomingHours,
      myUpcomingCount: myUpcomingShifts.length,
      myUpcomingHours,
      myCompletedCount: myCompletedShifts.length,
      myCompletedHours,
      myTarget,
      teamTarget,
    };
  }, [shifts, staffDirectory, profile.uid, profile.weeklyHoursTarget, formatDate]);

  const myCombinedHours = summary.myCompletedHours + summary.myUpcomingHours;
  const myPct = Math.round((myCombinedHours / summary.myTarget) * 100);
  const teamCombinedHours = summary.completedTeamHours + summary.upcomingTeamHours;
  const teamPct = Math.round((teamCombinedHours / summary.teamTarget) * 100);

  return (
    <section
      aria-label={t('web_weekly_summary_title')}
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t('web_weekly_summary_title')}</h2>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {summary.rangeLabel}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('web_weekly_summary_subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={onNavigateToSchedule}
          className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t('web_open_weekly_schedule')}
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Top Inline Metrics Strip (hairline divided, no nested cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 py-3.5 border-y border-slate-100 dark:border-slate-800">
        <div className="space-y-0.5">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t('web_upcoming_shifts_week')}</div>
          <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {summary.upcomingTeamCount}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {t('web_assigned_to_you', { count: summary.myUpcomingCount })}
          </div>
        </div>

        <div className="space-y-0.5">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t('web_upcoming_hours_week')}</div>
          <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {summary.upcomingTeamHours.toFixed(1)}h
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {t('web_hours_assigned_to_you', { hours: summary.myUpcomingHours.toFixed(1) })}
          </div>
        </div>

        <div className="space-y-0.5">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t('web_completed_this_week')}</div>
          <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {summary.completedTeamHours.toFixed(1)}h
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {t('web_completed_shifts_count', { count: summary.completedTeamCount })}
          </div>
        </div>

        <div className="space-y-0.5">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t('web_open_blank_slots')}</div>
          <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {summary.openUpcomingCount}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {t('web_awaiting_submission', { hours: summary.openUpcomingHours.toFixed(1) })}
          </div>
        </div>
      </div>

      {/* Progress Bars */}
      {summary.totalWeekShifts === 0 ? (
        <div className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>
            {t('web_no_shifts_current_week', { range: summary.rangeLabel })}
          </span>
          <button
            type="button"
            onClick={onNavigateToSchedule}
            className="px-3.5 py-2 text-xs font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t('web_schedule_current_week')}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <WeeklyProgressBar
            label={t('web_my_weekly_hours_progress')}
            summaryText={t('web_progress_target_pct', {
              combined: myCombinedHours.toFixed(1),
              target: summary.myTarget.toFixed(0),
              pct: myPct,
            })}
            completedValue={summary.myCompletedHours}
            upcomingValue={summary.myUpcomingHours}
            targetValue={summary.myTarget}
            footnote={t('web_progress_footnote', {
              completed: summary.myCompletedHours.toFixed(1),
              upcoming: summary.myUpcomingHours.toFixed(1),
              count: summary.myUpcomingCount,
            })}
          />

          <WeeklyProgressBar
            label={t('web_team_weekly_capacity_progress')}
            summaryText={t('web_progress_team_target_pct', {
              combined: teamCombinedHours.toFixed(1),
              target: summary.teamTarget.toFixed(0),
              pct: teamPct,
            })}
            completedValue={summary.completedTeamHours}
            upcomingValue={summary.upcomingTeamHours}
            targetValue={summary.teamTarget}
            footnote={t('web_progress_footnote', {
              completed: summary.completedTeamHours.toFixed(1),
              upcoming: summary.upcomingTeamHours.toFixed(1),
              count: summary.upcomingTeamCount,
            })}
          />

          {/* Compact Bar Key */}
          <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-900 dark:bg-slate-200 inline-block" />
              {t('web_legend_completed_week')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-blue-700 dark:bg-blue-600 inline-block" />
              {t('web_legend_upcoming_scheduled')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-200 dark:bg-slate-700 inline-block" />
              {t('web_legend_remaining_target')}
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
