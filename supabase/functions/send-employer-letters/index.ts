import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SAMPLES, employerLetter } from './letters.js';

// Листи роботодавцям: підсумок тижня й нагадування про відгуки без відповіді.
//   {}                                щодня викликає api/daily-jobs.js. Кому писати, вирішує лише база
//                                     (employer_letters_take), тому зайвий виклик зайвого листа не дасть,
//                                     а доки адмін не ввімкнув листи, база не віддає нікого
//   { sample: 'week' | 'waiting' }    зразок самому адміну

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

// Однаковий key не дасть Resend надіслати ту саму пачку двічі
async function sendBatch(letters: unknown[], key: string) {
  const response = await fetch('https://api.resend.com/emails/batch', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': key,
    },
    body: JSON.stringify(letters),
  });
  const body = await response.json().catch(() => ({}));
  return { ok: response.ok, error: String(body?.name || response.status) };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return reply({ error: 'method' }, 405);

  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const { sample } = await req.json().catch(() => ({}));

    if (sample) {
      const authHeader = req.headers.get('Authorization') || '';
      const person = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: { user } } = await person.auth.getUser(authHeader.replace('Bearer ', ''));
      if (!user) return reply({ error: 'unauthorized' }, 401);
      const { data: isAdmin } = await person.rpc('is_admin');
      if (isAdmin !== true) return reply({ error: 'forbidden' }, 403);
      const letter = sample === 'week' ? SAMPLES.week : SAMPLES.waiting;
      const { ok, error } = await sendBatch([employerLetter({ ...letter, email: user.email! })], crypto.randomUUID());
      return ok ? reply({ sent: 1 }) : reply({ error }, 502);
    }

    const service = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: people, error: takeError } = await service.rpc('employer_letters_take');
    if (takeError) throw takeError;
    if (!people.length) return reply({ sent: 0 });

    const ids = people.map(({ id }: { id: string }) => id);
    // Якщо звʼязок обірветься саме тут, позначки лишаються: краще пропустити людину, ніж написати двічі
    const { ok, error } = await sendBatch(people.map(employerLetter), ids[0]);
    const { error: finishError } = await service.rpc('employer_letters_finish', { letters: ids, ok });
    if (finishError) console.error('Finish error:', finishError.message);
    if (!ok) console.error('Resend error:', error);
    return ok ? reply({ sent: ids.length }) : reply({ error }, 502);
  } catch (error) {
    console.error('Employer letters error:', (error as Error).message);
    return reply({ error: 'failed' }, 500);
  }
});
