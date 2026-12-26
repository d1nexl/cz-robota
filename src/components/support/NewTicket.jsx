import { useState } from 'react';
import { Headset, Paperclip, Siren, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../ToastContainer';
import Icon3D from '../Icon3D';
import Modal from '../Modal';
import { field } from '../detail/ApplyModal';
import { ErrorText, Group, Switch, TextField } from '../post/fields';
import { mainButton } from '../profile/ProfileText';
import { plural } from '../../utils/plural';
import { FILE_COUNT, FILE_LIMIT, TOPICS, uploadFiles } from './tickets';

const EMPTY = { category: 'technical', subject: '', message: '', urgent: false };

function Files({ files, onChange }) {
  const [error, setError] = useState('');
  const add = (event) => {
    const picked = Array.from(event.target.files);
    event.target.value = '';
    const fits = picked.filter(({ size }) => size <= FILE_LIMIT);
    const next = [...files, ...fits];
    setError('');
    if (fits.length < picked.length) setError('Файли до 10 МБ. Завеликі ми не додали');
    if (next.length > FILE_COUNT) setError(`Можна додати до ${FILE_COUNT} файлів`);
    onChange(next.slice(0, FILE_COUNT));
  };
  return (
    <Group label="Файли" hint="якщо є, наприклад скріншот" error={error}>
      <label className="group relative flex min-h-[72px] cursor-pointer items-center gap-3.5 rounded-[20px] border-2 border-dashed border-[#A9DCC9] bg-[#F2FAF7] px-4 transition focus-within:border-emerald-600 hover:border-emerald-500 hover:bg-[#E3F8EF]">
        <input type="file" multiple accept="image/*,.pdf,.doc,.docx,.txt" onChange={add} className="sr-only" />
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[15px] bg-white text-emerald-700 transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110">
          <Paperclip size={20} />
        </span>
        <span className="text-base font-semibold leading-snug">
          Додати файл
          <span className="block text-[15px] font-normal text-[#48655C]">Фото, PDF, Word або текст, до 10 МБ</span>
        </span>
      </label>
      {files.length > 0 && (
        <ul className="grid gap-2">
          {files.map((file, i) => (
            <li key={`${file.name}-${i}`} className="flex items-center gap-2 rounded-[16px] bg-[#F2FAF7] py-1 pl-4 pr-1">
              <span className="min-w-0 flex-1 truncate text-base font-medium">{file.name}</span>
              <button
                type="button"
                aria-label={`Прибрати ${file.name}`}
                onClick={() => onChange(files.filter((_, at) => at !== i))}
                className="close-btn grid h-11 w-11 place-items-center rounded-full"
              >
                <X size={18} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Group>
  );
}

function NewTicket({ open, onClose, userId, onCreated }) {
  const { showToast } = useToast();
  const [form, setForm] = useState(EMPTY);
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (key, value) => {
    setForm((old) => ({ ...old, [key]: value }));
    setErrors((old) => ({ ...old, [key]: undefined }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const subject = form.subject.trim();
    const message = form.message.trim();
    if (!subject || !message) {
      setErrors({
        subject: !subject && 'Напишіть тему в кількох словах',
        message: !message && 'Розкажіть, що сталося',
      });
      return;
    }
    setBusy(true);
    const { data, error } = await supabase
      .from('support_tickets')
      .insert({
        user_id: userId,
        subject,
        message,
        category: form.category,
        priority: form.urgent ? 'high' : 'medium',
        status: 'open',
      })
      .select()
      .single();
    if (error) {
      console.error('Ticket create error:', error);
      setBusy(false);
      showToast('Не вдалося надіслати. Спробуйте ще раз', 'error', 4000);
      return;
    }
    const lost = files.length ? await uploadFiles(userId, data.id, files) : [];
    setBusy(false);
    setForm(EMPTY);
    setFiles([]);
    onCreated(data);
    if (lost.length) {
      const word = plural(lost.length, 'файл', 'файли', 'файлів');
      showToast(`Звернення надіслано, але ${lost.length} ${word} не додалось: ${lost.join(', ')}`, 'info', 8000);
    } else {
      showToast('Звернення надіслано. Відповідь прийде сюди й у дзвіночок', 'mail', 5000);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !busy && onClose()}
      icon={Headset}
      title="Нове звернення"
      text="Опишіть, що сталося, і ми допоможемо"
      width="sm:max-w-[620px]"
      footer={
        <button type="submit" form="ticket-form" disabled={busy} className={`${mainButton} w-full !min-h-[56px]`}>
          {busy ? 'Надсилаємо' : 'Надіслати звернення'}
        </button>
      }
    >
      <form id="ticket-form" onSubmit={submit} noValidate className="grid gap-6">
        <Group label="Про що звернення">
          <div className="flex flex-wrap gap-2">
            {Object.entries(TOPICS).map(([id, { icon, label }]) => (
              <button
                key={id}
                type="button"
                aria-pressed={form.category === id}
                onClick={() => set('category', id)}
                className="choice group !pl-2"
              >
                <Icon3D name={icon} className="h-8 w-8" />
                {label}
              </button>
            ))}
          </div>
        </Group>
        <TextField
          label="Тема"
          maxLength={140}
          placeholder="Наприклад: не можу додати вакансію"
          value={form.subject}
          error={errors.subject}
          onChange={(event) => set('subject', event.target.value)}
        />
        <div className="grid gap-2">
          <label htmlFor="ticket-message" className="text-base font-semibold">
            Що сталося
          </label>
          <textarea
            id="ticket-message"
            rows={5}
            maxLength={5000}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? 'ticket-message-error' : undefined}
            placeholder="Що ви робили, що побачили й на якому пристрої"
            value={form.message}
            onChange={(event) => set('message', event.target.value)}
            className={`${field} resize-y py-3.5 leading-relaxed`}
          />
          <ErrorText id="ticket-message-error">{errors.message}</ErrorText>
        </div>
        <Files files={files} onChange={setFiles} />
        <Switch
          icon={Siren}
          label="Терміново"
          hint="Наприклад, вас обманюють або зламали акаунт"
          checked={form.urgent}
          onChange={(value) => set('urgent', value)}
        />
      </form>
    </Modal>
  );
}

export default NewTicket;
