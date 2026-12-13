import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const status = (error as { status?: number })?.status;
      if (status && status >= 400 && status < 500 && status !== 429) {
        throw error;
      }
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
      }
    }
  }
  throw lastError;
}

function formatApiError(error: unknown): { status: number; message: string } {
  if (error instanceof Error && error.message === 'GEMINI_API_KEY_MISSING') {
    return {
      status: 500,
      message:
        'Ключ Gemini API не налаштовано на сервері. Перевірте налаштування в панелі Settings > Secrets.',
    };
  }
  const errObj = error as { status?: number; message?: string };
  const status = typeof errObj?.status === 'number' ? errObj.status : 500;
  if (status === 403 || status === 400) {
    return {
      status,
      message:
        'Не вдалося підтвердити доступ до Gemini API. Перевірте коректність ключа в Settings > Secrets.',
    };
  }
  if (status === 429) {
    return {
      status,
      message:
        'Перевищено ліміт запитів до Gemini API. Зачекайте кілька секунд і спробуйте ще раз.',
    };
  }
  return {
    status: 500,
    message:
      errObj?.message ||
      'Виникла несподівана помилка під час аналізу рішення. Спробуйте ще раз.',
  };
}

const analysisSchema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Коротка влучна назва рішення (до 7 слів).',
    },
    summary: {
      type: Type.STRING,
      description: 'Нейтральне резюме дилеми та головного компромісу (2-3 речення).',
    },
    decisiveFactor: {
      type: Type.STRING,
      description:
        'Ключовий фактор або умова, яка найбільше схиляє шальки терезів у цій ситуації.',
    },
    options: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        'Від 2 до 4 чітких варіантів вибору. Якщо користувач не задав варіанти, сформулюй 2 природні альтернативи (наприклад, діяти vs відкласти/альтернативний шлях).',
    },
    prosCons: {
      type: Type.OBJECT,
      properties: {
        pros: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              title: { type: Type.STRING },
              detail: { type: Type.STRING },
              weight: {
                type: Type.INTEGER,
                description: 'Вага аргументу від 1 до 5.',
              },
              optionName: {
                type: Type.STRING,
                description: 'До якого варіанту передусім належить цей аргумент.',
              },
            },
            required: ['id', 'title', 'detail', 'weight'],
          },
        },
        cons: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              title: { type: Type.STRING },
              detail: { type: Type.STRING },
              weight: {
                type: Type.INTEGER,
                description: 'Вага ризику або мінуса від 1 до 5.',
              },
              optionName: {
                type: Type.STRING,
                description: 'До якого варіанту передусім належить цей недолік.',
              },
            },
            required: ['id', 'title', 'detail', 'weight'],
          },
        },
      },
      required: ['pros', 'cons'],
    },
    comparisonMatrix: {
      type: Type.OBJECT,
      properties: {
        criteria: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              name: { type: Type.STRING },
              importance: {
                type: Type.INTEGER,
                description: 'Важливість критерію від 1 до 5.',
              },
              rationale: { type: Type.STRING },
              scores: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    optionName: { type: Type.STRING },
                    score: {
                      type: Type.INTEGER,
                      description: 'Оцінка варіанту за цим критерієм від 1 до 10.',
                    },
                    note: {
                      type: Type.STRING,
                      description: 'Коротке пояснення оцінки (до 12 слів).',
                    },
                  },
                  required: ['optionName', 'score', 'note'],
                },
              },
            },
            required: ['id', 'name', 'importance', 'rationale', 'scores'],
          },
        },
      },
      required: ['criteria'],
    },
    swot: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          targetName: { type: Type.STRING },
          strengths: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                detail: { type: Type.STRING },
              },
              required: ['title', 'detail'],
            },
          },
          weaknesses: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                detail: { type: Type.STRING },
              },
              required: ['title', 'detail'],
            },
          },
          opportunities: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                detail: { type: Type.STRING },
              },
              required: ['title', 'detail'],
            },
          },
          threats: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                detail: { type: Type.STRING },
              },
              required: ['title', 'detail'],
            },
          },
        },
        required: [
          'targetName',
          'strengths',
          'weaknesses',
          'opportunities',
          'threats',
        ],
      },
    },
    reflectiveQuestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 глибокі контрольні запитання, які допоможуть людині визначитися.',
    },
  },
  required: [
    'title',
    'summary',
    'decisiveFactor',
    'options',
    'prosCons',
    'comparisonMatrix',
    'swot',
    'reflectiveQuestions',
  ],
};

