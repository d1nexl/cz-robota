// server.js (з актуальною моделлю)
import express from 'express';
import cors from 'cors';
import Groq from 'groq-sdk';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

if (!process.env.VITE_GROQ_API_KEY) {
  console.error('❌ VITE_GROQ_API_KEY is not set in .env file');
  process.exit(1);
}

const groq = new Groq({
  apiKey: process.env.VITE_GROQ_API_KEY,
});

// Актуальні моделі Groq (станом на 2026):
// - llama-3.3-70b-versatile (найпотужніша)
// - llama-3.1-8b-instant (швидша, легша)
// - gemma2-9b-it (хороший баланс)
// - mixtral-8x7b-32768 (ЗАСТАРІЛА - не використовувати!)

app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

app.post('/ai/recommend', async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    console.log('📝 Sending prompt to Groq...');
    console.log('Prompt preview:', prompt.substring(0, 200) + '...');

    // ВИКОРИСТОВУЙТЕ АКТУАЛЬНУ МОДЕЛЬ
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content:
            'Ти професійний консультант з пошуку роботи в Чехії. Допомагаєш людям знайти найкращі вакансії. Відповідай українською мовою, коротко та по суті. Використовуй емодзі для кращого сприйняття.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      model: 'llama-3.3-70b-versatile', // ← НОВА АКТУАЛЬНА МОДЕЛЬ
      temperature: 0.7,
      max_tokens: 1000,
    });

    const recommendation =
      completion.choices[0]?.message?.content ||
      'Не вдалося отримати рекомендацію.';

    console.log('✅ AI response received');
    res.json({ recommendation });
  } catch (error) {
    console.error('❌ Groq API error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message,
      details: error.response?.data || null,
    });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 AI Server running on http://localhost:${PORT}`);
  console.log(`📡 Health check: http://localhost:${PORT}/health`);
  console.log(`🤖 Using model: llama-3.3-70b-versatile`);
});
