// index.ts
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { Resend } from 'npm:resend';

const resend = new Resend(Deno.env.get('RESEND_API_KEY'));

const escapeHtml = (value: unknown) =>
  String(value ?? '').replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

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
      {
        global: {
          headers: { Authorization: authHeader },
        },
      }
    );

    const { data: { user }, error: userError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (userError || !user) {
      return new Response('Unauthorized', { status: 401, headers: corsHeaders });
    }

    // Відгук беремо з бази, а не з того, що надіслав браузер: інакше будь-хто міг би слати роботодавцям свої листи
    const applicationId = (await req.json())?.application?.id;
    if (!applicationId) {
      return new Response('Missing application', { status: 400, headers: corsHeaders });
    }
    const { data: application } = await supabase
      .from('job_applications')
      .select('job_id, applicant_name, applicant_phone, message, created_at')
      .eq('id', applicationId)
      .eq('applicant_id', user.id)
      .maybeSingle();
    if (!application) {
      return new Response('Application not found', { status: 404, headers: corsHeaders });
    }
    // Лист іде одразу після відгуку. Давні відгуки вдруге не надсилаємо
    if (Date.now() - new Date(application.created_at).getTime() > 15 * 60 * 1000) {
      return new Response('Application is too old', { status: 409, headers: corsHeaders });
    }

    const { data: savedJob } = await supabase
      .from('jobs')
      .select('user_id, title')
      .eq('id', application.job_id)
      .maybeSingle();

    if (!savedJob?.user_id) {
      return new Response('Job not found', { status: 404, headers: corsHeaders });
    }

    const { data: employerProfile, error: employerError } = await supabase
      .from('profiles')
      .select('email')
      .eq('id', savedJob.user_id)
      .maybeSingle();

    // Пошта лежить у закритій таблиці, тому читаємо її службовим ключем
    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
    const { data: contacts } = await admin
      .from('profile_contacts')
      .select('email')
      .eq('id', savedJob.user_id)
      .maybeSingle();
    const employerEmail = contacts?.email || employerProfile?.email;

    if (employerError || !employerEmail) {
      console.error('Employer not found or no email:', employerError);
      return new Response('Employer email not found', { status: 400, headers: corsHeaders });
    }

    const applicantEmail = escapeHtml(user.email);
    const jobTitle = savedJob.title;
    const applicantName = escapeHtml(application.applicant_name);
    const applicantPhone = escapeHtml(application.applicant_phone);
    const message = escapeHtml(application.message).replace(/\n/g, '<br/>');

    const inboxUrl = 'https://robota-cz.cz/applications/inbox';
    const logoUrl = 'https://robota-cz.cz/logo.png';

    const { data, error: mailError } = await resend.emails.send({
      from: 'Robota CZ <jobs@robota-cz.cz>',
      to: employerEmail,
      subject: `📩 Нова заявка на вакансію: ${jobTitle}`,
      html: `
<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Нова заявка</title>
</head>
<body style="margin:0; padding:0; background-color:#f4f6f8; font-family: Arial, sans-serif;">

  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f6f8; padding: 40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff; border-radius:16px; overflow:hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 32px 40px; text-align:center;">
              <p style="margin:0; font-size:28px; font-weight:800; color:#ffffff; letter-spacing:-0.5px;">
                Robota<span style="opacity:0.75;">CZ</span>
              </p>
              <p style="margin:8px 0 0; font-size:14px; color:rgba(255,255,255,0.85);">
                Платформа пошуку роботи для українців у Чехії
              </p>
            </td>
          </tr>

          <!-- Badge -->
          <tr>
            <td style="padding: 32px 40px 0; text-align:center;">
              <span style="display:inline-block; background:#ecfdf5; color:#059669; font-size:13px; font-weight:700; padding:6px 16px; border-radius:100px; letter-spacing:0.5px;">
                📩 НОВА ЗАЯВКА НА ВАКАНСІЮ
              </span>
            </td>
          </tr>

          <!-- Title -->
          <tr>
            <td style="padding: 16px 40px 0; text-align:center;">
              <h1 style="margin:0; font-size:22px; font-weight:800; color:#111827;">
                ${escapeHtml(jobTitle)}
              </h1>
              <p style="margin:8px 0 0; font-size:14px; color:#6b7280;">
                Кандидат залишив заявку на вашу вакансію
              </p>
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td style="padding: 24px 40px;">
              <hr style="border:none; border-top:1px solid #e5e7eb; margin:0;" />
            </td>
          </tr>

          <!-- Candidate Info -->
          <tr>
            <td style="padding: 0 40px;">
              <p style="margin:0 0 16px; font-size:13px; font-weight:700; color:#6b7280; text-transform:uppercase; letter-spacing:1px;">
                Інформація про кандидата
              </p>

              <!-- Name -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:12px;">
                <tr>
                  <td style="background:#f9fafb; border-radius:10px; padding:14px 18px;">
                    <p style="margin:0; font-size:12px; color:#9ca3af; font-weight:600; text-transform:uppercase; letter-spacing:0.5px;">Ім'я</p>
                    <p style="margin:4px 0 0; font-size:16px; font-weight:700; color:#111827;">${applicantName}</p>
                  </td>
                </tr>
              </table>

              <!-- Phone -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:12px;">
                <tr>
                  <td style="background:#f9fafb; border-radius:10px; padding:14px 18px;">
                    <p style="margin:0; font-size:12px; color:#9ca3af; font-weight:600; text-transform:uppercase; letter-spacing:0.5px;">Телефон</p>
                    <p style="margin:4px 0 0; font-size:16px; font-weight:700; color:#111827;">
                      <a href="tel:${applicantPhone}" style="color:#10b981; text-decoration:none;">${applicantPhone}</a>
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Email -->
              ${applicantEmail ? `
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:12px;">
                <tr>
                  <td style="background:#f9fafb; border-radius:10px; padding:14px 18px;">
                    <p style="margin:0; font-size:12px; color:#9ca3af; font-weight:600; text-transform:uppercase; letter-spacing:0.5px;">Email</p>
                    <p style="margin:4px 0 0; font-size:16px; font-weight:700; color:#111827;">
                      <a href="mailto:${applicantEmail}" style="color:#10b981; text-decoration:none;">${applicantEmail}</a>
                    </p>
                  </td>
                </tr>
              </table>
              ` : ''}

              <!-- Message -->
              ${message ? `
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:12px;">
                <tr>
                  <td style="background:#fffbeb; border-left:4px solid #f59e0b; border-radius:0 10px 10px 0; padding:14px 18px;">
                    <p style="margin:0; font-size:12px; color:#9ca3af; font-weight:600; text-transform:uppercase; letter-spacing:0.5px;">Повідомлення від кандидата</p>
                    <p style="margin:8px 0 0; font-size:15px; color:#374151; line-height:1.6;">${message}</p>
                  </td>
                </tr>
              </table>
              ` : ''}
            </td>
          </tr>

          <!-- CTA Button -->
          <tr>
            <td style="padding: 32px 40px; text-align:center;">
              <a href="${inboxUrl}" style="display:inline-block; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color:#ffffff; font-size:16px; font-weight:700; text-decoration:none; padding:14px 36px; border-radius:12px; letter-spacing:0.3px;">
                Переглянути відгук →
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
      `,
    });

    if (mailError) throw new Error(`Resend: ${mailError.message}`);
    console.log('Application email sent:', data?.id);

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});
