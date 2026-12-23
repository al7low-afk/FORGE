import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  Dumbbell,
  Home,
  MessageSquare,
  Settings,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import type {
  ActiveWorkoutSession,
  AppState,
  ChatMessage,
  CompletedSetLog,
  CompletedWorkoutRecord,
  Exercise,
  LocalAccount,
  MealEntry,
  TabId,
  UserProfile,
  WorkoutPlan,
} from './types';
import {
  createInitialState,
  getOrCreateDailyLog,
  loadAppState,
  saveAppState,
  STORAGE_KEY,
} from './lib/storage';
import {formatTimeMMSS, getTodayISO, safeId} from './lib/formulas';
import {AuthOnboarding} from './components/AuthOnboarding';
import {HomeView} from './components/HomeView';
import {WorkoutView} from './components/WorkoutView';
import {NutritionView} from './components/NutritionView';
import {ProgressView} from './components/ProgressView';
import {ApolloChatView} from './components/ApolloChatView';
import {SettingsView} from './components/SettingsView';
import {TechniqueViewerModal} from './components/TechniqueViewerModal';
import {OfflineIndicator, PWAInstallButton} from './components/PWAWidgets';

const NAV_ITEMS: Array<{id: TabId; label: string; shortLabel: string; icon: React.ComponentType<{className?: string}>}> = [
  {id: 'home', label: 'الرئيسية', shortLabel: 'الرئيسية', icon: Home},
  {id: 'workout', label: 'التمرين', shortLabel: 'التمرين', icon: Dumbbell},
  {id: 'nutrition', label: 'التغذية', shortLabel: 'التغذية', icon: Utensils},
  {id: 'progress', label: 'التقدم', shortLabel: 'التقدم', icon: TrendingUp},
  {id: 'apollo', label: 'MAER', shortLabel: 'MAER', icon: MessageSquare},
  {id: 'settings', label: 'الملف والإعدادات', shortLabel: 'الإعدادات', icon: Settings},
];

