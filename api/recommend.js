import Groq from 'groq-sdk';

const groq = new Groq({
  // ✅ ВАЖЛИВО: на Vercel треба GROQ_API_KEY (без VITE_)
  // VITE_ префікс — тільки для фронтенду (Vite)
  // Vercel API routes бачать лише server-side змінні
  apiKey: process.env.GROQ_API_KEY || process.env.VITE_GROQ_API_KEY,
});

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { prompt } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: 'Prompt is required' });
  }

  try {
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content:
            'Ти професійний консультант з пошуку роботи в Чехії. Допомагаєш людям знайти найкращі вакансії. Відповідай ТІЛЬКИ українською мовою, коротко та по суті. Використовуй емодзі для кращого сприйняття. НЕ ВИГАДУЙ вакансії — тільки ті що надані.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.7,
      max_tokens: 1000,
    });

    const recommendation =
      completion.choices[0]?.message?.content ||
      'Не вдалося отримати рекомендацію.';

    res.status(200).json({ recommendation });
  } catch (error) {
    console.error('Groq API error:', error);
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
}
