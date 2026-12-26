// 3D-іконка та колір плитки галузі: однакові на головній, у картках і формах
const LOOK = {
  zavod: 'bg-[#CFF7EC]',
  sklad: 'bg-[#DDF3FE]',
  budivn: 'bg-[#FFF0C2]',
  pryb: 'bg-[#FCE4EC]',
  vodiy: 'bg-[#E3E7FD]',
  kuhnia: 'bg-[#FFE7D6]',
  it: 'bg-[#E3E7FD]',
  office: 'bg-[#DDF3FE]',
  med: 'bg-[#FCE4EC]',
  education: 'bg-[#FFF0C2]',
};
const ALIASES = {
  vyroba: 'zavod',
  logistika: 'sklad',
  kuchnya: 'kuhnia',
  restoran: 'kuhnia',
  driver: 'vodiy',
  ridic: 'vodiy',
  ofis: 'office',
  medytsyna: 'med',
};

export function industryLook(industry) {
  const id = String(industry || '').toLowerCase().trim();
  const key = ALIASES[id] || id;
  return LOOK[key] ? { icon: key, tone: LOOK[key] } : { icon: 'work', tone: 'bg-[#DDF7EC]' };
}
