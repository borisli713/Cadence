import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Download,
  Hand,
  List,
  Pencil,
  Plus,
  Scale,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  ScheduleChangeType,
  Shift,
  ShiftStatus,
  ShiftSubmission,
  StaffDirectoryEntry,
  TimeOffRequest,
  UserProfile,
} from '../types';
import {
  buildFairnessArrangementPlan,
  buildOpenShiftAssignmentPlan,
  buildStaffFairnessMetrics,
  computeDurationHours,
  DEFAULT_WEEKLY_TEMPLATES,
  detectOverlaps,
  doesSubmissionMatchSlot,
  generateWeeklyFairnessPlan,
  isStaffOffOnDate,
  needsScheduleNormalization,
  selectFairestCandidate,
  timesOverlap,
  WeeklySlotTemplate,
} from '../utils/fairness';
import {
  commitFairnessArrangementPlan,
  commitWeeklyScheduleBatch,
  createScheduleChangeRequest,
  createShiftRecord,
  deleteShiftRecord,
  reconcileDayOpenSlotsInFirestore,
  submitShiftAvailability,
  syncNonOverlappingWeekInFirestore,
  updateShiftManually,
  withdrawShiftSubmission,
} from '../services/firestoreService';
import {
  downloadIcsFile,
  formatIsoDateLocal,
  getMondayOfWeek,
  getWeekDates,
  parseIsoDateLocal,
} from '../utils/calendarExport';
import { ShiftCalendarView } from './ShiftCalendarView';
import { StaffHoursBalanceChart } from './StaffHoursBalanceChart';
import { useLanguage } from '../i18n/LanguageContext';

interface ScheduleFairnessViewProps {
  profile: UserProfile;
  shifts: Shift[];
  staffDirectory: StaffDirectoryEntry[];
  shiftSubmissions: ShiftSubmission[];
  timeOffRequests: TimeOffRequest[];
  onNotifyBanner: (msg: string) => void;
}

