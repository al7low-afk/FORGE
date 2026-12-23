import React, {useMemo, useState} from 'react';
import {
  CheckCircle2,
  LogOut,
  RefreshCw,
  RotateCcw,
  User,
} from 'lucide-react';
import type {ActivityLevel, Gender, GoalType, UserProfile} from '../types';
import {
  ACTIVITY_LABELS,
  GOAL_LABELS,
  calculateMifflinTargets,
  getTodayISO,
} from '../lib/formulas';
import {PWAInstallButton} from './PWAWidgets';

interface SettingsViewProps {
  profile: UserProfile;
  onUpdateProfile: (nextProfile: UserProfile) => void;
  onSignOut: () => void;
  onResetAllData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  onUpdateProfile,
  onSignOut,
  onResetAllData,
}) => {
  const [name, setName] = useState(profile.name);
  const [gender, setGender] = useState<Gender>(profile.gender);
  const [age, setAge] = useState(profile.age);
  const [heightCm, setHeightCm] = useState(profile.heightCm);
  const [weightKg, setWeightKg] = useState(profile.weightKg);
  const [targetWeightKg, setTargetWeightKg] = useState(profile.targetWeightKg);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(profile.activityLevel);
  const [goal, setGoal] = useState<GoalType>(profile.goal);
  const [workoutDaysPerWeek, setWorkoutDaysPerWeek] = useState(profile.workoutDaysPerWeek);

  const [savedMsg, setSavedMsg] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const previewTargets = useMemo(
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

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: UserProfile = {
      ...profile,
      name: name.trim() || profile.name,
      gender,
      age: Math.max(12, Math.min(100, Number(age) || 25)),
      heightCm: Math.max(100, Math.min(250, Number(heightCm) || 175)),
      weightKg: Math.max(30, Math.min(300, Number(weightKg) || 75)),
      targetWeightKg: Math.max(30, Math.min(300, Number(targetWeightKg) || 75)),
      activityLevel,
      goal,
      workoutDaysPerWeek,
      targets: previewTargets,
      updatedAt: getTodayISO(),
    };
    onUpdateProfile(updated);
    setSavedMsg(true);
    window.setTimeout(() => setSavedMsg(false), 3000);
  };

  return (
    <div className="space-y-6 pb-8 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">الملف والإعدادات</h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          {profile.isGuest ? 'حساب ضيف محلي' : profile.emailOrUsername} · تُحدث الأرقام تلقائياً في كامل التطبيق عند إعادة الحساب.
        </p>
      </div>

      {/* My Account & Goal Section */}
      <form onSubmit={handleSave} className="glass-surface rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2 text-lg font-display font-extrabold text-white">
          <User className="w-5 h-5 text-emerald-400" />
          <h2>حسابي وهدفي</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="set-name" className="block text-xs text-slate-300">الاسم</label>
            <input
              id="set-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[46px] rounded-xl bg-black/40 border border-white/10 px-4 text-sm text-white focus:outline-none focus:border-emerald-400/60"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs text-slate-300">الجنس</span>
            <div className="grid grid-cols-2 gap-2">
              {(['male', 'female'] as Gender[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  className={`min-h-[46px] rounded-xl border text-sm font-semibold transition cursor-pointer ${
                    gender === g
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                      : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {g === 'male' ? 'ذكر' : 'أنثى'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="set-age" className="block text-xs text-slate-300">العمر</label>
            <input
              id="set-age"
              type="number"
              value={age}
              onChange={(e) => setAge(Number(e.target.value))}
              className="w-full min-h-[46px] rounded-xl bg-black/40 border border-white/10 px-3 text-center font-mono tabular-nums text-white focus:outline-none focus:border-emerald-400/60"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="set-height" className="block text-xs text-slate-300">الطول (سم)</label>
            <input
              id="set-height"
              type="number"
              value={heightCm}
              onChange={(e) => setHeightCm(Number(e.target.value))}
              className="w-full min-h-[46px] rounded-xl bg-black/40 border border-white/10 px-3 text-center font-mono tabular-nums text-white focus:outline-none focus:border-emerald-400/60"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="set-weight" className="block text-xs text-slate-300">الوزن الحالي</label>
            <input
              id="set-weight"
              type="number"
              step="0.1"
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value))}
              className="w-full min-h-[46px] rounded-xl bg-black/40 border border-white/10 px-3 text-center font-mono tabular-nums text-white focus:outline-none focus:border-emerald-400/60"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="set-target-weight" className="block text-xs text-slate-300">الوزن المستهدف</label>
            <input
              id="set-target-weight"
              type="number"
              step="0.1"
              value={targetWeightKg}
              onChange={(e) => setTargetWeightKg(Number(e.target.value))}
              className="w-full min-h-[46px] rounded-xl bg-black/40 border border-white/10 px-3 text-center font-mono tabular-nums text-white focus:outline-none focus:border-emerald-400/60"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="set-activity" className="block text-xs text-slate-300">مستوى النشاط اليومي</label>
            <select
              id="set-activity"
              value={activityLevel}
              onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
              className="w-full min-h-[46px] rounded-xl bg-[#0a1210] border border-white/10 px-4 text-sm text-white focus:outline-none focus:border-emerald-400/60"
            >
              {(Object.keys(ACTIVITY_LABELS) as ActivityLevel[]).map((level) => (
                <option key={level} value={level}>
                  {ACTIVITY_LABELS[level].label} — {ACTIVITY_LABELS[level].desc}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-goal" className="block text-xs text-slate-300">الهدف</label>
            <select
              id="set-goal"
              value={goal}
              onChange={(e) => setGoal(e.target.value as GoalType)}
              className="w-full min-h-[46px] rounded-xl bg-[#0a1210] border border-white/10 px-4 text-sm text-white focus:outline-none focus:border-emerald-400/60"
            >
              {(Object.keys(GOAL_LABELS) as GoalType[]).map((g) => (
                <option key={g} value={g}>
                  {GOAL_LABELS[g].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs text-slate-300">أيام التمرين في الأسبوع</span>
          <div className="grid grid-cols-5 gap-2 max-w-xs">
            {[2, 3, 4, 5, 6].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setWorkoutDaysPerWeek(d)}
                className={`min-h-[44px] rounded-xl border font-mono tabular-nums text-sm font-bold transition cursor-pointer ${
                  workoutDaysPerWeek === d
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                    : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Live Recalculated Preview */}
        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/25 p-4 grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
          <div>
            <div className="text-[11px] text-slate-400">السعرات</div>
            <div className="font-mono tabular-nums text-base font-bold text-white mt-0.5">
              {previewTargets.calories.toLocaleString('en-US')}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-emerald-300">بروتين</div>
            <div className="font-mono tabular-nums text-base font-bold text-emerald-200 mt-0.5">
              {previewTargets.proteinG}g
            </div>
          </div>
          <div>
            <div className="text-[11px] text-sky-300">كارب</div>
            <div className="font-mono tabular-nums text-base font-bold text-sky-200 mt-0.5">
              {previewTargets.carbsG}g
            </div>
          </div>
          <div>
            <div className="text-[11px] text-amber-300">دهون</div>
            <div className="font-mono tabular-nums text-base font-bold text-amber-200 mt-0.5">
              {previewTargets.fatG}g
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <div className="text-[11px] text-slate-400">الماء</div>
            <div className="font-mono tabular-nums text-base font-bold text-white mt-0.5">
              {(previewTargets.waterMl / 1000).toFixed(1)} لتر
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="min-h-[48px] px-6 rounded-xl emerald-btn text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>حفظ وإعادة الحساب</span>
          </button>

          {savedMsg && (
            <span className="text-xs sm:text-sm text-emerald-300 inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>تم تحديث خطتك في جميع شاشات التطبيق</span>
            </span>
          )}
        </div>
      </form>

      {/* Install & Account Actions */}
      <div className="glass-surface rounded-3xl p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-lg font-extrabold text-white">إدارة التطبيق والحساب</h2>

        <div className="flex flex-wrap items-center gap-3">
          <PWAInstallButton />

          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[44px] px-5 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>تسجيل الخروج</span>
          </button>

          {confirmReset ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  setConfirmReset(false);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-200 text-xs font-bold cursor-pointer"
              >
                تأكيد مسح جميع البيانات وإعادة التعيين
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] px-4 rounded-xl bg-white/[0.05] text-slate-300 text-xs cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[44px] px-5 rounded-xl border border-rose-500/25 bg-rose-500/10 hover:bg-rose-500/18 text-rose-300 text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة تعيين التطبيق</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
