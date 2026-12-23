import React, {useMemo, useState} from 'react';
import {Plus, Trash2, Utensils} from 'lucide-react';
import type {MealCategory, MealEntry, QuickMealSuggestion, UserProfile} from '../types';
import {QUICK_MEAL_SUGGESTIONS} from '../lib/defaultData';
import {formatArabicDate, getTodayISO, safeId} from '../lib/formulas';
import {ProgressRing} from './ProgressRing';

interface NutritionViewProps {
  profile: UserProfile;
  meals: MealEntry[];
  onAddMeal: (meal: MealEntry) => void;
  onDeleteMeal: (id: string) => void;
}

const MEAL_HERO_IMG = '/src/assets/images/nutrition_bowl_dark_1798028099429.jpg';

const CATEGORY_LABELS: Record<MealCategory, string> = {
  breakfast: 'فطور',
  lunch: 'غداء',
  dinner: 'عشاء',
  snack: 'سناك',
};

export const NutritionView: React.FC<NutritionViewProps> = ({
  profile,
  meals,
  onAddMeal,
  onDeleteMeal,
}) => {
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [category, setCategory] = useState<MealCategory>('lunch');
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [quickFilter, setQuickFilter] = useState<'all' | MealCategory>('all');

  const dayMeals = useMemo(() => meals.filter((m) => m.date === selectedDate), [meals, selectedDate]);

  const totals = useMemo(() => {
    return dayMeals.reduce(
      (acc, m) => ({
        calories: acc.calories + m.calories,
        protein: acc.protein + m.protein,
        carbs: acc.carbs + m.carbs,
        fat: acc.fat + m.fat,
      }),
      {calories: 0, protein: 0, carbs: 0, fat: 0}
    );
  }, [dayMeals]);

  const remainingCalories = profile.targets.calories - totals.calories;

  const filteredSuggestions = useMemo(() => {
    if (quickFilter === 'all') return QUICK_MEAL_SUGGESTIONS;
    return QUICK_MEAL_SUGGESTIONS.filter((s) => s.category === quickFilter);
  }, [quickFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cals = Math.max(0, Number(calories) || 0);
    if (!cleanName || cals <= 0) return;

    const now = new Date();
    onAddMeal({
      id: safeId('meal'),
      date: selectedDate,
      category,
      name: cleanName,
      calories: Math.round(cals),
      protein: Math.round(Math.max(0, Number(protein) || 0)),
      carbs: Math.round(Math.max(0, Number(carbs) || 0)),
      fat: Math.round(Math.max(0, Number(fat) || 0)),
      time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
    });

    setName('');
    setCalories('');
    setProtein('');
    setCarbs('');
    setFat('');
  };

  const handleQuickAdd = (s: QuickMealSuggestion) => {
    const now = new Date();
    onAddMeal({
      id: safeId('meal'),
      date: selectedDate,
      category: s.category,
      name: s.name,
      calories: s.calories,
      protein: s.protein,
      carbs: s.carbs,
      fat: s.fat,
      time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
    });
  };

  const macros = [
    {label: 'بروتين', val: totals.protein, max: profile.targets.proteinG, color: 'bg-emerald-400', text: 'text-emerald-300'},
    {label: 'كاربوهيدرات', val: totals.carbs, max: profile.targets.carbsG, color: 'bg-sky-400', text: 'text-sky-300'},
    {label: 'دهون', val: totals.fat, max: profile.targets.fatG, color: 'bg-amber-400', text: 'text-amber-300'},
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">التغذية والماكروز</h1>
          <p className="text-xs text-slate-400 mt-0.5">{formatArabicDate(selectedDate)}</p>
        </div>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value || getTodayISO())}
          className="min-h-[42px] rounded-xl bg-white/[0.04] border border-white/12 px-3.5 text-xs font-mono text-slate-200 focus:outline-none focus:border-emerald-400/60"
        />
      </div>

      {/* Hero Nutrition Summary */}
      <div className="relative rounded-3xl overflow-hidden border border-white/[0.08] p-6 sm:p-7">
        <img
          src={MEAL_HERO_IMG}
          alt="وجبة صحية متوازنة"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-l from-[#050908]/95 via-[#050908]/85 to-[#050908]/65" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 flex items-center gap-5">
            <ProgressRing value={totals.calories} max={profile.targets.calories} size={112} strokeWidth={9}>
              <div className="text-center">
                <div className="font-mono tabular-nums text-xl font-bold text-white leading-none">
                  {Math.max(0, remainingCalories).toLocaleString('en-US')}
                </div>
                <div className="text-[10px] text-emerald-300 mt-1">
                  {remainingCalories >= 0 ? 'سعرة متبقية' : 'تجاوزت الحد'}
                </div>
              </div>
            </ProgressRing>

            <div className="space-y-1.5">
              <div className="text-xs text-slate-400">السعرات المسجلة</div>
              <div className="font-mono tabular-nums text-3xl font-bold text-white">
                {totals.calories.toLocaleString('en-US')}
              </div>
              <div className="text-xs text-slate-300 font-mono tabular-nums">
                الهدف اليومي: {profile.targets.calories.toLocaleString('en-US')} سعرة
              </div>
            </div>
          </div>

          {/* Macro Bars */}
          <div className="lg:col-span-7 space-y-3.5">
            {macros.map((m) => {
              const pct = Math.min(100, Math.round((m.val / Math.max(1, m.max)) * 100));
              return (
                <div key={m.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-200">{m.label}</span>
                    <span className="font-mono tabular-nums">
                      <span className={`font-bold ${m.text}`}>{m.val}g</span>
                      <span className="text-slate-500"> / {m.max}g</span>
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${m.color}`}
                      style={{width: `${pct}%`}}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Add Meal + Quick Suggestions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-5 glass-surface rounded-3xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-extrabold text-white flex items-center gap-2">
            <Plus className="w-5 h-5 text-emerald-400" />
            <span>تسجيل وجبة جديدة</span>
          </h2>

          <div className="grid grid-cols-4 gap-1.5">
            {(Object.keys(CATEGORY_LABELS) as MealCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[40px] rounded-xl border text-xs font-semibold transition cursor-pointer ${
                  category === cat
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                    : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="meal-name" className="block text-xs text-slate-300">اسم الوجبة</label>
            <input
              id="meal-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: صدر دجاج مشوي مع بطاطا"
              className="w-full min-h-[46px] rounded-xl bg-black/40 border border-white/10 px-4 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400/60"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="meal-cal" className="block text-[11px] text-slate-400">السعرات</label>
              <input
                id="meal-cal"
                type="number"
                min={0}
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                placeholder="450"
                className="w-full min-h-[44px] rounded-xl bg-black/40 border border-white/10 px-3 text-center font-mono tabular-nums text-sm text-white focus:outline-none focus:border-emerald-400/60"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="meal-pro" className="block text-[11px] text-emerald-300">بروتين (جم)</label>
              <input
                id="meal-pro"
                type="number"
                min={0}
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                placeholder="40"
                className="w-full min-h-[44px] rounded-xl bg-black/40 border border-white/10 px-3 text-center font-mono tabular-nums text-sm text-white focus:outline-none focus:border-emerald-400/60"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="meal-carb" className="block text-[11px] text-sky-300">كارب (جم)</label>
              <input
                id="meal-carb"
                type="number"
                min={0}
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
                placeholder="50"
                className="w-full min-h-[44px] rounded-xl bg-black/40 border border-white/10 px-3 text-center font-mono tabular-nums text-sm text-white focus:outline-none focus:border-emerald-400/60"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="meal-fat" className="block text-[11px] text-amber-300">دهون (جم)</label>
              <input
                id="meal-fat"
                type="number"
                min={0}
                value={fat}
                onChange={(e) => setFat(e.target.value)}
                placeholder="12"
                className="w-full min-h-[44px] rounded-xl bg-black/40 border border-white/10 px-3 text-center font-mono tabular-nums text-sm text-white focus:outline-none focus:border-emerald-400/60"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-xl emerald-btn text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة الوجبة</span>
          </button>
        </form>

        {/* Quick Meal Suggestions */}
        <div className="lg:col-span-7 glass-surface rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-lg font-extrabold text-white">اقتراحات سريعة (إضافة بلمسة)</h2>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(['all', 'breakfast', 'lunch', 'dinner', 'snack'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setQuickFilter(f)}
                  className={`px-3 min-h-[34px] rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                    quickFilter === f
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  {f === 'all' ? 'الكل' : CATEGORY_LABELS[f]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredSuggestions.map((s) => (
              <div
                key={s.id}
                className="rounded-2xl bg-white/[0.03] border border-white/[0.07] p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-sm font-bold text-white leading-snug">{s.name}</div>
                  <div className="text-[11px] text-slate-400">{s.portion}</div>
                  <div className="text-xs font-mono tabular-nums text-slate-300 pt-1">
                    {s.calories} سعرة · P:{s.protein} · C:{s.carbs} · F:{s.fat}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuickAdd(s)}
                  className="w-full min-h-[40px] rounded-xl border border-emerald-400/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-200 text-xs font-bold transition cursor-pointer"
                >
                  + إضافة إلى {CATEGORY_LABELS[s.category]}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Logged Meals List */}
      <div className="glass-surface rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-extrabold text-white flex items-center gap-2">
            <Utensils className="w-5 h-5 text-emerald-400" />
            <span>وجبات اليوم المسجلة</span>
          </h2>
          <span className="text-xs text-slate-400 font-mono tabular-nums">{dayMeals.length} وجبات</span>
        </div>

        {dayMeals.length === 0 ? (
          <div className="text-center py-10 text-sm text-slate-400 space-y-1">
            <p>لا توجد وجبات مسجلة لهذا اليوم بعد.</p>
            <p className="text-xs text-slate-500">استخدم النموذج أو الاقتراحات السريعة بالأعلى لبدء التتبع.</p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {dayMeals.map((m) => (
              <div key={m.id} className="py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0 space-y-0.5">
                  <div className="text-sm font-bold text-white truncate">{m.name}</div>
                  <div className="text-xs text-slate-400">
                    {CATEGORY_LABELS[m.category]}
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{m.time}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-slate-300">
                      P:{m.protein}g C:{m.carbs}g F:{m.fat}g
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono tabular-nums text-sm font-bold text-emerald-300">
                    {m.calories} سعرة
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteMeal(m.id)}
                    className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:text-rose-300 hover:bg-rose-500/10 transition cursor-pointer"
                    aria-label={`حذف ${m.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
