// index.ts
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { Resend } from 'npm:resend';

const resend = new Resend(Deno.env.get('RESEND_API_KEY'));

// ✅ CORS заголовки
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

serve(async (req) => {
  // ✅ Обробка preflight запиту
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

    const body = await req.json();
    const { job, application } = body;

    if (!job || !application) {
      return new Response('Missing job or application data', { status: 400, headers: corsHeaders });
    }

    const { data: employerProfile, error: employerError } = await supabase
      .from('profiles')
      .select('email, name')
      .eq('id', job.user_id)
      .single();

    if (employerError || !employerProfile?.email) {
      console.error('Employer not found or no email:', employerError);
      return new Response('Employer email not found', { status: 400, headers: corsHeaders });
    }

    const employerEmail = employerProfile.email;
    const employerName = employerProfile.name || 'Роботодавець';
    const applicantEmail = user.email;
    const jobTitle = job.title;
    const applicantName = application.applicant_name;
    const applicantPhone = application.applicant_phone;
    const message = application.message;

    const inboxUrl = 'https://www.robota-cz.cz/applications/inbox';

    const data = await resend.emails.send({
      from: 'Robota CZ <jobs@robota-cz.cz>',
      to: employerEmail,
      subject: `Нова заявка на вакансію: ${jobTitle}`,
      html: `
        <div style="font-family: Arial; padding: 20px;">
          <h2>Нова заявка на вакансію</h2>
          
          <p><b>Вакансія:</b> ${jobTitle}</p>
          <p><b>Роботодавець:</b> ${employerName}</p>
          <p><b>Ім'я кандидата:</b> ${applicantName}</p>
          <p><b>Телефон кандидата:</b> ${applicantPhone}</p>
          <p><b>Email кандидата:</b> ${applicantEmail}</p>
          
          ${message ? `<p><b>Повідомлення:</b><br/>${message}</p>` : ''}
          
          <hr />
          
          <p>
            <a href="${inboxUrl}" style="background: #10b981; color: white; padding: 10px 20px; text-decoration: none; border-radius: 12px;">
              Переглянути в Inbox
            </a>
          </p>
          
          <p style="margin-top: 20px; font-size: 12px; color: #666;">
            Лист створено автоматично. Будь ласка, не відповідайте на цей лист.
          </p>
        </div>
      `,
    });

    console.log('Email sent successfully:', data);

    return new Response(JSON.stringify({ success: true, data }), {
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