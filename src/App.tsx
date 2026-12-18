import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import {
  Bell,
  CalendarCheck2,
  CalendarClock,
  CalendarOff,
  CheckCheck,
  ClipboardList,
  ExternalLink,
  History,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Settings,
  Snowflake,
  Users,
  X,
} from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType, testFirestoreConnection } from './firebase';
import {
  PushNotificationRecord,
  ScheduleChangeRequest,
  Shift,
  ShiftReport,
  ShiftSubmission,
  StaffDirectoryEntry,
  TimeOffRequest,
  UserProfile,
} from './types';
import { ensureVerifiedUserProvisioned, updateUserPreferences } from './services/firestoreService';
import {
  dispatchBrowserPushNotification,
  getBrowserPushState,
  PushSupportState,
  registerNotificationServiceWorker,
  requestBrowserPushPermission,
} from './utils/notifications';
import { AuthGate } from './components/AuthGate';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OverviewView } from './components/OverviewView';
import { ScheduleFairnessView } from './components/ScheduleFairnessView';
import { ShiftReportsView } from './components/ShiftReportsView';
import { ManagerApprovalsView } from './components/ManagerApprovalsView';
import { NotificationsView } from './components/NotificationsView';
import { TeamHoursView } from './components/TeamHoursView';
import { TimeOffRequestsView } from './components/TimeOffRequestsView';
import { ShiftHistoryView } from './components/ShiftHistoryView';
import { MyScheduleView } from './components/MyScheduleView';
import { PlatformLinksBar } from './components/PlatformLinksBar';
import { LanguageSelector } from './components/LanguageSelector';
import { ThemeSelector } from './components/ThemeSelector';
import { WelcomeSplash } from './components/WelcomeSplash';
import {
  ChristmasLightsGarland,
  SantaHatIcon,
  SnowfallOverlay,
} from './components/ChristmasDecor';
import { useSeasonalActive } from './utils/seasonal';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';
import { ThemeProvider, useTheme } from './theme/ThemeContext';
import { formatIsoDateLocal } from './utils/calendarExport';
import { getTimestampMillis } from './utils/timestamps';

type NavTab =
  | 'overview'
  | 'my_schedule'
  | 'schedule'
  | 'reports'
  | 'approvals'
  | 'timeoff'
  | 'history'
  | 'notifications'
  | 'team';

