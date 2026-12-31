import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { Resend } from 'npm:resend';

const resend = new Resend(Deno.env.get('RESEND_API_KEY'));

const escapeHtml = (value: unknown) =>
  String(value ?? '').replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const TYPES = ['accepted', 'rejected', 'reply'];

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const myApplicationsUrl = 'https://robota-cz.cz/applications/my';

function buildHtml({ type, jobTitle, employerName, replyText }: {
  type: 'accepted' | 'rejected' | 'reply';
  jobTitle: string;
  employerName: string;
  replyText?: string;
}) {
  // Усе, що писали люди, вставляємо як текст: інакше в лист можна було б підсунути чужі посилання
  jobTitle = escapeHtml(jobTitle);
  employerName = escapeHtml(employerName);
  const reply = escapeHtml(replyText).replace(/\n/g, '<br/>');

  const configs = {
    accepted: {
      emoji: '🎉',
      badge: 'ВІДГУК ПРИЙНЯТО',
      badgeColor: '#ecfdf5',
      badgeTextColor: '#059669',
      headerGradient: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      title: 'Роботодавець зацікавився вами!',
      subtitle: `Ваш відгук на вакансію <strong>${jobTitle}</strong> було прийнято.`,
      infoBox: `
        <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:12px;">
          <tr>
            <td style="background:#ecfdf5; border-left:4px solid #10b981; border-radius:0 10px 10px 0; padding:16px 18px;">
              <p style="margin:0; font-size:15px; color:#065f46; font-weight:600; line-height:1.6;">
                ✅ Роботодавець <strong>${employerName}</strong> переглянув ваш відгук і зацікавився вашою кандидатурою.<br/>
                Очікуйте на зв'язок або зв'яжіться з роботодавцем самостійно.
              </p>
            </td>
          </tr>
        </table>
      `,
    },
    rejected: {
      emoji: '📋',
      badge: 'ВІДГУК ВІДХИЛЕНО',
      badgeColor: '#fef2f2',
      badgeTextColor: '#dc2626',
      headerGradient: 'linear-gradient(135deg, #f87171 0%, #dc2626 100%)',
      title: 'На жаль, цього разу не вийшло',
      subtitle: `Ваш відгук на вакансію <strong>${jobTitle}</strong> було відхилено.`,
      infoBox: `
        <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:12px;">
          <tr>
            <td style="background:#fef2f2; border-left:4px solid #f87171; border-radius:0 10px 10px 0; padding:16px 18px;">
              <p style="margin:0; font-size:15px; color:#7f1d1d; font-weight:600; line-height:1.6;">
                Не засмучуйтесь — на платформі є ще багато вакансій.<br/>
                Продовжуйте пошук і ми допоможемо знайти роботу!
              </p>
            </td>
          </tr>
        </table>
      `,
    },
    reply: {
      emoji: '💬',
      badge: 'НОВА ВІДПОВІДЬ',
      badgeColor: '#eff6ff',
      badgeTextColor: '#2563eb',
      headerGradient: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
      title: 'Роботодавець відповів на ваш відгук',
      subtitle: `Відповідь по вакансії <strong>${jobTitle}</strong>`,
      infoBox: `
        <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:12px;">
          <tr>
            <td style="background:#fffbeb; border-left:4px solid #f59e0b; border-radius:0 10px 10px 0; padding:16px 18px;">
              <p style="margin:0; font-size:12px; color:#9ca3af; font-weight:600; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:8px;">
                Повідомлення від ${employerName}
              </p>
              <p style="margin:0; font-size:15px; color:#374151; line-height:1.6;">${reply}</p>
            </td>
          </tr>
        </table>
      `,
    },
  };

  const c = configs[type];

  return `
<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
</head>
<body style="margin:0; padding:0; background-color:#f4f6f8; font-family: Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f6f8; padding: 40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff; border-radius:16px; overflow:hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">

          <!-- Header -->
          <tr>
            <td style="background: ${c.headerGradient}; padding: 32px 40px; text-align:center;">
              <p style="margin:0; font-size:40px;">${c.emoji}</p>
              <p style="margin:12px 0 0; font-size:26px; font-weight:800; color:#ffffff; letter-spacing:-0.5px;">
                Robota<span style="opacity:0.75;">CZ</span>
              </p>
              <p style="margin:6px 0 0; font-size:14px; color:rgba(255,255,255,0.85);">
                Платформа пошуку роботи для українців у Чехії
              </p>
            </td>
          </tr>

          <!-- Badge -->
          <tr>
            <td style="padding: 32px 40px 0; text-align:center;">
              <span style="display:inline-block; background:${c.badgeColor}; color:${c.badgeTextColor}; font-size:13px; font-weight:700; padding:6px 16px; border-radius:100px; letter-spacing:0.5px;">
                ${c.badge}
              </span>
            </td>
          </tr>

          <!-- Title -->
          <tr>
            <td style="padding: 16px 40px 0; text-align:center;">
              <h1 style="margin:0; font-size:22px; font-weight:800; color:#111827;">${c.title}</h1>
              <p style="margin:8px 0 0; font-size:14px; color:#6b7280; line-height:1.6;">${c.subtitle}</p>
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td style="padding: 24px 40px;">
              <hr style="border:none; border-top:1px solid #e5e7eb; margin:0;" />
            </td>
          </tr>

          <!-- Info Box -->
          <tr>
            <td style="padding: 0 40px;">
              ${c.infoBox}

              <!-- Vacancy card -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:12px;">
                <tr>
                  <td style="background:#f9fafb; border-radius:10px; padding:14px 18px;">
                    <p style="margin:0; font-size:12px; color:#9ca3af; font-weight:600; text-transform:uppercase; letter-spacing:0.5px;">Вакансія</p>
                    <p style="margin:4px 0 0; font-size:16px; font-weight:700; color:#111827;">${jobTitle}</p>
                  </td>
                </tr>
              </table>

              <!-- Employer card -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:12px;">
                <tr>
                  <td style="background:#f9fafb; border-radius:10px; padding:14px 18px;">
                    <p style="margin:0; font-size:12px; color:#9ca3af; font-weight:600; text-transform:uppercase; letter-spacing:0.5px;">Роботодавець</p>
                    <p style="margin:4px 0 0; font-size:16px; font-weight:700; color:#111827;">${employerName}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- CTA -->
          <tr>
            <td style="padding: 32px 40px; text-align:center;">
              <a href="${myApplicationsUrl}" style="display:inline-block; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color:#ffffff; font-size:16px; font-weight:700; text-decoration:none; padding:14px 36px; border-radius:12px;">
                Переглянути мої відгуки →
              </a>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f9fafb; border-top:1px solid #e5e7eb; padding:24px 40px; text-align:center;">
              <p style="margin:0; font-size:13px; color:#9ca3af; line-height:1.6;">
                Цей лист створено автоматично платформою <strong style="color:#6b7280;">Robota CZ</strong>.<br/>
                Будь ласка, не відповідайте на цей лист.
              </p>
              <p style="margin:12px 0 0; font-size:12px; color:#d1d5db;">
                © ${new Date().getFullYear()} Robota CZ · <a href="https://robota-cz.cz" style="color:#10b981; text-decoration:none;">robota-cz.cz</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405, headers: corsHeaders });
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response('Unauthorized', { status: 401, headers: corsHeaders });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: userError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (userError || !user) {
      return new Response('Unauthorized', { status: 401, headers: corsHeaders });
    }

    const body = await req.json();
    const { type, applicationId } = body;

    if (!type || !applicationId) {
      return new Response('Missing type or applicationId', { status: 400, headers: corsHeaders });
    }
    if (!TYPES.includes(type)) {
      return new Response('Unknown type', { status: 400, headers: corsHeaders });
    }

    // Отримуємо заявку
    const { data: application, error: appError } = await supabase
      .from('job_applications')
      .select('*')
      .eq('id', applicationId)
      .single();

    if (appError || !application) {
      return new Response('Application not found', { status: 404, headers: corsHeaders });
    }

    // Лист про рішення надсилає лише той, кому відгукнулись. І лише про те, що справді збережено
    if (application.employer_id !== user.id) {
      return new Response('Forbidden', { status: 403, headers: corsHeaders });
    }
    if (type === 'reply' ? !application.employer_reply : application.status !== type) {
      return new Response('Nothing to send', { status: 409, headers: corsHeaders });
    }

    // Email кандидата — з таблиці profiles або з заявки
    const { data: applicantProfile } = await supabase
      .from('profiles')
      .select('email, name')
      .eq('id', application.applicant_id)
      .maybeSingle();

    // Пошта лежить у закритій таблиці, тому читаємо її службовим ключем
    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
    const { data: contacts } = await admin
      .from('profile_contacts')
      .select('email')
      .eq('id', application.applicant_id)
      .maybeSingle();

    const applicantEmail =
      contacts?.email || applicantProfile?.email || application.applicant_email;

    if (!applicantEmail) {
      return new Response('Applicant email not found', { status: 400, headers: corsHeaders });
    }

    // Ім'я роботодавця
    const { data: employerProfile } = await supabase
      .from('profiles')
      .select('name')
      .eq('id', application.employer_id)
      .maybeSingle();

    const employerName = employerProfile?.name || 'Роботодавець';
    const jobTitle = application.job_title || 'Вакансія';

    const subjectMap = {
      accepted: `✅ Ваш відгук прийнято: ${jobTitle}`,
      rejected: `📋 Ваш відгук відхилено: ${jobTitle}`,
      reply: `💬 Нова відповідь від роботодавця: ${jobTitle}`,
    };

    const { data, error: mailError } = await resend.emails.send({
      from: 'Robota CZ <jobs@robota-cz.cz>',
      to: applicantEmail,
      subject: subjectMap[type],
      html: buildHtml({
        type,
        jobTitle,
        employerName,
        replyText: application.employer_reply,
      }),
    });

    if (mailError) throw new Error(`Resend: ${mailError.message}`);
    console.log('Status email sent:', data?.id);

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});