// Готова вакансія чекає тут, поки людина створює акаунт: Google на хвилину забирає її з сайту.
// Живе лише в цій вкладці. Фото так не зберегти, тому просимо додати його ще раз.
const KEY = 'job_draft';

export function saveJobDraft({ imageFile, imagePreview, ...form }) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ form, photo: Boolean(imageFile || imagePreview) }));
  } catch (error) {
    console.error('Draft save error:', error);
  }
}

export function readJobDraft() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export function clearJobDraft() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Браузер не дає сховище: зберігати було нічого
  }
}
