// Моделі ШІ, спільні для помічника (assistant.js) і вакансії з тексту (parse-job.js).
// Ключ лежить тільки на сервері: змінна GROQ_API_KEY у Vercel.
// Другий, запасний ШІ підключається сам, якщо додати OPENROUTER_API_KEY.

const GROQ = {
  url: 'https://api.groq.com/openai/v1/chat/completions',
  key: () => process.env.GROQ_API_KEY || process.env.VITE_GROQ_API_KEY,
};
const OPENROUTER = {
  url: 'https://openrouter.ai/api/v1/chat/completions',
  key: () => process.env.OPENROUTER_API_KEY,
};

// Безкоштовний ліміт рахується окремо для кожної моделі, тому пробуємо їх по черзі
export const MODELS = [
  { host: GROQ, model: 'openai/gpt-oss-120b', extra: { reasoning_effort: 'low' } },
  { host: GROQ, model: 'qwen/qwen3.8-27b' },
  { host: GROQ, model: 'openai/gpt-oss-20b', extra: { reasoning_effort: 'low' } },
  { host: OPENROUTER, model: 'openrouter/free' },
];
