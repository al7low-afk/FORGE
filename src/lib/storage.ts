import type {AppState, DailyLog, WorkoutPlan} from '../types';
import {DEFAULT_SUPPLEMENTS, DEFAULT_WORKOUT_PLAN} from './defaultData';
import {getTodayISO} from './formulas';

export const STORAGE_KEY = 'threez_fit_state_v1';

export function createInitialState(): AppState {
  const today = getTodayISO();
  return {
    version: 1,
    isAuthenticated: false,
    currentAccountId: null,
    accounts: [],
    profile: null,
    activePlan: DEFAULT_WORKOUT_PLAN,
    activeDayIndex: 0,
    activeSession: null,
    meals: [],
    supplements: DEFAULT_SUPPLEMENTS,
    dailyLogs: {
      [today]: {
        date: today,
        waterMl: 0,
        steps: 0,
        completedSupplementIds: [],
      },
    },
    weightHistory: [],
    workoutHistory: [],
    chatMessages: [],
  };
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || typeof parsed !== 'object') return createInitialState();

    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
      meals: Array.isArray(parsed.meals) ? parsed.meals : [],
      supplements:
        Array.isArray(parsed.supplements) && parsed.supplements.length > 0
          ? parsed.supplements
          : DEFAULT_SUPPLEMENTS,
      dailyLogs: parsed.dailyLogs && typeof parsed.dailyLogs === 'object' ? parsed.dailyLogs : base.dailyLogs,
      weightHistory: Array.isArray(parsed.weightHistory) ? parsed.weightHistory : [],
      workoutHistory: Array.isArray(parsed.workoutHistory) ? parsed.workoutHistory : [],
      chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : [],
      activePlan: isValidWorkoutPlan(parsed.activePlan) ? parsed.activePlan : DEFAULT_WORKOUT_PLAN,
      activeDayIndex: typeof parsed.activeDayIndex === 'number' ? Math.max(0, parsed.activeDayIndex) : 0,
    };
  } catch {
    return createInitialState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Handle storage quota limits gracefully
  }
}

export function getOrCreateDailyLog(state: AppState, date: string): DailyLog {
  return (
    state.dailyLogs[date] ?? {
      date,
      waterMl: 0,
      steps: 0,
      completedSupplementIds: [],
    }
  );
}

export function isValidWorkoutPlan(plan: unknown): plan is WorkoutPlan {
  if (!plan || typeof plan !== 'object') return false;
  const p = plan as Partial<WorkoutPlan>;
  return typeof p.name === 'string' && Array.isArray(p.days) && p.days.length > 0;
}

export function exportStateAsJson(state: AppState): void {
  // Never export raw password hashes unnecessarily if not needed? Actually keeping accounts lets full restore work seamlessly.
  const payload = {
    app: 'FORGE',
    exportedAt: new Date().toISOString(),
    data: state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {type: 'application/json;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `forge-backup-${getTodayISO()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedJson(text: string): {ok: true; state: AppState} | {ok: false; error: string} {
  try {
    const parsed = JSON.parse(text);
    const candidate =
      (parsed?.app === 'FORGE' || parsed?.app === '3Z Fit') && parsed?.data ? parsed.data : parsed;
    if (!candidate || typeof candidate !== 'object') {
      return {ok: false, error: 'صيغة الملف غير صالحة.'};
    }

    const hasRecognizedField =
      'profile' in candidate ||
      'meals' in candidate ||
      'weightHistory' in candidate ||
      'activePlan' in candidate ||
      'workoutHistory' in candidate;

    if (!hasRecognizedField) {
      return {ok: false, error: 'هذا الملف لا يحتوي على بيانات نسخ احتياطي لتطبيق FORGE.'};
    }

    const base = createInitialState();
    const merged: AppState = {
      ...base,
      ...candidate,
      accounts: Array.isArray(candidate.accounts) ? candidate.accounts : [],
      meals: Array.isArray(candidate.meals) ? candidate.meals : [],
      supplements:
        Array.isArray(candidate.supplements) && candidate.supplements.length > 0
          ? candidate.supplements
          : DEFAULT_SUPPLEMENTS,
      dailyLogs:
        candidate.dailyLogs && typeof candidate.dailyLogs === 'object' ? candidate.dailyLogs : base.dailyLogs,
      weightHistory: Array.isArray(candidate.weightHistory) ? candidate.weightHistory : [],
      workoutHistory: Array.isArray(candidate.workoutHistory) ? candidate.workoutHistory : [],
      chatMessages: Array.isArray(candidate.chatMessages) ? candidate.chatMessages : [],
      activePlan: isValidWorkoutPlan(candidate.activePlan) ? candidate.activePlan : DEFAULT_WORKOUT_PLAN,
    };

    return {ok: true, state: merged};
  } catch {
    return {ok: false, error: 'تعذّر قراءة ملف JSON. تأكد من سلامة الملف.'};
  }
}
