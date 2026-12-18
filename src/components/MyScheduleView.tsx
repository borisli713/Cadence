import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Download,
  ExternalLink,
  List,
  RotateCcw,
  Scale,
  X,
} from 'lucide-react';
import {
  ScheduleChangeType,
  Shift,
  StaffDirectoryEntry,
  UserProfile,
} from '../types';
import { createScheduleChangeRequest } from '../services/firestoreService';
import {
  addDaysIso,
  buildGoogleCalendarUrl,
  downloadIcsFile,
  formatIsoDateLocal,
  getMondayOfWeek,
  getWeekDates,
  parseIsoDateLocal,
} from '../utils/calendarExport';
import { useLanguage } from '../i18n/LanguageContext';

interface MyScheduleViewProps {
  profile: UserProfile;
  assignedShifts: Shift[];
  staffDirectory: StaffDirectoryEntry[];
  onOpenShiftReports: () => void;
  onOpenTeamSchedule: () => void;
  onNotifyBanner: (msg: string) => void;
}

type TimeScope = 'upcoming' | 'week' | 'completed' | 'all';
type LayoutMode = 'list' | 'week';

export const MyScheduleView: React.FC<MyScheduleViewProps> = ({
  profile,
  assignedShifts,
  staffDirectory,
  onOpenShiftReports,
  onOpenTeamSchedule,
  onNotifyBanner,
}) => {
  const { t, formatWeekdayShort, formatDate } = useLanguage();
  const todayIso = useMemo(() => formatIsoDateLocal(new Date()), []);
  const currentWeekMonday = useMemo(() => getMondayOfWeek(todayIso), [todayIso]);

  const [selectedWeekMonday, setSelectedWeekMonday] = useState(currentWeekMonday);
  const [scope, setScope] = useState<TimeScope>('upcoming');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('list');
  const [search, setSearch] = useState('');

  // Schedule Change Request Modal State
  const [changeTargetShift, setChangeTargetShift] = useState<Shift | null>(null);
  const [changeType, setChangeType] = useState<ScheduleChangeType>('time_change');
  const [proposedDate, setProposedDate] = useState('');
  const [proposedStart, setProposedStart] = useState('');
  const [proposedEnd, setProposedEnd] = useState('');
  const [proposedAssigneeUid, setProposedAssigneeUid] = useState('');
  const [changeReason, setChangeReason] = useState('');
  const [submittingChange, setSubmittingChange] = useState(false);

  const myShifts = useMemo(() => {
    return assignedShifts
      .filter((s) => s.assignedUid === profile.uid && s.status !== 'open')
      .sort(
        (a, b) =>
          a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
      );
  }, [assignedShifts, profile.uid]);

  const weekDates = useMemo(
    () => getWeekDates(selectedWeekMonday),
    [selectedWeekMonday]
  );

  const periodLabel = useMemo(() => {
    const startTxt = formatDate(weekDates[0], {
      month: 'short',
      day: 'numeric',
    });
    const endTxt = formatDate(weekDates[6], {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    return `${startTxt} – ${endTxt}`;
  }, [weekDates, formatDate]);

  const stats = useMemo(() => {
    const upcoming = myShifts.filter(
      (s) => s.date >= todayIso && s.status !== 'completed'
    );
    const completed = myShifts.filter((s) => s.status === 'completed');

    const currentWeekDates = getWeekDates(currentWeekMonday);
    const weekStart = currentWeekDates[0];
    const weekEnd = currentWeekDates[currentWeekDates.length - 1];
    const thisWeekShifts = myShifts.filter(
      (s) => s.date >= weekStart && s.date <= weekEnd
    );

    const upcomingHours = upcoming.reduce((acc, s) => acc + s.durationHours, 0);
    const completedHours = completed.reduce((acc, s) => acc + s.durationHours, 0);
    const thisWeekHours = thisWeekShifts.reduce(
      (acc, s) => acc + s.durationHours,
      0
    );

    return {
      nextShift: upcoming[0] || null,
      upcomingCount: upcoming.length,
      upcomingHours,
      completedCount: completed.length,
      completedHours,
      thisWeekCount: thisWeekShifts.length,
      thisWeekHours,
    };
  }, [myShifts, todayIso, currentWeekMonday]);

  const filteredListShifts = useMemo(() => {
    const currentWeekSet = new Set(getWeekDates(currentWeekMonday));
    const q = search.trim().toLowerCase();

    const matched = myShifts.filter((s) => {
      if (scope === 'upcoming' && (s.date < todayIso || s.status === 'completed')) {
        return false;
      }
      if (scope === 'week' && !currentWeekSet.has(s.date)) {
        return false;
      }
      if (scope === 'completed' && s.status !== 'completed') {
        return false;
      }
      if (q) {
        const hit =
          s.title.toLowerCase().includes(q) ||
          s.department.toLowerCase().includes(q) ||
          s.date.includes(q) ||
          (s.fairnessNote || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    if (scope === 'completed' || scope === 'all') {
      return [...matched].sort(
        (a, b) =>
          b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime)
      );
    }

    return matched;
  }, [myShifts, scope, search, todayIso, currentWeekMonday]);

  const weekShiftsByDate = useMemo(() => {
    const q = search.trim().toLowerCase();
    const map = new Map<string, Shift[]>();
    for (const s of myShifts) {
      if (q) {
        const hit =
          s.title.toLowerCase().includes(q) ||
          s.department.toLowerCase().includes(q) ||
          s.date.includes(q);
        if (!hit) continue;
      }
      const list = map.get(s.date) || [];
      list.push(s);
      map.set(s.date, list);
    }
    return map;
  }, [myShifts, search]);

  const handleExportMyShifts = () => {
    const toExport =
      layoutMode === 'week'
        ? myShifts.filter((s) => weekDates.includes(s.date))
        : filteredListShifts.length > 0
        ? filteredListShifts
        : myShifts;

    if (toExport.length === 0) {
      onNotifyBanner(t('web_banner_no_shifts_export'));
      return;
    }

    downloadIcsFile(
      toExport,
      `cadence-my-schedule-${selectedWeekMonday}.ics`,
      `${profile.displayName} ${t('my_schedule_title')}`
    );
    onNotifyBanner(t('web_banner_exported_ics', { count: toExport.length }));
  };

  const openChangeModal = (shift: Shift) => {
    setChangeTargetShift(shift);
    setChangeType('time_change');
    setProposedDate(shift.date);
    setProposedStart(shift.startTime);
    setProposedEnd(shift.endTime);
    setProposedAssigneeUid(shift.assignedUid || profile.uid);
    setChangeReason('');
  };

  const handleSubmitChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!changeTargetShift || !changeReason.trim()) return;
    setSubmittingChange(true);
    try {
      const assignee = staffDirectory.find((s) => s.uid === proposedAssigneeUid);
      await createScheduleChangeRequest({
        shift: changeTargetShift,
        requesterUid: profile.uid,
        requesterName: profile.displayName,
        type: changeType,
        proposedDate,
        proposedStartTime: proposedStart,
        proposedEndTime: proposedEnd,
        proposedAssigneeUid:
          changeType === 'swap' || changeType === 'claim'
            ? proposedAssigneeUid || profile.uid
            : changeTargetShift.assignedUid,
        proposedAssigneeName:
          changeType === 'swap' || changeType === 'claim'
            ? assignee?.displayName || profile.displayName
            : changeTargetShift.assignedName,
        reason: changeReason,
      });
      setChangeTargetShift(null);
      onNotifyBanner(t('web_banner_change_synced'));
    } finally {
      setSubmittingChange(false);
    }
  };

  const renderShiftStatus = (shift: Shift) => {
    if (shift.status === 'completed') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{t('status_completed')}</span>
        </span>
      );
    }
    if (shift.status === 'pending_change') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{t('status_pending_change')}</span>
        </span>
      );
    }
    if (shift.status === 'conflict' || shift.candidateUids.length > 1) {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
          <Scale className="w-3.5 h-3.5 shrink-0" />
          <span>{t('web_status_overlap_review')}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>{t('web_status_assigned')}</span>
      </span>
    );
  };

  const weekFilteredShifts = myShifts.filter((s) => weekDates.includes(s.date));
  const weekFilteredHours = weekFilteredShifts.reduce(
    (acc, s) => acc + s.durationHours,
    0
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            {t('my_schedule_title')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('web_my_schedule_subtitle', {
              name: profile.displayName,
              dept: profile.department,
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportMyShifts}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {t('export_my_ics')}
          </button>
          <button
            type="button"
            onClick={onOpenTeamSchedule}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-lg hover:bg-blue-800 dark:hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CalendarDays className="w-3.5 h-3.5" />
            {t('web_team_schedule')}
          </button>
        </div>
      </div>

      {/* 4-Column Personal KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1.5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('web_next_assigned_shift')}</div>
          {stats.nextShift ? (
            <>
              <div className="text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {stats.nextShift.date} · {stats.nextShift.startTime}–{stats.nextShift.endTime}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {stats.nextShift.title} ({stats.nextShift.durationHours.toFixed(1)}h)
              </div>
            </>
          ) : (
            <>
              <div className="text-base font-semibold text-slate-900 dark:text-slate-100">{t('web_none_upcoming')}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{t('web_no_upcoming_assigned')}</div>
            </>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1.5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('web_upcoming_assigned')}</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {stats.upcomingCount}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {t('web_hours_scheduled_ahead', { hours: stats.upcomingHours.toFixed(1) })}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1.5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('web_this_week_assigned')}</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {stats.thisWeekHours.toFixed(1)}h
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {t('web_shifts_target', {
              count: stats.thisWeekCount,
              target: profile.weeklyHoursTarget,
            })}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1.5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('kpi_completed_shifts')}</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {stats.completedCount}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {t('web_hours_completed', { hours: stats.completedHours.toFixed(1) })}
          </div>
        </div>
      </div>

      {/* Toolbar: Layout Switch, Scope Filter, Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setLayoutMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                layoutMode === 'list'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              {t('web_list_view')}
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('week')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                layoutMode === 'week'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              {t('web_week_calendar')}
            </button>
          </div>

          {layoutMode === 'list' && (
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(
                [
                  { key: 'upcoming', label: t('filter_count_format', [t('filter_upcoming'), stats.upcomingCount]) },
                  { key: 'week', label: t('web_this_week_count', { count: stats.thisWeekCount }) },
                  { key: 'completed', label: t('web_completed_count', { count: stats.completedCount }) },
                  { key: 'all', label: t('web_all_count', { count: myShifts.length }) },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setScope(tab.key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    scope === tab.key
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('web_search_my_shifts_placeholder')}
          className="w-full lg:w-72 px-3 py-1.5 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
      </div>

      {/* Main Schedule Content */}
      {layoutMode === 'week' ? (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-white dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedWeekMonday(addDaysIso(selectedWeekMonday, -7))
                  }
                  className="p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
                  aria-label={t('web_prev_week')}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedWeekMonday(currentWeekMonday)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 border-x border-slate-200 dark:border-slate-800 cursor-pointer"
                >
                  {t('today_label')}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedWeekMonday(addDaysIso(selectedWeekMonday, 7))
                  }
                  className="p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
                  aria-label={t('web_next_week')}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums ml-2">
                {periodLabel}
              </span>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {t('web_assigned_week_summary', {
                count: weekFilteredShifts.length,
                hours: weekFilteredHours.toFixed(1),
              })}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-7 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800">
              {weekDates.map((dateIso, idx) => {
                const dateObj = parseIsoDateLocal(dateIso);
                const isToday = dateIso === todayIso;
                const dayList = weekShiftsByDate.get(dateIso) || [];

                return (
                  <div key={dateIso} className="min-h-[220px] flex flex-col">
                    <div
                      className={`px-3 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between ${
                        isToday ? 'bg-blue-50/70 dark:bg-blue-950/40' : 'bg-slate-50/60 dark:bg-slate-800/50'
                      }`}
                    >
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                        {formatWeekdayShort(idx)}
                      </span>
                      <span
                        className={`text-xs font-mono tabular-nums font-semibold ${
                          isToday ? 'text-blue-700 dark:text-blue-400' : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {dateObj.getDate()}
                      </span>
                    </div>

                    <div className="p-2.5 flex-1 flex flex-col gap-2">
                      {dayList.length === 0 ? (
                        <div className="flex-1 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg p-3 flex items-center justify-center text-center text-[11px] text-slate-400 dark:text-slate-500">
                          {t('web_no_shift_assigned')}
                        </div>
                      ) : (
                        dayList.map((shift) => (
                          <div
                            key={shift.id}
                            className={`rounded-lg border p-3 flex flex-col justify-between gap-2.5 ${
                              shift.status === 'completed'
                                ? 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800'
                                : 'bg-blue-50/40 dark:bg-blue-950/25 border-blue-200 dark:border-blue-900'
                            }`}
                          >
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-1 text-[11px] font-mono tabular-nums text-slate-700 dark:text-slate-300">
                                <span>
                                  {shift.startTime}–{shift.endTime}
                                </span>
                                <span>{shift.durationHours.toFixed(1)}h</span>
                              </div>
                              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                                {shift.title}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {shift.department}
                              </div>
                            </div>

                            <div className="space-y-2 pt-1 border-t border-slate-200/70 dark:border-slate-800/70">
                              <div>{renderShiftStatus(shift)}</div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <a
                                  href={buildGoogleCalendarUrl(shift)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded hover:bg-slate-50 dark:hover:bg-slate-800/70"
                                >
                                  <span>{t('web_cal_short')}</span>
                                  <ExternalLink className="w-2.5 h-2.5" />
                                </a>
                                {shift.status !== 'completed' && (
                                  <button
                                    type="button"
                                    onClick={() => openChangeModal(shift)}
                                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
                                  >
                                    <ArrowRightLeft className="w-2.5 h-2.5" />
                                    <span>{t('web_change_short')}</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {filteredListShifts.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <Calendar className="w-6 h-6 text-slate-300 mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {myShifts.length === 0
                    ? t('empty_my_schedule_none_title')
                    : t('empty_my_schedule_filtered_title')}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {myShifts.length === 0
                    ? t('empty_my_schedule_none_subtitle')
                    : t('empty_my_schedule_filtered_subtitle')}
                </p>
              </div>
              {myShifts.length === 0 ? (
                <button
                  type="button"
                  onClick={onOpenTeamSchedule}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-200 cursor-pointer"
                >
                  <CalendarDays className="w-3.5 h-3.5" />
                  {t('web_submit_avail_cta')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setScope('all');
                    setSearch('');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t('web_show_all_assigned')}
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4">{t('web_col_shift_dept')}</th>
                    <th className="py-3 px-4">{t('web_col_date_window')}</th>
                    <th className="py-3 px-4 text-right">{t('web_col_duration')}</th>
                    <th className="py-3 px-4">{t('web_col_status_notes')}</th>
                    <th className="py-3 px-4 text-right">{t('web_col_actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {filteredListShifts.map((shift) => {
                    const dateLabel = formatDate(shift.date, {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    });
                    return (
                      <tr
                        key={shift.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {shift.title}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {shift.department}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="text-xs font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                            {shift.date} · {shift.startTime}–{shift.endTime}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {dateLabel}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {shift.durationHours.toFixed(1)}h
                        </td>

                        <td className="py-3.5 px-4 max-w-xs">
                          <div>{renderShiftStatus(shift)}</div>
                          {shift.fairnessNote && (
                            <div
                              className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5"
                              title={shift.fairnessNote}
                            >
                              {shift.fairnessNote}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <a
                              href={buildGoogleCalendarUrl(shift)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70"
                            >
                              <span>{t('web_google_cal_short')}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>

                            {shift.status !== 'completed' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openChangeModal(shift)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
                                >
                                  <ArrowRightLeft className="w-3.5 h-3.5" />
                                  {t('btn_request_change')}
                                </button>
                                <button
                                  type="button"
                                  onClick={onOpenShiftReports}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-md hover:bg-blue-100/70 dark:hover:bg-blue-900/50 cursor-pointer"
                                >
                                  <ClipboardList className="w-3.5 h-3.5" />
                                  {t('btn_log_report')}
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal: Request Schedule Change */}
      {changeTargetShift && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 dark:bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t('dialog_request_change')}
              </h2>
              <button
                type="button"
                onClick={() => setChangeTargetShift(null)}
                className="p-1 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                aria-label={t('web_close_modal')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-lg p-3">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                {changeTargetShift.title}
              </div>
              <div className="font-mono tabular-nums mt-0.5">
                {t('web_current_prefix')} {changeTargetShift.date} · {changeTargetShift.startTime}–
                {changeTargetShift.endTime} ·{' '}
                <span className="font-sans">{changeTargetShift.department}</span>
              </div>
            </div>

            <form onSubmit={handleSubmitChange} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('web_change_type')}
                </label>
                <select
                  value={changeType}
                  onChange={(e) =>
                    setChangeType(e.target.value as ScheduleChangeType)
                  }
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="time_change">{t('change_type_time_change')}</option>
                  <option value="swap">{t('change_type_swap')}</option>
                  <option value="drop">{t('change_type_drop')}</option>
                </select>
              </div>

              {changeType === 'swap' && (
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('swap_with_label')}
                  </label>
                  <select
                    value={proposedAssigneeUid}
                    onChange={(e) => setProposedAssigneeUid(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {staffDirectory.map((member) => (
                      <option key={member.uid} value={member.uid}>
                        {member.displayName} ({member.department})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('proposed_date_iso')}
                  </label>
                  <input
                    type="date"
                    required
                    value={proposedDate}
                    onChange={(e) => setProposedDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 dark:border-slate-800 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('start_label')}
                  </label>
                  <input
                    type="time"
                    required
                    value={proposedStart}
                    onChange={(e) => setProposedStart(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 dark:border-slate-800 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('end_label')}
                  </label>
                  <input
                    type="time"
                    required
                    value={proposedEnd}
                    onChange={(e) => setProposedEnd(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 dark:border-slate-800 rounded-lg"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('reason_label')}
                </label>
                <textarea
                  required
                  rows={3}
                  maxLength={400}
                  value={changeReason}
                  onChange={(e) => setChangeReason(e.target.value)}
                  placeholder={t('web_reason_placeholder_manager')}
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setChangeTargetShift(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submittingChange}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-lg hover:bg-blue-800 dark:hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {submittingChange ? t('web_submitting') : t('web_submit_for_approval')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
