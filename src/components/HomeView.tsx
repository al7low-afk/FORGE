import React, {useState} from 'react';
import {
  Check,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  MessageSquare,
  Minus,
  Play,
  Plus,
  Scale,
  Wand2,
  ArrowLeft,
} from 'lucide-react';
import type {
  ActiveWorkoutSession,
  DailyLog,
  DailySupplement,
  TabId,
  UserProfile,
  WorkoutPlan,
} from '../types';
import {formatTimeMMSS, GOAL_LABELS} from '../lib/formulas';
import {ProgressRing} from './ProgressRing';

interface HomeViewProps {
  profile: UserProfile;
  activePlan: WorkoutPlan;
  activeDayIndex: number;
  activeSession: ActiveWorkoutSession | null;
  sessionElapsedSeconds: number;
  todayLog: DailyLog;
  supplements: DailySupplement[];
  todayCalories: number;
  todayProtein: number;
  onUpdateWater: (deltaMl: number) => void;
  onUpdateSteps: (nextSteps: number) => void;
  onToggleSupplement: (id: string) => void;
  onAddSupplement: (name: string, dose: string, timing: string) => void;
  onQuickLogWeight: (weightKg: number) => void;
  onStartOrResumeWorkout: () => void;
  onNavigate: (tab: TabId) => void;
  onOpenAIGenerator: () => void;
}

const HERO_IMG = '/src/assets/images/hero_gym_emerald_1798028098568.jpg';

