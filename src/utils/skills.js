// Навички часто вписують одним рядком: «Зварювання • Збірка • Пакування».
// Повертає окремі короткі назви без повторів
export function splitSkills(skills) {
  const seen = new Set();
  return [].concat(skills ?? [])
    .flatMap((skill) => String(skill ?? '').split(/[•·●;|\n]+|,\s+|\s[-–—]\s/))
    .map((skill) => skill.trim().replace(/^[-–—*✓✔✅]+\s*|\.$/g, '').trim())
    .filter((skill) => skill && !seen.has(skill.toLowerCase()) && seen.add(skill.toLowerCase()));
}
