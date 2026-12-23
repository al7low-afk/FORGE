import 'dotenv/config';
import express, {type NextFunction, type Request, type Response} from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const MOVEMENT_KEYS = [
  'bench_press',
  'push_up',
  'squat',
  'deadlift',
  'pull_up',
  'row',
  'overhead_press',
  'lateral_raise',
  'bicep_curl',
  'tricep_ext',
  'lunge',
  'plank',
  'leg_press',
] as const;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim().length === 0) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
  });
}

function handleGeminiError(res: Response, err: unknown, fallbackMsg: string): void {
  const raw = err instanceof Error ? err.message : String(err);
  const status = (err as {status?: number})?.status;

  if (status === 401 || status === 403 || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    res.status(502).json({
      error: 'تعذّر التحقق من مفتاح Gemini API. يرجى التحقق من المفتاح في لوحة الإعدادات (Settings > Secrets).',
    });
    return;
  }

  if (status === 429 || raw.includes('RESOURCE_EXHAUSTED')) {
    res.status(429).json({
      error: 'تم تجاوز حد الاستخدام الحالي لخدمة الذكاء الاصطناعي. يرجى المحاولة لاحقاً أو الترقية في Settings > Secrets.',
    });
    return;
  }

  res.status(502).json({
    error: fallbackMsg,
  });
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({limit: '1mb'}));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ok: true});
  });

  // MAER AI Coach Chat endpoint (aliased on /api/ai/apollo for backward compatibility)
  const handleMaerChat = async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'خدمة MAER غير مهيّأة حالياً. يرجى ضبط GEMINI_API_KEY في لوحة Settings > Secrets.',
      });
      return;
    }

    const message = sanitizeText(req.body?.message, 2000);
    if (!message) {
      res.status(400).json({error: 'يرجى كتابة سؤالك أولاً.'});
      return;
    }

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];
    const context = req.body?.context && typeof req.body.context === 'object' ? req.body.context : {};

    const profileSummary = [
      context.name ? `الاسم: ${sanitizeText(context.name, 60)}` : null,
      context.goal ? `الهدف: ${sanitizeText(context.goal, 40)}` : null,
      context.weightKg ? `الوزن الحالي: ${sanitizeNumber(context.weightKg, 30, 300, 75)} كجم` : null,
      context.targetWeightKg ? `الوزن المستهدف: ${sanitizeNumber(context.targetWeightKg, 30, 300, 75)} كجم` : null,
      context.heightCm ? `الطول: ${sanitizeNumber(context.heightCm, 100, 250, 175)} سم` : null,
      context.age ? `العمر: ${sanitizeNumber(context.age, 12, 100, 25)} سنة` : null,
      context.caloriesTarget ? `السعرات المستهدفة يومياً: ${sanitizeNumber(context.caloriesTarget, 1000, 7000, 2200)} سعرة` : null,
      context.proteinTarget ? `البروتين المستهدف: ${sanitizeNumber(context.proteinTarget, 30, 400, 150)} جم` : null,
      context.carbsTarget ? `الكارب المستهدف: ${sanitizeNumber(context.carbsTarget, 20, 900, 220)} جم` : null,
      context.fatTarget ? `الدهون المستهدفة: ${sanitizeNumber(context.fatTarget, 20, 250, 65)} جم` : null,
      context.waterTargetMl ? `الماء المستهدف: ${sanitizeNumber(context.waterTargetMl, 1000, 8000, 3000)} مل` : null,
      context.activePlanName ? `جدول التمارين الحالي: ${sanitizeText(context.activePlanName, 100)}` : null,
      context.todayCalories !== undefined ? `السعرات المسجلة اليوم: ${sanitizeNumber(context.todayCalories, 0, 10000, 0)} سعرة` : null,
    ]
      .filter(Boolean)
      .join(' | ');

    const systemInstruction = `أنت "MAER"، مدرب لياقة بدنية وأخصائي تغذية رياضية ذكي داخل تطبيق FORGE.
تحدث دائماً باللغة العربية الواضحة والعملية والودودة (أسلوب احترافي مشجع ومباشر دون مبالغة أو حشو).
استخدم بيانات المستخدم الحالية لتخصيص كل إجابة بدقة.
نظم إجاباتك بفقرات قصيرة ونقاط عملية واضحة مع أرقام وتوصيات ملموسة (سعرات، جرامات ماكروز، مجموعات، عدّات، راحة).
إذا ذكر المستخدم إصابة أو مرضاً مزمنًا أو ألمًا حادًا، نبّهه بلطف إلى مراجعة مختص طبي وعدم المخاطرة.
بيانات المستخدم الحالية: ${profileSummary || 'غير متوفرة بعد'}`;

    const transcriptSteps: Array<
      | {type: 'user_input'; content: Array<{type: 'text'; text: string}>}
      | {type: 'model_output'; content: Array<{type: 'text'; text: string}>}
    > = [];

    for (const item of rawHistory) {
      const role = item?.role === 'assistant' ? 'model_output' : 'user_input';
      const text = sanitizeText(item?.text, 2000);
      if (text) {
        transcriptSteps.push({
          type: role,
          content: [{type: 'text', text}],
        });
      }
    }

    transcriptSteps.push({
      type: 'user_input',
      content: [{type: 'text', text: message}],
    });

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: transcriptSteps,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({error: 'لم يتم استلام رد واضح من MAER. حاول إعادة صياغة سؤالك.'});
        return;
      }

      res.json({reply});
    } catch (err) {
      console.error('[MAER Error]', err);
      handleGeminiError(res, err, 'حدث خطأ أثناء الاتصال بالمساعد الذكي MAER. يرجى المحاولة مرة أخرى.');
    }
  };
  app.post('/api/ai/maer', handleMaerChat);
  app.post('/api/ai/apollo', handleMaerChat);

  // AI Workout Plan Generator endpoint
  app.post('/api/ai/workout-plan', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'مولّد الجداول الذكي غير مهيّأ حالياً. يرجى ضبط GEMINI_API_KEY في لوحة Settings > Secrets.',
      });
      return;
    }

    const weightKg = sanitizeNumber(req.body?.weightKg, 30, 300, 75);
    const heightCm = sanitizeNumber(req.body?.heightCm, 100, 250, 175);
    const age = sanitizeNumber(req.body?.age, 12, 100, 25);
    const gender = req.body?.gender === 'female' ? 'أنثى' : 'ذكر';
    const goal = sanitizeText(req.body?.goal, 60) || 'بناء العضلات وتحسين اللياقة';
    const caloriesTarget = sanitizeNumber(req.body?.caloriesTarget, 1000, 7000, 2200);
    const level = sanitizeText(req.body?.level, 40) || 'متوسط';
    const style = sanitizeText(req.body?.style, 60) || 'هجين (حديد وأجهزة وكاليسثنكس)';
    const daysPerWeek = Math.round(sanitizeNumber(req.body?.daysPerWeek, 2, 6, 4));
    const sessionMinutes = Math.round(sanitizeNumber(req.body?.sessionMinutes, 25, 120, 60));
    const focus = sanitizeText(req.body?.focus, 120) || 'توازن شامل للجسم';

    const exerciseCountMin = sessionMinutes <= 35 ? 4 : sessionMinutes <= 50 ? 5 : 5;
    const exerciseCountMax = sessionMinutes <= 35 ? 5 : sessionMinutes <= 50 ? 6 : 7;

    const prompt = `صمم جدول تمارين أسبوعي احترافي ومتكامل باللغة العربية ومخصص بدقة حسب البيانات التالية:
- الجنس: ${gender}
- العمر: ${age} سنة
- الطول: ${heightCm} سم
- الوزن الحالي: ${weightKg} كجم
- الهدف: ${goal}
- السعرات الحرارية اليومية المستهدفة: ${caloriesTarget} سعرة
- المستوى التدريبي: ${level}
- نوع التمارين المفضل: ${style}
- عدد أيام التمرين في الأسبوع: ${daysPerWeek} أيام (يجب أن يحتوي الجدول على ${daysPerWeek} أيام تدريبية بالضبط)
- مدة الجلسة الواحدة: ${sessionMinutes} دقيقة (${exerciseCountMin} إلى ${exerciseCountMax} تمارين لكل يوم)
- التركيز الإضافي: ${focus}

متطلبات مهمة:
1. اختر اسمًا احترافيًا واضحًا للجدول ونظّم الأيام بذكاء للاستشفاء العضلي.
2. قدّم نصيحة تكتيكية عملية واحدة قوية ومخصصة لوزن وهدف ومستوى المستخدم.
3. لكل تمرين، حدد اسمه بالعربية واسمه الشائع بالإنجليزية، وعدد المجموعات والعدات، ومدة الراحة بالثواني، والعضلة المستهدفة، واقتراح وزن أو مقاومة واقعية (مثل: وزن الجسم أو وزن متوسط)، وملاحظة أداء مختصرة.
4. يجب تعيين قيمة movementKey لكل تمرين من القائمة المسموحة فقط ليتم ربطه بالعارض البيوميكانيكي المتحرك:
   ${MOVEMENT_KEYS.join(', ')}
5. أضف قائمة فحص أداء دقيقة بالعربية (setup, path, breathing, mistakes) لكل تمرين.`;

    const planSchema = {
      type: 'object',
      properties: {
        name: {type: 'string', description: 'اسم الجدول التدريبي بالعربية'},
        splitLabel: {type: 'string', description: 'نوع التقسيمة مثل علوي/سفلي أو دفع/سحب/أرجل'},
        description: {type: 'string', description: 'وصف مختصر لهدف ومنهجية الجدول'},
        tacticalTip: {type: 'string', description: 'نصيحة تكتيكية مخصصة لهدف المستخدم وتدريبه واستشفائه'},
        days: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: {type: 'string', description: 'عنوان اليوم التدريبي مثل اليوم 1: علوي قوة'},
              focusMuscles: {type: 'string', description: 'العضلات المستهدفة في هذا اليوم'},
              estimatedMinutes: {type: 'integer', description: 'المدة التقديرية بالدقائق'},
              exercises: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    nameAr: {type: 'string'},
                    nameEn: {type: 'string'},
                    muscleGroup: {type: 'string'},
                    movementKey: {type: 'string', enum: [...MOVEMENT_KEYS]},
                    sets: {type: 'integer'},
                    reps: {type: 'string'},
                    restSeconds: {type: 'integer'},
                    suggestedWeight: {type: 'string'},
                    notes: {type: 'string'},
                    youtubeQuery: {type: 'string'},
                    checklist: {
                      type: 'object',
                      properties: {
                        setup: {type: 'string'},
                        path: {type: 'string'},
                        breathing: {type: 'string'},
                        mistakes: {type: 'string'},
                      },
                      required: ['setup', 'path', 'breathing', 'mistakes'],
                    },
                  },
                  required: [
                    'nameAr',
                    'nameEn',
                    'muscleGroup',
                    'movementKey',
                    'sets',
                    'reps',
                    'restSeconds',
                    'suggestedWeight',
                    'notes',
                    'youtubeQuery',
                    'checklist',
                  ],
                },
              },
            },
            required: ['title', 'focusMuscles', 'estimatedMinutes', 'exercises'],
          },
        },
      },
      required: ['name', 'splitLabel', 'description', 'tacticalTip', 'days'],
    };

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'أنت خبير برمجة أحمال وتصميم جداول تدريبية معتمد. التزم التزاماً تاماً بالهيكل المطلوب وبصحة اللغة العربية وبواقعية المجموعات والعدات وفترات الراحة.',
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: planSchema,
        },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({error: 'لم يتمكن المولّد من إنشاء الجدول. يرجى المحاولة مرة أخرى.'});
        return;
      }

      const parsed = JSON.parse(rawJson);
      if (!parsed || !Array.isArray(parsed.days) || parsed.days.length === 0) {
        res.status(502).json({error: 'وصلت بيانات غير مكتملة من المولّد. يرجى إعادة المحاولة.'});
        return;
      }

      res.json({plan: parsed});
    } catch (err) {
      console.error('[AI Workout Plan Error]', err);
      handleGeminiError(res, err, 'حدث خطأ أثناء توليد جدول التمارين. يرجى المحاولة مرة أخرى.');
    }
  });

  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    // Vite 8 injects /@vite/client which calls transport.connect() unconditionally even when
    // hmr/ws are disabled; behind a reverse proxy that blocks port 24678 this rejects with
    // "WebSocket closed without opened." at @vite/client:234:39.
    app.get('/@vite/client', async (_req: Request, res: Response, next: NextFunction) => {
      try {
        const transformed = await vite.transformRequest('/@vite/client');
        if (!transformed?.code) {
          next();
          return;
        }
        const patched = transformed.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled in middleware mode */',
          )
          .replace(
            'else throw new SendBeforeConnectError("send was called before connect");',
            'else return;',
          )
          .replace(
            'else throw new SendBeforeConnectError("invoke was called before connect");',
            'else return;',
          );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FORGE server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
