import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export const SUPPORT_EMAIL = 'support@robota-cz.cz';
const DEFAULTS = { email: SUPPORT_EMAIL, phone: '', note: '' };

const fromRow = (row) => ({
  email: row?.contact_email?.trim() || SUPPORT_EMAIL,
  phone: row?.contact_phone?.trim() || '',
  note: row?.about_text?.trim() || '',
});

let saved = null;

export async function loadSiteSettings() {
  const { data, error } = await supabase
    .from('site_settings')
    .select('contact_email, contact_phone, about_text')
    .eq('id', 1)
    .maybeSingle();
  if (error) throw error;
  saved = fromRow(data);
  return saved;
}

// Порожня пошта означає звичайну адресу підтримки
export async function saveSiteSettings({ email, phone, note }) {
  const { data, error } = await supabase
    .from('site_settings')
    .upsert({
      id: 1,
      contact_email: email.trim() || null,
      contact_phone: phone.trim() || null,
      about_text: note.trim() || null,
      updated_at: new Date().toISOString(),
    })
    .select('contact_email, contact_phone, about_text')
    .single();
  if (error) throw error;
  saved = fromRow(data);
  return saved;
}

// Контакти, які адмін змінює в панелі. Поки вантажаться або якщо збій, показуємо звичайні
export function useSiteSettings() {
  const [settings, setSettings] = useState(saved || DEFAULTS);
  useEffect(() => {
    if (saved) return undefined;
    let alive = true;
    loadSiteSettings()
      .then((next) => alive && setSettings(next))
      .catch((error) => console.error('Site settings error:', error));
    return () => {
      alive = false;
    };
  }, []);
  return settings;
}
