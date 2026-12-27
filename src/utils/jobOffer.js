// «Готова вакансія»: адмін готує її з присланого тексту, роботодавець відкриває за посиланням
import { supabase } from '../lib/supabase';
import { SITE_URL } from '../seo/config';

export const OFFER_PATH = '/gotova';
export const offerLink = (code) => `${SITE_URL}${OFFER_PATH}/${code}`;

// { form } або { published, job_id }. null: такого посилання немає або воно вже не діє
export async function openOffer(code) {
  const { data, error } = await supabase.rpc('open_job_offer', { offer: code });
  if (error) throw error;
  return data;
}

// Вакансія вже на сайті, тож помилка тут лише залишить у панелі старий стан
export async function finishOffer(code, jobId) {
  const { error } = await supabase.rpc('finish_job_offer', { offer: code, job: jobId });
  if (error) console.error('Finish offer error:', error);
}
