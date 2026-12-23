import React, {useEffect, useRef, useState} from 'react';
import {Loader2, Send, Trash2} from 'lucide-react';
import type {ChatMessage, UserProfile, WorkoutPlan} from '../types';
import {GOAL_LABELS, safeId} from '../lib/formulas';

interface ApolloChatViewProps {
  profile: UserProfile;
  activePlan: WorkoutPlan;
  todayCalories: number;
  messages: ChatMessage[];
  onAppendMessages: (newMessages: ChatMessage[]) => void;
  onClearMessages: () => void;
}

const APOLLO_IMG = '/src/assets/images/apollo_ai_avatar_1798028099726.jpg';

const STARTER_PROMPTS = [
  'اقترح وجبة عشاء غنية بالبروتين بحدود 400 سعرة',
  'كيف أطور رقمي في تمرين ضغط الصدر بالبار؟',
  'أشعر بثبات في وزني رغم الالتزام، ما الخطوة التالية؟',
  'خطة استشفاء وتمدد سريعة بعد تمرين الأرجل',
];

export const ApolloChatView: React.FC<ApolloChatViewProps> = ({
  profile,
  activePlan,
  todayCalories,
  messages,
  onAppendMessages,
  onClearMessages,
}) => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({behavior: 'smooth'});
  }, [messages, isLoading]);

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || isLoading) return;

    setError('');
    setInput('');

    const userMsg: ChatMessage = {
      id: safeId('msg_u'),
      role: 'user',
      text: clean,
      timestamp: new Date().toLocaleTimeString('ar-EG', {hour: '2-digit', minute: '2-digit'}),
    };

    onAppendMessages([userMsg]);
    setIsLoading(true);

    try {
      const response = await fetch('/api/ai/maer', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          message: clean,
          history: messages.slice(-10).map((m) => ({role: m.role, text: m.text})),
          context: {
            name: profile.name,
            goal: GOAL_LABELS[profile.goal].label,
            weightKg: profile.weightKg,
            targetWeightKg: profile.targetWeightKg,
            heightCm: profile.heightCm,
            age: profile.age,
            caloriesTarget: profile.targets.calories,
            proteinTarget: profile.targets.proteinG,
            carbsTarget: profile.targets.carbsG,
            fatTarget: profile.targets.fatG,
            waterTargetMl: profile.targets.waterMl,
            activePlanName: activePlan.name,
            todayCalories,
          },
        }),
      });

      const data = await response.json();
      if (!response.ok || !data?.reply) {
        setError(data?.error || 'تعذّر الحصول على رد من MAER. حاول مرة أخرى.');
        return;
      }

      const botMsg: ChatMessage = {
        id: safeId('msg_a'),
        role: 'assistant',
        text: String(data.reply),
        timestamp: new Date().toLocaleTimeString('ar-EG', {hour: '2-digit', minute: '2-digit'}),
      };
      onAppendMessages([botMsg]);
    } catch {
      setError('حدث خطأ في الاتصال بالخادم. يرجى المحاولة مجدداً.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="glass-surface rounded-3xl flex flex-col h-[calc(100vh-11rem)] lg:h-[calc(100vh-8rem)] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/[0.08]">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={APOLLO_IMG}
            alt="MAER"
            referrerPolicy="no-referrer"
            className="w-11 h-11 rounded-2xl object-cover border border-emerald-400/25 shrink-0"
          />
          <div className="min-w-0">
            <h1 className="font-display text-lg font-extrabold text-white truncate">MAER</h1>
            <p className="text-xs text-slate-400 truncate">
              مخصص لأرقامك · {profile.targets.calories.toLocaleString('en-US')} سعرة · {profile.targets.proteinG}g بروتين
            </p>
          </div>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClearMessages}
            className="min-h-[40px] px-3 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-rose-500/15 hover:text-rose-300 text-slate-400 text-xs font-medium inline-flex items-center gap-1.5 transition cursor-pointer shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>مسح</span>
          </button>
        )}
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto space-y-6">
            <img
              src={APOLLO_IMG}
              alt="MAER"
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-3xl object-cover border border-emerald-400/30 emerald-glow"
            />
            <div className="space-y-2">
              <h2 className="font-display text-xl font-extrabold text-white">كيف أساعدك اليوم يا {profile.name}؟</h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                أعرف وزنك الحالي ({profile.weightKg} كجم)، هدفك، وسعراتك المستهدفة — اسألني في التمرين أو التغذية أو الاستشفاء.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  className="min-h-[48px] rounded-2xl border border-white/10 bg-white/[0.03] hover:bg-emerald-500/10 hover:border-emerald-400/35 px-4 py-3 text-right text-xs text-slate-200 leading-relaxed transition cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div key={msg.id} className={`flex ${isUser ? 'justify-start' : 'justify-end'}`}>
                <div
                  className={`max-w-[88%] sm:max-w-[76%] rounded-2xl px-4 py-3 space-y-1.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-emerald-500/18 border border-emerald-400/30 text-white'
                      : 'bg-white/[0.04] border border-white/[0.08] text-slate-200'
                  }`}
                >
                  <div>{msg.text}</div>
                  <div className="text-[10px] text-slate-500 font-mono text-left">{msg.timestamp}</div>
                </div>
              </div>
            );
          })
        )}

        {isLoading && (
          <div className="flex justify-end">
            <div className="rounded-2xl bg-white/[0.04] border border-white/[0.08] px-4 py-3 text-xs text-emerald-300 inline-flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>MAER يجهز ردك...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-200">
            {error}
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="p-3 sm:p-4 border-t border-white/[0.08] bg-black/25 flex items-center gap-2.5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="اسأل MAER عن تمرينك أو وجبتك..."
          className="flex-1 min-w-0 min-h-[48px] rounded-xl bg-black/50 border border-white/12 px-4 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400/60"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="min-h-[48px] px-5 rounded-xl emerald-btn text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
        >
          <Send className="w-4 h-4 -scale-x-100" />
          <span className="hidden sm:inline">إرسال</span>
        </button>
      </form>
    </div>
  );
};
