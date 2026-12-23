import React, {useMemo, useRef, useState} from 'react';
import {
  CheckCircle2,
  Download,
  Plus,
  Trash2,
  TrendingUp,
  Upload,
} from 'lucide-react';
import type {
  AppState,
  CompletedWorkoutRecord,
  DailyLog,
  MealEntry,
  UserProfile,
  WeightEntry,
} from '../types';
import {
  formatArabicDate,
  formatShortDate,
  formatTimeMMSS,
  getPastDates,
  getTodayISO,
} from '../lib/formulas';
import {exportStateAsJson, parseImportedJson} from '../lib/storage';

interface ProgressViewProps {
  state: AppState;
  profile: UserProfile;
  weightHistory: WeightEntry[];
  workoutHistory: CompletedWorkoutRecord[];
  meals: MealEntry[];
  dailyLogs: Record<string, DailyLog>;
  onAddWeight: (weightKg: number, date: string, note?: string) => void;
  onDeleteWeight: (id: string) => void;
  onImportState: (imported: AppState) => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  state,
  profile,
  weightHistory,
  workoutHistory,
  meals,
  dailyLogs,
  onAddWeight,
  onDeleteWeight,
  onImportState,
}) => {
  const [weightVal, setWeightVal] = useState(String(profile.weightKg));
  const [weightDate, setWeightDate] = useState(getTodayISO());
  const [weightNote, setWeightNote] = useState('');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [backupFeedback, setBackupFeedback] = useState<{type: 'ok' | 'err'; text: string} | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sortedWeights = useMemo(() => {
    const items = [...weightHistory];
    items.sort((a, b) => a.date.localeCompare(b.date));
    return items;
  }, [weightHistory]);

  // Calculate real 7-day adherence from actual user logs
  const adherenceStats = useMemo(() => {
    const dates = getPastDates(7);
    let loggedMealDays = 0;
    let hitWaterDays = 0;
    for (const d of dates) {
      if (meals.some((m) => m.date === d)) loggedMealDays += 1;
      const wl = dailyLogs[d]?.waterMl || 0;
      if (wl >= profile.targets.waterMl * 0.7) hitWaterDays += 1;
    }
    const recentWorkouts = workoutHistory.filter((w) => dates.includes(w.date)).length;
    const workoutRatio = Math.min(1, recentWorkouts / Math.max(1, profile.workoutDaysPerWeek));
    const mealRatio = loggedMealDays / 7;
    const waterRatio = hitWaterDays / 7;
    const overallPct = Math.round((workoutRatio * 0.45 + mealRatio * 0.35 + waterRatio * 0.2) * 100);
    return {overallPct, recentWorkouts, loggedMealDays, hitWaterDays};
  }, [meals, dailyLogs, workoutHistory, profile.targets.waterMl, profile.workoutDaysPerWeek]);

  const handleLogWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(weightVal);
    if (!Number.isFinite(num) || num < 30 || num > 300) return;
    onAddWeight(Number(num.toFixed(1)), weightDate || getTodayISO(), weightNote.trim() || undefined);
    setWeightNote('');
  };

  const handleExport = () => {
    exportStateAsJson(state);
    setBackupFeedback({type: 'ok', text: 'تم تنزيل ملف النسخة الاحتياطية (JSON) بنجاح.'});
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseImportedJson(text);
      if (!result.ok) {
        setBackupFeedback({type: 'err', text: result.error});
      } else {
        onImportState(result.state);
        setBackupFeedback({type: 'ok', text: 'تم استيراد البيانات واستعادتها بالكامل.'});
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  // Interactive SVG Chart geometry
  const chartWidth = 640;
  const chartHeight = 230;
  const padL = 44;
  const padR = 24;
  const padT = 22;
  const padB = 34;

  const chartData = useMemo(() => {
    if (sortedWeights.length === 0) return null;
    const values = sortedWeights.map((w) => w.weightKg).concat(profile.targetWeightKg);
    const minVal = Math.floor(Math.min(...values) - 1.5);
    const maxVal = Math.ceil(Math.max(...values) + 1.5);
    const span = Math.max(2, maxVal - minVal);

    const xFor = (i: number) =>
      sortedWeights.length === 1
        ? (padL + chartWidth - padR) / 2
        : padL + (i / (sortedWeights.length - 1)) * (chartWidth - padL - padR);
    const yFor = (val: number) => padT + ((maxVal - val) / span) * (chartHeight - padT - padB);

    const points = sortedWeights.map((w, i) => ({
      ...w,
      x: xFor(i),
      y: yFor(w.weightKg),
    }));

    const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const areaPath =
      points.length > 1
        ? `${linePath} L ${points[points.length - 1].x} ${chartHeight - padB} L ${points[0].x} ${chartHeight - padB} Z`
        : '';
    const targetY = yFor(profile.targetWeightKg);
    const ticks = [minVal, Math.round((minVal + maxVal) / 2), maxVal].map((val) => ({
      val,
      y: yFor(val),
    }));

    return {points, linePath, areaPath, targetY, ticks};
  }, [sortedWeights, profile.targetWeightKg]);

  const activePoint = hoveredIdx !== null && chartData ? chartData.points[hoveredIdx] : null;
  const startWeight = sortedWeights.length > 0 ? sortedWeights[0].weightKg : profile.weightKg;
  const latestWeight = sortedWeights.length > 0 ? sortedWeights[sortedWeights.length - 1].weightKg : profile.weightKg;
  const totalChange = Number((latestWeight - startWeight).toFixed(1));

  return (
    <div className="space-y-6 pb-8">
      <div className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">التقدم والنسخ الاحتياطي</h1>
        <p className="text-xs sm:text-sm text-slate-400">
          تابع منحنى الوزن ونسبة الالتزام الفعلية واحتفظ بنسخة احتياطية من بياناتك.
        </p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-surface rounded-3xl p-5 space-y-1">
          <div className="text-xs text-slate-400">نسبة الالتزام (آخر 7 أيام)</div>
          <div className="font-mono tabular-nums text-3xl font-bold text-emerald-300">
            {adherenceStats.overallPct}%
          </div>
          <div className="text-xs text-slate-500">
            {adherenceStats.recentWorkouts}/{profile.workoutDaysPerWeek} تمارين · {adherenceStats.loggedMealDays}/7 أيام تغذية
          </div>
        </div>

        <div className="glass-surface rounded-3xl p-5 space-y-1">
          <div className="text-xs text-slate-400">صافي التغيير في الوزن</div>
          <div className="font-mono tabular-nums text-3xl font-bold text-white">
            {totalChange > 0 ? `+${totalChange}` : totalChange}
            <span className="text-sm font-sans text-slate-400 mr-1">كجم</span>
          </div>
          <div className="text-xs text-slate-500">
            الحالي {latestWeight} · الهدف {profile.targetWeightKg} كجم
          </div>
        </div>

        <div className="glass-surface rounded-3xl p-5 space-y-1">
          <div className="text-xs text-slate-400">إجمالي الجلسات المكتملة</div>
          <div className="font-mono tabular-nums text-3xl font-bold text-white">
            {workoutHistory.length}
          </div>
          <div className="text-xs text-slate-500">
            {sortedWeights.length} قراءة وزن مسجلة
          </div>
        </div>
      </div>

      {/* Interactive Weight Trend Chart */}
      <div className="glass-surface rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-extrabold text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
            <span>الرسم البياني للوزن</span>
          </h2>
          {activePoint ? (
            <div className="text-xs text-emerald-200 font-mono tabular-nums">
              {formatArabicDate(activePoint.date)} · {activePoint.weightKg} كجم
            </div>
          ) : (
            <div className="text-xs text-slate-400">
              الخط المتقطع يمثل هدفك ({profile.targetWeightKg} كجم)
            </div>
          )}
        </div>

        {chartData ? (
          <div className="w-full overflow-x-auto" dir="ltr">
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-56 sm:h-64 min-w-[320px]">
              <defs>
                <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Horizontal grid ticks */}
              {chartData.ticks.map((tk) => (
                <g key={tk.val}>
                  <line
                    x1={padL}
                    x2={chartWidth - padR}
                    y1={tk.y}
                    y2={tk.y}
                    stroke="rgba(255,255,255,0.06)"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={tk.y + 4}
                    textAnchor="end"
                    fill="#94a3b8"
                    fontSize="11"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {tk.val}
                  </text>
                </g>
              ))}

              {/* Target weight dashed line */}
              <line
                x1={padL}
                x2={chartWidth - padR}
                y1={chartData.targetY}
                y2={chartData.targetY}
                stroke="#38bdf8"
                strokeWidth="1.5"
                strokeDasharray="6 5"
                opacity="0.7"
              />

              {/* Area */}
              {chartData.areaPath && <path d={chartData.areaPath} fill="url(#weightAreaGrad)" />}

              {/* Line */}
              {chartData.points.length > 1 && (
                <path
                  d={chartData.linePath}
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Data points */}
              {chartData.points.map((pt, i) => {
                const isHover = hoveredIdx === i;
                return (
                  <g
                    key={pt.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onClick={() => setHoveredIdx(i)}
                  >
                    <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHover ? 6.5 : 4.5}
                      fill={isHover ? '#6ee7b7' : '#050908'}
                      stroke="#34d399"
                      strokeWidth="2.5"
                    />
                    {(chartData.points.length <= 8 || i === 0 || i === chartData.points.length - 1 || isHover) && (
                      <text
                        x={pt.x}
                        y={chartHeight - 10}
                        textAnchor="middle"
                        fill={isHover ? '#e2e8f0' : '#64748b'}
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {formatShortDate(pt.date)}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        ) : (
          <div className="py-12 text-center text-sm text-slate-400">
            سجّل أول قراءة وزن بالأسفل ليبدأ رسم منحنى تقدمك التفاعلي.
          </div>
        )}

        {/* Log Weight Form */}
        <form onSubmit={handleLogWeight} className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-4 border-t border-white/[0.07]">
          <input
            type="number"
            step="0.1"
            min={30}
            max={300}
            value={weightVal}
            onChange={(e) => setWeightVal(e.target.value)}
            placeholder="الوزن كجم"
            className="sm:col-span-3 min-h-[44px] rounded-xl bg-black/40 border border-white/10 px-3 text-center font-mono tabular-nums text-sm text-white focus:outline-none focus:border-emerald-400/60"
          />
          <input
            type="date"
            value={weightDate}
            onChange={(e) => setWeightDate(e.target.value)}
            className="sm:col-span-3 min-h-[44px] rounded-xl bg-black/40 border border-white/10 px-3 font-mono text-xs text-slate-200 focus:outline-none focus:border-emerald-400/60"
          />
          <input
            type="text"
            value={weightNote}
            onChange={(e) => setWeightNote(e.target.value)}
            placeholder="ملاحظة اختيارية (مثال: الصباح قبل الفطور)"
            className="sm:col-span-4 min-h-[44px] rounded-xl bg-black/40 border border-white/10 px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400/60"
          />
          <button
            type="submit"
            className="sm:col-span-2 min-h-[44px] rounded-xl emerald-btn text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>تسجيل</span>
          </button>
        </form>
      </div>

      {/* History Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-surface rounded-3xl p-5 sm:p-6 space-y-3">
          <h2 className="font-display text-lg font-extrabold text-white">سجل الوزن</h2>
          {sortedWeights.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">لا توجد قراءات بعد.</p>
          ) : (
            <div className="divide-y divide-white/[0.06] max-h-72 overflow-y-auto">
              {[...sortedWeights].reverse().map((w) => (
                <div key={w.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-mono tabular-nums text-sm font-bold text-white">{w.weightKg} كجم</div>
                    <div className="text-xs text-slate-400">
                      {formatArabicDate(w.date)}
                      {w.note ? ` · ${w.note}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteWeight(w.id)}
                    className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center text-slate-500 hover:text-rose-300 hover:bg-rose-500/10 transition cursor-pointer"
                    aria-label="حذف القراءة"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-surface rounded-3xl p-5 sm:p-6 space-y-3">
          <h2 className="font-display text-lg font-extrabold text-white">آخر الجلسات المكتملة</h2>
          {workoutHistory.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">أكمل أول جلسة تمرين من تبويب التمرين لتظهر هنا.</p>
          ) : (
            <div className="divide-y divide-white/[0.06] max-h-72 overflow-y-auto">
              {workoutHistory.slice(0, 12).map((rec) => (
                <div key={rec.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">{rec.dayTitle}</div>
                    <div className="text-xs text-slate-400">
                      {formatArabicDate(rec.date)} · {rec.completedSets}/{rec.totalSets} مجموعة
                      {rec.totalVolumeKg > 0 ? ` · ${rec.totalVolumeKg.toLocaleString('en-US')} كجم` : ''}
                    </div>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-semibold text-emerald-300 shrink-0">
                    {formatTimeMMSS(rec.durationSeconds)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* JSON Backup & Restore */}
      <div className="glass-surface rounded-3xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-extrabold text-white">النسخ الاحتياطي (JSON)</h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            جميع بياناتك محفوظة محلياً في المتصفح. يمكنك تصدير نسخة احتياطية كاملة أو استيرادها في أي جهاز آخر.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="min-h-[46px] px-5 rounded-xl emerald-btn text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>تصدير البيانات (JSON)</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[46px] px-5 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-slate-100 text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer"
          >
            <Upload className="w-4 h-4 text-emerald-400" />
            <span>استيراد نسخة احتياطية</span>
          </button>
        </div>

        {backupFeedback && (
          <div
            className={`rounded-xl px-4 py-3 text-xs sm:text-sm flex items-center gap-2 border ${
              backupFeedback.type === 'ok'
                ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
                : 'bg-rose-500/10 border-rose-400/30 text-rose-200'
            }`}
          >
            {backupFeedback.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{backupFeedback.text}</span>
          </div>
        )}
      </div>
    </div>
  );
};
