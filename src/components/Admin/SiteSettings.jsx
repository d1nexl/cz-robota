import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SectionTitle } from '../detail/parts';
import { field } from '../detail/ApplyModal';
import { TextField } from '../post/fields';
import { mainButton, softButton } from '../profile/ProfileText';
import { SUPPORT_EMAIL, loadSiteSettings, saveSiteSettings } from '../../utils/siteSettings';
import { TabState, useAdmin, useTabData, white } from './shared';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function Form({ saved, onSaved }) {
  const { say, fail, log } = useAdmin();
  const [form, setForm] = useState(saved);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const changed = ['email', 'phone', 'note'].some((key) => form[key].trim() !== saved[key]);

  const set = (key) => (event) => {
    setForm((old) => ({ ...old, [key]: event.target.value }));
    setErrors((old) => ({ ...old, [key]: undefined }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const email = form.email.trim();
    const phone = form.phone.trim();
    const wrong = {
      email: email && !EMAIL.test(email) && 'Перевірте пошту, наприклад info@robota-cz.cz',
      phone: phone && phone.replace(/\D/g, '').length < 9 && 'Напишіть повний номер, наприклад +420 700 000 000',
    };
    if (wrong.email || wrong.phone) {
      setErrors(wrong);
      return;
    }
    setBusy(true);
    try {
      const next = await saveSiteSettings(form);
      setForm(next);
      onSaved(next);
      log('Змінено контакти сайту', 'settings', 'site', next);
      say('Збережено, на сайті вже видно', 'success', 3000);
    } catch (error) {
      fail(error, 'Не вдалося зберегти. Спробуйте ще раз');
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} noValidate className={`${white} mt-5 grid max-w-[760px] gap-5 p-5 sm:p-7`}>
      <div>
        <SectionTitle>Контакти сайту</SectionTitle>
        <p className="-mt-1 text-[17px] leading-relaxed text-[#28503F]">
          Їх видно на сторінці{' '}
          <Link to="/support" className="font-semibold text-emerald-700 underline-offset-4 hover:underline">
            підтримки
          </Link>{' '}
          та в правилах. Зміни з’являються на сайті одразу.
        </p>
      </div>
      <TextField
        label="Пошта"
        type="email"
        placeholder={SUPPORT_EMAIL}
        value={form.email}
        error={errors.email}
        onChange={set('email')}
      />
      <TextField
        label="Телефон"
        hint="можна не писати"
        type="tel"
        placeholder="+420 700 000 000"
        value={form.phone}
        error={errors.phone}
        onChange={set('phone')}
      />
      <label className="grid gap-2 text-base font-semibold">
        <span>
          Повідомлення на сторінці підтримки <span className="font-normal text-[#48655C]">можна не писати</span>
        </span>
        <textarea
          rows={4}
          maxLength={600}
          value={form.note}
          onChange={set('note')}
          placeholder="Наприклад: на свята відповідаємо довше, ніж зазвичай"
          className={`${field} resize-y py-3.5 leading-relaxed`}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy || !changed} className={mainButton}>
          {busy ? 'Зберігаємо' : 'Зберегти'}
        </button>
        {changed && (
          <button type="button" onClick={() => setForm(saved)} className={`${softButton} !min-h-[52px] !rounded-[18px] !px-6`}>
            Скасувати
          </button>
        )}
      </div>
    </form>
  );
}

function SiteSettings() {
  const { data, setData, failed, load } = useTabData('settings', loadSiteSettings);
  return (
    <TabState data={data} failed={failed} onRetry={load}>
      {data && <Form saved={data} onSaved={setData} />}
    </TabState>
  );
}

export default SiteSettings;
