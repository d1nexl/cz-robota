import { useId, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { field } from '../detail/ApplyModal';
import { ErrorText } from './fields';
import { mainButton } from '../profile/ProfileText';

const SHORT = 20;
const MAX = 6000;
const FEW = 'Замало тексту. Напишіть, кого шукаєте, де й за скільки';

const PROBLEMS = {
  400: FEW,
  429: 'Забагато спроб. Зачекайте кілька хвилин або заповніть форму самі',
  503: 'ШІ зараз зайнятий. Спробуйте за хвилину або заповніть форму самі',
};
const OTHER = 'Не вдалося прочитати текст. Спробуйте ще раз або заповніть форму самі';

async function readText(text) {
  let response;
  try {
    response = await fetch('/api/parse-job', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
  } catch {
    throw new Error("Немає зв'язку. Перевірте інтернет");
  }
  if (!response.ok) throw new Error(PROBLEMS[response.status] || OTHER);
  const data = await response.json().catch(() => null);
  if (!data?.form) throw new Error(OTHER);
  return data.form;
}

// Людина вставляє своє оголошення, ШІ розкладає його по полях форми.
// Кнопка не submit, бо поле стоїть і всередині форми вакансії
function AdText({ onFill, rows = 5, hint = 'з Facebook або своїми словами, разом із телефоном', action = 'Заповнити форму' }) {
  const id = useId();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const fill = async () => {
    if (busy) return;
    if (text.trim().length < SHORT) {
      setProblem(FEW);
      return;
    }
    setBusy(true);
    setProblem('');
    try {
      await onFill(await readText(text.trim()));
    } catch (error) {
      console.error('Job from text error:', error);
      setProblem(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-w-0 gap-3">
      <label htmlFor={id} className="text-base font-semibold">
        Текст оголошення{' '}
        <span className="font-normal text-[#48655C]">{hint}</span>
      </label>
      <textarea
        id={id}
        rows={rows}
        maxLength={MAX}
        value={text}
        disabled={busy}
        onChange={(event) => {
          setText(event.target.value);
          setProblem('');
        }}
        placeholder="Потрібні люди на склад у Празі, 170 Kč за годину, житло 5000 Kč, тел. …"
        aria-invalid={Boolean(problem)}
        aria-describedby={problem ? `${id}-error` : `${id}-note`}
        className={`detail-scroll ${field} !bg-white resize-y py-3.5 !font-normal leading-relaxed`}
      />
      <div role="alert">
        <ErrorText id={`${id}-error`}>{problem}</ErrorText>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <button type="button" onClick={fill} disabled={busy} className={`${mainButton} press max-sm:w-full`}>
          {busy ? <Loader2 size={19} className="animate-spin" /> : <Sparkles size={19} />}
          <span aria-live="polite">{busy ? 'Читаємо текст' : action}</span>
        </button>
        <p id={`${id}-note`} className="min-w-[200px] flex-1 text-[15px] leading-snug text-[#48655C]">
          Телефон і пошту ШІ не бачить, їх додає сам сайт.
        </p>
      </div>
    </div>
  );
}

export default AdText;
