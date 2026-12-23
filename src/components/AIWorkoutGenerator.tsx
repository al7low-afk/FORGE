import React, {useState} from 'react';
import {
  Check,
  Eye,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  Exercise,
  MovementKey,
  TrainingLevel,
  TrainingStyle,
  UserProfile,
  WorkoutPlan,
} from '../types';
import {GOAL_LABELS, safeId} from '../lib/formulas';

interface AIWorkoutGeneratorProps {
  profile: UserProfile;
  onActivatePlan: (plan: WorkoutPlan) => void;
  onPreviewTechnique: (exercise: Exercise) => void;
  onClose: () => void;
}

const LEVELS: Array<{id: TrainingLevel; label: string; apiLabel: string}> = [
  {id: 'beginner', label: 'مبتدئ', apiLabel: 'مبتدئ'},
  {id: 'intermediate', label: 'متوسط', apiLabel: 'متوسط'},
  {id: 'advanced', label: 'متقدم', apiLabel: 'متقدم'},
];

const STYLES: Array<{id: TrainingStyle; label: string; apiLabel: string}> = [
  {id: 'hybrid', label: 'هجين', apiLabel: 'هجين (حديد وأجهزة وكاليسثنكس)'},
  {id: 'free_weights', label: 'حديد وأوزان حرة', apiLabel: 'حديد وأوزان حرة'},
  {id: 'machines', label: 'جيم وأجهزة', apiLabel: 'جيم وأجهزة'},
  {id: 'calisthenics', label: 'كاليسثنكس', apiLabel: 'كاليسثنكس ووزن الجسم'},
];

const VALID_MOVEMENTS: MovementKey[] = [
  'bench_press',
  'push_up',
  'squat',
  'deadlift',
  'pull_up',
  'row',
  'overhead_press',
  'lateral_raise',
  'bicep_curl',
  'tricep_ext',
  'lunge',
  'plank',
  'leg_press',
];

