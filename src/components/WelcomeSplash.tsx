import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { useSeasonalActive } from '../utils/seasonal';
import { HollySprigIcon, SantaHatIcon, SnowfallOverlay } from './ChristmasDecor';

interface WelcomeSplashProps {
  appReady: boolean;
  onAnimationEnd: () => void;
  onExitStart?: () => void;
}

const ANIMATION_DURATION_MS = 2500;
const REDUCED_DURATION_MS = 400;
const HOLD_AT_COMPLETE_MS = 280;
const EXIT_TRANSITION_MS = 460;

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export const WelcomeSplash: React.FC<WelcomeSplashProps> = ({
  appReady,
  onAnimationEnd,
  onExitStart,
}) => {
  const { t } = useLanguage();
  const seasonalActive = useSeasonalActive();
  const [progress, setProgress] = useState(0);
  const [sequenceComplete, setSequenceComplete] = useState(false);
  const [exiting, setExiting] = useState(false);

  const onAnimationEndRef = useRef(onAnimationEnd);
  const onExitStartRef = useRef(onExitStart);
  onAnimationEndRef.current = onAnimationEnd;
  onExitStartRef.current = onExitStart;

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const totalMs = prefersReduced ? REDUCED_DURATION_MS : ANIMATION_DURATION_MS;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / totalMs);
      const eased = easeOutCubic(ratio);
      setProgress(Math.round(eased * 100));

      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setProgress(100);
        setSequenceComplete(true);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    if (!sequenceComplete || !appReady || exiting) return;

    const holdTimer = window.setTimeout(() => {
      setExiting(true);
      onExitStartRef.current?.();
    }, HOLD_AT_COMPLETE_MS);

    return () => window.clearTimeout(holdTimer);
  }, [sequenceComplete, appReady, exiting]);

  useEffect(() => {
    if (!exiting) return;
    const doneTimer = window.setTimeout(() => {
      onAnimationEndRef.current();
    }, EXIT_TRANSITION_MS);
    return () => window.clearTimeout(doneTimer);
  }, [exiting]);

  const bars = [
    { height: 22, delay: '120ms', tone: 'bg-blue-400' },
    { height: 34, delay: '220ms', tone: 'bg-blue-500' },
    { height: 42, delay: '320ms', tone: 'bg-white' },
    { height: 28, delay: '420ms', tone: 'bg-blue-400' },
    { height: 18, delay: '520ms', tone: 'bg-emerald-400' },
  ];

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={t('web_welcome_greeting')}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-slate-950 text-slate-50 select-none transition-all duration-[460ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
        exiting ? 'opacity-0 scale-[1.02] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Subtle architectural calendar-grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148,163,184,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.08) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          maskImage:
            'radial-gradient(circle at center, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.3) 58%, transparent 85%)',
          WebkitMaskImage:
            'radial-gradient(circle at center, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.3) 58%, transparent 85%)',
        }}
      />

      {/* Subtle snowfall during active seasonal window */}
      {seasonalActive && <SnowfallOverlay surface="dark" density="normal" />}

      {/* Soft ambient focal light */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute h-[420px] w-[420px] rounded-full blur-3xl ${
          seasonalActive ? 'bg-red-600/10' : 'bg-blue-600/12'
        }`}
      />
      {seasonalActive && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 right-[18%] h-[300px] w-[300px] rounded-full bg-emerald-600/10 blur-3xl"
        />
      )}

      <div className="relative z-10 flex w-full max-w-md flex-col items-center px-6 text-center">
        {/* Precision Cadence Emblem: circular track + 5 non-overlapping shift bars */}
        <div className="relative mb-8 flex h-24 w-24 items-center justify-center">
          <svg
            aria-hidden="true"
            viewBox="0 0 96 96"
            className="absolute inset-0 h-full w-full -rotate-90"
          >
            <circle
              cx="48"
              cy="48"
              r="38"
              fill="none"
              stroke="rgba(148, 163, 184, 0.14)"
              strokeWidth="1.5"
            />
            <circle
              cx="48"
              cy="48"
              r="38"
              fill="none"
              stroke="#3B82F6"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="240"
              strokeDashoffset="240"
              style={{
                animation: 'cadence-ring-draw 1150ms cubic-bezier(0.16, 1, 0.3, 1) 80ms forwards',
              }}
            />
          </svg>

          <div
            aria-hidden="true"
            className="flex h-12 items-end justify-center gap-1.5"
          >
            {bars.map((bar, idx) => (
              <span
                key={idx}
                className={`w-1.5 rounded-full origin-bottom opacity-0 ${bar.tone}`}
                style={{
                  height: `${bar.height}px`,
                  animation: `cadence-slot-in 680ms cubic-bezier(0.16, 1, 0.3, 1) ${bar.delay} forwards`,
                }}
              />
            ))}
          </div>
        </div>

        {/* Welcoming Greeting */}
        <p
          className={`mb-2 inline-flex items-center gap-2 text-sm font-medium tracking-wide opacity-0 ${
            seasonalActive ? 'text-amber-200' : 'text-blue-300'
          }`}
          style={{
            animation: 'cadence-fade-up 600ms cubic-bezier(0.16, 1, 0.3, 1) 420ms forwards',
          }}
        >
          {seasonalActive && <HollySprigIcon className="w-5 h-4 shrink-0" />}
          <span>{seasonalActive ? t('web_seasonal_greeting') : t('web_welcome_greeting')}</span>
        </p>

        {/* Masked Brand Wordmark Reveal */}
        <div className="relative py-1">
          {seasonalActive && (
            <SantaHatIcon className="pointer-events-none absolute -top-3.5 -left-3 w-8 h-6 -rotate-12 z-10 opacity-0 [animation:cadence-fade-up_600ms_cubic-bezier(0.16,1,0.3,1)_720ms_forwards]" />
          )}
          <div className="overflow-hidden">
            <h1
              className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white opacity-0"
              style={{
                animation: 'cadence-mask-rise 780ms cubic-bezier(0.16, 1, 0.3, 1) 520ms forwards',
              }}
            >
              {t('app_name')}
            </h1>
          </div>
        </div>

        {/* Hairline Divider */}
        <div
          aria-hidden="true"
          className="my-4 h-px w-20 bg-gradient-to-r from-transparent via-slate-500/70 to-transparent opacity-0"
          style={{
            animation: 'cadence-rule-expand 700ms cubic-bezier(0.16, 1, 0.3, 1) 820ms forwards',
          }}
        />

        {/* Localized Tagline */}
        <p
          className="max-w-xs text-sm text-slate-300 opacity-0"
          style={{
            animation: 'cadence-fade-up 650ms cubic-bezier(0.16, 1, 0.3, 1) 920ms forwards',
          }}
        >
          {t('tagline')}
        </p>

        {/* Progress Bar & Tabular Status */}
        <div
          className="mt-10 w-full max-w-xs space-y-2.5 opacity-0"
          style={{
            animation: 'cadence-fade-up 600ms cubic-bezier(0.16, 1, 0.3, 1) 1050ms forwards',
          }}
        >
          <div className="h-1 w-full overflow-hidden rounded-full bg-slate-800/90">
            <div
              className={`h-full w-full origin-left rounded-full transition-colors duration-300 ${
                sequenceComplete && appReady ? 'bg-emerald-400' : 'bg-blue-500'
              }`}
              style={{
                transform: `scaleX(${progress / 100})`,
              }}
            />
          </div>

          <div className="flex items-center justify-between gap-4 text-xs text-slate-400">
            <span className="truncate">
              {sequenceComplete && appReady
                ? t('web_welcome_ready')
                : t('web_welcome_preparing')}
            </span>
            <span className="font-mono tabular-nums text-slate-300 shrink-0">
              {progress}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
