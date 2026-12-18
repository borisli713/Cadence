import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StaffFairnessMetric } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { useTheme } from '../theme/ThemeContext';

interface StaffHoursBalanceChartProps {
  metrics: StaffFairnessMetric[];
}

interface ChartRow {
  uid: string;
  shortName: string;
  displayName: string;
  department: string;
  workedHours: number;
  scheduledHours: number;
  effectiveTotalHours: number;
  weeklyHoursTarget: number;
  deltaHours: number;
  utilizationPct: number;
}

function formatShortName(fullName: string, fallback: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return parts[0] || fallback;
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

export const StaffHoursBalanceChart: React.FC<StaffHoursBalanceChartProps> = ({
  metrics,
}) => {
  const { t } = useLanguage();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const staffFallback = t('role_staff');

  const chartColors = {
    grid: isDark ? '#1e293b' : '#e2e8f0',
    xAxisTick: isDark ? '#cbd5e1' : '#475569',
    yAxisTick: isDark ? '#94a3b8' : '#64748b',
    cursor: isDark ? '#1e293b' : '#f8fafc',
    worked: isDark ? '#e2e8f0' : '#0f172a',
    scheduled: isDark ? '#3b82f6' : '#1d4ed8',
    target: isDark ? '#334155' : '#cbd5e1',
  };

  const chartData: ChartRow[] = useMemo(() => {
    return [...metrics]
      .sort(
        (a, b) =>
          a.utilizationRatio - b.utilizationRatio ||
          a.effectiveTotalHours - b.effectiveTotalHours
      )
      .map((m) => ({
        uid: m.uid,
        shortName: formatShortName(m.displayName, staffFallback),
        displayName: m.displayName,
        department: m.department,
        workedHours: Number(m.workedHours.toFixed(1)),
        scheduledHours: Number(m.scheduledHours.toFixed(1)),
        effectiveTotalHours: Number(m.effectiveTotalHours.toFixed(1)),
        weeklyHoursTarget: Number(m.weeklyHoursTarget.toFixed(1)),
        deltaHours: Number((m.weeklyHoursTarget - m.effectiveTotalHours).toFixed(1)),
        utilizationPct: Math.round(m.utilizationRatio * 100),
      }));
  }, [metrics, staffFallback]);

  const mostUnderTarget = useMemo(() => {
    const under = chartData.filter((d) => d.deltaHours > 0.5);
    return under[0] || chartData[0] || null;
  }, [chartData]);

  const highestUtilization = useMemo(() => {
    if (chartData.length === 0) return null;
    return chartData[chartData.length - 1];
  }, [chartData]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t('web_chart_title')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t('web_chart_subtitle')}
          </p>
        </div>

        {/* Unboxed Inline Legend */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400 shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-900 dark:bg-slate-200 inline-block" />
            {t('web_chart_worked_hours')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-blue-700 dark:bg-blue-500 inline-block" />
            {t('web_chart_scheduled_hours')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-300 dark:bg-slate-700 inline-block" />
            {t('web_chart_weekly_target')}
          </span>
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
          {t('web_chart_empty')}
        </div>
      ) : (
        <>
          {/* Concise Two-Column Balance Callout (hairline divided, no nested cards) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-3 border-y border-slate-100 dark:border-slate-800 text-xs">
            {mostUnderTarget && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">{t('web_chart_needs_more')}</span>
                <span className="font-medium text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                  {mostUnderTarget.displayName}{' '}
                  <span className="text-blue-700 dark:text-blue-400">
                    ({mostUnderTarget.deltaHours > 0
                      ? t('web_chart_to_target', { hours: mostUnderTarget.deltaHours.toFixed(1) })
                      : t('web_chart_pct_target', { pct: mostUnderTarget.utilizationPct })})
                  </span>
                </span>
              </div>
            )}
            {highestUtilization && (
              <div className="flex items-center justify-between gap-3 sm:border-l sm:border-slate-100 dark:sm:border-slate-800 sm:pl-4">
                <span className="text-slate-500 dark:text-slate-400">
                  {highestUtilization.deltaHours < 0
                    ? t('web_chart_over_target')
                    : t('web_chart_highest_load')}
                </span>
                <span className="font-medium text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                  {highestUtilization.displayName}{' '}
                  <span
                    className={
                      highestUtilization.deltaHours < 0
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-slate-600 dark:text-slate-400'
                    }
                  >
                    ({highestUtilization.effectiveTotalHours.toFixed(1)}h /{' '}
                    {highestUtilization.weeklyHoursTarget.toFixed(0)}h ·{' '}
                    {highestUtilization.utilizationPct}%)
                  </span>
                </span>
              </div>
            )}
          </div>

          <div className="w-full h-[290px]">
            <ResponsiveContainer width="100%" height={290}>
              <BarChart
                data={chartData}
                margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                barGap={4}
              >
                <CartesianGrid vertical={false} stroke={chartColors.grid} strokeDasharray="3 3" />
                <XAxis
                  dataKey="shortName"
                  tick={{ fill: chartColors.xAxisTick, fontSize: 12 }}
                  axisLine={{ stroke: chartColors.grid }}
                  tickLine={false}
                />
                <YAxis
                  unit="h"
                  tick={{ fill: chartColors.yAxisTick, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: chartColors.cursor }}
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const row = payload[0].payload as ChartRow;
                    return (
                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 shadow-sm text-xs space-y-1.5">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {row.displayName}{' '}
                          <span className="font-normal text-slate-500 dark:text-slate-400">
                            · {row.department}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 font-mono tabular-nums text-[11px]">
                          <span className="text-slate-500 dark:text-slate-400">{t('web_chart_tooltip_worked')}</span>
                          <span className="text-right text-slate-900 dark:text-slate-100 font-medium">
                            {row.workedHours.toFixed(1)}h
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">{t('web_chart_tooltip_scheduled')}</span>
                          <span className="text-right text-blue-700 dark:text-blue-400 font-medium">
                            {row.scheduledHours.toFixed(1)}h
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">{t('web_chart_tooltip_total_target')}</span>
                          <span className="text-right text-slate-900 dark:text-slate-100 font-semibold">
                            {row.effectiveTotalHours.toFixed(1)}h / {row.weeklyHoursTarget.toFixed(1)}h
                          </span>
                        </div>
                        <div
                          className={`pt-1 border-t border-slate-100 dark:border-slate-800 font-medium ${
                            row.deltaHours < 0
                              ? 'text-amber-700 dark:text-amber-400'
                              : row.deltaHours > 0
                              ? 'text-blue-700 dark:text-blue-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {row.deltaHours < 0
                            ? t('web_chart_tooltip_over', {
                                hours: Math.abs(row.deltaHours).toFixed(1),
                              })
                            : row.deltaHours > 0
                            ? t('web_chart_tooltip_needs', { hours: row.deltaHours.toFixed(1) })
                            : t('web_chart_tooltip_on_target')}
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="workedHours"
                  name={t('web_chart_worked_hours')}
                  stackId="actual"
                  fill={chartColors.worked}
                  radius={[0, 0, 0, 0]}
                  maxBarSize={30}
                />
                <Bar
                  dataKey="scheduledHours"
                  name={t('web_chart_scheduled_hours')}
                  stackId="actual"
                  fill={chartColors.scheduled}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={30}
                />
                <Bar
                  dataKey="weeklyHoursTarget"
                  name={t('web_chart_weekly_target')}
                  fill={chartColors.target}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={30}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
};