const refineSchema = {
  type: Type.OBJECT,
  properties: {
    answer: {
      type: Type.STRING,
      description: 'Зважена та конкретна відповідь на уточнення або сценарій "а що як".',
    },
    shiftedBalance: {
      type: Type.STRING,
      description: 'Як саме це уточнення змінює баланс сил між варіантами (1-2 речення).',
    },
  },
  required: ['answer', 'shiftedBalance'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/analyze', async (req, res) => {
    try {
      const { situation, context, options } = req.body as {
        situation?: string;
        context?: string;
        options?: string[];
      };

      if (!situation || typeof situation !== 'string' || !situation.trim()) {
        res.status(400).json({ error: 'Будь ласка, опишіть ситуацію для аналізу.' });
        return;
      }

      const cleanOptions = Array.isArray(options)
        ? options.map((o) => String(o).trim()).filter(Boolean).slice(0, 4)
        : [];

      const ai = getGeminiClient();

      const userPrompt = [
        `Ситуація / дилема: ${situation.trim()}`,
        context && context.trim()
          ? `Додатковий контекст, обмеження або пріоритети: ${context.trim()}`
          : '',
        cleanOptions.length > 0
          ? `Варіанти, які розглядає користувач: ${cleanOptions.join(' | ')}`
          : 'Користувач не вказав окремі варіанти — сформулюй 2 чіткі альтернативи (наприклад, діяти / обрати основний крок vs утриматися / обрати альтернативний підхід).',
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: userPrompt,
          config: {
            systemInstruction:
              'Ти — неупереджений, глибокий стратегічний радник у додатку «The Tiebreaker». Твоя мета — допомогти людині прийняти складне рішення через чесний, збалансований та конкретний розбір без банальностей. Відповідай тією мовою, якою описана ситуація (за замовчуванням — природною сучасною українською). Уникай води: кожен аргумент «за» і «проти», кожен критерій порівняльної матриці (5-6 критеріїв) і кожен пункт SWOT-аналізу (по 3 пункти на квадрант) мають бути змістовними, конкретними та стосуватися саме цієї ситуації. Назви варіантів у `options`, `comparisonMatrix.criteria[].scores[].optionName` та `swot[].targetName` повинні точно збігатися.',
            responseMimeType: 'application/json',
            responseSchema: analysisSchema,
          },
        }),
      );

      const rawText = response.text?.trim();
      if (!rawText) {
        throw new Error('Порожня відповідь від моделі.');
      }

      const parsed = JSON.parse(rawText);
      res.json({ analysis: parsed });
    } catch (error) {
      console.error('Analyze error:', error);
      const formatted = formatApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/refine', async (req, res) => {
    try {
      const { situation, options, summary, question } = req.body as {
        situation?: string;
        options?: string[];
        summary?: string;
        question?: string;
      };

      if (!question || typeof question !== 'string' || !question.trim()) {
        res.status(400).json({ error: 'Введіть уточнююче запитання або умову.' });
        return;
      }

      const ai = getGeminiClient();

      const prompt = [
        `Початкова ситуація: ${situation ?? ''}`,
        options?.length ? `Варіанти: ${options.join(' | ')}` : '',
        summary ? `Попередній висновок: ${summary}` : '',
        `Уточнення / сценарій "що як" від користувача: ${question.trim()}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'Ти — неупереджений аналітик рішень у «The Tiebreaker». Користувач перевіряє нову умову або ставить уточнююче запитання до своєї дилеми. Дай чітку, практичну відповідь (3-4 речення) та поясни, як саме ця обставина зміщує баланс між варіантами. Відповідай мовою запиту (українською за замовчуванням).',
            responseMimeType: 'application/json',
            responseSchema: refineSchema,
          },
        }),
      );

      const rawText = response.text?.trim();
      if (!rawText) {
        throw new Error('Порожня відповідь від моделі.');
      }

      const parsed = JSON.parse(rawText);
      res.json({ refinement: parsed });
    } catch (error) {
      console.error('Refine error:', error);
      const formatted = formatApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`The Tiebreaker server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
