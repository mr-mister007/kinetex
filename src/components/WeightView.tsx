import React, { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { FitnessState, WeightEntry, WeightUnit } from '../types/fitness';
import {
  calculateBMI,
  computeWeightAnalytics,
  formatWeight,
  formatWeightNumber,
  getLocalDateString,
  lbsToKg,
  offsetDateString,
  validateWeightInput,
} from '../utils/fitnessMath';

interface WeightViewProps {
  state: FitnessState;
  onLogWeight: (entry: Omit<WeightEntry, 'id'>) => void;
  onDeleteWeight: (id: string) => void;
  onChangeUnit: (unit: WeightUnit) => void;
}

type RangeFilter = '7d' | '30d' | '90d' | 'all';

export const WeightView: React.FC<WeightViewProps> = ({
  state,
  onLogWeight,
  onDeleteWeight,
  onChangeUnit,
}) => {
  const { profile, weights } = state;
  const today = getLocalDateString();

  const [range, setRange] = useState<RangeFilter>('30d');
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);

  // Weigh-in form state
  const [date, setDate] = useState(today);
  const [weightInput, setWeightInput] = useState('');
  const [bodyFatInput, setBodyFatInput] = useState('');
  const [waistInput, setWaistInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const analytics = computeWeightAnalytics(weights, profile.startWeightKg, profile.goalWeightKg);
  const bmi = calculateBMI(analytics.currentKg, profile.heightCm);

  const sortedWeights = useMemo(
    () => [...weights].sort((a, b) => a.date.localeCompare(b.date)),
    [weights]
  );

  const chartEntries = useMemo(() => {
    if (range === 'all') return sortedWeights;
    const daysBack = range === '7d' ? 7 : range === '30d' ? 30 : 90;
    const cutoff = offsetDateString(today, -daysBack);
    const filtered = sortedWeights.filter((w) => w.date >= cutoff);
    return filtered.length >= 2 ? filtered : sortedWeights;
  }, [sortedWeights, range, today]);

  const activePoint =
    chartEntries.find((e) => e.id === selectedPointId) ??
    chartEntries[chartEntries.length - 1] ??
    null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateWeightInput({
      date,
      weight: weightInput,
      unit: profile.unit,
      bodyFatPct: bodyFatInput,
    });
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    const rawVal = Number(weightInput);
    const weightKg = profile.unit === 'lbs' ? lbsToKg(rawVal) : Math.round(rawVal * 10) / 10;

    onLogWeight({
      date,
      weightKg,
      bodyFatPct: bodyFatInput.trim() ? Number(bodyFatInput) : undefined,
      waistCm: waistInput.trim() ? Number(waistInput) : undefined,
      note: noteInput.trim() || undefined,
    });

    setSavedNotice(`Saved ${formatWeight(weightKg, profile.unit)} for ${date}.`);
    setWeightInput('');
    setBodyFatInput('');
    setWaistInput('');
    setNoteInput('');
    window.setTimeout(() => setSavedNotice(null), 3000);
  };

  // Build SVG coordinates for Weight Trend Chart
  const svgW = 680;
  const svgH = 250;
  const padL = 48;
  const padR = 20;
  const padT = 20;
  const padB = 34;

  const chartGeometry = useMemo(() => {
    if (chartEntries.length === 0) return null;
    const vals = chartEntries.map((e) => formatWeightNumber(e.weightKg, profile.unit));
    const goalVal = formatWeightNumber(profile.goalWeightKg, profile.unit);
    const minVal = Math.min(...vals, goalVal) - 1;
    const maxVal = Math.max(...vals, goalVal) + 1;
    const span = Math.max(2, maxVal - minVal);

    const innerW = svgW - padL - padR;
    const innerH = svgH - padT - padB;

    const points = chartEntries.map((entry, idx) => {
      const val = formatWeightNumber(entry.weightKg, profile.unit);
      const x =
        chartEntries.length === 1
          ? padL + innerW / 2
          : padL + (idx / (chartEntries.length - 1)) * innerW;
      const y = padT + ((maxVal - val) / span) * innerH;
      return { entry, val, x, y };
    });

    const linePath = points
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');

    const areaPath =
      points.length > 1
        ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padT + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
        : '';

    const goalY = padT + ((maxVal - goalVal) / span) * innerH;
    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      y: padT + t * innerH,
      label: (maxVal - t * span).toFixed(1),
    }));

    return { points, linePath, areaPath, goalY, goalVal, yTicks };
  }, [chartEntries, profile.goalWeightKg, profile.unit]);

  const descendingWeights = useMemo(() => [...sortedWeights].reverse(), [sortedWeights]);

  return (
    <div className="space-y-8">
      {/* Header + Unit Switch */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-500 dark:text-[#9BA1A6]">Body Weight &amp; Composition</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#12151A] dark:text-[#F3F5F7]">
            Weight Tracker
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {savedNotice && (
            <span role="status" aria-live="polite" className="text-xs font-medium text-volt-800 dark:text-volt-400">
              {savedNotice}
            </span>
          )}
          <div
            role="group"
            aria-label="Weight display unit"
            className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-carbon-850 border border-transparent dark:border-carbon-700 p-1"
          >
            {(['kg', 'lbs'] as WeightUnit[]).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => onChangeUnit(u)}
                aria-pressed={profile.unit === u}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors min-h-[34px] ${
                  profile.unit === u
                    ? 'bg-white dark:bg-carbon-800 text-[#12151A] dark:text-[#F3F5F7] shadow-xs'
                    : 'text-slate-600 dark:text-[#9BA1A6] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4-Column Weight KPI Strip */}
      <section aria-label="Weight progress summary" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-5">
          <p className="text-xs text-slate-500 dark:text-[#9BA1A6]">Current Weight</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
            {weights.length > 0 ? formatWeight(analytics.currentKg, profile.unit) : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9BA1A6] tabular-nums">
            {weights.length > 0
              ? `Start ${formatWeight(analytics.startKg, profile.unit)}`
              : 'No weigh-in logged yet'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-5">
          <p className="text-xs text-slate-500 dark:text-[#9BA1A6]">Total Change</p>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
              weights.length === 0
                ? 'text-[#12151A] dark:text-[#F3F5F7]'
                : analytics.totalChangeKg <= 0
                  ? 'text-volt-800 dark:text-volt-400'
                  : 'text-amber-700 dark:text-gold-400'
            }`}
          >
            {weights.length > 0
              ? `${analytics.totalChangeKg > 0 ? '+' : ''}${formatWeight(analytics.totalChangeKg, profile.unit)}`
              : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9BA1A6] tabular-nums">
            {weights.length > 0 ? `${analytics.progressPct}% of target loss` : 'Awaiting baseline'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-5">
          <p className="text-xs text-slate-500 dark:text-[#9BA1A6]">Remaining to Goal</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
            {weights.length === 0
              ? '—'
              : analytics.remainingToGoalKg <= 0
                ? 'Goal reached'
                : formatWeight(analytics.remainingToGoalKg, profile.unit)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9BA1A6] tabular-nums">
            Target {formatWeight(profile.goalWeightKg, profile.unit)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-5">
          <p className="text-xs text-slate-500 dark:text-[#9BA1A6]">BMI &amp; Weekly Pace</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
            {weights.length > 0 ? (
              <>
                {bmi.bmi}{' '}
                <span className="font-sans text-sm font-medium text-slate-600 dark:text-zinc-300">{bmi.category}</span>
              </>
            ) : (
              '—'
            )}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9BA1A6] tabular-nums">
            {weights.length < 2
              ? 'Log 2+ weigh-ins for pace'
              : analytics.estimatedWeeksToGoal !== null && analytics.estimatedWeeksToGoal > 0
                ? `Est. ${analytics.estimatedWeeksToGoal} wks at ${analytics.weeklyPaceKg.toFixed(1)} kg/wk`
                : `Pace ${analytics.weeklyPaceKg.toFixed(2)} kg/wk`}
          </p>
        </div>
      </section>

      {/* Chart + Log Weigh-in Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Weight Trend Chart */}
        <section
          aria-label="Weight trend chart"
          className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#12151A] dark:text-[#F3F5F7]">Weight Trend</h2>
              {activePoint && (
                <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9BA1A6] font-mono tabular-nums">
                  {activePoint.date} · {formatWeight(activePoint.weightKg, profile.unit)}
                  {activePoint.bodyFatPct !== undefined ? ` · ${activePoint.bodyFatPct}% BF` : ''}
                  {activePoint.note ? ` · ${activePoint.note}` : ''}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-carbon-900 p-1">
              {(['7d', '30d', '90d', 'all'] as RangeFilter[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium uppercase transition-colors ${
                    range === r
                      ? 'bg-white dark:bg-carbon-800 text-[#12151A] dark:text-[#F3F5F7] shadow-xs'
                      : 'text-slate-600 dark:text-[#9BA1A6] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {!chartGeometry || chartEntries.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500 dark:text-[#9BA1A6]">
              Log your first weigh-in to plot your weight loss curve.
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-auto min-w-[320px]"
                role="img"
                aria-label={`Weight trend chart from ${chartEntries[0].date} to ${chartEntries[chartEntries.length - 1].date}`}
              >
                <defs>
                  <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#84CC16" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#84CC16" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Horizontal Gridlines */}
                {chartGeometry.yTicks.map((tick, idx) => (
                  <g key={idx}>
                    <line
                      x1={padL}
                      x2={svgW - padR}
                      y1={tick.y}
                      y2={tick.y}
                      className="stroke-slate-200 dark:stroke-carbon-700"
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={tick.y + 4}
                      textAnchor="end"
                      className="fill-slate-400 dark:fill-[#9BA1A6] font-mono text-[10px]"
                    >
                      {tick.label}
                    </text>
                  </g>
                ))}

                {/* Goal Reference Line */}
                <line
                  x1={padL}
                  x2={svgW - padR}
                  y1={chartGeometry.goalY}
                  y2={chartGeometry.goalY}
                  stroke="#2D9CDB"
                  strokeWidth="1.5"
                  strokeDasharray="5 5"
                />
                <text
                  x={svgW - padR - 4}
                  y={chartGeometry.goalY - 6}
                  textAnchor="end"
                  className="fill-steel-700 dark:fill-steel-400 font-mono text-[10px] font-medium"
                >
                  Goal {chartGeometry.goalVal.toFixed(1)} {profile.unit}
                </text>

                {/* Area & Line */}
                {chartGeometry.areaPath && (
                  <path d={chartGeometry.areaPath} fill="url(#weightAreaGrad)" />
                )}
                <path
                  d={chartGeometry.linePath}
                  fill="none"
                  className="stroke-volt-700 dark:stroke-volt-400"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Interactive Data Points */}
                {chartGeometry.points.map((pt, idx) => {
                  const isSelected = activePoint?.id === pt.entry.id;
                  const showXLabel =
                    idx === 0 ||
                    idx === chartGeometry.points.length - 1 ||
                    idx === Math.floor(chartGeometry.points.length / 2);
                  return (
                    <g key={pt.entry.id}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isSelected ? 6 : 4}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'fill-slate-900 dark:fill-white stroke-white dark:stroke-carbon-850 stroke-2'
                            : 'fill-volt-700 dark:fill-volt-400 stroke-white dark:stroke-carbon-850 stroke-2'
                        }`}
                        onClick={() => setSelectedPointId(pt.entry.id)}
                      />
                      {showXLabel && (
                        <text
                          x={pt.x}
                          y={svgH - 8}
                          textAnchor="middle"
                          className="fill-slate-400 dark:fill-[#9BA1A6] font-mono text-[10px]"
                        >
                          {pt.entry.date.slice(5)}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </section>

        {/* Log New Weight Entry Form */}
        <section
          aria-label="Log new weigh-in"
          className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-6"
        >
          <h2 className="text-lg font-semibold text-[#12151A] dark:text-[#F3F5F7]">Log Weigh-In</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9BA1A6]">
            Weigh in at the same time each morning for accurate trend lines.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div>
              <label htmlFor="weight-date-input" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Date *
              </label>
              <input
                id="weight-date-input"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-2.5 font-mono text-sm text-[#12151A] dark:text-[#F3F5F7] focus:border-volt-700 dark:focus:border-volt-400 focus:outline-none min-h-[44px]"
              />
              {errors.date && (
                <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.date}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="weight-value-input" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Weight ({profile.unit}) *
              </label>
              <input
                id="weight-value-input"
                type="number"
                step="0.1"
                inputMode="decimal"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                placeholder={profile.unit === 'kg' ? '79.2' : '174.6'}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-2.5 font-mono text-sm text-[#12151A] dark:text-[#F3F5F7] placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-volt-700 dark:focus:border-volt-400 focus:outline-none min-h-[44px]"
              />
              {errors.weight && (
                <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.weight}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="bodyfat-input" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Body fat %
                </label>
                <input
                  id="bodyfat-input"
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                  value={bodyFatInput}
                  onChange={(e) => setBodyFatInput(e.target.value)}
                  placeholder="20.8"
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-2.5 font-mono text-sm text-[#12151A] dark:text-[#F3F5F7] placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-volt-700 dark:focus:border-volt-400 focus:outline-none min-h-[44px]"
                />
                {errors.bodyFatPct && (
                  <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {errors.bodyFatPct}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="waist-input" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Waist (cm)
                </label>
                <input
                  id="waist-input"
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                  value={waistInput}
                  onChange={(e) => setWaistInput(e.target.value)}
                  placeholder="88.5"
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-2.5 font-mono text-sm text-[#12151A] dark:text-[#F3F5F7] placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-volt-700 dark:focus:border-volt-400 focus:outline-none min-h-[44px]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="weight-note-input" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Note (optional)
              </label>
              <input
                id="weight-note-input"
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Morning fasted"
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-2.5 text-sm text-[#12151A] dark:text-[#F3F5F7] placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-volt-700 dark:focus:border-volt-400 focus:outline-none min-h-[44px]"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-volt-800 hover:bg-volt-700 dark:bg-volt-400 dark:hover:bg-volt-300 py-3 text-sm font-semibold text-white dark:text-carbon-950 transition-colors min-h-[44px]"
            >
              Save Weight Entry
            </button>
          </form>
        </section>
      </div>

      {/* Weight History Table */}
      <section
        aria-label="Weight history log"
        className="rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-carbon-700">
          <h2 className="text-base font-semibold text-[#12151A] dark:text-[#F3F5F7]">Weigh-In History</h2>
          <span className="font-mono text-xs text-slate-500 dark:text-[#9BA1A6] tabular-nums">
            {descendingWeights.length} entries
          </span>
        </div>

        {descendingWeights.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500 dark:text-[#9BA1A6]">
            No weigh-ins saved yet. Use the Log Weigh-In form above to record your first entry.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-carbon-700 text-xs font-medium text-slate-500 dark:text-[#9BA1A6]">
                  <th className="py-3 pl-6 pr-3">Date</th>
                  <th className="py-3 px-3 text-right">Weight</th>
                  <th className="py-3 px-3 text-right">Change</th>
                  <th className="py-3 px-3 text-right">Body Fat</th>
                  <th className="py-3 px-3">Note</th>
                  <th className="py-3 pl-3 pr-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-carbon-700 text-sm">
                {descendingWeights.map((entry, idx) => {
                  const prev = descendingWeights[idx + 1];
                  const diffKg = prev
                    ? Math.round((entry.weightKg - prev.weightKg) * 10) / 10
                    : null;
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/70 dark:hover:bg-carbon-800/50 transition-colors">
                      <td className="py-3 pl-6 pr-3 font-mono text-slate-700 dark:text-zinc-300 tabular-nums whitespace-nowrap">
                        {entry.date}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums whitespace-nowrap">
                        {formatWeight(entry.weightKg, profile.unit)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {diffKg === null ? (
                          <span className="text-slate-400 dark:text-zinc-500">Baseline</span>
                        ) : diffKg === 0 ? (
                          <span className="text-slate-500 dark:text-[#9BA1A6]">0.0 {profile.unit}</span>
                        ) : (
                          <span
                            className={
                              diffKg < 0
                                ? 'text-volt-800 dark:text-volt-400'
                                : 'text-amber-700 dark:text-gold-400'
                            }
                          >
                            {diffKg > 0 ? '+' : ''}
                            {formatWeight(diffKg, profile.unit)}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-600 dark:text-zinc-300 tabular-nums whitespace-nowrap">
                        {entry.bodyFatPct !== undefined ? `${entry.bodyFatPct.toFixed(1)}%` : '—'}
                      </td>
                      <td className="py-3 px-3 text-slate-600 dark:text-zinc-300 max-w-[240px] truncate">
                        {entry.note ?? '—'}
                      </td>
                      <td className="py-3 pl-3 pr-6 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteWeight(entry.id)}
                          aria-label={`Delete weigh-in on ${entry.date}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 dark:text-zinc-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
