// src/api/ai.js
import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: import.meta.env.VITE_GROQ_API_KEY,
  dangerouslyAllowBrowser: true, // Дозволяємо використання в браузері (для простоти)
});

export async function getAIRecommendationFromGroq(prompt) {
  try {
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content:
            'Ти професійний консультант з пошуку роботи в Чехії. Допомагаєш людям знайти найкращі вакансії, враховуючи їхні потреби. Відповідай українською мовою.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      model: 'mixtral-8x7b-32768',
      temperature: 0.7,
      max_tokens: 1500,
    });

    return (
      completion.choices[0]?.message?.content ||
      'Не вдалося отримати рекомендацію.'
    );
  } catch (error) {
    console.error('Groq API error:', error);
    throw error;
  }
}
