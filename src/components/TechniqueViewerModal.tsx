import React, {useCallback, useState} from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Pause,
  Play,
  Wind,
  X,
  Compass,
  Crosshair,
} from 'lucide-react';
import type {Exercise} from '../types';
import {BiomechanicalSvg} from './BiomechanicalSvg';

interface TechniqueViewerModalProps {
  exercise: Exercise | null;
  onClose: () => void;
}

export const TechniqueViewerModal: React.FC<TechniqueViewerModalProps> = ({exercise, onClose}) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<0.5 | 1>(1);
  const [phaseLabel, setPhaseLabel] = useState('نزول / إطالة متحكمة');

  const handlePhaseChange = useCallback((label: string) => {
    setPhaseLabel(label);
  }, []);

  if (!exercise) return null;

  const youtubeUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    exercise.youtubeQuery || `${exercise.nameEn} proper form tutorial`
  )}`;

  const checklistItems = [
    {
      title: 'الوضعية والبداية',
      text: exercise.checklist.setup,
      icon: Crosshair,
      tone: 'text-emerald-300',
    },
    {
      title: 'مسار الحركة',
      text: exercise.checklist.path,
      icon: Compass,
      tone: 'text-sky-300',
    },
    {
      title: 'التنفس',
      text: exercise.checklist.breathing,
      icon: Wind,
      tone: 'text-teal-300',
    },
    {
      title: 'أخطاء شائعة يجب تجنبها',
      text: exercise.checklist.mistakes,
      icon: AlertTriangle,
      tone: 'text-amber-300',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`عارض التكنيك لتمرين ${exercise.nameAr}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-surface-strong w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 space-y-5">
        {/* Grab handle on mobile */}
        <div className="sm:hidden w-10 h-1 bg-white/20 rounded-full mx-auto -mt-1" />

        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white leading-snug">
              {exercise.nameAr}
            </h2>
            <p className="text-xs text-slate-400">
              <span>{exercise.nameEn}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span className="text-emerald-300">{exercise.muscleGroup}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition shrink-0 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Biomechanical Animated Stage */}
        <div className="rounded-2xl border border-emerald-500/20 bg-[#040807] overflow-hidden">
          <div className="aspect-[16/10] w-full">
            <BiomechanicalSvg
              movementKey={exercise.movementKey}
              isPlaying={isPlaying}
              speed={speed}
              onPhaseChange={handlePhaseChange}
            />
          </div>

          {/* Synchronized Phase & Controls Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-white/[0.07] bg-white/[0.02]">
            <div className="text-xs font-medium text-emerald-300 min-w-0 truncate">
              المرحلة: <span className="text-slate-100">{phaseLabel}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-black/50 border border-white/10">
                <button
                  type="button"
                  onClick={() => setSpeed(0.5)}
                  className={`px-3 min-h-[34px] rounded-lg font-mono text-xs font-bold transition cursor-pointer ${
                    speed === 0.5
                      ? 'bg-emerald-500/25 text-emerald-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  0.5x
                </button>
                <button
                  type="button"
                  onClick={() => setSpeed(1)}
                  className={`px-3 min-h-[34px] rounded-lg font-mono text-xs font-bold transition cursor-pointer ${
                    speed === 1
                      ? 'bg-emerald-500/25 text-emerald-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  1x
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="min-h-[42px] px-4 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/30 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span>إيقاف</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>تشغيل</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Quick Form Checklist */}
        <div className="space-y-2.5">
          <h3 className="font-display text-base font-bold text-white">قائمة فحص الأداء الصحيح</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {checklistItems.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl bg-white/[0.03] border border-white/[0.07] p-4 space-y-1.5"
                >
                  <div className={`flex items-center gap-2 text-xs font-bold ${item.tone}`}>
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.title}</span>
                  </div>
                  <p className="text-xs sm:text-[13px] text-slate-300 leading-relaxed">{item.text}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* YouTube Tutorial Link & Close */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
          <a
            href={youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-h-[48px] rounded-xl emerald-btn text-sm font-bold inline-flex items-center justify-center gap-2"
          >
            <span>بحث عن فيديو توضيحي على YouTube</span>
            <ExternalLink className="w-4 h-4 shrink-0" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] px-6 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 text-sm font-semibold transition cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
