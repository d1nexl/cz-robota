import {
  BriefcaseBusiness,
  ChefHat,
  Factory,
  GraduationCap,
  HardHat,
  Laptop,
  MonitorCheck,
  Package,
  SprayCan,
  Stethoscope,
  Truck,
} from 'lucide-react';

// Іконка та кольори галузі: однакові на головній і в картках вакансій
const LOOK = {
  zavod: { icon: Factory, tone: 'bg-[#CFF7EC] text-[#065F4F]' },
  sklad: { icon: Package, tone: 'bg-[#DDF3FE] text-[#075985]' },
  budivn: { icon: HardHat, tone: 'bg-[#FFF0C2] text-[#7A4A00]' },
  pryb: { icon: SprayCan, tone: 'bg-[#FCE4EC] text-[#9D174D]' },
  vodiy: { icon: Truck, tone: 'bg-[#E3E7FD] text-[#3730A3]' },
  kuhnia: { icon: ChefHat, tone: 'bg-[#FFE7D6] text-[#9A3412]' },
  it: { icon: Laptop, tone: 'bg-[#E3E7FD] text-[#3730A3]' },
  office: { icon: MonitorCheck, tone: 'bg-[#DDF3FE] text-[#075985]' },
  med: { icon: Stethoscope, tone: 'bg-[#FCE4EC] text-[#9D174D]' },
  education: { icon: GraduationCap, tone: 'bg-[#FFF0C2] text-[#7A4A00]' },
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
const DEFAULT_LOOK = {
  icon: BriefcaseBusiness,
  tone: 'bg-[#DDF7EC] text-[#065F4F]',
};

export function industryLook(industry) {
  const key = String(industry || '').toLowerCase().trim();
  return LOOK[ALIASES[key] || key] || DEFAULT_LOOK;
}