const MOBILE_NAV_ITEMS = NAV_ITEMS.slice(0, 5);

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [selectedTechnique, setSelectedTechnique] = useState<Exercise | null>(null);
  const [openGeneratorFlag, setOpenGeneratorFlag] = useState(false);
  const [sessionElapsed, setSessionElapsed] = useState(0);

  // Persist every state change automatically to localStorage
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Live session timer ticker
  useEffect(() => {
    const session = state.activeSession;
    if (!session) {
      setSessionElapsed(0);
      return;
    }

    const computeElapsed = () => {
      if (session.isPaused) return session.elapsedPausedSeconds;
      return session.elapsedPausedSeconds + Math.floor((Date.now() - session.startedAt) / 1000);
    };

    setSessionElapsed(computeElapsed());
    if (session.isPaused) return;

    const id = window.setInterval(() => {
      setSessionElapsed(computeElapsed());
    }, 1000);

    return () => window.clearInterval(id);
  }, [state.activeSession]);

  const today = getTodayISO();
  const todayLog = useMemo(() => getOrCreateDailyLog(state, today), [state, today]);

  const todayNutrition = useMemo(() => {
    return state.meals
      .filter((m) => m.date === today)
      .reduce(
        (acc, m) => ({
          calories: acc.calories + m.calories,
          protein: acc.protein + m.protein,
        }),
        {calories: 0, protein: 0}
      );
  }, [state.meals, today]);

  // Auth & Onboarding handlers
  const handleRegisterAccount = useCallback((account: LocalAccount) => {
    setState((prev) => ({
      ...prev,
      accounts: [...prev.accounts, account],
      currentAccountId: account.identifier,
    }));
  }, []);

  const handleSignInAccount = useCallback((identifier: string) => {
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      currentAccountId: identifier,
    }));
  }, []);

  const handleCompleteOnboarding = useCallback((profile: UserProfile, isGuest: boolean) => {
    setState((prev) => {
      const todayIso = getTodayISO();
      const hasTodayWeight = prev.weightHistory.some((w) => w.date === todayIso);
      const nextWeights = hasTodayWeight
        ? prev.weightHistory.map((w) =>
            w.date === todayIso ? {...w, weightKg: profile.weightKg} : w
          )
        : [
            ...prev.weightHistory,
            {
              id: safeId('w'),
              date: todayIso,
              weightKg: profile.weightKg,
              note: 'وزن البداية',
            },
          ];

      return {
        ...prev,
        isAuthenticated: true,
        currentAccountId: isGuest ? 'guest@forge.local' : prev.currentAccountId || profile.emailOrUsername,
        profile: {...profile, isGuest, onboardingCompleted: true},
        weightHistory: nextWeights,
      };
    });
    setActiveTab('home');
  }, []);

  // Home & Daily Log handlers
  const handleUpdateWater = useCallback((deltaMl: number) => {
    setState((prev) => {
      const date = getTodayISO();
      const current = getOrCreateDailyLog(prev, date);
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [date]: {
            ...current,
            waterMl: Math.max(0, current.waterMl + deltaMl),
          },
        },
      };
    });
  }, []);

  const handleUpdateSteps = useCallback((nextSteps: number) => {
    setState((prev) => {
      const date = getTodayISO();
      const current = getOrCreateDailyLog(prev, date);
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [date]: {
            ...current,
            steps: Math.max(0, Math.round(nextSteps)),
          },
        },
      };
    });
  }, []);

  const handleToggleSupplement = useCallback((id: string) => {
    setState((prev) => {
      const date = getTodayISO();
      const current = getOrCreateDailyLog(prev, date);
      const exists = current.completedSupplementIds.includes(id);
      const nextIds = exists
        ? current.completedSupplementIds.filter((x) => x !== id)
        : [...current.completedSupplementIds, id];
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [date]: {
            ...current,
            completedSupplementIds: nextIds,
          },
        },
      };
    });
  }, []);

  const handleAddSupplement = useCallback((name: string, dose: string, timing: string) => {
    setState((prev) => ({
      ...prev,
      supplements: [
        ...prev.supplements,
        {id: safeId('sup'), name, dose, timing},
      ],
    }));
  }, []);

  // Weight handlers
  const handleAddWeight = useCallback((weightKg: number, date: string, note?: string) => {
    setState((prev) => {
      const entry = {id: safeId('w'), date, weightKg, note};
      const existingIdx = prev.weightHistory.findIndex((w) => w.date === date);
      const nextHistory =
        existingIdx >= 0
          ? prev.weightHistory.map((w, i) => (i === existingIdx ? {...w, weightKg, note: note ?? w.note} : w))
          : [...prev.weightHistory, entry];

      const sorted = [...nextHistory].sort((a, b) => a.date.localeCompare(b.date));
      const latest = sorted[sorted.length - 1];

      return {
        ...prev,
        weightHistory: nextHistory,
        profile: prev.profile
          ? {
              ...prev.profile,
              weightKg: latest ? latest.weightKg : weightKg,
            }
          : prev.profile,
      };
    });
  }, []);

  const handleDeleteWeight = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      weightHistory: prev.weightHistory.filter((w) => w.id !== id),
    }));
  }, []);

  // Workout handlers
  const handleStartSession = useCallback((dayIndex: number) => {
    setState((prev) => {
      const day = prev.activePlan.days[dayIndex] || prev.activePlan.days[0];
      if (!day) return prev;
      const exerciseProgress: Record<string, CompletedSetLog[]> = {};
      for (const ex of day.exercises) {
        const defaultReps = parseInt(ex.reps, 10) || 10;
        exerciseProgress[ex.id] = Array.from({length: ex.sets}, (_, i) => ({
          setNumber: i + 1,
          weightKg: 0,
          reps: defaultReps,
          completed: false,
        }));
      }
      const newSession: ActiveWorkoutSession = {
        planId: prev.activePlan.id,
        dayId: day.id,
        dayTitle: day.title,
        startedAt: Date.now(),
        elapsedPausedSeconds: 0,
        isPaused: false,
        exerciseProgress,
      };
      return {
        ...prev,
        activeDayIndex: dayIndex,
        activeSession: newSession,
      };
    });
  }, []);

  const handleTogglePauseSession = useCallback(() => {
    setState((prev) => {
      const s = prev.activeSession;
      if (!s) return prev;
      if (s.isPaused) {
        return {
          ...prev,
          activeSession: {
            ...s,
            isPaused: false,
            startedAt: Date.now(),
          },
        };
      }
      const added = Math.floor((Date.now() - s.startedAt) / 1000);
      return {
        ...prev,
        activeSession: {
          ...s,
          isPaused: true,
          elapsedPausedSeconds: s.elapsedPausedSeconds + Math.max(0, added),
        },
      };
    });
  }, []);

  const handleCancelSession = useCallback(() => {
    setState((prev) => ({...prev, activeSession: null}));
  }, []);

  const handleUpdateSet = useCallback(
    (exerciseId: string, setIndex: number, patch: Partial<CompletedSetLog>) => {
      setState((prev) => {
        const s = prev.activeSession;
        if (!s) return prev;
        const currentSets = s.exerciseProgress[exerciseId] || [];
        const updatedSets = currentSets.map((row, idx) =>
          idx === setIndex ? {...row, ...patch} : row
        );
        return {
          ...prev,
          activeSession: {
            ...s,
            exerciseProgress: {
              ...s.exerciseProgress,
              [exerciseId]: updatedSets,
            },
          },
        };
      });
    },
    []
  );

  const handleCompleteSession = useCallback(() => {
    setState((prev) => {
      const s = prev.activeSession;
      if (!s) return prev;
      const durationSeconds = s.isPaused
        ? s.elapsedPausedSeconds
        : s.elapsedPausedSeconds + Math.max(0, Math.floor((Date.now() - s.startedAt) / 1000));

      let completedSets = 0;
      let totalSets = 0;
      let totalVolumeKg = 0;
      for (const rows of Object.values(s.exerciseProgress)) {
        totalSets += rows.length;
        for (const r of rows) {
          if (r.completed) {
            completedSets += 1;
            totalVolumeKg += (Number(r.weightKg) || 0) * (Number(r.reps) || 0);
          }
        }
      }

      const record: CompletedWorkoutRecord = {
        id: safeId('wk'),
        date: getTodayISO(),
        dayTitle: s.dayTitle,
        planName: prev.activePlan.name,
        durationSeconds,
        completedSets,
        totalSets,
        totalVolumeKg: Math.round(totalVolumeKg),
      };

      const nextDayIndex = (prev.activeDayIndex + 1) % Math.max(1, prev.activePlan.days.length);

      return {
        ...prev,
        activeSession: null,
        activeDayIndex: nextDayIndex,
        workoutHistory: [record, ...prev.workoutHistory],
      };
    });
  }, []);

  const handleActivatePlan = useCallback((plan: WorkoutPlan) => {
    setState((prev) => ({
      ...prev,
      activePlan: plan,
      activeDayIndex: 0,
      activeSession: null,
    }));
  }, []);

  // Nutrition handlers
  const handleAddMeal = useCallback((meal: MealEntry) => {
    setState((prev) => ({
      ...prev,
      meals: [meal, ...prev.meals],
    }));
  }, []);

  const handleDeleteMeal = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      meals: prev.meals.filter((m) => m.id !== id),
    }));
  }, []);

  // Chat handlers
  const handleAppendMessages = useCallback((newMessages: ChatMessage[]) => {
    setState((prev) => ({
      ...prev,
      chatMessages: [...prev.chatMessages, ...newMessages],
    }));
  }, []);

  const handleClearMessages = useCallback(() => {
    setState((prev) => ({...prev, chatMessages: []}));
  }, []);

  // Profile / Settings / Import / Reset handlers
  const handleUpdateProfile = useCallback((nextProfile: UserProfile) => {
    setState((prev) => ({...prev, profile: nextProfile}));
  }, []);

  const handleImportState = useCallback((imported: AppState) => {
    setState({...imported, isAuthenticated: true});
  }, []);

  const handleSignOut = useCallback(() => {
    setState((prev) => ({...prev, isAuthenticated: false}));
  }, []);

  const handleResetAllData = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setState(createInitialState());
    setActiveTab('home');
  }, []);

  // Gate on Auth / Onboarding
  if (!state.isAuthenticated || !state.profile || !state.profile.onboardingCompleted) {
    return (
      <>
        <AuthOnboarding
          accounts={state.accounts}
          initialProfile={state.profile}
          startInOnboarding={state.isAuthenticated && (!state.profile || !state.profile.onboardingCompleted)}
          onRegisterAccount={handleRegisterAccount}
          onSignInAccount={handleSignInAccount}
          onCompleteOnboarding={handleCompleteOnboarding}
        />
        <OfflineIndicator />
      </>
    );
  }

  const profile = state.profile;
  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'FORGE';

  return (
    <div className="min-h-screen app-canvas text-slate-100 flex">
      {/* Desktop Right RTL Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:right-0 z-30 glass-surface border-l border-white/[0.08] border-y-0 border-r-0">
        <div className="px-6 py-5 flex items-center gap-3 border-b border-white/[0.07]">
          <img src="/icon.svg" alt="FORGE" className="w-9 h-9 rounded-xl border border-emerald-400/25 shrink-0" />
          <span className="font-display text-xl font-extrabold text-white tracking-tight whitespace-nowrap">
            FORGE
          </span>
        </div>

        <nav className="flex-1 p-3.5 space-y-1 overflow-y-auto" aria-label="التنقل الرئيسي">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[46px] px-4 rounded-xl flex items-center gap-3 text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-emerald-500/18 text-emerald-200 border border-emerald-400/30'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/[0.07] space-y-3">
          <PWAInstallButton className="w-full" />
          <div className="px-2 flex items-center justify-between text-xs text-slate-400">
            <span className="truncate font-medium text-slate-200">{profile.name}</span>
            <span className="font-mono tabular-nums text-emerald-300 shrink-0">{profile.weightKg} كجم</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:mr-64 flex flex-col min-h-screen min-w-0">
        {/* Compact Sticky Top Bar */}
        <header className="sticky top-0 z-20 h-14 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 bg-[#050908]/80 backdrop-blur-xl border-b border-white/[0.07]">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/icon.svg" alt="FORGE" className="lg:hidden w-7 h-7 rounded-lg border border-emerald-400/25 shrink-0" />
            <span className="font-display text-base sm:text-lg font-extrabold text-white truncate">
              {activeNavLabel}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {state.activeSession && (
              <button
                type="button"
                onClick={() => setActiveTab('workout')}
                className="min-h-[36px] px-3 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 font-mono tabular-nums text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                {formatTimeMMSS(sessionElapsed)}
              </button>
            )}

            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`lg:hidden min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center border transition cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-white/[0.04] border-white/10 text-slate-300'
              }`}
              aria-label="الملف والإعدادات"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 pb-24 lg:pb-10">
          {activeTab === 'home' && (
            <HomeView
              profile={profile}
              activePlan={state.activePlan}
              activeDayIndex={state.activeDayIndex}
              activeSession={state.activeSession}
              sessionElapsedSeconds={sessionElapsed}
              todayLog={todayLog}
              supplements={state.supplements}
              todayCalories={todayNutrition.calories}
              todayProtein={todayNutrition.protein}
              onUpdateWater={handleUpdateWater}
              onUpdateSteps={handleUpdateSteps}
              onToggleSupplement={handleToggleSupplement}
              onAddSupplement={handleAddSupplement}
              onQuickLogWeight={(w) => handleAddWeight(w, today)}
              onStartOrResumeWorkout={() => {
                if (!state.activeSession) {
                  handleStartSession(state.activeDayIndex);
                }
                setActiveTab('workout');
              }}
              onNavigate={setActiveTab}
              onOpenAIGenerator={() => {
                setOpenGeneratorFlag(true);
                setActiveTab('workout');
              }}
            />
          )}

          {activeTab === 'workout' && (
            <WorkoutView
              profile={profile}
              activePlan={state.activePlan}
              activeDayIndex={state.activeDayIndex}
              activeSession={state.activeSession}
              sessionElapsedSeconds={sessionElapsed}
              showGeneratorInitially={openGeneratorFlag}
              onClearGeneratorFlag={() => setOpenGeneratorFlag(false)}
              onSelectDay={(idx) => setState((prev) => ({...prev, activeDayIndex: idx}))}
              onStartSession={handleStartSession}
              onTogglePauseSession={handleTogglePauseSession}
              onCancelSession={handleCancelSession}
              onCompleteSession={handleCompleteSession}
              onUpdateSet={handleUpdateSet}
              onActivatePlan={handleActivatePlan}
              onOpenTechnique={(ex) => setSelectedTechnique(ex)}
            />
          )}

          {activeTab === 'nutrition' && (
            <NutritionView
              profile={profile}
              meals={state.meals}
              onAddMeal={handleAddMeal}
              onDeleteMeal={handleDeleteMeal}
            />
          )}

          {activeTab === 'progress' && (
            <ProgressView
              state={state}
              profile={profile}
              weightHistory={state.weightHistory}
              workoutHistory={state.workoutHistory}
              meals={state.meals}
              dailyLogs={state.dailyLogs}
              onAddWeight={handleAddWeight}
              onDeleteWeight={handleDeleteWeight}
              onImportState={handleImportState}
            />
          )}

          {activeTab === 'apollo' && (
            <ApolloChatView
              profile={profile}
              activePlan={state.activePlan}
              todayCalories={todayNutrition.calories}
              messages={state.chatMessages}
              onAppendMessages={handleAppendMessages}
              onClearMessages={handleClearMessages}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              profile={profile}
              onUpdateProfile={handleUpdateProfile}
              onSignOut={handleSignOut}
              onResetAllData={handleResetAllData}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Navigation (5 tabs, <= 64px height) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#070d0b]/92 backdrop-blur-xl border-t border-white/[0.08] pb-safe"
        aria-label="التنقل السفلي"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {MOBILE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                  active ? 'text-emerald-300' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-semibold whitespace-nowrap">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Interactive Biomechanical Technique Viewer Modal */}
      <TechniqueViewerModal
        exercise={selectedTechnique}
        onClose={() => setSelectedTechnique(null)}
      />

      {/* Offline Status Banner */}
      <OfflineIndicator />
    </div>
  );
}
