export type MovementKey =
  | 'bench_press'
  | 'push_up'
  | 'squat'
  | 'deadlift'
  | 'pull_up'
  | 'row'
  | 'overhead_press'
  | 'lateral_raise'
  | 'bicep_curl'
  | 'tricep_ext'
  | 'lunge'
  | 'plank'
  | 'leg_press';

export type Gender = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'very_active' | 'athlete';
export type GoalType = 'cut' | 'bulk' | 'maintain';
export type TrainingLevel = 'beginner' | 'intermediate' | 'advanced';
export type TrainingStyle = 'calisthenics' | 'machines' | 'free_weights' | 'hybrid';
export type MealCategory = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type TabId = 'home' | 'workout' | 'nutrition' | 'progress' | 'apollo' | 'settings';

export interface ExerciseChecklist {
  setup: string;
  path: string;
  breathing: string;
  mistakes: string;
}

export interface Exercise {
  id: string;
  nameAr: string;
  nameEn: string;
  muscleGroup: string;
  movementKey: MovementKey;
  sets: number;
  reps: string;
  restSeconds: number;
  suggestedWeight: string;
  notes?: string;
  youtubeQuery: string;
  checklist: ExerciseChecklist;
}

export interface WorkoutDay {
  id: string;
  title: string;
  focusMuscles: string;
  estimatedMinutes: number;
  exercises: Exercise[];
}

export interface WorkoutPlan {
  id: string;
  name: string;
  splitLabel: string;
  description: string;
  tacticalTip: string;
  createdAt: string;
  isAIGenerated: boolean;
  days: WorkoutDay[];
}

export interface ComputedTargets {
  bmr: number;
  tdee: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  waterMl: number;
  stepsTarget: number;
  estimatedWeeks: number;
  weeklyDeltaKg: number;
}

export interface UserProfile {
  name: string;
  emailOrUsername: string;
  isGuest: boolean;
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  goal: GoalType;
  workoutDaysPerWeek: number;
  onboardingCompleted: boolean;
  targets: ComputedTargets;
  updatedAt: string;
}

export interface LocalAccount {
  identifier: string;
  name: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

export interface MealEntry {
  id: string;
  date: string; // YYYY-MM-DD
  category: MealCategory;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  time: string;
}

export interface DailySupplement {
  id: string;
  name: string;
  dose: string;
  timing: string;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  waterMl: number;
  steps: number;
  completedSupplementIds: string[];
}

export interface WeightEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  note?: string;
}

export interface CompletedSetLog {
  setNumber: number;
  weightKg: number;
  reps: number;
  completed: boolean;
}

export interface ActiveWorkoutSession {
  planId: string;
  dayId: string;
  dayTitle: string;
  startedAt: number; // timestamp ms
  elapsedPausedSeconds: number;
  isPaused: boolean;
  exerciseProgress: Record<string, CompletedSetLog[]>;
}

export interface CompletedWorkoutRecord {
  id: string;
  date: string; // YYYY-MM-DD
  dayTitle: string;
  planName: string;
  durationSeconds: number;
  completedSets: number;
  totalSets: number;
  totalVolumeKg: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface AppState {
  version: number;
  isAuthenticated: boolean;
  currentAccountId: string | null;
  accounts: LocalAccount[];
  profile: UserProfile | null;
  activePlan: WorkoutPlan;
  activeDayIndex: number;
  activeSession: ActiveWorkoutSession | null;
  meals: MealEntry[];
  supplements: DailySupplement[];
  dailyLogs: Record<string, DailyLog>;
  weightHistory: WeightEntry[];
  workoutHistory: CompletedWorkoutRecord[];
  chatMessages: ChatMessage[];
}

export interface QuickMealSuggestion {
  id: string;
  name: string;
  category: MealCategory;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  portion: string;
}