export const ScheduleFairnessView: React.FC<ScheduleFairnessViewProps> = ({
  profile,
  shifts,
  staffDirectory,
  shiftSubmissions,
  timeOffRequests,
  onNotifyBanner,
}) => {
  const { t, formatDate } = useLanguage();
  const isManager = profile.role === 'manager';
  const [viewMode, setViewMode] = useState<'calendar' | 'table' | 'submissions'>('calendar');
  const [selectedWeekMonday, setSelectedWeekMonday] = useState(() =>
    getMondayOfWeek(formatIsoDateLocal(new Date()))
  );

  const [filter, setFilter] = useState<'all' | 'mine' | 'open' | 'overlaps' | 'completed'>('all');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);

  // Weekly Auto-Schedule Config Modal State
  const [showWeekConfig, setShowWeekConfig] = useState(false);
  const [templates, setTemplates] = useState<WeeklySlotTemplate[]>(DEFAULT_WEEKLY_TEMPLATES);

  // Submit Shift Availability Modal State
  const [showSubmitShift, setShowSubmitShift] = useState(false);
  const [subDates, setSubDates] = useState<string[]>(() => [formatIsoDateLocal(new Date())]);
  const [subStart, setSubStart] = useState('08:00');
  const [subEnd, setSubEnd] = useState('16:00');
  const [subDept, setSubDept] = useState(profile.department || 'Operations');
  const [subTitle, setSubTitle] = useState('Morning Operations Shift');
  const [subNotes, setSubNotes] = useState('');

  // Create Shift Modal State
  const [showNewShift, setShowNewShift] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDept, setNewDept] = useState(profile.department || 'Operations');
  const [newDate, setNewDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newStart, setNewStart] = useState('09:00');
  const [newEnd, setNewEnd] = useState('17:00');
  const [selectedCandidateUids, setSelectedCandidateUids] = useState<string[]>([profile.uid]);
  const [autoArrangeOnCreate, setAutoArrangeOnCreate] = useState(true);

  // Manual Manager Edit Shift Modal State
  const [editingShift, setEditingShift] = useState<Shift | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDept, setEditDept] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  const [editAssignedUid, setEditAssignedUid] = useState('');
  const [editStatus, setEditStatus] = useState<ShiftStatus>('scheduled');
  const [editNote, setEditNote] = useState('');

  // Request Change Modal State
  const [changeTargetShift, setChangeTargetShift] = useState<Shift | null>(null);
  const [changeType, setChangeType] = useState<ScheduleChangeType>('time_change');
  const [proposedDate, setProposedDate] = useState('');
  const [proposedStart, setProposedStart] = useState('');
  const [proposedEnd, setProposedEnd] = useState('');
  const [proposedAssigneeUid, setProposedAssigneeUid] = useState('');
  const [changeReason, setChangeReason] = useState('');

  const fairnessMetrics = useMemo(
    () => buildStaffFairnessMetrics(staffDirectory, shifts),
    [staffDirectory, shifts]
  );
  const metricsMap = useMemo(
    () => new Map(fairnessMetrics.map((m) => [m.uid, m])),
    [fairnessMetrics]
  );

  const activeSubmissions = useMemo(
    () => shiftSubmissions.filter((s) => s.status === 'submitted'),
    [shiftSubmissions]
  );

  const overlapSummary = useMemo(() => detectOverlaps(shifts), [shifts]);
  const fairnessPlan = useMemo(
    () => buildFairnessArrangementPlan(shifts, staffDirectory, timeOffRequests),
    [shifts, staffDirectory, timeOffRequests]
  );
  const openAssignmentPlan = useMemo(
    () =>
      buildOpenShiftAssignmentPlan({
        shifts,
        submissions: activeSubmissions,
        staff: staffDirectory,
        timeOffRequests,
      }),
    [shifts, activeSubmissions, staffDirectory, timeOffRequests]
  );

  const approvedTimeOffInWeek = useMemo(() => {
    const weekDates = getWeekDates(selectedWeekMonday);
    const weekStart = weekDates[0];
    const weekEnd = weekDates[weekDates.length - 1];
    return timeOffRequests.filter(
      (req) =>
        req.status === 'approved' &&
        req.startDate <= weekEnd &&
        req.endDate >= weekStart
    );
  }, [timeOffRequests, selectedWeekMonday]);

  const openShiftsCount = useMemo(
    () => shifts.filter((s) => s.status === 'open' || !s.assignedUid).length,
    [shifts]
  );

  const weekNeedsSync = useMemo(
    () => needsScheduleNormalization(getWeekDates(selectedWeekMonday), shifts),
    [selectedWeekMonday, shifts]
  );

  const filteredShifts = useMemo(() => {
    return shifts.filter((s) => {
      if (filter === 'mine' && s.assignedUid !== profile.uid) return false;
      if (filter === 'open' && s.status !== 'open' && Boolean(s.assignedUid)) return false;
      if (
        filter === 'overlaps' &&
        (s.status === 'open' || !s.assignedUid || (s.candidateUids.length <= 1 && s.status !== 'conflict'))
      ) {
        return false;
      }
      if (filter === 'completed' && s.status !== 'completed') return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          s.title.toLowerCase().includes(q) ||
          (s.assignedName || 'unassigned').toLowerCase().includes(q) ||
          s.department.toLowerCase().includes(q) ||
          s.date.includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [shifts, filter, search, profile.uid]);

  const toggleCandidate = (uid: string) => {
    setSelectedCandidateUids((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const toggleSubDate = (dateIso: string) => {
    setSubDates((prev) =>
      prev.includes(dateIso) ? prev.filter((d) => d !== dateIso) : [...prev, dateIso]
    );
  };

  const handleSubmitAvailability = async (e: React.FormEvent) => {
    e.preventDefault();
    if (subDates.length === 0) {
      onNotifyBanner(t('web_banner_select_one_date'));
      return;
    }
    setBusy(true);
    try {
      const count = await submitShiftAvailability({
        staffUid: profile.uid,
        staffName: profile.displayName,
        department: subDept,
        dates: subDates,
        startTime: subStart,
        endTime: subEnd,
        shiftTitle: subTitle,
        notes: subNotes,
      });
      setShowSubmitShift(false);
      setSubNotes('');
      onNotifyBanner(t('vm_banner_availability_submitted', [count]));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitForOpenShift = async (shift: Shift) => {
    await submitShiftAvailability({
      staffUid: profile.uid,
      staffName: profile.displayName,
      department: shift.department,
      dates: [shift.date],
      startTime: shift.startTime,
      endTime: shift.endTime,
      shiftTitle: shift.title,
      notes: 'Submitted directly for open shift slot.',
    });
    onNotifyBanner(
      t('web_banner_avail_for_slot', { title: shift.title, date: shift.date })
    );
  };

  const handleWithdrawSubmission = async (submissionId: string) => {
    await withdrawShiftSubmission(submissionId);
    onNotifyBanner(t('vm_banner_availability_withdrawn'));
  };

  const handleSyncNonOverlappingWeek = async () => {
    if (!isManager) return;
    setBusy(true);
    try {
      const weekDates = getWeekDates(selectedWeekMonday);
      const result = await syncNonOverlappingWeekInFirestore(weekDates, shifts, profile);
      onNotifyBanner(
        result.removed === 0 && result.created === 0
          ? t('web_banner_week_synced_none', { week: selectedWeekMonday })
          : t('web_banner_week_synced_changes', {
              week: selectedWeekMonday,
              removed: result.removed,
              created: result.created,
            })
      );
    } finally {
      setBusy(false);
    }
  };

  const handleAssignOpenFromSubmissions = async () => {
    if (!isManager || openAssignmentPlan.length === 0) return;
    setBusy(true);
    try {
      const count = await commitFairnessArrangementPlan(
        openAssignmentPlan,
        shifts,
        staffDirectory,
        profile
      );

      // Reconcile affected dates in Firestore so open slots split cleanly around newly assigned shifts
      const resMap = new Map(openAssignmentPlan.map((r) => [r.shiftId, r]));
      const simulatedShifts: Shift[] = shifts.map((s) => {
        const res = resMap.get(s.id);
        if (!res) return s;
        return {
          ...s,
          date: res.newDate || s.date,
          startTime: res.newStartTime || s.startTime,
          endTime: res.newEndTime || s.endTime,
          assignedUid: res.selectedAssigneeUid,
          assignedName: res.selectedAssigneeName,
          status: 'scheduled',
        };
      });
      const affectedDates = Array.from(
        new Set(openAssignmentPlan.map((r) => r.newDate || r.date))
      );
      for (const date of affectedDates) {
        await reconcileDayOpenSlotsInFirestore(
          date,
          simulatedShifts.filter((s) => s.date === date),
          profile.uid
        );
      }

      onNotifyBanner(t('vm_banner_open_assigned', [count]));
    } finally {
      setBusy(false);
    }
  };

  /**
   * One-Click Full Week Schedule Generator + Overlap Fairness Resolution
   * Enforces 1 worker at any time, dynamically splits open gaps, and syncs to Firestore for Web & Android.
   */
  const handleOneClickGenerateWeek = async (activeTemplates = templates) => {
    if (!isManager) return;

    setBusy(true);
    try {
      const weekDates = getWeekDates(selectedWeekMonday);
      let resolvedOverlaps = 0;
      let effectiveShifts = shifts;

      // First resolve any existing overlaps in the database by working-time fairness
      if (fairnessPlan.length > 0) {
        resolvedOverlaps = await commitFairnessArrangementPlan(
          fairnessPlan,
          shifts,
          staffDirectory,
          profile
        );
        const planByShiftId = new Map(fairnessPlan.map((r) => [r.shiftId, r]));
        effectiveShifts = shifts.map((s) => {
          const res = planByShiftId.get(s.id);
          if (!res) return s;
          const nextStart = res.newStartTime || s.startTime;
          const nextEnd = res.newEndTime || s.endTime;
          return {
            ...s,
            date: res.newDate || s.date,
            startTime: nextStart,
            endTime: nextEnd,
            durationHours: computeDurationHours(nextStart, nextEnd, 0),
            assignedUid: res.selectedAssigneeUid,
            assignedName: res.selectedAssigneeName,
            candidateUids: [res.selectedAssigneeUid],
            status: 'scheduled',
          };
        });
      }

      const { drafts, staleOpenShiftIds } = generateWeeklyFairnessPlan({
        weekDates,
        templates: activeTemplates,
        existingShifts: effectiveShifts,
        staff: staffDirectory,
        submissions: activeSubmissions,
        timeOffRequests,
      });

      if (drafts.length === 0 && staleOpenShiftIds.length === 0) {
        onNotifyBanner(
          resolvedOverlaps > 0
            ? t('web_banner_week_resolved_synced', {
                count: resolvedOverlaps,
                week: selectedWeekMonday,
              })
            : t('web_banner_week_all_synced', { week: selectedWeekMonday })
        );
        setShowWeekConfig(false);
        return;
      }

      const result = await commitWeeklyScheduleBatch(
        drafts,
        selectedWeekMonday,
        staffDirectory,
        profile,
        staleOpenShiftIds
      );

      setShowWeekConfig(false);
      setViewMode('calendar');
      onNotifyBanner(
        t('web_banner_week_synced_detail', {
          week: selectedWeekMonday,
          assigned: result.assignedCount,
          open: result.openCount,
          cleaned: result.cleanedCount,
          resolved: resolvedOverlaps,
        })
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCreateShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    if (!isManager && selectedCandidateUids.length === 0) return;

    setBusy(true);
    try {
      if (selectedCandidateUids.length === 0) {
        const createdId = await createShiftRecord({
          title: newTitle,
          department: newDept,
          date: newDate,
          startTime: newStart,
          endTime: newEnd,
          assignedUid: '',
          assignedName: '',
          candidateUids: [],
          status: 'open',
          fairnessNote: 'Created as an open/blank slot — waiting for staff submissions.',
          actorUid: profile.uid,
        });
        void createdId;
        setShowNewShift(false);
        setNewTitle('');
        onNotifyBanner(t('vm_banner_open_shift_added'));
        return;
      }

      let chosenUid = selectedCandidateUids[0];
      let chosenName =
        staffDirectory.find((s) => s.uid === chosenUid)?.displayName || profile.displayName;
      let status: 'scheduled' | 'conflict' = 'scheduled';
      let fairnessNote = '';
      let candidatesToSave = [...selectedCandidateUids];

      if (selectedCandidateUids.length > 1) {
        if (autoArrangeOnCreate) {
          const fairest = selectFairestCandidate(selectedCandidateUids, metricsMap, {
            date: newDate,
            timeOffRequests,
          });
          if (fairest) {
            chosenUid = fairest.uid;
            chosenName = fairest.displayName;
            candidatesToSave = [fairest.uid];
            fairnessNote = `Fairness selected ${fairest.displayName} (${fairest.effectiveTotalHours.toFixed(1)}h / ${fairest.weeklyHoursTarget}h) from available candidates.`;
          } else {
            onNotifyBanner(t('web_banner_all_off_date', { date: newDate }));
            setBusy(false);
            return;
          }
        } else {
          status = 'conflict';
          fairnessNote = `${selectedCandidateUids.length} people scheduled at this time — awaiting fairness arrangement.`;
        }
      } else if (isStaffOffOnDate(chosenUid, newDate, timeOffRequests)) {
        onNotifyBanner(
          t('web_banner_staff_off_date', { name: chosenName, date: newDate })
        );
        setBusy(false);
        return;
      }

      // Enforce 1 worker at any time across the entire workplace when assigning a shift
      if (status !== 'conflict') {
        const overlappingAssigned = shifts.find(
          (s) =>
            s.date === newDate &&
            s.status !== 'open' &&
            Boolean(s.assignedUid) &&
            timesOverlap(s.startTime, s.endTime, newStart, newEnd)
        );
        if (overlappingAssigned) {
          onNotifyBanner(
            t('web_banner_overlap_one_worker', {
              start: newStart,
              end: newEnd,
              date: newDate,
              other: overlappingAssigned.assignedName,
              otherStart: overlappingAssigned.startTime,
              otherEnd: overlappingAssigned.endTime,
            })
          );
          setBusy(false);
          return;
        }
      }

      const createdId = await createShiftRecord({
        title: newTitle,
        department: newDept,
        date: newDate,
        startTime: newStart,
        endTime: newEnd,
        assignedUid: chosenUid,
        assignedName: chosenName,
        candidateUids: candidatesToSave,
        status,
        fairnessNote,
        actorUid: profile.uid,
      });

      if (isManager) {
        const newShiftSim: Shift = {
          id: createdId,
          title: newTitle.trim(),
          department: newDept.trim(),
          date: newDate,
          startTime: newStart,
          endTime: newEnd,
          durationHours: computeDurationHours(newStart, newEnd, 0),
          assignedUid: chosenUid,
          assignedName: chosenName,
          candidateUids: candidatesToSave,
          status,
          visibility: 'team',
          fairnessNote,
          createdBy: profile.uid,
          createdAt: null,
          updatedAt: null,
        };
        const simulatedDayShifts = [
          ...shifts.filter((s) => s.date === newDate),
          newShiftSim,
        ];
        await reconcileDayOpenSlotsInFirestore(newDate, simulatedDayShifts, profile.uid);
      }

      setShowNewShift(false);
      setNewTitle('');
      onNotifyBanner(
        selectedCandidateUids.length > 1 && autoArrangeOnCreate
          ? t('vm_banner_shift_scheduled', [chosenName])
          : t('vm_banner_shift_updated')
      );
    } finally {
      setBusy(false);
    }
  };

  const openEditModal = (shift: Shift) => {
    if (!isManager) return;
    setEditingShift(shift);
    setEditTitle(shift.title);
    setEditDept(shift.department);
    setEditDate(shift.date);
    setEditStart(shift.startTime);
    setEditEnd(shift.endTime);
    setEditAssignedUid(shift.assignedUid);
    setEditStatus(shift.status);
    setEditNote(shift.fairnessNote || '');
  };

  const handleSaveManualEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingShift || !isManager || !editTitle.trim()) return;
    setBusy(true);
    try {
      const isBlank = !editAssignedUid || editStatus === 'open';
      const staffMember = isBlank
        ? undefined
        : staffDirectory.find((s) => s.uid === editAssignedUid);
      const assignedName = isBlank
        ? ''
        : staffMember?.displayName || editingShift.assignedName;

      if (!isBlank) {
        const overlappingOther = shifts.find(
          (s) =>
            s.id !== editingShift.id &&
            s.date === editDate &&
            s.status !== 'open' &&
            Boolean(s.assignedUid) &&
            timesOverlap(s.startTime, s.endTime, editStart, editEnd)
        );
        if (overlappingOther) {
          onNotifyBanner(
            t('web_banner_overlap_one_worker', {
              start: editStart,
              end: editEnd,
              date: editDate,
              other: overlappingOther.assignedName,
              otherStart: overlappingOther.startTime,
              otherEnd: overlappingOther.endTime,
            })
          );
          setBusy(false);
          return;
        }
      }

      await updateShiftManually(
        editingShift,
        {
          title: editTitle,
          department: editDept,
          date: editDate,
          startTime: editStart,
          endTime: editEnd,
          assignedUid: isBlank ? '' : editAssignedUid,
          assignedName,
          status: isBlank ? 'open' : editStatus,
          fairnessNote: editNote,
        },
        profile
      );

      // Reconcile open slots on the edited date (and original date if moved) for Web & Android sync
      const updatedShiftSim: Shift = {
        ...editingShift,
        title: editTitle.trim(),
        department: editDept.trim(),
        date: editDate,
        startTime: editStart,
        endTime: editEnd,
        durationHours: computeDurationHours(editStart, editEnd, 0),
        assignedUid: isBlank ? '' : editAssignedUid,
        assignedName,
        candidateUids: isBlank ? [] : [editAssignedUid],
        status: isBlank ? 'open' : editStatus,
      };
      const simulatedAll = shifts.map((s) =>
        s.id === editingShift.id ? updatedShiftSim : s
      );
      await reconcileDayOpenSlotsInFirestore(
        editDate,
        simulatedAll.filter((s) => s.date === editDate),
        profile.uid
      );
      if (editingShift.date !== editDate) {
        await reconcileDayOpenSlotsInFirestore(
          editingShift.date,
          simulatedAll.filter((s) => s.date === editingShift.date),
          profile.uid
        );
      }

      setEditingShift(null);
      onNotifyBanner(
        isBlank
          ? t('web_banner_left_open_synced', {
              title: editTitle,
              date: editDate,
              start: editStart,
              end: editEnd,
            })
          : t('web_banner_updated_shift_synced', {
              title: editTitle,
              date: editDate,
              start: editStart,
              end: editEnd,
              name: assignedName,
            })
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteShift = async (shift: Shift) => {
    if (!isManager) return;
    setBusy(true);
    try {
      await deleteShiftRecord(shift.id);
      const remainingDayShifts = shifts.filter(
        (s) => s.id !== shift.id && s.date === shift.date
      );
      await reconcileDayOpenSlotsInFirestore(shift.date, remainingDayShifts, profile.uid);
      setEditingShift(null);
      onNotifyBanner(
        t('web_banner_removed_shift_synced', {
          title: shift.title,
          date: shift.date,
        })
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCommitFairness = async () => {
    if (!isManager || fairnessPlan.length === 0) return;
    setBusy(true);
    try {
      const count = await commitFairnessArrangementPlan(
        fairnessPlan,
        shifts,
        staffDirectory,
        profile
      );

      const resMap = new Map(fairnessPlan.map((r) => [r.shiftId, r]));
      const simulatedShifts: Shift[] = shifts.map((s) => {
        const res = resMap.get(s.id);
        if (!res) return s;
        return {
          ...s,
          date: res.newDate || s.date,
          startTime: res.newStartTime || s.startTime,
          endTime: res.newEndTime || s.endTime,
          assignedUid: res.selectedAssigneeUid,
          assignedName: res.selectedAssigneeName,
          status: 'scheduled',
        };
      });
      const affectedDates = Array.from(
        new Set(
          fairnessPlan.flatMap((r) => (r.newDate && r.newDate !== r.date ? [r.date, r.newDate] : [r.date]))
        )
      );
      for (const date of affectedDates) {
        await reconcileDayOpenSlotsInFirestore(
          date,
          simulatedShifts.filter((s) => s.date === date),
          profile.uid
        );
      }

      onNotifyBanner(t('vm_banner_overlaps_arranged', [count]));
    } finally {
      setBusy(false);
    }
  };

  const openChangeModal = (shift: Shift) => {
    setChangeTargetShift(shift);
    setChangeType('time_change');
    setProposedDate(shift.date);
    setProposedStart(shift.startTime);
    setProposedEnd(shift.endTime);
    setProposedAssigneeUid(shift.assignedUid);
    setChangeReason('');
  };

  const handleSubmitChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!changeTargetShift || !changeReason.trim()) return;
    setBusy(true);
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
      onNotifyBanner(t('vm_banner_change_submitted'));
    } finally {
      setBusy(false);
    }
  };

  const updateTemplateField = (
    idx: number,
    patch: Partial<WeeklySlotTemplate>
  ) => {
    setTemplates((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  };

  const weekDatesForSubmit = useMemo(
    () => getWeekDates(selectedWeekMonday),
    [selectedWeekMonday]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            {t('web_schedule_title')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('web_schedule_subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSubDates([formatIsoDateLocal(new Date())]);
              setShowSubmitShift(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-blue-700 dark:text-blue-400 bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-lg hover:bg-blue-100/70 dark:hover:bg-blue-900/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Hand className="w-4 h-4" />
            {t('web_submit_shift')}
          </button>

          {isManager && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleOneClickGenerateWeek(templates)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-lg hover:bg-blue-800 dark:hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CalendarPlus className="w-4 h-4" />
                {busy ? t('web_generating') : t('btn_generate_week')}
              </button>
              <button
                type="button"
                onClick={() => setShowWeekConfig(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 whitespace-nowrap shrink-0 cursor-pointer"
                title={t('web_week_slots_tooltip')}
              >
                <SlidersHorizontal className="w-4 h-4" />
                {t('btn_week_slots')}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              setSelectedCandidateUids(isManager ? [] : [profile.uid]);
              setShowNewShift(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t('btn_add_shift')}
          </button>
        </div>
      </div>

      {/* Sync Non-Overlapping Week to Firebase Banner (Web & Android Sync) */}
      {isManager && weekNeedsSync && (
        <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {t('web_legacy_sync_title')}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {t('web_legacy_sync_desc')}
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleSyncNonOverlappingWeek}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-200 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {busy ? t('web_syncing') : t('web_sync_week_btn')}
          </button>
        </div>
      )}

      {/* Open Shifts with Matching Submissions Banner (Manager Action) */}
      {isManager && openAssignmentPlan.length > 0 && (
        <div className="bg-blue-50/60 dark:bg-blue-950/35 border border-blue-200 dark:border-blue-900 rounded-xl p-5 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-900 dark:text-blue-200">
                <CheckCircle2 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                <span>
                  {t('web_open_matches_title', { count: openAssignmentPlan.length })}
                </span>
              </div>
              <p className="text-xs text-blue-900/80 dark:text-blue-200/80 leading-relaxed">
                {t('web_open_matches_desc')}
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={handleAssignOpenFromSubmissions}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-lg hover:bg-blue-800 dark:hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Scale className="w-4 h-4" />
              {busy ? t('web_assigning') : t('web_assign_open_btn')}
            </button>
          </div>
        </div>
      )}

      {/* Fairness Arrangement Alert & Preview Panel */}
      {(fairnessPlan.length > 0 || overlapSummary.totalOverlappingShifts > 0) && (
        <div className="bg-amber-50/70 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-900 rounded-xl p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4" />
                <span>
                  {t('web_overlaps_detected_title', { count: fairnessPlan.length })}
                </span>
              </div>
              <p className="text-xs text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                {t('web_overlaps_detected_desc')}
              </p>
            </div>
            {isManager ? (
              <button
                type="button"
                disabled={busy}
                onClick={handleCommitFairness}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-200 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Scale className="w-4 h-4" />
                {busy ? t('web_arranging') : t('web_arrange_overlaps_btn')}
              </button>
            ) : (
              <span className="text-xs text-amber-800 dark:text-amber-300 font-medium">
                {t('web_manager_required_rebalance')}
              </span>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900 rounded-lg divide-y divide-slate-100 dark:divide-slate-800">
            {fairnessPlan.map((item) => (
              <div key={item.shiftId} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {item.shiftTitle} · <span className="font-mono tabular-nums">{item.date} {item.timeWindow}</span>
                  </div>
                  <div className="text-slate-600 dark:text-slate-400">{item.reason}</div>
                </div>
                <div className="shrink-0 font-medium text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{item.selectedAssigneeName}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Approved Time Off Notice for Selected Week */}
      {approvedTimeOffInWeek.length > 0 && (
        <div className="bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-700 dark:text-slate-300 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {t('web_approved_time_off_banner')}
          </span>
          {approvedTimeOffInWeek.map((req) => (
            <span key={req.id} className="font-mono tabular-nums">
              <span className="font-sans font-medium text-slate-800 dark:text-slate-200">{req.staffName}</span>{' '}
              ({req.startDate === req.endDate ? req.startDate : `${req.startDate}–${req.endDate}`})
            </span>
          ))}
        </div>
      )}

      {/* Recharts: Staff Hours Balance vs Weekly Target */}
      <StaffHoursBalanceChart metrics={fairnessMetrics} />

      {/* View Mode & Search Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'calendar'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              {t('web_calendar_view')}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              {t('web_table_view')}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('submissions')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'submissions'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Hand className="w-3.5 h-3.5" />
              {t('web_submissions_count', { count: activeSubmissions.length })}
            </button>
          </div>

          {viewMode !== 'submissions' && (
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(
                [
                  { key: 'all', label: t('web_all_shifts') },
                  { key: 'mine', label: t('web_my_shifts') },
                  { key: 'open', label: t('web_open_blank_count', { count: openShiftsCount }) },
                  { key: 'overlaps', label: t('web_overlaps_count', { count: overlapSummary.totalOverlappingShifts }) },
                  { key: 'completed', label: t('status_completed') },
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
          )}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('web_search_shifts_placeholder')}
          className="w-full md:w-64 px-3 py-1.5 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
      </div>

      {/* Main View: Calendar, Table, or Submissions */}
      {viewMode === 'calendar' ? (
        <ShiftCalendarView
          profile={profile}
          shifts={filteredShifts}
          allShiftsForOverlapCheck={shifts}
          shiftSubmissions={activeSubmissions}
          selectedWeekMonday={selectedWeekMonday}
          isFullScheduleView={filter === 'all' && !search.trim()}
          onChangeWeekMonday={setSelectedWeekMonday}
          onEditShift={openEditModal}
          onDeleteShift={handleDeleteShift}
          onRequestChange={openChangeModal}
          onSubmitForShift={handleSubmitForOpenShift}
          onWithdrawSubmission={handleWithdrawSubmission}
          onQuickSelectOpenWindow={({ date, startTime, endTime }) => {
            if (isManager) {
              setNewTitle('Open Shift Coverage');
              setNewDate(date);
              setNewStart(startTime);
              setNewEnd(endTime);
              setSelectedCandidateUids([]);
              setShowNewShift(true);
            } else {
              setSubDates([date]);
              setSubStart(startTime);
              setSubEnd(endTime);
              setShowSubmitShift(true);
            }
          }}
          onNotifyBanner={onNotifyBanner}
        />
      ) : viewMode === 'submissions' ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isManager ? t('web_team_submissions_title') : t('web_my_submissions_title')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t('web_submissions_desc')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowSubmitShift(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-lg hover:bg-blue-800 dark:hover:bg-blue-700 whitespace-nowrap cursor-pointer"
            >
              <Hand className="w-3.5 h-3.5" />
              {t('web_new_submission')}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">{t('web_col_staff_member')}</th>
                  <th className="py-3 px-4">{t('web_col_date_window_short')}</th>
                  <th className="py-3 px-4">{t('web_col_dept_shift')}</th>
                  <th className="py-3 px-4">{t('web_col_notes')}</th>
                  <th className="py-3 px-4 text-right">{t('web_col_action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {activeSubmissions.filter((sub) => {
                  if (!search.trim()) return true;
                  const q = search.toLowerCase();
                  return (
                    sub.staffName.toLowerCase().includes(q) ||
                    sub.department.toLowerCase().includes(q) ||
                    sub.shiftTitle.toLowerCase().includes(q) ||
                    sub.date.includes(q)
                  );
                }).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                      {t('web_no_active_submissions')}
                    </td>
                  </tr>
                ) : (
                  activeSubmissions
                    .filter((sub) => {
                      if (!search.trim()) return true;
                      const q = search.toLowerCase();
                      return (
                        sub.staffName.toLowerCase().includes(q) ||
                        sub.department.toLowerCase().includes(q) ||
                        sub.shiftTitle.toLowerCase().includes(q) ||
                        sub.date.includes(q)
                      );
                    })
                    .map((sub) => (
                      <tr key={sub.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors">
                        <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">{sub.staffName}</td>
                        <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {sub.date} · {sub.startTime}–{sub.endTime}
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-sm text-slate-900 dark:text-slate-100">{sub.shiftTitle || t('web_general_availability')}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">{sub.department}</div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 max-w-xs truncate">
                          {sub.notes || '—'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {(sub.staffUid === profile.uid || isManager) && (
                            <button
                              type="button"
                              onClick={() => handleWithdrawSubmission(sub.id)}
                              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
                            >
                              {t('btn_withdraw_submission')}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                if (filteredShifts.length === 0) {
                  onNotifyBanner(t('web_banner_no_shifts_to_export'));
                  return;
                }
                downloadIcsFile(
                  filteredShifts,
                  `cadence-schedule-${selectedWeekMonday}.ics`,
                  t('schedule_fairness_title')
                );
                onNotifyBanner(t('web_banner_exported_ics', { count: filteredShifts.length }));
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {t('web_export_filtered_ics')}
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4">{t('web_col_shift_dept')}</th>
                    <th className="py-3 px-4">{t('web_col_date_window_short')}</th>
                    <th className="py-3 px-4 text-right">{t('web_col_hours')}</th>
                    <th className="py-3 px-4">{t('web_col_assigned_staff')}</th>
                    <th className="py-3 px-4">{t('web_col_status_fairness')}</th>
                    <th className="py-3 px-4 text-right">{t('web_col_actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {filteredShifts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                        {t('web_no_shifts_match_filter')}
                      </td>
                    </tr>
                  ) : (
                    filteredShifts.map((shift) => {
                      const isOpen = shift.status === 'open' || !shift.assignedUid;
                      const metric = shift.assignedUid ? metricsMap.get(shift.assignedUid) : undefined;
                      const mySub = isOpen
                        ? activeSubmissions.find(
                            (sub) =>
                              sub.staffUid === profile.uid &&
                              doesSubmissionMatchSlot(sub, {
                                date: shift.date,
                                startTime: shift.startTime,
                                endTime: shift.endTime,
                                department: shift.department,
                              })
                          )
                        : undefined;
                      const matchingCount = isOpen
                        ? activeSubmissions.filter((sub) =>
                            doesSubmissionMatchSlot(sub, {
                              date: shift.date,
                              startTime: shift.startTime,
                              endTime: shift.endTime,
                              department: shift.department,
                            })
                          ).length
                        : 0;

                      return (
                        <tr key={shift.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-medium text-slate-900 dark:text-slate-100">{shift.title}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">{shift.department}</div>
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            {shift.date} · {shift.startTime}–{shift.endTime}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-xs text-right text-slate-900 dark:text-slate-100">
                            {shift.durationHours.toFixed(1)}h
                          </td>
                          <td className="py-3 px-4">
                            <div className={`text-sm font-medium ${isOpen ? 'text-slate-400 dark:text-slate-500 italic' : 'text-slate-900 dark:text-slate-100'}`}>
                              {shift.assignedName || t('web_unassigned_blank')}
                            </div>
                            {metric && (
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                                {t('web_load_pair', {
                                  used: metric.effectiveTotalHours.toFixed(1),
                                  target: metric.weeklyHoursTarget,
                                })}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 max-w-xs">
                            <div className="text-xs font-medium">
                              {isOpen ? (
                                mySub ? (
                                  <span className="text-blue-700 dark:text-blue-400">{t('web_open_you_submitted')}</span>
                                ) : isManager && matchingCount > 0 ? (
                                  <span className="text-blue-700 dark:text-blue-400">{t('web_open_n_submitted', { count: matchingCount })}</span>
                                ) : (
                                  <span className="text-slate-500 dark:text-slate-400">{t('status_open')}</span>
                                )
                              ) : shift.status === 'conflict' || shift.candidateUids.length > 1 ? (
                                <span className="text-amber-700 dark:text-amber-400">
                                  {t('web_multi_person_overlap_count', { count: shift.candidateUids.length })}
                                </span>
                              ) : shift.status === 'pending_change' ? (
                                <span className="text-amber-700 dark:text-amber-400">{t('web_change_requested')}</span>
                              ) : shift.status === 'completed' ? (
                                <span className="text-emerald-700 dark:text-emerald-400">{t('status_completed')}</span>
                              ) : (
                                <span className="text-slate-600 dark:text-slate-400">{t('status_scheduled')}</span>
                              )}
                            </div>
                            {shift.fairnessNote && (
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate" title={shift.fairnessNote}>
                                {shift.fairnessNote}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {isOpen && (
                                mySub ? (
                                  <button
                                    type="button"
                                    onClick={() => handleWithdrawSubmission(mySub.id)}
                                    className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
                                  >
                                    {t('btn_withdraw_submission')}
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleSubmitForOpenShift(shift)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-md hover:bg-blue-800 dark:hover:bg-blue-700 cursor-pointer"
                                  >
                                    <Hand className="w-3.5 h-3.5" />
                                    {t('submit')}
                                  </button>
                                )
                              )}
                              {isManager && (
                                <button
                                  type="button"
                                  onClick={() => openEditModal(shift)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  {t('btn_edit')}
                                </button>
                              )}
                              {shift.status !== 'completed' && !isOpen && (
                                <button
                                  type="button"
                                  onClick={() => openChangeModal(shift)}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
                                >
                                  <ArrowRightLeft className="w-3.5 h-3.5" />
                                  {t('web_change_short')}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Submit Shift Availability */}
      {showSubmitShift && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 dark:bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {t('dialog_submit_availability')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t('web_modal_submit_avail_desc')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSubmitShift(false)}
                className="p-1 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                aria-label={t('web_close_modal')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitAvailability} className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('web_quick_pick_days', { monday: selectedWeekMonday })}
                  </label>
                  <button
                    type="button"
                    onClick={() => setSubDates(weekDatesForSubmit.slice(0, 5))}
                    className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    {t('web_select_mon_fri')}
                  </button>
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {weekDatesForSubmit.map((dateIso) => {
                    const d = parseIsoDateLocal(dateIso);
                    const label = formatDate(dateIso, { weekday: 'short' });
                    const day = d.getDate();
                    const active = subDates.includes(dateIso);
                    return (
                      <button
                        key={dateIso}
                        type="button"
                        onClick={() => toggleSubDate(dateIso)}
                        className={`py-2 px-1 rounded-lg border text-center transition-colors cursor-pointer ${
                          active
                            ? 'bg-blue-700 dark:bg-blue-600 border-blue-700 dark:border-blue-500 text-white'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="text-[10px] opacity-80">{label}</div>
                        <div className="text-xs font-mono font-semibold">{day}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('web_shift_preset')}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {templates.map((tpl, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setSubTitle(tpl.title);
                        setSubDept(tpl.department);
                        setSubStart(tpl.startTime);
                        setSubEnd(tpl.endTime);
                      }}
                      className="px-2.5 py-1.5 text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-md cursor-pointer"
                    >
                      {tpl.title} ({tpl.startTime}–{tpl.endTime})
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('web_shift_label')}</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={subTitle}
                    onChange={(e) => setSubTitle(e.target.value)}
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
                    value={subDept}
                    onChange={(e) => setSubDept(e.target.value)}
                    placeholder={t('web_dept_any_placeholder')}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-800 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('web_available_start')}</label>
                  <input
                    type="time"
                    required
                    value={subStart}
                    onChange={(e) => setSubStart(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 dark:border-slate-800 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('web_available_end')}</label>
                  <input
                    type="time"
                    required
                    value={subEnd}
                    onChange={(e) => setSubEnd(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 dark:border-slate-800 rounded-lg"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('notes_optional')}</label>
                <input
                  type="text"
                  maxLength={300}
                  value={subNotes}
                  onChange={(e) => setSubNotes(e.target.value)}
                  placeholder={t('web_avail_notes_placeholder')}
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-800 rounded-lg"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSubmitShift(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={busy || subDates.length === 0}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-lg hover:bg-blue-800 dark:hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {busy ? t('web_submitting') : t('web_submit_days_count', { count: subDates.length })}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Configure & Generate Weekly Schedule */}
      {showWeekConfig && isManager && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 dark:bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {t('web_week_auto_templates')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t('web_week_auto_templates_desc')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowWeekConfig(false)}
                className="p-1 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                aria-label={t('web_close_modal')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('web_week_starting_monday')}
              </label>
              <input
                type="date"
                value={selectedWeekMonday}
                onChange={(e) => {
                  if (e.target.value) {
                    setSelectedWeekMonday(getMondayOfWeek(e.target.value));
                  }
                }}
                className="px-3 py-2 text-sm font-mono border border-slate-200 dark:border-slate-800 rounded-lg"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">{t('web_daily_shift_slots')}</span>
                <button
                  type="button"
                  onClick={() =>
                    setTemplates((prev) => [
                      ...prev,
                      {
                        title: 'Support Coverage',
                        department: 'Operations',
                        startTime: '09:00',
                        endTime: '17:00',
                        includeWeekends: false,
                      },
                    ])
                  }
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  {t('web_add_slot_template')}
                </button>
              </div>

              <div className="space-y-2">
                {templates.map((tpl, idx) => (
                  <div
                    key={idx}
                    className="p-3 border border-slate-200 dark:border-slate-800 rounded-lg grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                  >
                    <input
                      type="text"
                      value={tpl.title}
                      maxLength={120}
                      onChange={(e) => updateTemplateField(idx, { title: e.target.value })}
                      className="sm:col-span-4 px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-md"
                      placeholder={t('shift_title_label')}
                    />
                    <input
                      type="text"
                      value={tpl.department}
                      maxLength={60}
                      onChange={(e) => updateTemplateField(idx, { department: e.target.value })}
                      className="sm:col-span-2 px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-md"
                      placeholder={t('department_label')}
                    />
                    <input
                      type="time"
                      value={tpl.startTime}
                      onChange={(e) => updateTemplateField(idx, { startTime: e.target.value })}
                      className="sm:col-span-2 px-2 py-1.5 text-xs font-mono border border-slate-200 dark:border-slate-800 rounded-md"
                    />
                    <input
                      type="time"
                      value={tpl.endTime}
                      onChange={(e) => updateTemplateField(idx, { endTime: e.target.value })}
                      className="sm:col-span-2 px-2 py-1.5 text-xs font-mono border border-slate-200 dark:border-slate-800 rounded-md"
                    />
                    <div className="sm:col-span-2 flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-400 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={tpl.includeWeekends}
                          onChange={(e) =>
                            updateTemplateField(idx, { includeWeekends: e.target.checked })
                          }
                          className="rounded border-slate-300 dark:border-slate-700"
                        />
                        {t('web_sat_sun')}
                      </label>
                      {templates.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setTemplates((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                          aria-label={t('web_remove_slot')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowWeekConfig(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleOneClickGenerateWeek(templates)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-lg hover:bg-blue-800 dark:hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
              >
                <CalendarPlus className="w-3.5 h-3.5" />
                {busy ? t('web_generating_week') : t('web_generate_fair_week')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Manual Manager Edit Shift */}
      {editingShift && isManager && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 dark:bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t('web_edit_shift_manually')}
              </h2>
              <button
                type="button"
                onClick={() => setEditingShift(null)}
                className="p-1 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                aria-label={t('web_close_modal')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveManualEdit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('shift_title_label')}</label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-800 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('department_label')}</label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={editDept}
                    onChange={(e) => setEditDept(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-800 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('date_label')}</label>
                  <input
                    type="date"
                    required
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 dark:border-slate-800 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('start_label')}</label>
                  <input
                    type="time"
                    required
                    value={editStart}
                    onChange={(e) => setEditStart(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 dark:border-slate-800 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('end_label')}</label>
                  <input
                    type="time"
                    required
                    value={editEnd}
                    onChange={(e) => setEditEnd(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 dark:border-slate-800 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('assigned_staff_label')}
                  </label>
                  <select
                    value={editAssignedUid}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditAssignedUid(val);
                      if (!val) {
                        setEditStatus('open');
                      } else if (editStatus === 'open') {
                        setEditStatus('scheduled');
                      }
                    }}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
                  >
                    <option value="">{t('web_leave_blank_open_opt')}</option>
                    {fairnessMetrics.map((m) => (
                      <option key={m.uid} value={m.uid}>
                        {m.displayName} ({m.effectiveTotalHours.toFixed(1)}h / {m.weeklyHoursTarget}h)
                        {isStaffOffOnDate(m.uid, editDate, timeOffRequests) ? t('web_approved_off_suffix') : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('web_status_label')}</label>
                  <select
                    value={editStatus}
                    onChange={(e) => {
                      const next = e.target.value as ShiftStatus;
                      setEditStatus(next);
                      if (next === 'open') {
                        setEditAssignedUid('');
                      }
                    }}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
                  >
                    <option value="scheduled">{t('status_scheduled')}</option>
                    <option value="open">{t('web_status_open_opt')}</option>
                    <option value="completed">{t('status_completed')}</option>
                    <option value="conflict">{t('web_status_conflict_opt')}</option>
                    <option value="pending_change">{t('status_pending_change')}</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('fairness_shift_note_label')}
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-800 rounded-lg"
                />
              </div>

              <div className="pt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDeleteShift(editingShift)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-400 bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t('web_delete_shift')}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingShift(null)}
                    className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
                  >
                    {t('cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-2 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-lg hover:bg-blue-800 dark:hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                  >
                    {busy ? t('web_saving') : t('web_save_manual_changes')}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Schedule Shift (supports Multi-Candidate Fairness Selection) */}
      {showNewShift && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 dark:bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{t('web_schedule_new_shift')}</h2>
              <button
                type="button"
                onClick={() => setShowNewShift(false)}
                className="p-1 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                aria-label={t('web_close_modal')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateShift} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('shift_title_label')}</label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder={t('default_shift_morning')}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('department_label')}</label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('date_label')}</label>
                  <input
                    type="date"
                    required
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('start_label')}</label>
                  <input
                    type="time"
                    required
                    value={newStart}
                    onChange={(e) => setNewStart(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('end_label')}</label>
                  <input
                    type="time"
                    required
                    value={newEnd}
                    onChange={(e) => setNewEnd(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {isManager
                      ? t('web_candidates_manager_label')
                      : t('web_candidates_staff_label')}
                  </label>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t('web_sorted_lowest_load')}
                  </span>
                </div>
                <div className="border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800 max-h-44 overflow-y-auto">
                  {(isManager ? fairnessMetrics : fairnessMetrics.filter((m) => m.uid === profile.uid)).map(
                    (member) => {
                      const checked = selectedCandidateUids.includes(member.uid);
                      const isOff = isStaffOffOnDate(member.uid, newDate, timeOffRequests);
                      return (
                        <label
                          key={member.uid}
                          className={`px-3 py-2 flex items-center justify-between gap-3 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer ${
                            isOff ? 'opacity-60' : ''
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={isOff}
                              onChange={() => toggleCandidate(member.uid)}
                              className="rounded border-slate-300 dark:border-slate-700 text-blue-700 dark:text-blue-400 focus:ring-blue-600 disabled:opacity-40"
                            />
                            <span className="font-medium text-slate-900 dark:text-slate-100">{member.displayName}</span>
                            <span className="text-slate-500 dark:text-slate-400">· {member.department}</span>
                            {isOff && (
                              <span className="text-red-700 dark:text-red-400 font-medium">{t('web_approved_off_badge')}</span>
                            )}
                          </span>
                          <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                            {member.effectiveTotalHours.toFixed(1)}h / {member.weeklyHoursTarget}h
                          </span>
                        </label>
                      );
                    }
                  )}
                </div>
              </div>

              {selectedCandidateUids.length > 1 && (
                <label className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoArrangeOnCreate}
                    onChange={(e) => setAutoArrangeOnCreate(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 dark:border-slate-700 text-blue-700 dark:text-blue-400 focus:ring-blue-600"
                  />
                  <span>
                    <span className="font-medium text-slate-900 dark:text-slate-100 block">
                      {t('web_auto_select_fairest')}
                    </span>
                    {t('web_auto_select_fairest_desc')}
                  </span>
                </label>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewShift(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={busy || (!isManager && selectedCandidateUids.length === 0)}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-lg hover:bg-blue-800 dark:hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {busy
                    ? t('web_saving')
                    : selectedCandidateUids.length === 0
                    ? t('web_save_open_shift_blank')
                    : t('web_save_shift')}
                </button>
              </div>
            </form>
          </div>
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
              <div className="font-semibold text-slate-900 dark:text-slate-100">{changeTargetShift.title}</div>
              <div className="font-mono tabular-nums mt-0.5">
                {t('web_current_prefix')} {changeTargetShift.date} · {changeTargetShift.startTime}–{changeTargetShift.endTime} ·{' '}
                <span className="font-sans">{changeTargetShift.assignedName}</span>
              </div>
            </div>

            <form onSubmit={handleSubmitChange} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('web_change_type')}</label>
                <select
                  value={changeType}
                  onChange={(e) => setChangeType(e.target.value as ScheduleChangeType)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="time_change">{t('change_type_time_change')}</option>
                  <option value="swap">{t('change_type_swap')}</option>
                  <option value="claim">{t('change_type_claim')}</option>
                  <option value="drop">{t('change_type_drop')}</option>
                </select>
              </div>

              {(changeType === 'swap' || changeType === 'claim') && (
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('web_proposed_assignee')}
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
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('proposed_date_iso')}</label>
                  <input
                    type="date"
                    required
                    value={proposedDate}
                    onChange={(e) => setProposedDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 dark:border-slate-800 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('start_label')}</label>
                  <input
                    type="time"
                    required
                    value={proposedStart}
                    onChange={(e) => setProposedStart(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 dark:border-slate-800 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('end_label')}</label>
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
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{t('reason_label')}</label>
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
                  disabled={busy}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-lg hover:bg-blue-800 dark:hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {busy ? t('web_submitting') : t('web_submit_manager_approval')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
