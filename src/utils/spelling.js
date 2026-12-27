// Однаковий запис для «Раковник», «Rakovník» і «раковнік»
const LETTERS = {
  а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'h', д: 'd', е: 'e', є: 'e', ё: 'e', ж: 'z', з: 'z', и: 'i', і: 'i', ї: 'i',
  й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c',
  ч: 'c', ш: 's', щ: 's', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'u', я: 'a',
};

export const plain = (text) =>
  String(text ?? '')
    .toLowerCase()
    .normalize('NFC')
    .replace(/[’'ʼ`´]/g, '');

export const sound = (word) =>
  [...plain(word).normalize('NFD').replace(/[\u0300-\u036f]/g, '')]
    .map((letter) => LETTERS[letter] ?? letter)
    .join('')
    .replace(/ch|g/g, 'h')
    .replace(/[yj]/g, 'i')
    .replace(/w/g, 'v')
    .replace(/(.)\1+/g, '$1');