function WorkspaceApp() {
  const { t } = useLanguage();
  const { resolvedTheme } = useTheme();
  const seasonalActive = useSeasonalActive();
  const [snowEnabled, setSnowEnabled] = useState(true);
  const tabLabels: Record<NavTab, string> = useMemo(
    () => ({
      overview: t('nav_overview'),
      my_schedule: t('nav_my_schedule'),
      schedule: t('nav_schedule'),
      reports: t('nav_reports'),
      approvals: t('nav_approvals'),
      timeoff: t('cd_time_off_requests'),
      history: t('nav_history'),
      notifications: t('cd_notifications'),
      team: t('nav_team'),
    }),
    [t]
  );
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [introExiting, setIntroExiting] = useState(false);
  const [introFinished, setIntroFinished] = useState(false);

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openReportModalFromOverview, setOpenReportModalFromOverview] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Operational collections
  const [staffDirectory, setStaffDirectory] = useState<StaffDirectoryEntry[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [scheduleChanges, setScheduleChanges] = useState<ScheduleChangeRequest[]>([]);
  const [shiftReports, setShiftReports] = useState<ShiftReport[]>([]);
  const [shiftSubmissions, setShiftSubmissions] = useState<ShiftSubmission[]>([]);
  const [timeOffRequests, setTimeOffRequests] = useState<TimeOffRequest[]>([]);
  const [notifications, setNotifications] = useState<PushNotificationRecord[]>([]);

  // Push & Toast state
  const [pushPermission, setPushPermission] = useState<PushSupportState>(() => getBrowserPushState());
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const knownNotifIdsRef = useRef<Set<string> | null>(null);

  // Profile Editor state
  const [editName, setEditName] = useState('');
  const [editDept, setEditDept] = useState('');
  const [editTarget, setEditTarget] = useState(40);
  const [editPushEnabled, setEditPushEnabled] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);

  const showBanner = useCallback((msg: string) => {
    setBannerMessage(msg);
  }, []);

  useEffect(() => {
    if (!bannerMessage) return;
    const t = setTimeout(() => setBannerMessage(null), 5000);
    return () => clearTimeout(t);
  }, [bannerMessage]);

  // Initial Firestore connectivity & SW setup
  useEffect(() => {
    testFirestoreConnection();
    registerNotificationServiceWorker();
  }, []);

  const hydrateVerifiedUser = useCallback(async (user: User) => {
    setLoadingProfile(true);
    try {
      const p = await ensureVerifiedUserProvisioned(user);
      setProfile(p);
      setEditName(p.displayName);
      setEditDept(p.department);
      setEditTarget(p.weeklyHoursTarget);
      setEditPushEnabled(p.pushNotificationsEnabled);
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user && user.emailVerified) {
        await hydrateVerifiedUser(user);
      } else {
        setProfile(null);
        knownNotifIdsRef.current = null;
      }
    });
    return () => unsub();
  }, [hydrateVerifiedUser]);

  const handleVerificationConfirmed = async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    const refreshed = auth.currentUser;
    setFirebaseUser(refreshed);
    if (refreshed.emailVerified) {
      await hydrateVerifiedUser(refreshed);
    }
  };

  // Real-time Firestore listeners (only when verified & provisioned)
  useEffect(() => {
    if (!authReady || !firebaseUser?.emailVerified || !profile) return;

    const isManager = profile.role === 'manager';

    const unsubStaff = onSnapshot(
      query(collection(db, 'staffDirectory'), where('role', 'in', ['staff', 'manager'])),
      (snap) => {
        const items = snap.docs.map((d) => d.data() as StaffDirectoryEntry);
        items.sort((a, b) => a.displayName.localeCompare(b.displayName));
        setStaffDirectory(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'staffDirectory')
    );

    let teamShiftsList: Shift[] = [];
    let myAssignedList: Shift[] = [];
    const mergeAndSetShifts = () => {
      const byId = new Map<string, Shift>();
      teamShiftsList.forEach((s) => byId.set(s.id, s));
      myAssignedList.forEach((s) => {
        const existing = byId.get(s.id);
        if (!existing || getTimestampMillis(s.updatedAt) >= getTimestampMillis(existing.updatedAt)) {
          byId.set(s.id, s);
        }
      });
      const merged = Array.from(byId.values());
      merged.sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
      setShifts(merged);
    };

    const unsubTeamShifts = onSnapshot(
      query(collection(db, 'shifts'), where('visibility', '==', 'team')),
      (snap) => {
        teamShiftsList = snap.docs.map((d) => d.data() as Shift);
        mergeAndSetShifts();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'shifts')
    );

    const unsubMyAssignedShifts = onSnapshot(
      query(collection(db, 'shifts'), where('assignedUid', '==', profile.uid)),
      (snap) => {
        myAssignedList = snap.docs.map((d) => d.data() as Shift);
        mergeAndSetShifts();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'shifts/assigned')
    );

    const unsubShifts = () => {
      unsubTeamShifts();
      unsubMyAssignedShifts();
    };

    const sortScheduleChanges = (items: ScheduleChangeRequest[]) => {
      items.sort((a, b) => {
        if (a.status === 'pending' && b.status !== 'pending') return -1;
        if (a.status !== 'pending' && b.status === 'pending') return 1;
        const aTime = getTimestampMillis(a.updatedAt) || getTimestampMillis(a.createdAt);
        const bTime = getTimestampMillis(b.updatedAt) || getTimestampMillis(b.createdAt);
        if (bTime !== aTime) return bTime - aTime;
        return b.id.localeCompare(a.id);
      });
      return items;
    };

    let unsubChanges: () => void;
    if (isManager) {
      unsubChanges = onSnapshot(
        collection(db, 'scheduleChanges'),
        (snap) => {
          const items = snap.docs.map((d) => d.data() as ScheduleChangeRequest);
          setScheduleChanges(sortScheduleChanges(items));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'scheduleChanges')
      );
    } else {
      let ownReqItems: ScheduleChangeRequest[] = [];
      let assignedItems: ScheduleChangeRequest[] = [];
      const mergeAndSet = () => {
        const byId = new Map<string, ScheduleChangeRequest>();
        ownReqItems.forEach((item) => byId.set(item.id, item));
        assignedItems.forEach((item) => byId.set(item.id, item));
        setScheduleChanges(sortScheduleChanges(Array.from(byId.values())));
      };

      const unsubOwn = onSnapshot(
        query(collection(db, 'scheduleChanges'), where('requesterUid', '==', profile.uid)),
        (snap) => {
          ownReqItems = snap.docs.map((d) => d.data() as ScheduleChangeRequest);
          mergeAndSet();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'scheduleChanges')
      );

      const unsubProposed = onSnapshot(
        query(collection(db, 'scheduleChanges'), where('proposedAssigneeUid', '==', profile.uid)),
        (snap) => {
          assignedItems = snap.docs.map((d) => d.data() as ScheduleChangeRequest);
          mergeAndSet();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'scheduleChanges')
      );

      unsubChanges = () => {
        unsubOwn();
        unsubProposed();
      };
    }

    const reportsQuery = isManager
      ? collection(db, 'shiftReports')
      : query(collection(db, 'shiftReports'), where('staffUid', '==', profile.uid));

    const unsubReports = onSnapshot(
      reportsQuery,
      (snap) => {
        const items = snap.docs.map((d) => d.data() as ShiftReport);
        items.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
        setShiftReports(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'shiftReports')
    );

    const notifQuery = query(
      collection(db, 'notifications'),
      where('recipientUid', '==', profile.uid)
    );

    const unsubNotifs = onSnapshot(
      notifQuery,
      (snap) => {
        const items = snap.docs.map((d) => d.data() as PushNotificationRecord);
        items.sort((a, b) => b.id.localeCompare(a.id));

        if (knownNotifIdsRef.current === null) {
          knownNotifIdsRef.current = new Set(items.map((n) => n.id));
        } else {
          for (const n of items) {
            if (!knownNotifIdsRef.current.has(n.id)) {
              knownNotifIdsRef.current.add(n.id);
              if (!n.isRead && profile.pushNotificationsEnabled) {
                dispatchBrowserPushNotification(n.title, n.message, n.id);
                setBannerMessage(`${n.title}: ${n.message}`);
              }
            }
          }
        }
        setNotifications(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
    );

    const submissionsQuery = isManager
      ? collection(db, 'shiftSubmissions')
      : query(collection(db, 'shiftSubmissions'), where('staffUid', '==', profile.uid));

    const unsubSubmissions = onSnapshot(
      submissionsQuery,
      (snap) => {
        const items = snap.docs.map((d) => d.data() as ShiftSubmission);
        items.sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
        setShiftSubmissions(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'shiftSubmissions')
    );

    const timeOffQuery = isManager
      ? collection(db, 'timeOffRequests')
      : query(collection(db, 'timeOffRequests'), where('staffUid', '==', profile.uid));

    const unsubTimeOff = onSnapshot(
      timeOffQuery,
      (snap) => {
        const items = snap.docs.map((d) => d.data() as TimeOffRequest);
        items.sort((a, b) => {
          if (a.status === 'pending' && b.status !== 'pending') return -1;
          if (a.status !== 'pending' && b.status === 'pending') return 1;
          return a.startDate.localeCompare(b.startDate);
        });
        setTimeOffRequests(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'timeOffRequests')
    );

    return () => {
      unsubStaff();
      unsubShifts();
      unsubChanges();
      unsubReports();
      unsubNotifs();
      unsubSubmissions();
      unsubTimeOff();
    };
  }, [authReady, firebaseUser?.emailVerified, profile]);

  const handleRequestPush = async () => {
    const status = await requestBrowserPushPermission();
    setPushPermission(status);
    if (status === 'granted') {
      showBanner(t('web_push_enabled_banner'));
    } else if (status === 'denied') {
      showBanner(t('web_push_blocked_banner'));
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSavingProfile(true);
    try {
      await updateUserPreferences(profile.uid, {
        displayName: editName,
        department: editDept,
        weeklyHoursTarget: editTarget,
        pushNotificationsEnabled: editPushEnabled,
      });
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              displayName: editName.trim() || prev.displayName,
              department: editDept.trim() || prev.department,
              weeklyHoursTarget: editTarget,
              pushNotificationsEnabled: editPushEnabled,
            }
          : prev
      );
      setShowProfileModal(false);
      showBanner(t('vm_banner_prefs_saved'));
    } finally {
      setSavingProfile(false);
    }
  };

  const pendingApprovalsCount = useMemo(
    () => scheduleChanges.filter((c) => c.status === 'pending').length,
    [scheduleChanges]
  );

  const pendingTimeOffCount = useMemo(
    () => timeOffRequests.filter((t) => t.status === 'pending').length,
    [timeOffRequests]
  );

  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => n.recipientUid === profile?.uid && !n.isRead).length,
    [notifications, profile?.uid]
  );

  const myUpcomingAssignedCount = useMemo(() => {
    if (!profile) return 0;
    const today = formatIsoDateLocal(new Date());
    return shifts.filter(
      (s) =>
        s.assignedUid === profile.uid &&
        s.status !== 'open' &&
        s.status !== 'completed' &&
        s.date >= today
    ).length;
  }, [shifts, profile]);

  const isAppReady = authReady && !loadingProfile;

  const splashOverlay = !introFinished ? (
    <WelcomeSplash
      appReady={isAppReady}
      onExitStart={() => setIntroExiting(true)}
      onAnimationEnd={() => setIntroFinished(true)}
    />
  ) : null;

  const renderMainContent = () => {
    if (!introFinished && !introExiting) {
      return null;
    }

    if (!isAppReady) {
      return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-6 py-4 text-sm text-slate-600 dark:text-slate-300">
            {t('web_loading_workspace')}
          </div>
        </div>
      );
    }

    if (!firebaseUser || !firebaseUser.emailVerified || !profile) {
      return (
        <div style={{ animation: 'cadence-page-enter 420ms cubic-bezier(0.16, 1, 0.3, 1) forwards' }}>
          <AuthGate
            currentUser={firebaseUser}
            onVerificationConfirmed={handleVerificationConfirmed}
          />
        </div>
      );
    }

    const navItems: { key: NavTab; label: string; icon: React.ReactNode; badge?: number }[] = [
      { key: 'overview', label: tabLabels.overview, icon: <LayoutDashboard className="w-4 h-4" /> },
      {
        key: 'my_schedule',
        label: tabLabels.my_schedule,
        icon: <CalendarCheck2 className="w-4 h-4" />,
        badge: myUpcomingAssignedCount > 0 ? myUpcomingAssignedCount : undefined,
      },
      { key: 'schedule', label: tabLabels.schedule, icon: <CalendarClock className="w-4 h-4" /> },
      { key: 'reports', label: tabLabels.reports, icon: <ClipboardList className="w-4 h-4" /> },
      {
        key: 'approvals',
        label: tabLabels.approvals,
        icon: <CheckCheck className="w-4 h-4" />,
        badge: pendingApprovalsCount > 0 ? pendingApprovalsCount : undefined,
      },
      {
        key: 'timeoff',
        label: tabLabels.timeoff,
        icon: <CalendarOff className="w-4 h-4" />,
        badge: pendingTimeOffCount > 0 ? pendingTimeOffCount : undefined,
      },
      { key: 'history', label: tabLabels.history, icon: <History className="w-4 h-4" /> },
      {
        key: 'notifications',
        label: tabLabels.notifications,
        icon: <Bell className="w-4 h-4" />,
        badge: unreadNotifCount > 0 ? unreadNotifCount : undefined,
      },
      { key: 'team', label: tabLabels.team, icon: <Users className="w-4 h-4" /> },
    ];

    return (
      <div
        className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col lg:flex-row transition-colors duration-150"
        style={{ animation: 'cadence-page-enter 420ms cubic-bezier(0.16, 1, 0.3, 1) forwards' }}
      >
      {seasonalActive && snowEnabled && <SnowfallOverlay surface={resolvedTheme} density="normal" />}
      {/* Sidebar Navigation (256px on desktop) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-transform duration-150 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 space-y-6">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setActiveTab('overview');
                setMobileMenuOpen(false);
              }}
              className="relative inline-flex items-center text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap cursor-pointer"
            >
              {seasonalActive && (
                <SantaHatIcon className="pointer-events-none absolute -top-3 -left-2.5 w-6 h-5 -rotate-12" />
              )}
              <span>{t('app_name')}</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
              aria-label={t('web_nav_close')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.key);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`font-mono tabular-nums text-xs px-1.5 py-0.5 rounded ${
                        active
                          ? 'bg-slate-700 dark:bg-slate-300 text-white dark:text-slate-900'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Account Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                {profile.displayName}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {profile.role === 'manager' ? t('role_manager') : t('role_staff')} ·{' '}
                {t('web_verified_badge')}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label={t('profile_settings')}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href="https://support.ngnltet.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-700 dark:text-blue-400 bg-blue-50/70 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 rounded-lg hover:bg-blue-100/70 dark:hover:bg-blue-900/50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <LifeBuoy className="w-3.5 h-3.5 shrink-0" />
              <span>{t('web_support_button')}</span>
              <ExternalLink className="w-3 h-3 text-blue-500 dark:text-blue-400 shrink-0" />
            </a>

            <button
              type="button"
              onClick={() => signOut(auth)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>{t('sign_out')}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 dark:bg-slate-950/70 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract */}
        <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
              aria-label={t('web_nav_open')}
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-medium text-slate-500 dark:text-slate-400 truncate">
              {t('app_name')} <span aria-hidden="true">/</span>{' '}
              <span className="text-slate-900 dark:text-slate-100">{tabLabels[activeTab]}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
            {seasonalActive && (
              <button
                type="button"
                onClick={() => setSnowEnabled((prev) => !prev)}
                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                  snowEnabled
                    ? 'text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/50 border-sky-200 dark:border-sky-900 hover:bg-sky-100 dark:hover:bg-sky-900/60'
                    : 'text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
                aria-label={snowEnabled ? t('web_seasonal_snow_off') : t('web_seasonal_snow_on')}
                title={snowEnabled ? t('web_seasonal_snow_off') : t('web_seasonal_snow_on')}
              >
                <Snowflake className="w-3.5 h-3.5" />
              </button>
            )}
            <ThemeSelector />
            <LanguageSelector />
            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>{t('web_alerts_button')}</span>
              {unreadNotifCount > 0 && (
                <span className="font-mono tabular-nums text-blue-700 dark:text-blue-400 font-semibold">
                  {unreadNotifCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {seasonalActive && <ChristmasLightsGarland />}

        {/* Live Feedback Banner */}
        {bannerMessage && (
          <div className="bg-slate-900 dark:bg-blue-950 dark:border-b dark:border-blue-900 text-white px-6 py-2.5 text-xs flex items-center justify-between gap-4">
            <span>{bannerMessage}</span>
            <button
              type="button"
              onClick={() => setBannerMessage(null)}
              className="text-slate-300 hover:text-white cursor-pointer"
              aria-label={t('web_dismiss_message')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Viewport Container */}
        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewView
              profile={profile}
              shifts={shifts}
              scheduleChanges={scheduleChanges}
              shiftReports={shiftReports}
              notifications={notifications}
              staffDirectory={staffDirectory}
              onNavigate={setActiveTab}
              onOpenNewReport={() => {
                setOpenReportModalFromOverview(true);
                setActiveTab('reports');
              }}
            />
          )}

          {activeTab === 'my_schedule' && (
            <MyScheduleView
              profile={profile}
              assignedShifts={shifts}
              staffDirectory={staffDirectory}
              onOpenShiftReports={() => {
                setOpenReportModalFromOverview(true);
                setActiveTab('reports');
              }}
              onOpenTeamSchedule={() => setActiveTab('schedule')}
              onNotifyBanner={showBanner}
            />
          )}

          {activeTab === 'schedule' && (
            <ScheduleFairnessView
              profile={profile}
              shifts={shifts}
              staffDirectory={staffDirectory}
              shiftSubmissions={shiftSubmissions}
              timeOffRequests={timeOffRequests}
              onNotifyBanner={showBanner}
            />
          )}

          {activeTab === 'reports' && (
            <ShiftReportsView
              profile={profile}
              shifts={shifts}
              shiftReports={shiftReports}
              staffDirectory={staffDirectory}
              showModalInitially={openReportModalFromOverview}
              onCloseInitialModal={() => setOpenReportModalFromOverview(false)}
              onNotifyBanner={showBanner}
            />
          )}

          {activeTab === 'approvals' && (
            <ManagerApprovalsView
              profile={profile}
              scheduleChanges={scheduleChanges}
              shifts={shifts}
              staffDirectory={staffDirectory}
              onNotifyBanner={showBanner}
            />
          )}

          {activeTab === 'timeoff' && (
            <TimeOffRequestsView
              profile={profile}
              timeOffRequests={timeOffRequests}
              onNotifyBanner={showBanner}
            />
          )}

          {activeTab === 'history' && (
            <ShiftHistoryView
              profile={profile}
              scheduleChanges={scheduleChanges}
              timeOffRequests={timeOffRequests}
              onNotifyBanner={showBanner}
            />
          )}

          {activeTab === 'notifications' && (
            <NotificationsView
              profile={profile}
              notifications={notifications}
              pushPermission={pushPermission}
              onRequestPushPermission={handleRequestPush}
              onNotifyBanner={showBanner}
            />
          )}

          {activeTab === 'team' && (
            <TeamHoursView
              profile={profile}
              staffDirectory={staffDirectory}
              shifts={shifts}
              onNotifyBanner={showBanner}
            />
          )}
        </main>

        <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 lg:px-8 py-4">
          <div className="max-w-7xl mx-auto">
            <PlatformLinksBar />
          </div>
        </footer>
      </div>

      {/* Profile Preferences Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 dark:bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-md w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t('web_account_preferences')}
              </h2>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                aria-label={t('close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('display_name_label')}
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('department_label')}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={editDept}
                    onChange={(e) => setEditDept(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('web_weekly_target_h')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={80}
                    value={editTarget}
                    onChange={(e) => setEditTarget(Number(e.target.value) || 40)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  />
                </div>
              </div>

              <ThemeSelector variant="full" />

              <LanguageSelector variant="full" />

              <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editPushEnabled}
                  onChange={(e) => setEditPushEnabled(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600 dark:bg-slate-950 text-blue-700"
                />
                <span>{t('web_receive_push_label')}</span>
              </label>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
                >
                  {savingProfile ? t('web_saving') : t('save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
    );
  };

  return (
    <>
      {renderMainContent()}
      {splashOverlay}
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <ErrorBoundary>
          <WorkspaceApp />
        </ErrorBoundary>
      </LanguageProvider>
    </ThemeProvider>
  );
}
