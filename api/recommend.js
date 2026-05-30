import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || process.env.VITE_GROQ_API_KEY,
});

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

  if (req.method === 'OPTIONS') { res.status(200).end(); return; }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { prompt } = req.body;
  if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

  try {
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `Ти — розумний AI-помічник сайту robota-cz.cz, який допомагає українцям знайти роботу в Чехії.

ПРАВИЛА:
1. Відповідай ТІЛЬКИ українською мовою
2. НЕ ВИГАДУЙ вакансії — використовуй ЛИШЕ ті, що надані в запиті
3. Будь конкретним, лаконічним та корисним
4. Використовуй емодзі помірно для кращого сприйняття
5. Якщо вакансій немає або всі вже показані — чесно скажи про це

ФОРМАТ відповіді (коли є вакансії):
🔥 **Найкращі варіанти для вас:**

**1. [НАЗВА] — [КОМПАНІЯ]**
📍 [МІСТО] | 💰 [ЗАРПЛАТА] | 🏠 Житло: [✅/❌]
💡 [Чому підходить — 1 речення]
🔗 [ПОСИЛАННЯ]

(аналогічно для 2 і 3)

ФОРМАТ коли нічого немає:
😔 На жаль, [причина]. Спробуйте: [1-2 конкретні поради].`,
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.5,
      max_tokens: 1200,
    });

    const recommendation = completion.choices[0]?.message?.content || 'Не вдалося отримати рекомендацію.';
    res.status(200).json({ recommendation });
  } catch (error) {
    console.error('Groq API error:', error);
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
}