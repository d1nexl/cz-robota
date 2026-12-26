const EXPERIENCE = {
  no: 'Без досвіду',
  junior: 'Досвід 1–3 роки',
  senior: 'Досвід від 3 років',
};

const LANGUAGE = {
  bez: 'Без чеської',
  bazova: 'Базова чеська',
  vilna: 'Вільна чеська',
};

const TONES = [
  'bg-[#DDF7EC] text-emerald-800',
  'bg-[#DCEEFB] text-[#0B4A6F]',
  'bg-[#FFE7D6] text-[#9A3412]',
  'bg-[#ECE6FB] text-[#4C2E91]',
  'bg-[#FFF1D6] text-[#7A4B00]',
];

export const experienceLabel = (value) => EXPERIENCE[value] || value;
export const languageLabel = (value) => LANGUAGE[value] || value;

// Однакове ім'я завжди отримує той самий колір
export const avatarTone = (name = '') => {
  let sum = 0;
  for (const char of name || '') sum += char.codePointAt(0);
  return TONES[sum % TONES.length];
};
