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
          <p className="text-sm text-slate-500">Body Weight &amp; Composition</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
            Weight Tracker
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {savedNotice && (
            <span role="status" aria-live="polite" className="text-xs font-medium text-emerald-700">
              {savedNotice}
            </span>
          )}
          <div
            role="group"
            aria-label="Weight display unit"
            className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1"
          >
            {(['kg', 'lbs'] as WeightUnit[]).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => onChangeUnit(u)}
                aria-pressed={profile.unit === u}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors min-h-[34px] ${
                  profile.unit === u
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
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
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Current Weight</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {weights.length > 0 ? formatWeight(analytics.currentKg, profile.unit) : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {weights.length > 0
              ? `Start ${formatWeight(analytics.startKg, profile.unit)}`
              : 'No weigh-in logged yet'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Total Change</p>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
              weights.length === 0
                ? 'text-slate-900'
                : analytics.totalChangeKg <= 0
                  ? 'text-emerald-700'
                  : 'text-amber-700'
            }`}
          >
            {weights.length > 0
              ? `${analytics.totalChangeKg > 0 ? '+' : ''}${formatWeight(analytics.totalChangeKg, profile.unit)}`
              : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {weights.length > 0 ? `${analytics.progressPct}% of target loss` : 'Awaiting baseline'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Remaining to Goal</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {weights.length === 0
              ? '—'
              : analytics.remainingToGoalKg <= 0
                ? 'Goal reached'
                : formatWeight(analytics.remainingToGoalKg, profile.unit)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Target {formatWeight(profile.goalWeightKg, profile.unit)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">BMI &amp; Weekly Pace</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {weights.length > 0 ? (
              <>
                {bmi.bmi}{' '}
                <span className="font-sans text-sm font-medium text-slate-600">{bmi.category}</span>
              </>
            ) : (
              '—'
            )}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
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
          className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Weight Trend</h2>
              {activePoint && (
                <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {activePoint.date} · {formatWeight(activePoint.weightKg, profile.unit)}
                  {activePoint.bodyFatPct !== undefined ? ` · ${activePoint.bodyFatPct}% BF` : ''}
                  {activePoint.note ? ` · ${activePoint.note}` : ''}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(['7d', '30d', '90d', 'all'] as RangeFilter[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium uppercase transition-colors ${
                    range === r
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {!chartGeometry || chartEntries.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500">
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
                    <stop offset="0%" stopColor="#EA580C" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#EA580C" stopOpacity="0.0" />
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
                      stroke="#E2E8F0"
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={tick.y + 4}
                      textAnchor="end"
                      className="fill-slate-400 font-mono text-[10px]"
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
                  stroke="#16A34A"
                  strokeWidth="1.5"
                  strokeDasharray="5 5"
                />
                <text
                  x={svgW - padR - 4}
                  y={chartGeometry.goalY - 6}
                  textAnchor="end"
                  className="fill-emerald-700 font-mono text-[10px] font-medium"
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
                  stroke="#EA580C"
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
                            ? 'fill-slate-900 stroke-white stroke-2'
                            : 'fill-orange-600 stroke-white stroke-2'
                        }`}
                        onClick={() => setSelectedPointId(pt.entry.id)}
                      />
                      {showXLabel && (
                        <text
                          x={pt.x}
                          y={svgH - 8}
                          textAnchor="middle"
                          className="fill-slate-400 font-mono text-[10px]"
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
          className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-6"
        >
          <h2 className="text-lg font-semibold text-slate-900">Log Weigh-In</h2>
          <p className="mt-1 text-xs text-slate-500">
            Weigh in at the same time each morning for accurate trend lines.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div>
              <label htmlFor="weight-date-input" className="block text-xs font-medium text-slate-700">
                Date *
              </label>
              <input
                id="weight-date-input"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none min-h-[44px]"
              />
              {errors.date && (
                <p role="alert" className="mt-1 text-xs text-red-600">
                  {errors.date}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="weight-value-input" className="block text-xs font-medium text-slate-700">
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
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none min-h-[44px]"
              />
              {errors.weight && (
                <p role="alert" className="mt-1 text-xs text-red-600">
                  {errors.weight}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="bodyfat-input" className="block text-xs font-medium text-slate-700">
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
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none min-h-[44px]"
                />
                {errors.bodyFatPct && (
                  <p role="alert" className="mt-1 text-xs text-red-600">
                    {errors.bodyFatPct}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="waist-input" className="block text-xs font-medium text-slate-700">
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
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none min-h-[44px]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="weight-note-input" className="block text-xs font-medium text-slate-700">
                Note (optional)
              </label>
              <input
                id="weight-note-input"
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Morning fasted"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none min-h-[44px]"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-orange-600 py-3 text-sm font-medium text-white hover:bg-orange-700 transition-colors min-h-[44px]"
            >
              Save Weight Entry
            </button>
          </form>
        </section>
      </div>

      {/* Weight History Table */}
      <section
        aria-label="Weight history log"
        className="rounded-2xl border border-slate-200 bg-white overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">Weigh-In History</h2>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {descendingWeights.length} entries
          </span>
        </div>

        {descendingWeights.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            No weigh-ins saved yet. Use the Log Weigh-In form above to record your first entry.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                  <th className="py-3 pl-6 pr-3">Date</th>
                  <th className="py-3 px-3 text-right">Weight</th>
                  <th className="py-3 px-3 text-right">Change</th>
                  <th className="py-3 px-3 text-right">Body Fat</th>
                  <th className="py-3 px-3">Note</th>
                  <th className="py-3 pl-3 pr-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {descendingWeights.map((entry, idx) => {
                  const prev = descendingWeights[idx + 1];
                  const diffKg = prev
                    ? Math.round((entry.weightKg - prev.weightKg) * 10) / 10
                    : null;
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 pl-6 pr-3 font-mono text-slate-700 tabular-nums whitespace-nowrap">
                        {entry.date}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatWeight(entry.weightKg, profile.unit)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {diffKg === null ? (
                          <span className="text-slate-400">Baseline</span>
                        ) : diffKg === 0 ? (
                          <span className="text-slate-500">0.0 {profile.unit}</span>
                        ) : (
                          <span className={diffKg < 0 ? 'text-emerald-700' : 'text-amber-700'}>
                            {diffKg > 0 ? '+' : ''}
                            {formatWeight(diffKg, profile.unit)}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                        {entry.bodyFatPct !== undefined ? `${entry.bodyFatPct.toFixed(1)}%` : '—'}
                      </td>
                      <td className="py-3 px-3 text-slate-600 max-w-[240px] truncate">
                        {entry.note ?? '—'}
                      </td>
                      <td className="py-3 pl-3 pr-6 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteWeight(entry.id)}
                          aria-label={`Delete weigh-in on ${entry.date}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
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
