import { supabase } from '../../lib/supabase';

export const BUCKET = 'support-attachments';
export const FILE_LIMIT = 10 * 1024 * 1024;
export const FILE_COUNT = 10;

export const STATUS = {
  open: { icon: 'star', label: 'Нове', tone: 'bg-[#FFF0C2] text-[#6B4100]' },
  in_progress: { icon: 'clock', label: 'В роботі', tone: 'bg-[#E4F1FD] text-[#0B4A6F]' },
  resolved: { icon: 'ok', label: 'Вирішено', tone: 'bg-[#CFF5E4] text-emerald-900' },
  closed: { icon: 'no', label: 'Закрито', tone: 'bg-[#EFF3F1] text-[#48655C]' },
};

export const TOPICS = {
  technical: { icon: 'gear', label: 'Щось не працює' },
  question: { icon: 'ask', label: 'Маю питання' },
  billing: { icon: 'coin', label: 'Оплата' },
  complaint: { icon: 'warn', label: 'Скарга' },
  other: { icon: 'talk', label: 'Інше' },
};

export const statusOf = (ticket) => (STATUS[ticket.status] ? ticket.status : 'open');
export const topicOf = (ticket) => TOPICS[ticket.category] || TOPICS.other;
export const isDone = (ticket) => ['resolved', 'closed'].includes(ticket.status);

// Відповіді та файли одного звернення. Сховище закрите, тому посилання діють годину
export async function loadThread(id) {
  const [replies, files] = await Promise.all([
    supabase
      .from('support_replies')
      .select('id, author_type, message, created_at')
      .eq('ticket_id', id)
      .order('created_at'),
    supabase.from('support_attachments').select('id, file_url, file_name, file_type').eq('ticket_id', id),
  ]);
  if (replies.error) throw replies.error;
  if (files.error) console.error('Files error:', files.error);

  const list = files.data || [];
  let links = [];
  if (list.length) {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrls(list.map(({ file_url }) => file_url), 3600);
    if (error) console.error('File links error:', error);
    links = data || [];
  }
  return {
    replies: replies.data,
    files: list.map((file) => ({
      ...file,
      url: links.find(({ path }) => path === file.file_url)?.signedUrl,
    })),
  };
}

// Повертає назви файлів, які не вдалося додати
export async function uploadFiles(userId, ticketId, files) {
  const failed = [];
  await Promise.all(
    files.map(async (file) => {
      const ending = file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '');
      const path = `${userId}/${crypto.randomUUID()}.${ending || 'file'}`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
      const saved =
        !error &&
        (await supabase.from('support_attachments').insert({
          ticket_id: ticketId,
          file_url: path,
          file_name: file.name,
          file_size: file.size,
          file_type: file.type,
        }));
      if (error || saved.error) {
        console.error('File upload error:', error || saved.error);
        failed.push(file.name);
      }
    }),
  );
  return failed;
}
