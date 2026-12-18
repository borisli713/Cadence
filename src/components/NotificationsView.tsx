import React, { useState } from 'react';
import { Bell, BellRing, Check, CheckCheck, Send } from 'lucide-react';
import { PushNotificationRecord, UserProfile } from '../types';
import {
  markAllNotificationsRead,
  markNotificationReadState,
  sendTestPushNotificationRecord,
} from '../services/firestoreService';
import {
  dispatchBrowserPushNotification,
  PushSupportState,
} from '../utils/notifications';
import { useLanguage } from '../i18n/LanguageContext';

interface NotificationsViewProps {
  profile: UserProfile;
  notifications: PushNotificationRecord[];
  pushPermission: PushSupportState;
  onRequestPushPermission: () => Promise<void>;
  onNotifyBanner: (msg: string) => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  profile,
  notifications,
  pushPermission,
  onRequestPushPermission,
  onNotifyBanner,
}) => {
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const myNotifications = notifications.filter((n) => n.recipientUid === profile.uid);
  const unreadIds = myNotifications.filter((n) => !n.isRead).map((n) => n.id);

  const handleMarkAllRead = async () => {
    if (unreadIds.length === 0) return;
    setBusy(true);
    try {
      await markAllNotificationsRead(unreadIds);
      onNotifyBanner(t('vm_banner_all_read'));
    } finally {
      setBusy(false);
    }
  };

  const handleSendTest = async () => {
    setBusy(true);
    try {
      await sendTestPushNotificationRecord(profile);
      await dispatchBrowserPushNotification(
        t('web_notif_test_title'),
        t('web_notif_test_body', { name: profile.displayName }),
        `test-${Date.now()}`
      );
      onNotifyBanner(t('vm_banner_test_alert_sent'));
    } finally {
      setBusy(false);
    }
  };

  const formatCategory = (cat: PushNotificationRecord['category']) => {
    if (cat === 'shift_approved') return t('notif_cat_shift_approved');
    if (cat === 'shift_denied') return t('notif_cat_shift_denied');
    if (cat === 'fairness_rebalanced') return t('notif_cat_fairness_rebalanced');
    if (cat === 'report_verified') return t('notif_cat_report_verified');
    if (cat === 'time_off_approved') return t('notif_cat_time_off_approved');
    if (cat === 'time_off_denied') return t('notif_cat_time_off_denied');
    return t('notif_cat_shift_assigned');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            {t('notifications_title')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('notifications_subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={handleSendTest}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            {t('btn_test_alert')}
          </button>
          <button
            type="button"
            disabled={busy || unreadIds.length === 0}
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            {t('btn_mark_all_read_count', [unreadIds.length])}
          </button>
        </div>
      </div>

      {/* Browser Push Permission Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shrink-0">
            <BellRing className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t('web_push_status_prefix')}{' '}
              <span
                className={
                  pushPermission === 'granted'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : pushPermission === 'denied'
                    ? 'text-red-700 dark:text-red-400'
                    : 'text-amber-700 dark:text-amber-400'
                }
              >
                {pushPermission === 'granted'
                  ? t('web_push_enabled')
                  : pushPermission === 'denied'
                  ? t('web_push_blocked')
                  : pushPermission === 'unsupported'
                  ? t('web_push_in_app')
                  : t('web_push_needed')}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('web_push_desc')}
            </p>
          </div>
        </div>

        {pushPermission !== 'granted' && pushPermission !== 'unsupported' && (
          <button
            type="button"
            onClick={onRequestPushPermission}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-lg hover:bg-blue-800 dark:hover:bg-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5" />
            {t('btn_enable_device_alerts')}
          </button>
        )}
      </div>

      {/* Notifications List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
        {myNotifications.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            {t('empty_notifications_title')}
          </div>
        ) : (
          myNotifications.map((item) => (
            <div
              key={item.id}
              className={`px-5 py-4 flex items-start justify-between gap-4 transition-colors ${
                item.isRead ? 'bg-white dark:bg-slate-900' : 'bg-blue-50/40 dark:bg-blue-950/25'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">{item.title}</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span
                    className={
                      item.category === 'shift_denied' || item.category === 'time_off_denied'
                        ? 'text-red-700 dark:text-red-400 font-medium'
                        : item.category === 'shift_approved' ||
                          item.category === 'report_verified' ||
                          item.category === 'time_off_approved'
                        ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                        : 'text-blue-700 dark:text-blue-400 font-medium'
                    }
                  >
                    {formatCategory(item.category)}
                  </span>
                  {!item.isRead && (
                    <>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-blue-700 dark:text-blue-400 font-semibold">{t('badge_unread')}</span>
                    </>
                  )}
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300">{item.message}</p>
              </div>

              <button
                type="button"
                onClick={() => markNotificationReadState(item.id, !item.isRead)}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                {item.isRead ? t('btn_mark_unread') : t('btn_mark_read')}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
