import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import type { FitnessState, WeightEntry, WeightUnit } from '../types/fitness';
import {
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

type RangeFilter = '30d' | '90d' | 'all';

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
  const [showOptional, setShowOptional] = useState(false);

  // Clean weigh-in form state
  const [date, setDate] = useState(today);
  const [weightInput, setWeightInput] = useState('');
  const [bodyFatInput, setBodyFatInput] = useState('');
  const [waistInput, setWaistInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const analytics = computeWeightAnalytics(weights, profile.startWeightKg, profile.goalWeightKg);

  const sortedWeights = useMemo(
    () => [...weights].sort((a, b) => a.date.localeCompare(b.date)),
    [weights]
  );

  const chartEntries = useMemo(() => {
    if (range === 'all') return sortedWeights;
    const daysBack = range === '30d' ? 30 : 90;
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
    window.setTimeout(() => setSavedNotice(null), 2800);
  };

  // SVG Chart geometry
  const svgW = 640;
  const svgH = 220;
  const padL = 46;
  const padR = 18;
  const padT = 18;
  const padB = 30;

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
    const yTicks = [0, 0.5, 1].map((t) => ({
      y: padT + t * innerH,
      label: (maxVal - t * span).toFixed(1),
    }));

    return { points, linePath, areaPath, goalY, goalVal, yTicks };
  }, [chartEntries, profile.goalWeightKg, profile.unit]);

  const descendingWeights = useMemo(() => [...sortedWeights].reverse(), [sortedWeights]);

  return (
    <div className="space-y-6">
      {/* Header + kg / lbs toggle */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#12151A] dark:text-[#F3F5F7]">
            Weight Progress
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#9BA1A6] mt-0.5">
            Log your current weight and track steady progress toward your goal
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          {savedNotice && (
            <span role="status" aria-live="polite" className="text-xs font-medium text-volt-800 dark:text-volt-400">
              {savedNotice}
            </span>
          )}
          <div
            role="group"
            aria-label="Weight unit"
            className="flex items-center gap-1 rounded-xl bg-slate-200/70 dark:bg-carbon-850 border border-transparent dark:border-carbon-700 p-1"
          >
            {(['kg', 'lbs'] as WeightUnit[]).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => onChangeUnit(u)}
                aria-pressed={profile.unit === u}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors min-h-[34px] ${
                  profile.unit === u
                    ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-carbon-950'
                    : 'text-slate-600 dark:text-[#9BA1A6]'
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3 Simple Top Numbers */}
      <section aria-label="Weight summary" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-5">
          <p className="text-xs text-slate-500 dark:text-[#9BA1A6]">Current Weight</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
            {weights.length > 0 ? formatWeight(analytics.currentKg, profile.unit) : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9BA1A6]">
            {weights.length > 0 ? `Start ${formatWeight(analytics.startKg, profile.unit)}` : 'Log your weight below'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-5">
          <p className="text-xs text-slate-500 dark:text-[#9BA1A6]">Goal Weight</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
            {formatWeight(profile.goalWeightKg, profile.unit)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9BA1A6]">
            {weights.length === 0
              ? 'Ready when you are'
              : analytics.remainingToGoalKg <= 0
                ? 'Goal reached'
                : `${formatWeight(analytics.remainingToGoalKg, profile.unit)} to go`}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-5">
          <p className="text-xs text-slate-500 dark:text-[#9BA1A6]">Total Change</p>
          <p
            className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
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
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9BA1A6]">
            {weights.length > 0 ? `${analytics.progressPct}% of target progress` : 'Awaiting first weigh-in'}
          </p>
        </div>
      </section>

      {/* Log Current Weight + Clean Trend Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Simple Log Current Weight Form */}
        <section
          aria-label="Log current weight"
          className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-5 sm:p-6"
        >
          <h2 className="text-base font-semibold text-[#12151A] dark:text-[#F3F5F7]">
            Log Current Weight
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9BA1A6]">
            Morning weigh-ins give the clearest weekly trend.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                  placeholder={profile.unit === 'kg' ? '78.5' : '173.0'}
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-900 px-3.5 py-2.5 font-mono text-sm text-[#12151A] dark:text-[#F3F5F7] placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-volt-700 dark:focus:border-volt-400 focus:outline-none min-h-[44px]"
                />
                {errors.weight && (
                  <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {errors.weight}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="weight-date-input" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Date
                </label>
                <input
                  id="weight-date-input"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-900 px-3.5 py-2.5 font-mono text-sm text-[#12151A] dark:text-[#F3F5F7] focus:border-volt-700 dark:focus:border-volt-400 focus:outline-none min-h-[44px]"
                />
                {errors.date && (
                  <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {errors.date}
                  </p>
                )}
              </div>
            </div>

            {/* Collapsible Optional Measurements */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowOptional((v) => !v)}
                aria-expanded={showOptional}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-[#9BA1A6] hover:text-slate-900 dark:hover:text-[#F3F5F7]"
              >
                {showOptional ? (
                  <>
                    Hide optional measurements
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    Add optional measurements (body fat, waist, note)
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </>
                )}
              </button>

              {showOptional && (
                <div className="mt-3 space-y-3 pt-3 border-t border-slate-100 dark:border-carbon-700">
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
                        placeholder="20.5"
                        className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-900 px-3 py-2 font-mono text-sm text-[#12151A] dark:text-[#F3F5F7] min-h-[42px]"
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
                        placeholder="86.0"
                        className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-900 px-3 py-2 font-mono text-sm text-[#12151A] dark:text-[#F3F5F7] min-h-[42px]"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="weight-note-input" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                      Note
                    </label>
                    <input
                      id="weight-note-input"
                      type="text"
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Morning fasted"
                      className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-900 px-3 py-2 text-sm text-[#12151A] dark:text-[#F3F5F7] min-h-[42px]"
                    />
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-volt-800 hover:bg-volt-700 dark:bg-volt-400 dark:hover:bg-volt-300 py-3 text-sm font-semibold text-white dark:text-carbon-950 transition-colors min-h-[44px]"
            >
              Save Weight
            </button>
          </form>
        </section>

        {/* Clean Trend Chart */}
        <section
          aria-label="Weight trend chart"
          className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#12151A] dark:text-[#F3F5F7]">Weight Trend</h2>
              {activePoint && (
                <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9BA1A6] font-mono tabular-nums">
                  {activePoint.date} · {formatWeight(activePoint.weightKg, profile.unit)}
                  {activePoint.bodyFatPct !== undefined ? ` · ${activePoint.bodyFatPct}% BF` : ''}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-carbon-900 p-1">
              {(['30d', '90d', 'all'] as RangeFilter[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium uppercase transition-colors ${
                    range === r
                      ? 'bg-white dark:bg-carbon-800 text-[#12151A] dark:text-[#F3F5F7] shadow-xs'
                      : 'text-slate-600 dark:text-[#9BA1A6]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {!chartGeometry || chartEntries.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-[#9BA1A6]">
              Log your current weight to see your progress curve here.
            </div>
          ) : (
            <div className="w-full">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-auto"
                role="img"
                aria-label={`Weight trend chart from ${chartEntries[0].date} to ${chartEntries[chartEntries.length - 1].date}`}
              >
                <defs>
                  <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C6F63B" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#C6F63B" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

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
                        r={isSelected ? 5.5 : 4}
                        className={`cursor-pointer ${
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
      </div>

      {/* Simple Weigh-In History */}
      <section
        aria-label="Weigh-in history"
        className="rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-5 sm:p-6 space-y-3"
      >
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-carbon-700 pb-3">
          <h2 className="text-base font-semibold text-[#12151A] dark:text-[#F3F5F7]">Weigh-In History</h2>
          <span className="font-mono text-xs text-slate-500 dark:text-[#9BA1A6] tabular-nums">
            {descendingWeights.length} {descendingWeights.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {descendingWeights.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500 dark:text-[#9BA1A6]">
            No weigh-ins yet. Enter your current weight above to start tracking.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-carbon-700">
            {descendingWeights.map((entry, idx) => {
              const prev = descendingWeights[idx + 1];
              const diffKg = prev
                ? Math.round((entry.weightKg - prev.weightKg) * 10) / 10
                : null;
              return (
                <li key={entry.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="font-mono text-sm font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
                      {formatWeight(entry.weightKg, profile.unit)}
                      {diffKg !== null && diffKg !== 0 && (
                        <span
                          className={`ml-2 text-xs font-medium ${
                            diffKg < 0
                              ? 'text-volt-800 dark:text-volt-400'
                              : 'text-amber-700 dark:text-gold-400'
                          }`}
                        >
                          {diffKg > 0 ? '+' : ''}
                          {formatWeight(diffKg, profile.unit)}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#9BA1A6] mt-0.5">
                      <span className="font-mono">{entry.date}</span>
                      {entry.bodyFatPct !== undefined ? ` · ${entry.bodyFatPct.toFixed(1)}% BF` : ''}
                      {entry.waistCm !== undefined ? ` · ${entry.waistCm} cm waist` : ''}
                      {entry.note ? ` · ${entry.note}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteWeight(entry.id)}
                    aria-label={`Delete weigh-in on ${entry.date}`}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 dark:text-zinc-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
