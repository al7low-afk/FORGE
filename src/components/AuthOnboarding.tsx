import React, {useMemo, useState} from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Check,
  Flame,
  Scale,
  User,
  Zap,
} from 'lucide-react';
import type {ActivityLevel, Gender, GoalType, LocalAccount, UserProfile} from '../types';
import {
  ACTIVITY_LABELS,
  GOAL_LABELS,
  calculateMifflinTargets,
  generateSalt,
  getTodayISO,
  hashPasswordWithSalt,
} from '../lib/formulas';

interface AuthOnboardingProps {
  accounts: LocalAccount[];
  initialProfile?: UserProfile | null;
  onRegisterAccount: (account: LocalAccount) => void;
  onSignInAccount: (identifier: string) => void;
  onCompleteOnboarding: (profile: UserProfile, isGuest: boolean) => void;
  startInOnboarding?: boolean;
}

type AuthMode = 'login' | 'signup';

const HERO_IMG = '/src/assets/images/hero_gym_emerald_1798028098568.jpg';

export const AuthOnboarding: React.FC<AuthOnboardingProps> = ({
  accounts,
  initialProfile,
  onRegisterAccount,
  onSignInAccount,
  onCompleteOnboarding,
  startInOnboarding = false,
}) => {
  const [stage, setStage] = useState<'auth' | 'onboarding'>(startInOnboarding ? 'onboarding' : 'auth');
  const [authMode, setAuthMode] = useState<AuthMode>('signup');
  const [authError, setAuthError] = useState('');
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);

  // Auth form fields
  const [fullName, setFullName] = useState(initialProfile?.name || '');
  const [identifier, setIdentifier] = useState(initialProfile?.emailOrUsername || '');
  const [password, setPassword] = useState('');
  const [isGuestFlow, setIsGuestFlow] = useState(false);

  // Onboarding wizard fields
  const [step, setStep] = useState(1);
  const [gender, setGender] = useState<Gender>(initialProfile?.gender || 'male');
  const [age, setAge] = useState(initialProfile?.age || 26);
  const [heightCm, setHeightCm] = useState(initialProfile?.heightCm || 176);
  const [weightKg, setWeightKg] = useState(initialProfile?.weightKg || 78);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(initialProfile?.activityLevel || 'moderate');
  const [goal, setGoal] = useState<GoalType>(initialProfile?.goal || 'cut');
  const [targetWeightKg, setTargetWeightKg] = useState(initialProfile?.targetWeightKg || 72);
  const [workoutDaysPerWeek, setWorkoutDaysPerWeek] = useState(initialProfile?.workoutDaysPerWeek || 4);

  const computedTargets = useMemo(
    () =>
      calculateMifflinTargets({
        gender,
        age: Math.max(12, Math.min(100, Number(age) || 25)),
        heightCm: Math.max(100, Math.min(250, Number(heightCm) || 175)),
        weightKg: Math.max(30, Math.min(300, Number(weightKg) || 75)),
        targetWeightKg: Math.max(30, Math.min(300, Number(targetWeightKg) || 75)),
        activityLevel,
        goal,
        workoutDaysPerWeek,
      }),
    [gender, age, heightCm, weightKg, targetWeightKg, activityLevel, goal, workoutDaysPerWeek]
  );

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    const cleanId = identifier.trim().toLowerCase();
    if (!cleanId) {
      setAuthError('يرجى إدخال البريد الإلكتروني أو اسم المستخدم.');
      return;
    }
    if (password.length < 4) {
      setAuthError('كلمة المرور يجب أن تكون 4 أحرف على الأقل.');
      return;
    }

    setIsSubmittingAuth(true);
    try {
      if (authMode === 'signup') {
        const cleanName = fullName.trim();
        if (!cleanName) {
          setAuthError('يرجى إدخال الاسم.');
          return;
        }
        const exists = accounts.some((a) => a.identifier.toLowerCase() === cleanId);
        if (exists) {
          setAuthError('هذا الحساب مسجل مسبقاً. يمكنك التبديل إلى تسجيل الدخول.');
          return;
        }
        const salt = generateSalt();
        const passwordHash = await hashPasswordWithSalt(password, salt);
        const newAccount: LocalAccount = {
          identifier: cleanId,
          name: cleanName,
          salt,
          passwordHash,
          createdAt: new Date().toISOString(),
        };
        onRegisterAccount(newAccount);
        setIsGuestFlow(false);
        setStage('onboarding');
        setStep(1);
      } else {
        const account = accounts.find((a) => a.identifier.toLowerCase() === cleanId);
        if (!account) {
          setAuthError('لم يتم العثور على هذا الحساب محلياً. أنشئ حساباً جديداً أو ادخل كضيف.');
          return;
        }
        const attemptHash = await hashPasswordWithSalt(password, account.salt);
        if (attemptHash !== account.passwordHash) {
          setAuthError('كلمة المرور غير صحيحة.');
          return;
        }
        onSignInAccount(account.identifier);
      }
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const handleGuestStart = () => {
    setFullName(initialProfile?.name || 'بطل FORGE');
    setIdentifier('guest@forge.local');
    setIsGuestFlow(true);
    setStage('onboarding');
    setStep(1);
  };

  const handleGoalChange = (nextGoal: GoalType) => {
    setGoal(nextGoal);
    if (nextGoal === 'cut' && targetWeightKg >= weightKg) {
      setTargetWeightKg(Math.max(40, Math.round(weightKg - 5)));
    } else if (nextGoal === 'bulk' && targetWeightKg <= weightKg) {
      setTargetWeightKg(Math.round(weightKg + 5));
    } else if (nextGoal === 'maintain') {
      setTargetWeightKg(weightKg);
    }
  };

  const finishOnboarding = () => {
    const profile: UserProfile = {
      name: fullName.trim() || 'بطل FORGE',
      emailOrUsername: identifier.trim() || 'guest@forge.local',
      isGuest: isGuestFlow,
      gender,
      age: Math.max(12, Math.min(100, Number(age) || 25)),
      heightCm: Math.max(100, Math.min(250, Number(heightCm) || 175)),
      weightKg: Math.max(30, Math.min(300, Number(weightKg) || 75)),
      targetWeightKg: Math.max(30, Math.min(300, Number(targetWeightKg) || weightKg)),
      activityLevel,
      goal,
      workoutDaysPerWeek,
      onboardingCompleted: true,
      targets: computedTargets,
      updatedAt: getTodayISO(),
    };
    onCompleteOnboarding(profile, isGuestFlow);
  };

  const proteinPct = Math.round(((computedTargets.proteinG * 4) / computedTargets.calories) * 100);
  const carbsPct = Math.round(((computedTargets.carbsG * 4) / computedTargets.calories) * 100);
  const fatPct = Math.max(5, 100 - proteinPct - carbsPct);

  return (
    <div className="min-h-screen app-canvas flex items-stretch">
      {/* Desktop Visual Split Panel */}
      <div className="hidden lg:flex lg:w-[46%] relative overflow-hidden border-l border-white/[0.07]">
        <img
          src={HERO_IMG}
          alt="استوديو تدريب رياضي داكن بإضاءة زمردية"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050908] via-[#050908]/55 to-[#050908]/35" />
        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <div className="flex items-center gap-3">
            <img src="/icon.svg" alt="FORGE" className="w-10 h-10 rounded-xl border border-emerald-400/25" />
            <span className="font-display text-2xl font-extrabold tracking-tight text-white">FORGE</span>
          </div>

          <div className="max-w-md space-y-6">
            <h1 className="font-display text-4xl font-extrabold leading-tight text-white" style={{textWrap: 'balance'}}>
              خطتك التدريبية والغذائية بدقة هندسية عربية
            </h1>
            <p className="text-base text-slate-300 leading-relaxed">
              تتبع ذكي للسعرات والماكروز، عارض تكنيك بيوميكانيكي متحرك لكل تمرين، وجداول مخصصة بالكامل عبر المساعد الذكي MAER.
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs text-emerald-300/90 pt-2 border-t border-white/10">
              <span>حفظ محلي تلقائي</span>
              <span aria-hidden="true">·</span>
              <span>يعمل بدون إنترنت (PWA)</span>
              <span aria-hidden="true">·</span>
              <span>نسخ احتياطي JSON</span>
            </div>
          </div>

          <div className="text-xs text-slate-400">
            معادلة Mifflin-St Jeor العلمية لحساب السعرات والماكروز والماء
          </div>
        </div>
      </div>

      {/* Interactive Auth / Onboarding Side */}
      <div className="flex-1 flex flex-col items-center justify-center p-5 sm:p-8 lg:p-12 overflow-y-auto">
        <div className="w-full max-w-lg">
          {/* Mobile Brand Header */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <img src="/icon.svg" alt="FORGE" className="w-9 h-9 rounded-xl border border-emerald-400/25" />
            <span className="font-display text-xl font-extrabold text-white">FORGE</span>
          </div>

          {stage === 'auth' ? (
            <div className="glass-surface rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="space-y-1.5">
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                  {authMode === 'signup' ? 'ابدأ رحلتك الآن' : 'مرحباً بعودتك'}
                </h2>
                <p className="text-sm text-slate-400">
                  تُحفظ بياناتك وحسابك محلياً على جهازك بخصوصية تامة.
                </p>
              </div>

              {/* Segmented Auth Mode Switch */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-white/[0.04] border border-white/[0.07]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signup');
                    setAuthError('');
                  }}
                  className={`min-h-[44px] rounded-xl text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                    authMode === 'signup'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  حساب جديد
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError('');
                  }}
                  className={`min-h-[44px] rounded-xl text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                    authMode === 'login'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  تسجيل الدخول
                </button>
              </div>

              <form onSubmit={(e) => void handleAuthSubmit(e)} className="space-y-4">
                {authMode === 'signup' && (
                  <div className="space-y-1.5">
                    <label htmlFor="auth-name" className="block text-xs font-medium text-slate-300">
                      الاسم الكامل
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="مثال: أحمد المنصوري"
                      className="w-full min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-4 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400/70 transition"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="auth-id" className="block text-xs font-medium text-slate-300">
                    البريد الإلكتروني أو اسم المستخدم
                  </label>
                  <input
                    id="auth-id"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="name@example.com"
                    dir="ltr"
                    className="w-full min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-4 text-sm text-left text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400/70 transition"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="auth-pass" className="block text-xs font-medium text-slate-300">
                    كلمة المرور
                  </label>
                  <input
                    id="auth-pass"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    dir="ltr"
                    className="w-full min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-4 text-sm text-left text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400/70 transition"
                  />
                </div>

                {authError && (
                  <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3.5 py-2.5">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="w-full min-h-[48px] rounded-xl emerald-btn text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <span>{authMode === 'signup' ? 'إنشاء الحساب والمتابعة' : 'دخول إلى حسابي'}</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </form>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-white/10" />
                <span className="mx-3 text-xs text-slate-500">أو</span>
                <div className="flex-grow border-t border-white/10" />
              </div>

              <button
                type="button"
                onClick={handleGuestStart}
                className="w-full min-h-[48px] rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-slate-100 text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Zap className="w-4 h-4 text-emerald-400" />
                <span>الدخول السريع كضيف</span>
              </button>
            </div>
          ) : (
            <div className="glass-surface rounded-3xl p-6 sm:p-8 space-y-6">
              {/* Step Indicator */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>إعداد الخطة الشخصية</span>
                  <span className="font-mono tabular-nums text-emerald-300">خطوة {step} / 4</span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[1, 2, 3, 4].map((s) => (
                    <div
                      key={s}
                      className={`h-1.5 rounded-full transition-colors ${
                        s <= step ? 'bg-emerald-400' : 'bg-white/10'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {step === 1 && (
                <div className="space-y-5">
                  <div className="space-y-1">
                    <h2 className="font-display text-2xl font-extrabold text-white flex items-center gap-2">
                      <User className="w-5 h-5 text-emerald-400" />
                      <span>البيانات الحالية</span>
                    </h2>
                    <p className="text-sm text-slate-400">نستخدم هذه القياسات لحساب معدل الحرق اليومي بدقة.</p>
                  </div>

                  {isGuestFlow && (
                    <div className="space-y-1.5">
                      <label htmlFor="guest-name" className="block text-xs font-medium text-slate-300">
                        الاسم الذي نناديك به
                      </label>
                      <input
                        id="guest-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full min-h-[46px] rounded-xl bg-black/40 border border-white/10 px-4 text-sm text-white focus:outline-none focus:border-emerald-400/70"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    {(['male', 'female'] as Gender[]).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGender(g)}
                        className={`min-h-[48px] rounded-2xl border text-sm font-semibold transition cursor-pointer ${
                          gender === g
                            ? 'bg-emerald-500/18 border-emerald-400/60 text-emerald-200'
                            : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.06]'
                        }`}
                      >
                        {g === 'male' ? 'ذكر' : 'أنثى'}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <label htmlFor="ob-age" className="block text-xs text-slate-300">العمر (سنة)</label>
                      <input
                        id="ob-age"
                        type="number"
                        min={12}
                        max={100}
                        value={age}
                        onChange={(e) => setAge(Number(e.target.value))}
                        className="w-full min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-3 text-center font-mono tabular-nums text-white focus:outline-none focus:border-emerald-400/70"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="ob-height" className="block text-xs text-slate-300">الطول (سم)</label>
                      <input
                        id="ob-height"
                        type="number"
                        min={100}
                        max={240}
                        value={heightCm}
                        onChange={(e) => setHeightCm(Number(e.target.value))}
                        className="w-full min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-3 text-center font-mono tabular-nums text-white focus:outline-none focus:border-emerald-400/70"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="ob-weight" className="block text-xs text-slate-300">الوزن (كجم)</label>
                      <input
                        id="ob-weight"
                        type="number"
                        step="0.1"
                        min={30}
                        max={250}
                        value={weightKg}
                        onChange={(e) => setWeightKg(Number(e.target.value))}
                        className="w-full min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-3 text-center font-mono tabular-nums text-white focus:outline-none focus:border-emerald-400/70"
                      />
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <h2 className="font-display text-2xl font-extrabold text-white flex items-center gap-2">
                      <Activity className="w-5 h-5 text-emerald-400" />
                      <span>مستوى النشاط اليومي</span>
                    </h2>
                    <p className="text-sm text-slate-400">اختر الوصف الأقرب لنمط يومك الحالي.</p>
                  </div>

                  <div className="space-y-2.5">
                    {(Object.keys(ACTIVITY_LABELS) as ActivityLevel[]).map((level) => {
                      const active = activityLevel === level;
                      return (
                        <button
                          key={level}
                          type="button"
                          onClick={() => setActivityLevel(level)}
                          className={`w-full min-h-[60px] rounded-2xl border px-4 py-3 text-right flex items-center justify-between gap-3 transition cursor-pointer ${
                            active
                              ? 'bg-emerald-500/15 border-emerald-400/55 text-white'
                              : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.06]'
                          }`}
                        >
                          <div>
                            <div className="text-sm font-bold">{ACTIVITY_LABELS[level].label}</div>
                            <div className="text-xs text-slate-400 mt-0.5">{ACTIVITY_LABELS[level].desc}</div>
                          </div>
                          {active && <Check className="w-5 h-5 text-emerald-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-5">
                  <div className="space-y-1">
                    <h2 className="font-display text-2xl font-extrabold text-white flex items-center gap-2">
                      <Scale className="w-5 h-5 text-emerald-400" />
                      <span>هدفك الرياضي</span>
                    </h2>
                    <p className="text-sm text-slate-400">حدد المسار والوزن المستهدف وعدد أيام التمرين.</p>
                  </div>

                  <div className="space-y-2.5">
                    {(['cut', 'bulk', 'maintain'] as GoalType[]).map((g) => {
                      const active = goal === g;
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => handleGoalChange(g)}
                          className={`w-full min-h-[60px] rounded-2xl border px-4 py-3 text-right flex items-center justify-between gap-3 transition cursor-pointer ${
                            active
                              ? 'bg-emerald-500/15 border-emerald-400/55 text-white'
                              : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.06]'
                          }`}
                        >
                          <div>
                            <div className="text-sm font-bold">{GOAL_LABELS[g].label}</div>
                            <div className="text-xs text-slate-400 mt-0.5">{GOAL_LABELS[g].desc}</div>
                          </div>
                          {active && <Check className="w-5 h-5 text-emerald-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="space-y-1.5">
                      <label htmlFor="ob-target-weight" className="block text-xs text-slate-300">
                        الوزن المستهدف (كجم)
                      </label>
                      <input
                        id="ob-target-weight"
                        type="number"
                        step="0.5"
                        min={30}
                        max={250}
                        value={targetWeightKg}
                        onChange={(e) => setTargetWeightKg(Number(e.target.value))}
                        className="w-full min-h-[48px] rounded-xl bg-black/40 border border-white/10 px-4 text-center font-mono tabular-nums text-white focus:outline-none focus:border-emerald-400/70"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <span className="block text-xs text-slate-300">أيام التمرين في الأسبوع</span>
                      <div className="grid grid-cols-5 gap-1.5">
                        {[2, 3, 4, 5, 6].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setWorkoutDaysPerWeek(d)}
                            className={`min-h-[48px] rounded-xl border font-mono tabular-nums text-sm font-bold transition cursor-pointer ${
                              workoutDaysPerWeek === d
                                ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                                : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                            }`}
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-5">
                  <div className="space-y-1">
                    <h2 className="font-display text-2xl font-extrabold text-white flex items-center gap-2">
                      <Flame className="w-5 h-5 text-emerald-400" />
                      <span>خطتك المحسوبة جاهزة</span>
                    </h2>
                    <p className="text-sm text-slate-400">
                      حُسبت تلقائياً بمعادلة Mifflin-St Jeor وستُطبق على جميع شاشات التطبيق.
                    </p>
                  </div>

                  {/* Primary Calorie Summary */}
                  <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/30 p-5 text-center space-y-1">
                    <div className="text-xs text-emerald-300/90">السعرات اليومية المستهدفة</div>
                    <div className="font-mono tabular-nums text-4xl font-bold text-white">
                      {computedTargets.calories.toLocaleString('en-US')}
                      <span className="text-base font-sans text-emerald-300 mr-1.5">سعرة</span>
                    </div>
                    <div className="text-xs text-slate-400 pt-1">
                      معدل الحرق الأساسي BMR: <span className="font-mono tabular-nums text-slate-200">{computedTargets.bmr}</span>
                      <span className="mx-2">·</span>
                      الاستهلاك اليومي TDEE: <span className="font-mono tabular-nums text-slate-200">{computedTargets.tdee}</span>
                    </div>
                  </div>

                  {/* Macro Breakdown */}
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-2xl bg-white/[0.04] border border-white/[0.08] p-3.5">
                      <div className="text-xs text-slate-400">بروتين</div>
                      <div className="font-mono tabular-nums text-xl font-bold text-emerald-300 mt-1">
                        {computedTargets.proteinG}g
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono tabular-nums">{proteinPct}%</div>
                    </div>
                    <div className="rounded-2xl bg-white/[0.04] border border-white/[0.08] p-3.5">
                      <div className="text-xs text-slate-400">كارب</div>
                      <div className="font-mono tabular-nums text-xl font-bold text-sky-300 mt-1">
                        {computedTargets.carbsG}g
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono tabular-nums">{carbsPct}%</div>
                    </div>
                    <div className="rounded-2xl bg-white/[0.04] border border-white/[0.08] p-3.5">
                      <div className="text-xs text-slate-400">دهون</div>
                      <div className="font-mono tabular-nums text-xl font-bold text-amber-300 mt-1">
                        {computedTargets.fatG}g
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono tabular-nums">{fatPct}%</div>
                    </div>
                  </div>

                  {/* Water, Steps, ETA */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] px-3.5 py-3">
                      <div className="text-slate-400">الماء اليومي</div>
                      <div className="font-mono tabular-nums text-sm font-bold text-white mt-0.5">
                        {(computedTargets.waterMl / 1000).toFixed(1)} لتر
                      </div>
                    </div>
                    <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] px-3.5 py-3">
                      <div className="text-slate-400">هدف الخطوات</div>
                      <div className="font-mono tabular-nums text-sm font-bold text-white mt-0.5">
                        {computedTargets.stepsTarget.toLocaleString('en-US')}
                      </div>
                    </div>
                    <div className="col-span-2 sm:col-span-1 rounded-xl bg-white/[0.03] border border-white/[0.07] px-3.5 py-3">
                      <div className="text-slate-400">المدة التقديرية</div>
                      <div className="text-sm font-bold text-white mt-0.5">
                        {computedTargets.estimatedWeeks > 0
                          ? `~${computedTargets.estimatedWeeks} أسبوع`
                          : 'خطة ثبات'}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex items-center gap-3 pt-2">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => Math.max(1, s - 1))}
                    className="min-h-[48px] px-5 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 text-sm font-semibold inline-flex items-center gap-1.5 transition cursor-pointer shrink-0"
                  >
                    <ArrowRight className="w-4 h-4" />
                    <span>رجوع</span>
                  </button>
                ) : (
                  !startInOnboarding && (
                    <button
                      type="button"
                      onClick={() => setStage('auth')}
                      className="min-h-[48px] px-5 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 text-sm font-semibold transition cursor-pointer shrink-0"
                    >
                      رجوع
                    </button>
                  )
                )}

                {step < 4 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => Math.min(4, s + 1))}
                    className="flex-1 min-h-[48px] rounded-xl emerald-btn text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>التالي</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={finishOnboarding}
                    className="flex-1 min-h-[48px] rounded-xl emerald-btn text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>اعتماد الخطة والدخول للتطبيق</span>
                    <Check className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
