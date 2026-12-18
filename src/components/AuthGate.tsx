import React, { useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  CheckCircle2,
  Clock,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { useLanguage } from '../i18n/LanguageContext';
import { useTheme } from '../theme/ThemeContext';
import { LanguageSelector } from './LanguageSelector';
import { ThemeSelector } from './ThemeSelector';
import { PlatformLinksBar } from './PlatformLinksBar';
import { useSeasonalActive } from '../utils/seasonal';
import { HollySprigIcon, SantaHatIcon, SnowfallOverlay } from './ChristmasDecor';

interface AuthGateProps {
  currentUser: User | null;
  onVerificationConfirmed: () => Promise<void>;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  currentUser,
  onVerificationConfirmed,
}) => {
  const { t } = useLanguage();
  const { resolvedTheme } = useTheme();
  const seasonalActive = useSeasonalActive();
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [providerDisabledHelp, setProviderDisabledHelp] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/operation-not-allowed') {
      setProviderDisabledHelp(true);
      return t('auth_fb_operation_not_allowed');
    }
    if (code === 'auth/email-already-in-use') {
      return t('auth_fb_email_in_use');
    }
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      return t('auth_fb_invalid_credential');
    }
    if (code === 'auth/weak-password') {
      return t('auth_fb_weak_password');
    }
    if (code === 'auth/invalid-email') {
      return t('auth_fb_invalid_email');
    }
    if (code === 'auth/too-many-requests') {
      return t('auth_fb_too_many_requests');
    }
    if (code === 'auth/popup-closed-by-user') {
      return t('web_auth_popup_closed');
    }
    return err instanceof Error ? err.message : t('err_unable_sign_in');
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setProviderDisabledHelp(false);
    setBusy(true);

    try {
      if (mode === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (displayName.trim()) {
          await updateProfile(cred.user, { displayName: displayName.trim() });
        }
        await sendEmailVerification(cred.user);
        setResendCooldown(30);
        setInfoMsg(t('info_verification_sent', [cred.user.email || email.trim()]));
      } else {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        if (!cred.user.emailVerified) {
          setInfoMsg(t('info_verify_before_workspace', [cred.user.email || email.trim()]));
        }
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!email.trim()) {
      setErrorMsg(t('auth_fb_invalid_email'));
      return;
    }
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setInfoMsg(t('info_reset_link_sent', [email.trim()]));
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!currentUser || resendCooldown > 0) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await sendEmailVerification(currentUser);
      setResendCooldown(30);
      setInfoMsg(t('info_fresh_verification_sent', [currentUser.email || '']));
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCheckVerification = async () => {
    if (!currentUser) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await onVerificationConfirmed();
      if (!auth.currentUser?.emailVerified) {
        setErrorMsg(t('err_email_not_verified_yet'));
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  // State: Signed in with Email/Password, awaiting email verification
  if (currentUser && !currentUser.emailVerified) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 transition-colors duration-150">
        {seasonalActive && <SnowfallOverlay surface={resolvedTheme} density="subtle" />}
        <div className="relative z-10 max-w-md w-full mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-amber-700 dark:text-amber-400">
              <Clock className="w-4 h-4 shrink-0" />
              <span>{t('email_verification_required')}</span>
            </div>
            <div className="flex items-center gap-2">
              <ThemeSelector />
              <LanguageSelector />
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
              {t('web_auth_verify_heading')}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {t('web_auth_verify_body', { email: currentUser.email || '' })}
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-400">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-400">
              {infoMsg}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              disabled={busy}
              onClick={handleCheckVerification}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {busy ? t('web_auth_checking_verify') : t('web_auth_verified_continue')}
            </button>

            <button
              type="button"
              disabled={busy || resendCooldown > 0}
              onClick={handleResendVerification}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              {resendCooldown > 0
                ? t('web_auth_resend_cooldown', { seconds: resendCooldown })
                : t('verify_email_resend_button')}
            </button>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="truncate">
              {t('web_auth_signed_in_as', { email: currentUser.email || '' })}
            </span>
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              {t('sign_out')}
            </button>
          </div>
        </div>

        <div className="max-w-md w-full mx-auto mt-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-4">
          <PlatformLinksBar compact />
        </div>
      </div>
    );
  }

  // State: Unauthenticated Sign-In / Registration
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 transition-colors duration-150">
      {seasonalActive && <SnowfallOverlay surface={resolvedTheme} density="subtle" />}
      <div className="relative z-10 max-w-4xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {/* Left Operational Context Column */}
        <div className="lg:col-span-5 bg-slate-900 dark:bg-slate-950 dark:border-b lg:dark:border-b-0 lg:dark:border-r dark:border-slate-800 text-slate-100 p-8 flex flex-col justify-between space-y-8">
          <div className="space-y-4">
            <div className="relative inline-block text-lg font-bold tracking-tight text-white">
              {seasonalActive && (
                <SantaHatIcon className="pointer-events-none absolute -top-3 -left-2.5 w-6 h-5 -rotate-12" />
              )}
              <span>{t('app_name')}</span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-white leading-snug">
              {t('tagline')}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {t('web_auth_subtitle_hero')}
            </p>
            {seasonalActive && (
              <div className="inline-flex items-center gap-2 pt-1 text-xs font-medium text-amber-200">
                <HollySprigIcon className="w-5 h-4 shrink-0" />
                <span>{t('web_seasonal_greeting')}</span>
              </div>
            )}
          </div>

          <div className="space-y-4 text-xs text-slate-300 border-t border-slate-800 pt-6">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <span>{t('web_auth_bullet_verify')}</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <span>{t('web_auth_bullet_push')}</span>
            </div>
          </div>
        </div>

        {/* Right Form Column */}
        <div className="lg:col-span-7 p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {t('auth_mode_sign_in')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {t('auth_mode_sign_up')}
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <ThemeSelector />
              <LanguageSelector />
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-400 space-y-2">
              <p>{errorMsg}</p>
              {providerDisabledHelp && (
                <div className="pt-1 border-t border-red-200 dark:border-red-900 text-slate-700 dark:text-slate-300 space-y-1">
                  <p className="font-medium">{t('web_auth_provider_help_title')}</p>
                  <ol className="list-decimal list-inside space-y-0.5">
                    <li>{t('web_auth_provider_help_1', { project: 'silken-eye-377716' })}</li>
                    <li>{t('web_auth_provider_help_2')}</li>
                    <li>{t('web_auth_provider_help_3')}</li>
                  </ol>
                </div>
              )}
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-400">
              {infoMsg}
            </div>
          )}

          <form onSubmit={handleEmailSubmit} className="space-y-4">
            {mode === 'register' && (
              <div className="space-y-1.5">
                <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('full_name_label')}
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Jordan Rivera"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('web_auth_work_email')}
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('password_label')}
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={handlePasswordReset}
                    className="text-xs text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    {t('forgot_password')}
                  </button>
                )}
              </div>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('min_6_chars')}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full px-4 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {busy
                ? t('web_auth_processing')
                : mode === 'register'
                ? t('web_auth_create_and_verify')
                : t('web_auth_sign_in_email_btn')}
            </button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-slate-800" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-2 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400">
                {t('web_auth_or_google')}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleSignIn}
            className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            {t('web_auth_google_btn')}
          </button>
        </div>
      </div>

      <div className="max-w-4xl w-full mx-auto mt-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-6 py-4">
        <PlatformLinksBar />
      </div>
    </div>
  );
};
