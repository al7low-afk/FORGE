import React, {useEffect, useRef, useState} from 'react';
import {
  Check,
  Clock,
  Eye,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  Square,
  Timer,
} from 'lucide-react';
import type {
  ActiveWorkoutSession,
  CompletedSetLog,
  Exercise,
  UserProfile,
  WorkoutPlan,
} from '../types';
import {formatTimeMMSS, playRestEndChime} from '../lib/formulas';
import {AIWorkoutGenerator} from './AIWorkoutGenerator';

interface WorkoutViewProps {
  profile: UserProfile;
  activePlan: WorkoutPlan;
  activeDayIndex: number;
  activeSession: ActiveWorkoutSession | null;
  sessionElapsedSeconds: number;
  showGeneratorInitially: boolean;
  onClearGeneratorFlag: () => void;
  onSelectDay: (dayIndex: number) => void;
  onStartSession: (dayIndex: number) => void;
  onTogglePauseSession: () => void;
  onCancelSession: () => void;
  onCompleteSession: () => void;
  onUpdateSet: (exerciseId: string, setIndex: number, patch: Partial<CompletedSetLog>) => void;
  onActivatePlan: (plan: WorkoutPlan) => void;
  onOpenTechnique: (exercise: Exercise) => void;
}

export const WorkoutView: React.FC<WorkoutViewProps> = ({
  profile,
  activePlan,
  activeDayIndex,
  activeSession,
  sessionElapsedSeconds,
  showGeneratorInitially,
  onClearGeneratorFlag,
  onSelectDay,
  onStartSession,
  onTogglePauseSession,
  onCancelSession,
  onCompleteSession,
  onUpdateSet,
  onActivatePlan,
  onOpenTechnique,
}) => {
  const [mode, setMode] = useState<'plan' | 'generator'>(showGeneratorInitially ? 'generator' : 'plan');
  const [confirmCancel, setConfirmCancel] = useState(false);

  // Smart Rest Timer state
  const [restRemaining, setRestRemaining] = useState(0);
  const [restTotal, setRestTotal] = useState(0);
  const [restPaused, setRestPaused] = useState(false);
  const [restLabel, setRestLabel] = useState('');
  const chimePlayedRef = useRef(false);

  useEffect(() => {
    if (showGeneratorInitially) {
      setMode('generator');
      onClearGeneratorFlag();
    }
  }, [showGeneratorInitially, onClearGeneratorFlag]);

  useEffect(() => {
    if (restRemaining <= 0 || restPaused) return;
    const id = window.setInterval(() => {
      setRestRemaining((prev) => {
        if (prev <= 1) {
          if (!chimePlayedRef.current) {
            chimePlayedRef.current = true;
            playRestEndChime();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [restRemaining, restPaused]);

  const startRestTimer = (seconds: number, label: string) => {
    chimePlayedRef.current = false;
    setRestTotal(seconds);
    setRestRemaining(seconds);
    setRestPaused(false);
    setRestLabel(label);
  };

  if (mode === 'generator') {
    return (
      <AIWorkoutGenerator
        profile={profile}
        onActivatePlan={(newPlan) => {
          onActivatePlan(newPlan);
          setMode('plan');
        }}
        onPreviewTechnique={onOpenTechnique}
        onClose={() => setMode('plan')}
      />
    );
  }

  const currentDay = activePlan.days[activeDayIndex] || activePlan.days[0];
  const isCurrentDayActive = activeSession && activeSession.dayId === currentDay?.id;

  const getSetsForExercise = (ex: Exercise): CompletedSetLog[] => {
    if (isCurrentDayActive && activeSession.exerciseProgress[ex.id]) {
      return activeSession.exerciseProgress[ex.id];
    }
    const defaultReps = parseInt(ex.reps, 10) || 10;
    return Array.from({length: ex.sets}, (_, idx) => ({
      setNumber: idx + 1,
      weightKg: 0,
      reps: defaultReps,
      completed: false,
    }));
  };

  let completedSetsCount = 0;
  let totalSetsCount = 0;
  if (currentDay) {
    for (const ex of currentDay.exercises) {
      const sets = getSetsForExercise(ex);
      totalSetsCount += sets.length;
      completedSetsCount += sets.filter((s) => s.completed).length;
    }
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-emerald-300 font-medium">
            {activePlan.splitLabel}
            {activePlan.isAIGenerated ? ' · مخصص بالذكاء الاصطناعي' : ''}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">{activePlan.name}</h1>
        </div>

        <button
          type="button"
          onClick={() => setMode('generator')}
          className="min-h-[46px] px-5 rounded-xl border border-emerald-400/35 bg-emerald-500/12 hover:bg-emerald-500/20 text-emerald-200 text-sm font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap shrink-0"
        >
          <Sparkles className="w-4 h-4" />
          <span>مولّد الجدول الذكي</span>
        </button>
      </div>

      {/* Live Session Control Bar */}
      {activeSession && (
        <div className="glass-surface-strong rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/18 border border-emerald-400/35 flex items-center justify-center shrink-0">
              <Timer className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <div className="text-xs text-emerald-300 font-semibold">جلسة نشطة · {activeSession.dayTitle}</div>
              <div className="flex items-center gap-3 mt-0.5">
                <span className="font-mono tabular-nums text-2xl font-bold text-white">
                  {formatTimeMMSS(sessionElapsedSeconds)}
                </span>
                <span className="text-xs text-slate-400 font-mono tabular-nums">
                  {completedSetsCount}/{totalSetsCount} مجموعة
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onTogglePauseSession}
              className="min-h-[44px] px-4 rounded-xl border border-white/15 bg-white/[0.05] hover:bg-white/[0.1] text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              {activeSession.isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              <span>{activeSession.isPaused ? 'استئناف' : 'إيقاف مؤقت'}</span>
            </button>

            <button
              type="button"
              onClick={onCompleteSession}
              className="min-h-[44px] px-5 rounded-xl emerald-btn text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>إنهاء وحفظ</span>
            </button>

            {confirmCancel ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onCancelSession();
                    setConfirmCancel(false);
                  }}
                  className="min-h-[44px] px-3 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-bold cursor-pointer"
                >
                  تأكيد الإلغاء
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmCancel(false)}
                  className="min-h-[44px] px-3 rounded-xl bg-white/[0.06] text-slate-300 text-xs cursor-pointer"
                >
                  تراجع
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="min-h-[44px] w-11 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-rose-500/15 hover:text-rose-300 text-slate-400 flex items-center justify-center transition cursor-pointer"
                aria-label="إلغاء الجلسة"
              >
                <Square className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Smart Rest Timer Bar */}
      {restRemaining > 0 && (
        <div className="rounded-2xl border border-sky-400/35 bg-sky-950/55 backdrop-blur-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Clock className="w-5 h-5 text-sky-300" />
              <div>
                <div className="text-xs text-sky-200 font-semibold">مؤقت الراحة الذكي · {restLabel}</div>
                <div className="font-mono tabular-nums text-2xl font-bold text-white">
                  {formatTimeMMSS(restRemaining)}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRestRemaining((r) => Math.max(0, r - 15))}
                className="min-h-[40px] px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-mono text-slate-200 cursor-pointer"
              >
                -15ث
              </button>
              <button
                type="button"
                onClick={() => {
                  setRestRemaining((r) => r + 15);
                  setRestTotal((t) => Math.max(t, restRemaining + 15));
                }}
                className="min-h-[40px] px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-mono text-slate-200 cursor-pointer"
              >
                +15ث
              </button>
              <button
                type="button"
                onClick={() => setRestPaused((p) => !p)}
                className="min-h-[40px] w-10 rounded-xl bg-sky-500/20 border border-sky-400/30 text-sky-200 flex items-center justify-center cursor-pointer"
                aria-label={restPaused ? 'تشغيل' : 'إيقاف'}
              >
                {restPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setRestRemaining(0)}
                className="min-h-[40px] px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs text-slate-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>تخطي</span>
              </button>
            </div>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-sky-400 rounded-full transition-all duration-300"
              style={{width: `${restTotal > 0 ? Math.min(100, (restRemaining / restTotal) * 100) : 0}%`}}
            />
          </div>
        </div>
      )}

      {/* Weekly Day Switcher */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {activePlan.days.map((day, idx) => {
          const active = idx === activeDayIndex;
          return (
            <button
              key={day.id}
              type="button"
              onClick={() => onSelectDay(idx)}
              className={`min-h-[44px] px-4 rounded-xl border text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                active
                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                  : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              {day.title}
            </button>
          );
        })}
      </div>

      {/* Selected Day Info & Start CTA */}
      {currentDay && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm text-slate-300">
              <span>{currentDay.focusMuscles}</span>
              <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
              <span>{currentDay.exercises.length} تمارين</span>
              <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
              <span>~{currentDay.estimatedMinutes} دقيقة</span>
            </div>
            {!isCurrentDayActive && (
              <button
                type="button"
                onClick={() => onStartSession(activeDayIndex)}
                className="min-h-[46px] px-6 rounded-xl emerald-btn text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>بدء جلسة هذا اليوم</span>
              </button>
            )}
          </div>

          {/* Tactical Tip */}
          <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] px-4 py-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
            <span className="font-bold text-emerald-300 ml-1.5">نصيحة الجدول:</span>
            {activePlan.tacticalTip}
          </div>

          {/* Exercise Cards */}
          <div className="grid grid-cols-1 gap-4">
            {currentDay.exercises.map((ex, idx) => {
              const sets = getSetsForExercise(ex);
              const doneSets = sets.filter((s) => s.completed).length;

              return (
                <div key={ex.id} className="glass-surface rounded-3xl p-5 space-y-4">
                  {/* Card Top */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <h3 className="font-display text-lg font-extrabold text-white leading-snug">
                        <span className="font-mono text-emerald-400 ml-2">{idx + 1}.</span>
                        {ex.nameAr}
                      </h3>
                      <p className="text-xs text-slate-400">
                        <span>{ex.nameEn}</span>
                        <span className="mx-2" aria-hidden="true">·</span>
                        <span className="text-emerald-300/90">{ex.muscleGroup}</span>
                        <span className="mx-2" aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{ex.sets} × {ex.reps}</span>
                        <span className="mx-2" aria-hidden="true">·</span>
                        <span>راحة <span className="font-mono tabular-nums">{ex.restSeconds}ث</span></span>
                      </p>
                      {ex.notes && <p className="text-xs text-slate-400 pt-0.5">{ex.notes}</p>}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startRestTimer(ex.restSeconds, ex.nameAr)}
                        className="min-h-[42px] px-3 rounded-xl border border-white/12 bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                        title="تشغيل مؤقت الراحة"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-sky-400" />
                        <span className="font-mono tabular-nums">{ex.restSeconds}ث</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenTechnique(ex)}
                        className="min-h-[42px] px-4 rounded-xl border border-emerald-400/35 bg-emerald-500/12 hover:bg-emerald-500/22 text-emerald-200 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                      >
                        <Eye className="w-4 h-4" />
                        <span>عرض التكنيك</span>
                      </button>
                    </div>
                  </div>

                  {/* Interactive Sets Table */}
                  {isCurrentDayActive && (
                    <div className="space-y-2 pt-2 border-t border-white/[0.07]">
                      <div className="grid grid-cols-12 gap-2 text-[11px] text-slate-400 px-1">
                        <div className="col-span-2 text-center">مجموعة</div>
                        <div className="col-span-4 text-center">الوزن (كجم)</div>
                        <div className="col-span-4 text-center">العدّات</div>
                        <div className="col-span-2 text-center">إنجاز</div>
                      </div>
                      {sets.map((s, sIdx) => (
                        <div
                          key={s.setNumber}
                          className={`grid grid-cols-12 gap-2 items-center rounded-xl p-1.5 transition ${
                            s.completed ? 'bg-emerald-500/10' : 'bg-white/[0.02]'
                          }`}
                        >
                          <div className="col-span-2 text-center font-mono tabular-nums text-xs font-bold text-slate-300">
                            {s.setNumber}
                          </div>
                          <div className="col-span-4">
                            <input
                              type="number"
                              step="0.5"
                              min={0}
                              value={s.weightKg || ''}
                              placeholder={ex.suggestedWeight === 'وزن الجسم' ? 'جسم' : '0'}
                              onChange={(e) =>
                                onUpdateSet(ex.id, sIdx, {weightKg: Math.max(0, Number(e.target.value) || 0)})
                              }
                              className="w-full min-h-[40px] rounded-lg bg-black/40 border border-white/10 text-center font-mono tabular-nums text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-400/60"
                            />
                          </div>
                          <div className="col-span-4">
                            <input
                              type="number"
                              min={0}
                              value={s.reps || ''}
                              onChange={(e) =>
                                onUpdateSet(ex.id, sIdx, {reps: Math.max(0, Number(e.target.value) || 0)})
                              }
                              className="w-full min-h-[40px] rounded-lg bg-black/40 border border-white/10 text-center font-mono tabular-nums text-sm text-white focus:outline-none focus:border-emerald-400/60"
                            />
                          </div>
                          <div className="col-span-2 flex justify-center">
                            <button
                              type="button"
                              onClick={() => {
                                const nextDone = !s.completed;
                                onUpdateSet(ex.id, sIdx, {completed: nextDone});
                                if (nextDone) {
                                  startRestTimer(ex.restSeconds, ex.nameAr);
                                }
                              }}
                              className={`min-h-[40px] w-10 rounded-lg border flex items-center justify-center transition cursor-pointer ${
                                s.completed
                                  ? 'bg-emerald-500 border-emerald-400 text-[#04120d]'
                                  : 'bg-black/30 border-white/20 text-slate-400 hover:border-emerald-400/60'
                              }`}
                              aria-label={`تسجيل المجموعة ${s.setNumber}`}
                            >
                              <Check className="w-4 h-4 stroke-[3]" />
                            </button>
                          </div>
                        </div>
                      ))}
                      <div className="text-[11px] text-slate-400 text-left font-mono tabular-nums pt-1">
                        مكتمل: {doneSets}/{sets.length}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