export const AIWorkoutGenerator: React.FC<AIWorkoutGeneratorProps> = ({
  profile,
  onActivatePlan,
  onPreviewTechnique,
  onClose,
}) => {
  const [level, setLevel] = useState<TrainingLevel>('intermediate');
  const [style, setStyle] = useState<TrainingStyle>('hybrid');
  const [daysPerWeek, setDaysPerWeek] = useState<number>(profile.workoutDaysPerWeek || 4);
  const [sessionMinutes, setSessionMinutes] = useState<number>(60);
  const [focus, setFocus] = useState<string>('توازن شامل مع أولوية للصدر والظهر');

  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');
  const [generatedPlan, setGeneratedPlan] = useState<WorkoutPlan | null>(null);
  const [previewDayIdx, setPreviewDayIdx] = useState(0);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsGenerating(true);

    try {
      const levelObj = LEVELS.find((l) => l.id === level);
      const styleObj = STYLES.find((s) => s.id === style);

      const response = await fetch('/api/ai/workout-plan', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          weightKg: profile.weightKg,
          heightCm: profile.heightCm,
          age: profile.age,
          gender: profile.gender,
          goal: GOAL_LABELS[profile.goal].label,
          caloriesTarget: profile.targets.calories,
          level: levelObj?.apiLabel || 'متوسط',
          style: styleObj?.apiLabel || 'هجين',
          daysPerWeek,
          sessionMinutes,
          focus: focus.trim() || 'توازن شامل للجسم',
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'تعذّر توليد الجدول. يرجى المحاولة مرة أخرى.');
        return;
      }

      const rawPlan = data?.plan;
      if (!rawPlan || !Array.isArray(rawPlan.days) || rawPlan.days.length === 0) {
        setError('وصلت بيانات غير مكتملة من المولّد. يرجى المحاولة مجدداً.');
        return;
      }

      const normalizedPlan: WorkoutPlan = {
        id: safeId('ai_plan'),
        name: String(rawPlan.name || 'جدول FORGE المخصص'),
        splitLabel: String(rawPlan.splitLabel || `${daysPerWeek} أيام`),
        description: String(rawPlan.description || ''),
        tacticalTip: String(rawPlan.tacticalTip || 'ركز على جودة الأداء والتدرج الأسبوعي.'),
        createdAt: new Date().toISOString(),
        isAIGenerated: true,
        days: rawPlan.days.map((day: Record<string, unknown>, di: number) => ({
          id: safeId(`day_${di}`),
          title: String(day.title || `اليوم ${di + 1}`),
          focusMuscles: String(day.focusMuscles || ''),
          estimatedMinutes: Number(day.estimatedMinutes) || sessionMinutes,
          exercises: Array.isArray(day.exercises)
            ? day.exercises.map((ex: Record<string, unknown>, ei: number) => {
                const mk = String(ex.movementKey || 'squat') as MovementKey;
                const safeMk: MovementKey = VALID_MOVEMENTS.includes(mk) ? mk : 'squat';
                const cl = (ex.checklist || {}) as Record<string, unknown>;
                return {
                  id: safeId(`ex_${di}_${ei}`),
                  nameAr: String(ex.nameAr || 'تمرين'),
                  nameEn: String(ex.nameEn || 'Exercise'),
                  muscleGroup: String(ex.muscleGroup || ''),
                  movementKey: safeMk,
                  sets: Math.max(1, Math.min(8, Number(ex.sets) || 3)),
                  reps: String(ex.reps || '8-12'),
                  restSeconds: Math.max(30, Math.min(300, Number(ex.restSeconds) || 90)),
                  suggestedWeight: String(ex.suggestedWeight || 'متوسط'),
                  notes: ex.notes ? String(ex.notes) : undefined,
                  youtubeQuery: String(ex.youtubeQuery || `${String(ex.nameEn || ex.nameAr)} proper form`),
                  checklist: {
                    setup: String(cl.setup || 'حافظ على ثبات الجذع واستقامة الظهر.'),
                    path: String(cl.path || 'نفذ الحركة بمدى كامل وتحكم مستمر.'),
                    breathing: String(cl.breathing || 'شهيق عند النزول وزفير عند المجهود.'),
                    mistakes: String(cl.mistakes || 'تجنب استخدام الزخم أو اختصار مدى الحركة.'),
                  },
                };
              })
            : [],
        })),
      };

      setGeneratedPlan(normalizedPlan);
      setPreviewDayIdx(0);
    } catch {
      setError('حدث خطأ في الاتصال بالخادم. تأكد من الاتصال بالإنترنت وحاول مرة أخرى.');
    } finally {
      setIsGenerating(false);
    }
  };

  const previewDay = generatedPlan?.days[previewDayIdx] || generatedPlan?.days[0];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-white flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-emerald-400" />
            <span>مولّد جدول التمارين الذكي</span>
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            يبني خطة أسبوعية احترافية بناءً على وزنك ({profile.weightKg} كجم)، طولك ({profile.heightCm} سم)، هدفك ({GOAL_LABELS[profile.goal].label}) وسعراتك ({profile.targets.calories.toLocaleString('en-US')}).
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
          aria-label="العودة إلى الجدول"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Config Form */}
      <form onSubmit={(e) => void handleGenerate(e)} className="glass-surface rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Level */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-300">المستوى التدريبي</span>
            <div className="grid grid-cols-3 gap-2">
              {LEVELS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLevel(item.id)}
                  className={`min-h-[44px] rounded-xl border text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    level === item.id
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                      : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.06]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Days per week */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-300">عدد أيام التمرين في الأسبوع</span>
            <div className="grid grid-cols-5 gap-2">
              {[2, 3, 4, 5, 6].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDaysPerWeek(d)}
                  className={`min-h-[44px] rounded-xl border font-mono tabular-nums text-sm font-bold transition cursor-pointer ${
                    daysPerWeek === d
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                      : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.06]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Training Style */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-slate-300">نوع التمارين المفضل</span>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {STYLES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setStyle(item.id)}
                className={`min-h-[44px] rounded-xl border px-3 text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                  style === item.id
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                    : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.06]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Session duration */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-300">مدة الجلسة الواحدة (دقيقة)</span>
            <div className="grid grid-cols-4 gap-2">
              {[30, 45, 60, 75].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSessionMinutes(m)}
                  className={`min-h-[44px] rounded-xl border font-mono tabular-nums text-xs sm:text-sm font-bold transition cursor-pointer ${
                    sessionMinutes === m
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                      : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.06]'
                  }`}
                >
                  {m} د
                </button>
              ))}
            </div>
          </div>

          {/* Extra focus */}
          <div className="space-y-2">
            <label htmlFor="ai-focus" className="block text-xs font-semibold text-slate-300">
              التركيز الإضافي (اختياري)
            </label>
            <input
              id="ai-focus"
              type="text"
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              placeholder="مثال: أكتاف، لياقة انفجارية، حماية أسفل الظهر..."
              className="w-full min-h-[44px] rounded-xl bg-black/40 border border-white/10 px-4 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400/60"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-200">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={isGenerating}
          className="w-full min-h-[50px] rounded-xl emerald-btn text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>جارٍ تصميم جدولك الأسبوعي المخصص...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              <span>توليد الجدول الآن</span>
            </>
          )}
        </button>
      </form>

      {/* Preview Generated Plan */}
      {generatedPlan && (
        <div className="glass-surface-strong rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-white/[0.08]">
            <div className="space-y-1">
              <div className="text-xs text-emerald-300 font-semibold">
                معاينة الجدول المقترح · {generatedPlan.splitLabel}
              </div>
              <h3 className="font-display text-2xl font-extrabold text-white">{generatedPlan.name}</h3>
              {generatedPlan.description && (
                <p className="text-sm text-slate-300 max-w-2xl">{generatedPlan.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onActivatePlan(generatedPlan)}
              className="min-h-[48px] px-6 rounded-xl emerald-btn text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Check className="w-4 h-4" />
              <span>اعتماد وتفعيل الجدول</span>
            </button>
          </div>

          {/* Tactical Tip */}
          <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/25 px-4 py-3.5 text-sm text-emerald-100 leading-relaxed">
            <span className="font-bold text-emerald-300 ml-1.5">نصيحة تكتيكية:</span>
            {generatedPlan.tacticalTip}
          </div>

          {/* Day Selector */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {generatedPlan.days.map((day, idx) => (
              <button
                key={day.id}
                type="button"
                onClick={() => setPreviewDayIdx(idx)}
                className={`min-h-[42px] px-4 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  idx === previewDayIdx
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                    : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                {day.title}
              </button>
            ))}
          </div>

          {/* Exercises List */}
          {previewDay && (
            <div className="space-y-3">
              <div className="text-xs text-slate-400">
                {previewDay.focusMuscles} · {previewDay.exercises.length} تمارين · ~{previewDay.estimatedMinutes} دقيقة
              </div>
              <div className="divide-y divide-white/[0.07]">
                {previewDay.exercises.map((ex, i) => (
                  <div key={ex.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-sm font-bold text-white">
                        <span className="font-mono text-emerald-400 ml-2">{i + 1}.</span>
                        {ex.nameAr}
                      </div>
                      <div className="text-xs text-slate-400">
                        {ex.nameEn} · {ex.muscleGroup} · {ex.sets} مجموعات × {ex.reps} · راحة{' '}
                        <span className="font-mono tabular-nums">{ex.restSeconds}ث</span>
                      </div>
                      {ex.notes && <div className="text-xs text-slate-500">{ex.notes}</div>}
                    </div>
                    <button
                      type="button"
                      onClick={() => onPreviewTechnique(ex)}
                      className="min-h-[40px] px-3.5 rounded-xl border border-emerald-400/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Eye className="w-4 h-4" />
                      <span>عرض التكنيك</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
