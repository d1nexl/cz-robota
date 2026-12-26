import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { field } from '../detail/ApplyModal';
import { ErrorText } from '../post/fields';

export const MIN_PASSWORD = 6;

// 0 надто короткий, 1 слабкий, 2 нормальний, 3 надійний
export function strengthOf(password) {
  if (password.length < MIN_PASSWORD) return 0;
  const kinds = [/\p{Ll}/u, /\p{Lu}/u, /\d/, /[^\p{L}\d]/u].filter((kind) => kind.test(password)).length;
  if (password.length >= 10 && kinds >= 3) return 3;
  return password.length >= 8 && kinds >= 2 ? 2 : 1;
}

const STRENGTH = [
  [`Ще трохи: треба хоча б ${MIN_PASSWORD} символів`, '#E5697D'],
  ['Слабкий, краще довший', '#F0A62B'],
  ['Нормальний пароль', '#34B98F'],
  ['Надійний пароль', '#047857'],
];

function Strength({ password }) {
  const level = strengthOf(password);
  const [text, color] = STRENGTH[level];
  return (
    <div className="grid gap-1.5">
      <div aria-hidden="true" className="flex gap-1.5">
        {[1, 2, 3].map((step) => (
          <span
            key={step}
            className="h-1.5 flex-1 rounded-full transition-colors duration-300"
            style={{ background: level >= step || (step === 1 && !level) ? color : '#DDEBE5' }}
          />
        ))}
      </div>
      <p role="status" className="text-[15px] text-[#48655C]">
        {text}
      </p>
    </div>
  );
}

export function PasswordField({ label, action, error, value, strength = false, ...input }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div className="grid min-w-0 content-start gap-2">
      <div className="flex min-h-6 items-center justify-between gap-3">
        <label htmlFor={id} className="text-base font-semibold">
          {label}
        </label>
        {action}
      </div>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`${field} h-14 !pr-16 ${error ? '!border-[#E5697D] !bg-[#FFF1F3]' : ''}`}
          {...input}
        />
        <button
          type="button"
          onClick={() => setVisible((on) => !on)}
          aria-label={visible ? 'Сховати пароль' : 'Показати пароль'}
          className="press absolute right-1.5 top-1.5 grid h-11 w-11 place-items-center rounded-[14px] text-emerald-800 transition-colors hover:bg-[#DDF7EC]"
        >
          {visible ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </div>
      {strength && value && <Strength password={value} />}
      <ErrorText id={`${id}-error`}>{error}</ErrorText>
    </div>
  );
}
