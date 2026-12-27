import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SAMPLE, jobsCheckLetter } from './letter.js';

// Лист роботодавцям, чиї вакансії понад місяць без підтвердження. Надсилає лише адмін.
// Кому саме, вирішує база (jobs_check_emails_take): браузер не може передати ні адресу, ні текст.
//   { sample: true }  зразок тільки самому адміну
//   {}                наступна частина роботодавців, не більше ніж денна межа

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

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return reply({ error: 'unauthorized' }, 401);

  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const person = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user } } = await person.auth.getUser(authHeader.replace('Bearer ', ''));
    if (!user) return reply({ error: 'unauthorized' }, 401);
    const { data: isAdmin } = await person.rpc('is_admin');
    if (isAdmin !== true) return reply({ error: 'forbidden' }, 403);

    const { sample } = await req.json().catch(() => ({}));
    if (sample) {
      const { ok, error } = await sendBatch(
        [jobsCheckLetter({ ...SAMPLE, email: user.email })],
        crypto.randomUUID(),
      );
      return ok ? reply({ sent: 1 }) : reply({ error }, 502);
    }

    const service = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    // База одразу позначає цих людей, тож подвійне натискання не надішле лист двічі
    const { data: people, error: takeError } = await service.rpc('jobs_check_emails_take');
    if (takeError) throw takeError;
    if (!people.length) return reply({ sent: 0 });

    const ids = people.map(({ id }: { id: string }) => id);
    // Якщо звʼязок обірветься саме тут, позначки лишаються: краще пропустити людину, ніж написати двічі
    const { ok, error } = await sendBatch(people.map(jobsCheckLetter), ids[0]);
    const { error: finishError } = await service.rpc('jobs_check_emails_finish', { letters: ids, ok });
    if (finishError) console.error('Finish error:', finishError.message);
    if (!ok) console.error('Resend error:', error);
    return ok ? reply({ sent: ids.length }) : reply({ error }, 502);
  } catch (error) {
    console.error('Jobs check email error:', (error as Error).message);
    return reply({ error: 'failed' }, 500);
  }
});