export const HomeView: React.FC<HomeViewProps> = ({
  profile,
  activePlan,
  activeDayIndex,
  activeSession,
  sessionElapsedSeconds,
  todayLog,
  supplements,
  todayCalories,
  todayProtein,
  onUpdateWater,
  onUpdateSteps,
  onToggleSupplement,
  onAddSupplement,
  onQuickLogWeight,
  onStartOrResumeWorkout,
  onNavigate,
  onOpenAIGenerator,
}) => {
  const [showAddSup, setShowAddSup] = useState(false);
  const [supName, setSupName] = useState('');
  const [supDose, setSupDose] = useState('');
  const [supTiming, setSupTiming] = useState('');
  const [editingWeight, setEditingWeight] = useState(false);
  const [weightInput, setWeightInput] = useState(String(profile.weightKg));

  const currentDay = activePlan.days[activeDayIndex] || activePlan.days[0];
  const remainingCalories = Math.max(0, profile.targets.calories - todayCalories);
  const weightDiff = profile.weightKg - profile.targetWeightKg;
  const completedSupCount = todayLog.completedSupplementIds.length;

  const handleSaveSupplement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName.trim()) return;
    onAddSupplement(supName.trim(), supDose.trim() || 'حصة واحدة', supTiming.trim() || 'يومياً');
    setSupName('');
    setSupDose('');
    setSupTiming('');
    setShowAddSup(false);
  };

  const handleSaveWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(weightInput);
    if (Number.isFinite(num) && num >= 30 && num <= 250) {
      onQuickLogWeight(Number(num.toFixed(1)));
      setEditingWeight(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Editorial Hero + Active Workout Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 relative rounded-3xl overflow-hidden border border-white/[0.08] min-h-[220px] flex flex-col justify-between p-6 sm:p-7">
          <img
            src={HERO_IMG}
            alt="صالة تدريب FORGE"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050908] via-[#050908]/68 to-[#050908]/35" />

          <div className="relative z-10 flex items-center justify-between gap-4">
            <div className="text-xs text-emerald-300 font-medium">
              {GOAL_LABELS[profile.goal].label}
              <span className="mx-2 text-slate-500" aria-hidden="true">·</span>
              <span className="text-slate-300">{profile.workoutDaysPerWeek} أيام أسبوعياً</span>
            </div>
          </div>

          <div className="relative z-10 space-y-2 pt-8">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white" style={{textWrap: 'balance'}}>
              أهلاً {profile.name}، يومك جاهز للإنجاز
            </h1>
            <p className="text-sm text-slate-300 max-w-xl leading-relaxed">
              تبقى لك <span className="font-mono tabular-nums text-emerald-300 font-bold">{remainingCalories.toLocaleString('en-US')}</span> سعرة اليوم
              {' · '}
              الماء <span className="font-mono tabular-nums text-white font-semibold">{(todayLog.waterMl / 1000).toFixed(2)}</span> / {(profile.targets.waterMl / 1000).toFixed(1)} لتر
            </p>
          </div>
        </div>

        {/* Active Workout Card with Live Timer */}
        <div className="lg:col-span-5 glass-surface-strong rounded-3xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                <Dumbbell className="w-4 h-4 shrink-0" />
                <span>{activeSession ? 'جلسة تمرين نشطة الآن' : 'التمرين المجدول اليوم'}</span>
              </div>
              {activeSession && (
                <span className="font-mono tabular-nums text-sm font-bold text-white">
                  {formatTimeMMSS(sessionElapsedSeconds)}
                </span>
              )}
            </div>

            <div>
              <h2 className="font-display text-xl font-extrabold text-white">
                {activeSession ? activeSession.dayTitle : currentDay?.title || activePlan.name}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {currentDay?.focusMuscles}
                {currentDay ? ` · ${currentDay.exercises.length} تمارين · ~${currentDay.estimatedMinutes} دقيقة` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={onStartOrResumeWorkout}
              className="flex-1 min-h-[48px] rounded-xl emerald-btn text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{activeSession ? 'متابعة الجلسة' : 'بدء التمرين'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenAIGenerator}
              className="min-h-[48px] px-4 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-slate-100 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap"
            >
              <Wand2 className="w-4 h-4 text-emerald-400" />
              <span>توليد جدول ذكي</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 Daily KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Weight Card */}
        <div className="glass-surface rounded-3xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Scale className="w-4 h-4 text-emerald-400" />
                <span>الوزن الحالي</span>
              </div>
              <div className="font-mono tabular-nums text-2xl font-bold text-white mt-2">
                {profile.weightKg}
                <span className="text-xs font-sans text-slate-400 mr-1">كجم</span>
              </div>
            </div>
            <div className="text-left text-xs">
              <div className="text-slate-500">الهدف</div>
              <div className="font-mono tabular-nums text-emerald-300 font-bold mt-0.5">
                {profile.targetWeightKg} كجم
              </div>
            </div>
          </div>

          {editingWeight ? (
            <form onSubmit={handleSaveWeight} className="flex items-center gap-2">
              <input
                type="number"
                step="0.1"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="flex-1 min-h-[40px] rounded-xl bg-black/50 border border-emerald-400/50 px-3 text-center font-mono tabular-nums text-sm text-white focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[40px] px-3 rounded-xl emerald-btn text-xs font-bold cursor-pointer"
              >
                حفظ
              </button>
            </form>
          ) : (
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
              <span className="text-xs text-slate-400">
                {Math.abs(weightDiff) < 0.2
                  ? 'وصلت لوزنك المستهدف'
                  : weightDiff > 0
                  ? `متبقي ${weightDiff.toFixed(1)} كجم نزول`
                  : `متبقي ${Math.abs(weightDiff).toFixed(1)} كجم زيادة`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setWeightInput(String(profile.weightKg));
                  setEditingWeight(true);
                }}
                className="text-xs font-semibold text-emerald-300 hover:text-emerald-200 transition cursor-pointer whitespace-nowrap"
              >
                تحديث
              </button>
            </div>
          )}
        </div>

        {/* Calories Card */}
        <div className="glass-surface rounded-3xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Flame className="w-4 h-4 text-emerald-400" />
                <span>السعرات اليومية</span>
              </div>
              <div className="font-mono tabular-nums text-2xl font-bold text-white mt-2">
                {todayCalories.toLocaleString('en-US')}
              </div>
              <div className="text-xs text-slate-400 mt-0.5 font-mono tabular-nums">
                من {profile.targets.calories.toLocaleString('en-US')} سعرة
              </div>
            </div>
            <ProgressRing value={todayCalories} max={profile.targets.calories} size={60} strokeWidth={6}>
              <span className="font-mono tabular-nums text-[11px] font-bold text-emerald-300">
                {Math.min(100, Math.round((todayCalories / Math.max(1, profile.targets.calories)) * 100))}%
              </span>
            </ProgressRing>
          </div>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
            <span className="text-xs text-slate-400">
              بروتين <span className="font-mono tabular-nums text-slate-200">{todayProtein}g</span> / {profile.targets.proteinG}g
            </span>
            <button
              type="button"
              onClick={() => onNavigate('nutrition')}
              className="text-xs font-semibold text-emerald-300 hover:text-emerald-200 transition cursor-pointer whitespace-nowrap"
            >
              تسجيل وجبة
            </button>
          </div>
        </div>

        {/* Water Card */}
        <div className="glass-surface rounded-3xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Droplets className="w-4 h-4 text-sky-400" />
                <span>الماء اليومي</span>
              </div>
              <div className="font-mono tabular-nums text-2xl font-bold text-white mt-2">
                {(todayLog.waterMl / 1000).toFixed(2)}
                <span className="text-xs font-sans text-slate-400 mr-1">لتر</span>
              </div>
              <div className="text-xs text-slate-400 mt-0.5 font-mono tabular-nums">
                الهدف {(profile.targets.waterMl / 1000).toFixed(1)} لتر
              </div>
            </div>
            <ProgressRing
              value={todayLog.waterMl}
              max={profile.targets.waterMl}
              size={60}
              strokeWidth={6}
              color="#38bdf8"
            >
              <span className="font-mono tabular-nums text-[11px] font-bold text-sky-300">
                {Math.min(100, Math.round((todayLog.waterMl / Math.max(1, profile.targets.waterMl)) * 100))}%
              </span>
            </ProgressRing>
          </div>
          <div className="flex items-center gap-2 pt-2 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={() => onUpdateWater(-250)}
              className="min-h-[38px] min-w-[38px] rounded-xl bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-slate-300 transition cursor-pointer"
              aria-label="إنقاص 250 مل"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onUpdateWater(250)}
              className="flex-1 min-h-[38px] rounded-xl bg-sky-500/15 border border-sky-400/30 hover:bg-sky-500/25 text-sky-200 text-xs font-bold transition cursor-pointer whitespace-nowrap"
            >
              +250 مل
            </button>
            <button
              type="button"
              onClick={() => onUpdateWater(500)}
              className="flex-1 min-h-[38px] rounded-xl bg-sky-500/15 border border-sky-400/30 hover:bg-sky-500/25 text-sky-200 text-xs font-bold transition cursor-pointer whitespace-nowrap"
            >
              +500 مل
            </button>
          </div>
        </div>

        {/* Steps Card */}
        <div className="glass-surface rounded-3xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Footprints className="w-4 h-4 text-emerald-400" />
                <span>الخطوات</span>
              </div>
              <div className="font-mono tabular-nums text-2xl font-bold text-white mt-2">
                {todayLog.steps.toLocaleString('en-US')}
              </div>
              <div className="text-xs text-slate-400 mt-0.5 font-mono tabular-nums">
                الهدف {profile.targets.stepsTarget.toLocaleString('en-US')} خطوة
              </div>
            </div>
            <ProgressRing
              value={todayLog.steps}
              max={profile.targets.stepsTarget}
              size={60}
              strokeWidth={6}
            >
              <span className="font-mono tabular-nums text-[11px] font-bold text-emerald-300">
                {Math.min(100, Math.round((todayLog.steps / Math.max(1, profile.targets.stepsTarget)) * 100))}%
              </span>
            </ProgressRing>
          </div>
          <div className="flex items-center gap-2 pt-2 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={() => onUpdateSteps(Math.max(0, todayLog.steps - 500))}
              className="min-h-[38px] min-w-[38px] rounded-xl bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-slate-300 transition cursor-pointer"
              aria-label="إنقاص 500 خطوة"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onUpdateSteps(todayLog.steps + 500)}
              className="flex-1 min-h-[38px] rounded-xl bg-emerald-500/12 border border-emerald-400/25 hover:bg-emerald-500/22 text-emerald-200 text-xs font-bold transition cursor-pointer whitespace-nowrap"
            >
              +500 خطوة
            </button>
            <button
              type="button"
              onClick={() => onUpdateSteps(todayLog.steps + 1000)}
              className="flex-1 min-h-[38px] rounded-xl bg-emerald-500/12 border border-emerald-400/25 hover:bg-emerald-500/22 text-emerald-200 text-xs font-bold transition cursor-pointer whitespace-nowrap"
            >
              +1,000
            </button>
          </div>
        </div>
      </div>

      {/* Supplements + MAER Spotlight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 glass-surface rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-extrabold text-white">المكملات اليومية</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                مكتمل اليوم: <span className="font-mono tabular-nums text-emerald-300">{completedSupCount} / {supplements.length}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddSup((v) => !v)}
              className="min-h-[40px] px-3.5 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4 text-emerald-400" />
              <span>إضافة مكمل</span>
            </button>
          </div>

          {showAddSup && (
            <form onSubmit={handleSaveSupplement} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pb-3 border-b border-white/[0.07]">
              <input
                type="text"
                value={supName}
                onChange={(e) => setSupName(e.target.value)}
                placeholder="اسم المكمل"
                className="min-h-[42px] rounded-xl bg-black/40 border border-white/10 px-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400/60"
              />
              <input
                type="text"
                value={supDose}
                onChange={(e) => setSupDose(e.target.value)}
                placeholder="الجرعة (مثال: 5 جم)"
                className="min-h-[42px] rounded-xl bg-black/40 border border-white/10 px-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400/60"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={supTiming}
                  onChange={(e) => setSupTiming(e.target.value)}
                  placeholder="التوقيت"
                  className="flex-1 min-w-0 min-h-[42px] rounded-xl bg-black/40 border border-white/10 px-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400/60"
                />
                <button
                  type="submit"
                  className="min-h-[42px] px-4 rounded-xl emerald-btn text-xs font-bold cursor-pointer shrink-0"
                >
                  حفظ
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-white/[0.06]">
            {supplements.map((sup) => {
              const done = todayLog.completedSupplementIds.includes(sup.id);
              return (
                <button
                  key={sup.id}
                  type="button"
                  onClick={() => onToggleSupplement(sup.id)}
                  className="w-full min-h-[56px] py-3 flex items-center justify-between gap-3 text-right hover:bg-white/[0.02] transition cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition ${
                        done
                          ? 'bg-emerald-500 border-emerald-400 text-[#04120d]'
                          : 'border-white/20 bg-black/30'
                      }`}
                    >
                      {done && <Check className="w-4 h-4 stroke-[3]" />}
                    </span>
                    <div className="min-w-0">
                      <div className={`text-sm font-semibold truncate ${done ? 'text-slate-400 line-through' : 'text-white'}`}>
                        {sup.name}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        {sup.dose} · {sup.timing}
                      </div>
                    </div>
                  </div>
                  <span className={`text-xs font-medium shrink-0 ${done ? 'text-emerald-300' : 'text-slate-500'}`}>
                    {done ? 'تم' : 'تسجيل'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* MAER Quick Card */}
        <div className="lg:col-span-5 glass-surface rounded-3xl p-6 space-y-5">
          <div className="flex items-center gap-4">
            <img
              src="/src/assets/images/apollo_ai_avatar_1798028099726.jpg"
              alt="MAER"
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-2xl object-cover border border-emerald-400/25 shrink-0"
            />
            <div>
              <h2 className="font-display text-lg font-extrabold text-white">MAER</h2>
              <p className="text-xs text-slate-400 mt-0.5">مدربك الذكي للتمرين والتغذية</p>
            </div>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">
            اسأل عن بدائل وجبات محسوبة السعرات، تحسين تكنيك تمرين معين، أو كيفية تجاوز ثبات الوزن بناءً على أرقامك الحالية.
          </p>

          <button
            type="button"
            onClick={() => onNavigate('apollo')}
            className="w-full min-h-[48px] rounded-xl border border-emerald-400/35 bg-emerald-500/12 hover:bg-emerald-500/20 text-emerald-200 text-sm font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            <span>بدء محادثة مع MAER</span>
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="pt-3 border-t border-white/[0.06] text-xs text-slate-400 space-y-1">
            <div className="text-slate-200 font-semibold">نصيحة الجدول الحالي:</div>
            <p className="leading-relaxed">{activePlan.tacticalTip}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
