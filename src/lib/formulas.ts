import type {ActivityLevel, ComputedTargets, Gender, GoalType} from '../types';

export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  very_active: 1.725,
  athlete: 1.9,
};

export const ACTIVITY_LABELS: Record<ActivityLevel, {label: string; desc: string}> = {
  sedentary: {label: 'خامل', desc: 'عمل مكتبي وقليل الحركة'},
  light: {label: 'نشاط خفيف', desc: 'مشي خفيف أو تمرين 1-2 يوم'},
  moderate: {label: 'نشاط متوسط', desc: 'تمرين منتظم 3-4 أيام أسبوعياً'},
  very_active: {label: 'نشط جداً', desc: 'تمرين قوي 5-6 أيام أو عمل بدني'},
  athlete: {label: 'رياضي', desc: 'تدريب مكثف يومياً أو مرتين يومياً'},
};

export const GOAL_LABELS: Record<GoalType, {label: string; desc: string}> = {
  cut: {label: 'تنشيف وخسارة دهون', desc: 'عجز سعري مدروس مع الحفاظ على العضلات'},
  bulk: {label: 'تضخيم وبناء عضل', desc: 'فائض سعري نظيف لدعم القوة والنمو'},
  maintain: {label: 'ثبات ولياقة عامة', desc: 'توازن السعرات لتحسين الأداء والتركيب'},
};

/**
 * Calculates daily fitness targets using the Mifflin-St Jeor equation.
 */
export function calculateMifflinTargets(params: {
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  goal: GoalType;
  workoutDaysPerWeek: number;
}): ComputedTargets {
  const {gender, age, heightCm, weightKg, targetWeightKg, activityLevel, goal, workoutDaysPerWeek} = params;

  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  const bmr = Math.round(gender === 'male' ? base + 5 : base - 161);
  const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel]);

  let calories = tdee;
  let weeklyDeltaKg = 0;

  if (goal === 'cut') {
    const deficit = weightKg > 95 ? 550 : weightKg > 75 ? 450 : 380;
    const minFloor = gender === 'male' ? 1450 : 1200;
    calories = Math.max(minFloor, tdee - deficit);
    weeklyDeltaKg = -Number((((tdee - calories) * 7) / 7700).toFixed(2));
  } else if (goal === 'bulk') {
    const surplus = 320;
    calories = tdee + surplus;
    weeklyDeltaKg = Number(((surplus * 7) / 7700).toFixed(2));
  } else {
    calories = tdee;
    weeklyDeltaKg = 0;
  }

  // Protein: higher during cut for muscle preservation
  const proteinPerKg = goal === 'cut' ? 2.1 : goal === 'bulk' ? 1.8 : 1.7;
  const proteinG = Math.round(Math.min(260, Math.max(70, weightKg * proteinPerKg)));

  // Fat: ~25% of calories (minimum ~0.7g/kg)
  const fatFromPct = (calories * 0.25) / 9;
  const fatMin = weightKg * 0.7;
  const fatG = Math.round(Math.max(40, Math.max(fatFromPct, fatMin)));

  // Remaining calories go to carbs
  const remainingCalories = Math.max(200, calories - proteinG * 4 - fatG * 9);
  const carbsG = Math.round(remainingCalories / 4);

  // Water: 35ml per kg + bonus for workout days
  const activityBonus = workoutDaysPerWeek >= 5 ? 500 : workoutDaysPerWeek >= 3 ? 350 : 200;
  const waterMl = Math.round((weightKg * 35 + activityBonus) / 100) * 100;

  // Daily steps target
  const stepsTarget = goal === 'cut' ? 10000 : goal === 'bulk' ? 7500 : 8500;

  // Estimated weeks to reach target weight
  const diffKg = Math.abs(targetWeightKg - weightKg);
  const absWeeklyRate = Math.abs(weeklyDeltaKg);
  const estimatedWeeks =
    goal === 'maintain' || diffKg < 0.5 || absWeeklyRate === 0
      ? 0
      : Math.max(1, Math.round(diffKg / absWeeklyRate));

  return {
    bmr,
    tdee,
    calories,
    proteinG,
    carbsG,
    fatG,
    waterMl,
    stepsTarget,
    estimatedWeeks,
    weeklyDeltaKg,
  };
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatTimeMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatArabicDate(isoDate: string): string {
  try {
    const [y, m, d] = isoDate.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    return new Intl.DateTimeFormat('ar-EG', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(date);
  } catch {
    return isoDate;
  }
}

export function formatShortDate(isoDate: string): string {
  try {
    const [, m, d] = isoDate.split('-').map(Number);
    return `${d}/${m}`;
  } catch {
    return isoDate;
  }
}

export function getPastDates(days: number): string[] {
  const out: string[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    out.push(`${y}-${m}-${day}`);
  }
  return out;
}

export function playRestEndChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const playTone = (freq: number, startOffset: number, dur: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startOffset + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + startOffset);
      osc.stop(ctx.currentTime + startOffset + dur + 0.02);
    };
    playTone(660, 0, 0.16);
    playTone(880, 0.2, 0.24);
  } catch {
    // Ignore audio context errors when browser blocks autoplay
  }
}

export async function hashPasswordWithSalt(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const data = enc.encode(`${salt}:${password}`);
  const buffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function safeId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}
