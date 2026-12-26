const FIXES = [
  [/@(gmial|gmai|gmal|gnail|gamil|gmaill|gmil)\.com$/, '@gmail.com'],
  [/@gmail\.(con|cm|co|om|cim|comm|cz|ua)$/, '@gmail.com'],
  [/@seznam\.(cs|c|com|cy)$/, '@seznam.cz'],
  [/@(seznan|sezman|sesnam)\.cz$/, '@seznam.cz'],
  [/@ukr\.(ne|met|ney|com)$/, '@ukr.net'],
  [/@(iclod|icloud|iclaud|icoud)\.(con|co|cm|com)$/, '@icloud.com'],
  [/@(hotmial|hotmal|hotmail)\.(con|co|cm|com)$/, '@hotmail.com'],
  [/@(outlok|outloook|outlook)\.(con|co|cm|com)$/, '@outlook.com'],
];

// Пошту ми не підтверджуємо листом, тож хоча б ловимо звичні одруківки:
// 'ivan@gmail.con' → 'ivan@gmail.com', а правильна адреса → null
export function fixEmail(email) {
  const address = email.trim().toLowerCase();
  const fix = FIXES.find(([typo]) => typo.test(address));
  const fixed = fix && address.replace(...fix);
  return fixed && fixed !== address ? fixed : null;
}

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
