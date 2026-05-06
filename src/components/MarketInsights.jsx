// src/components/MarketInsights.jsx
import { useState, useEffect, useCallback } from 'react';
import {
  TrendingUp,
  MapPin,
  Briefcase,
  DollarSign,
  Clock,
  Activity,
  Award,
  ChevronRight,
  Sparkles,
  Eye,
  Zap,
  FileText,
  Home,
  Building2,
  Search,
  Filter,
  Users,
  CheckCircle2,
  ArrowRight,
  BarChart3,
} from 'lucide-react';
import { supabase } from '../lib/supabase';

// =========================
// НОРМАЛІЗАЦІЯ МІСТ
// =========================

const removeDiacritics = (value = '') =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const toTitleCase = (value = '') =>
  value
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

const transliterateUkrainianCity = (value = '') => {
  return value
    .toLowerCase()
    .replace(/є/g, 'e')
    .replace(/ї/g, 'i')
    .replace(/і/g, 'i')
    .replace(/ґ/g, 'g')
    .replace(/ю/g, 'yu')
    .replace(/я/g, 'ya')
    .replace(/ж/g, 'zh')
    .replace(/ч/g, 'ch')
    .replace(/ш/g, 'sh')
    .replace(/щ/g, 'shch')
    .replace(/ц/g, 'ts')
    .replace(/й/g, 'y')
    .replace(/х/g, 'kh')
    .replace(/а/g, 'a')
    .replace(/б/g, 'b')
    .replace(/в/g, 'v')
    .replace(/г/g, 'h')
    .replace(/д/g, 'd')
    .replace(/е/g, 'e')
    .replace(/з/g, 'z')
    .replace(/и/g, 'y')
    .replace(/к/g, 'k')
    .replace(/л/g, 'l')
    .replace(/м/g, 'm')
    .replace(/н/g, 'n')
    .replace(/о/g, 'o')
    .replace(/п/g, 'p')
    .replace(/р/g, 'r')
    .replace(/с/g, 's')
    .replace(/т/g, 't')
    .replace(/у/g, 'u')
    .replace(/ф/g, 'f')
    .replace(/ь/g, '')
    .replace(/'/g, '')
    .replace(/ъ/g, '');
};

const cleanCityString = (value) => {
  if (!value || typeof value !== 'string') return '';

  let result = value.toLowerCase();

  result = transliterateUkrainianCity(result);
  result = removeDiacritics(result);

  result = result
    .replace(/[.,/\\;:_|]+/g, ' ')
    .replace(/[()[\]{}]+/g, ' ')
    .replace(/[-–—]+/g, ' ')
    .replace(/\bčr\b/g, 'cesko')
    .replace(/\bcz\b/g, 'cesko')
    .replace(/\bceska republika\b/g, 'cesko')
    .replace(/\bchehiya\b/g, 'cesko')
    .replace(/\bchexiya\b/g, 'cesko')
    .replace(/\bokres\b/g, ' ')
    .replace(/\bokoli\b/g, ' ')
    .replace(/\bokolice\b/g, ' ')
    .replace(/\bbilya\b/g, ' ')
    .replace(/\bnear\b/g, ' ')
    .replace(/\bmesto\b/g, ' mesto ')
    .replace(/\s+/g, ' ')
    .trim();

  return result;
};

const CITY_RULES = [
  {
    canonical: 'Praha',
    patterns: [
      /^praha$/,
      /^praha \d+$/,
      /^praha\d+$/,
      /^praha zapad$/,
      /^praha vychod$/,
      /^prague$/,
      /^prague \d+$/,
      /^prague\d+$/,
      /^praga$/,
      /^praga \d+$/,
      /^praga\d+$/,
      /^praha mesto$/,
      /^hlavni mesto praha$/,
      /^hlavni mesto$/,
      /^stodulky$/,
      /^zlicin$/,
      /^radotin$/,
      /^smichov$/,
      /^karlin$/,
      /^zizkov$/,
      /^vysocany$/,
      /^chodov$/,
      /^cerny most$/,
      /^letnany$/,
    ],
  },
  {
    canonical: 'Brno',
    patterns: [/^brno$/, /^brno mesto$/, /^brno venkov$/, /^brno \d+$/],
  },
  {
    canonical: 'Ostrava',
    patterns: [
      /^ostrava$/,
      /^ostrava mesto$/,
      /^ostrava jih$/,
      /^ostrava poruba$/,
      /^ostrava \d+$/,
    ],
  },
  {
    canonical: 'Plzeň',
    patterns: [/^plzen$/, /^plzen mesto$/, /^pilsen$/, /^plzen \d+$/],
  },
  {
    canonical: 'Liberec',
    patterns: [/^liberec$/, /^liberec \d+$/],
  },
  {
    canonical: 'Olomouc',
    patterns: [/^olomouc$/, /^olomouc \d+$/],
  },
  {
    canonical: 'Pardubice',
    patterns: [/^pardubice$/, /^pardubice \d+$/],
  },
  {
    canonical: 'Hradec Králové',
    patterns: [/^hradec kralove$/, /^hradec kralove \d+$/],
  },
  {
    canonical: 'Mladá Boleslav',
    patterns: [/^mlada boleslav$/, /^mlada boleslav \d+$/],
  },
  {
    canonical: 'České Budějovice',
    patterns: [/^ceske budejovice$/, /^budejovice$/],
  },
  {
    canonical: 'Karlovy Vary',
    patterns: [/^karlovy vary$/],
  },
  {
    canonical: 'Ústí nad Labem',
    patterns: [/^usti nad labem$/],
  },
  {
    canonical: 'Zlín',
    patterns: [/^zlin$/],
  },
  {
    canonical: 'Jihlava',
    patterns: [/^jihlava$/],
  },
  {
    canonical: 'Kladno',
    patterns: [/^kladno$/],
  },
  {
    canonical: 'Teplice',
    patterns: [/^teplice$/],
  },
  {
    canonical: 'Most',
    patterns: [/^most$/],
  },
  {
    canonical: 'Chomutov',
    patterns: [/^chomutov$/],
  },
  {
    canonical: 'Opava',
    patterns: [/^opava$/],
  },
  {
    canonical: 'Frýdek-Místek',
    patterns: [/^frydek mistek$/, /^frydekmistek$/],
  },
  {
    canonical: 'Havířov',
    patterns: [/^havirov$/],
  },
  {
    canonical: 'Karviná',
    patterns: [/^karvina$/],
  },
  {
    canonical: 'Znojmo',
    patterns: [/^znojmo$/],
  },
  {
    canonical: 'Cheb',
    patterns: [/^cheb$/],
  },
  {
    canonical: 'Tábor',
    patterns: [/^tabor$/],
  },
  {
    canonical: 'Kolín',
    patterns: [/^kolin$/],
  },
  {
    canonical: 'Jablonec nad Nisou',
    patterns: [/^jablonec nad nisou$/],
  },
  {
    canonical: 'Česká Kamenice',
    patterns: [/^ceska kamenice$/],
  },
  {
    canonical: 'Blatná',
    patterns: [/^blatna$/],
  },
  {
    canonical: 'Byšice',
    patterns: [/^bysice$/],
  },
  {
    canonical: 'Jilemnice',
    patterns: [/^jilemnice$/],
  },
  {
    canonical: 'Dašice',
    patterns: [/^dasice$/, /^dasice pardubice$/],
  },
  {
    canonical: 'Hněvotín',
    patterns: [/^hnevotin$/],
  },
  {
    canonical: 'Police nad Metují',
    patterns: [
      /^police nad metuji$/,
      /^police nad metuyi$/,
      /^m police nad metuji$/,
      /^police nad metuji nachod$/,
    ],
  },
];

const CITY_ALIASES = {
  прага: 'Praha',
  прага9: 'Praha',
  'прага 9': 'Praha',
  прага10: 'Praha',
  'прага 10': 'Praha',
  'прага 1': 'Praha',
  'прага 2': 'Praha',
  'прага 3': 'Praha',
  'прага 4': 'Praha',
  'прага 5': 'Praha',
  'прага 6': 'Praha',
  'прага 7': 'Praha',
  'прага 8': 'Praha',
  praha: 'Praha',
  'praha 1': 'Praha',
  'praha 2': 'Praha',
  'praha 3': 'Praha',
  'praha 4': 'Praha',
  'praha 5': 'Praha',
  'praha 6': 'Praha',
  'praha 7': 'Praha',
  'praha 8': 'Praha',
  'praha 9': 'Praha',
  'praha 10': 'Praha',
  'praha 11': 'Praha',
  'praha 12': 'Praha',
  'praha 13': 'Praha',
  'praha 14': 'Praha',
  'praha 15': 'Praha',
  'praha .': 'Praha',
  'praha,': 'Praha',
  prague: 'Praha',
  'prague 1': 'Praha',
  'prague 9': 'Praha',
  praga: 'Praha',
  'praga 9': 'Praha',

  brno: 'Brno',
  брно: 'Brno',
  ostrava: 'Ostrava',
  острава: 'Ostrava',
  plzen: 'Plzeň',
  'plzen mesto': 'Plzeň',
  plzeň: 'Plzeň',
  пльзень: 'Plzeň',
  плзень: 'Plzeň',
  pilsen: 'Plzeň',
  liberec: 'Liberec',
  ліберець: 'Liberec',
  olomouc: 'Olomouc',
  оломоуц: 'Olomouc',
  pardubice: 'Pardubice',
  пардубіце: 'Pardubice',
  'hradec kralove': 'Hradec Králové',
  'градец кралове': 'Hradec Králové',
  'mlada boleslav': 'Mladá Boleslav',
  'млада болеслав': 'Mladá Boleslav',
  'ceske budejovice': 'České Budějovice',
  'чеське будейовіце': 'České Budějovice',
  'karlovy vary': 'Karlovy Vary',
  'карлові вари': 'Karlovy Vary',
  'usti nad labem': 'Ústí nad Labem',
  'усті над лабем': 'Ústí nad Labem',
  zlin: 'Zlín',
  zlín: 'Zlín',
  jihlava: 'Jihlava',
  kladno: 'Kladno',
  кладно: 'Kladno',
  teplice: 'Teplice',
  most: 'Most',
  chomutov: 'Chomutov',
  opava: 'Opava',
  'frydek mistek': 'Frýdek-Místek',
  havirov: 'Havířov',
  karvina: 'Karviná',
  znojmo: 'Znojmo',
  cheb: 'Cheb',
  tabor: 'Tábor',
  kolin: 'Kolín',
};

const normalizeCity = (cityName) => {
  const raw = cleanCityString(cityName);
  if (!raw) return null;

  let city = raw
    .replace(/\b(\d{3}\s?\d{2})\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (CITY_ALIASES[city]) {
    return CITY_ALIASES[city];
  }

  city = city
    .replace(/\bcesko\b/g, ' ')
    .replace(/\bnachod\b/g, ' ')
    .replace(/\spardubice\s/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (CITY_ALIASES[city]) {
    return CITY_ALIASES[city];
  }

  for (const rule of CITY_RULES) {
    for (const pattern of rule.patterns) {
      if (pattern.test(city)) {
        return rule.canonical;
      }
    }
  }

  if (
    city.startsWith('praha ') ||
    city.startsWith('prague ') ||
    city.startsWith('praga ') ||
    /^praha\d+$/.test(city) ||
    /^prague\d+$/.test(city) ||
    /^praga\d+$/.test(city)
  ) {
    return 'Praha';
  }

  return toTitleCase(city);
};

// =========================
// ПАРСИНГ ЗАРПЛАТИ
// =========================

const parseSalary = (salaryStr) => {
  if (!salaryStr || typeof salaryStr !== 'string') {
    return { value: 0, isHourly: false };
  }

  const raw = salaryStr.trim();
  const normalized = raw
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/,/g, '.')
    .replace(/крон/g, 'kč')
    .replace(/kc/g, 'kč');

  const isHourly =
    /kč\s*\/?\s*(h|hod|hod\.|hodina|год|год\.|час)/i.test(normalized) ||
    /\/\s*(h|hod|hod\.|год|год\.|час)/i.test(normalized) ||
    /\bna hodinu\b/i.test(normalized);

  const isMonthly =
    /kč\s*\/?\s*(mesic|mes|mis|mіс|міс|month)/i.test(normalized) ||
    /\/\s*(mesic|mes|mis|mіс|міс|month)/i.test(normalized) ||
    /\bmesicne\b/i.test(normalized) ||
    /\bza mesic\b/i.test(normalized);

  const numbers = normalized.match(/\d{2,3}(?:[\s.]\d{3})+|\d+(?:\.\d+)?/g);

  if (!numbers || numbers.length === 0) {
    return { value: 0, isHourly: false };
  }

  const parsedNumbers = numbers
    .map((item) => Number(item.replace(/\s/g, '').replace(/,/g, '.')))
    .filter((num) => !Number.isNaN(num) && num > 0);

  if (parsedNumbers.length === 0) {
    return { value: 0, isHourly: false };
  }

  let value = parsedNumbers[0];

  if (parsedNumbers.length >= 2) {
    value = Math.round((parsedNumbers[0] + parsedNumbers[1]) / 2);
  }

  if (value > 2000000) {
    return { value: 0, isHourly: false };
  }

  if (isHourly) {
    if (value < 40 || value > 10000) {
      return { value: 0, isHourly: true };
    }
    return { value: Math.round(value), isHourly: true };
  }

  if (isMonthly || value >= 1000) {
    return { value: Math.round(value), isHourly: false };
  }

  if (value >= 40 && value <= 500) {
    return { value: Math.round(value), isHourly: true };
  }

  return { value: 0, isHourly: false };
};

const buildSalarySummary = (
  items,
  keyField,
  labelResolver = (value) => value,
) => {
  const map = new Map();

  items.forEach((item) => {
    const key = item[keyField];
    if (!key) return;

    const { value, isHourly } = parseSalary(item.salary);
    if (!value) return;

    const bucket = map.get(key) || {
      monthlyTotal: 0,
      monthlyCount: 0,
      hourlyTotal: 0,
      hourlyCount: 0,
    };

    if (isHourly) {
      bucket.hourlyTotal += value;
      bucket.hourlyCount += 1;
    } else {
      bucket.monthlyTotal += value;
      bucket.monthlyCount += 1;
    }

    map.set(key, bucket);
  });

  return Array.from(map.entries())
    .map(([key, bucket]) => {
      const monthlyAvg =
        bucket.monthlyCount > 0
          ? Math.round(bucket.monthlyTotal / bucket.monthlyCount)
          : 0;

      const hourlyAvg =
        bucket.hourlyCount > 0
          ? Math.round(bucket.hourlyTotal / bucket.hourlyCount)
          : 0;

      if (monthlyAvg > 0) {
        return {
          key,
          label: labelResolver(key),
          value: monthlyAvg,
          unit: 'Kč/міс',
          type: 'monthly',
        };
      }

      if (hourlyAvg > 0) {
        return {
          key,
          label: labelResolver(key),
          value: hourlyAvg,
          unit: 'Kč/год',
          type: 'hourly',
        };
      }

      return null;
    })
    .filter(Boolean)
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);
};

const formatNumber = (value) => Number(value || 0).toLocaleString('cs-CZ');

const EMPTY_STATS = {
  avgSalary: 0,
  avgSalaryHourly: 0,
  avgSalaryUnit: 'Kč/міс',
  totalJobs: 0,
  totalEmployers: 0,
  topCities: [],
  topIndustries: [],
  salaryByCity: [],
  salaryByIndustry: [],
  mostDemandedSkills: [],
  employmentTypes: {},
  contractTypes: {},
  housingStats: { provide: 0, help: 0, not: 0 },
  remotePercent: 0,
  weeklyActivity: [],
};

function MarketInsights() {
  const [loading, setLoading] = useState(true);
  const [selectedIndustry, setSelectedIndustry] = useState('all');
  const [selectedCity, setSelectedCity] = useState('all');
  const [stats, setStats] = useState(EMPTY_STATS);

  const [filtersData, setFiltersData] = useState({
    cities: [],
    industries: [],
  });

  const industryLabels = {
    sklad: 'Склад/логістика',
    zavod: 'Завод/виробництво',
    budivn: 'Будівництво',
    kuhnia: 'Кухня/ресторан',
    pryb: 'Прибирання',
    it: 'IT/Технології',
    office: 'Офіс/Адміністрування',
    med: 'Медицина',
    education: 'Освіта',
  };

  const formatNumber = (num) => {
    if (!num) return '0';
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  const fetchFiltersData = useCallback(async () => {
    try {
      const { data: jobs, error } = await supabase
        .from('jobs')
        .select('industry, city, normalized_city');

      if (error) throw error;

      const industries = new Set();
      const citiesSet = new Set();

      jobs?.forEach((job) => {
        if (job.industry) industries.add(job.industry);

        const normalizedCity = normalizeCity(job.normalized_city || job.city);
        if (normalizedCity) citiesSet.add(normalizedCity);
      });

      const sortedCities = Array.from(citiesSet).sort((a, b) => {
        if (a === 'Praha') return -1;
        if (b === 'Praha') return 1;
        return a.localeCompare(b, 'cs');
      });

      setFiltersData({
        industries: Array.from(industries).map((id) => ({
          id,
          label: industryLabels[id] || id,
        })),
        cities: sortedCities,
      });
    } catch (error) {
      console.error('Error fetching filters data:', error);
    }
  }, []);

  const fetchMarketStats = useCallback(async () => {
    setLoading(true);

    try {
      const { data: jobs, error } = await supabase.from('jobs').select('*');
      if (error) throw error;

      let jobsList = (jobs || []).map((job) => ({
        ...job,
        normalizedCity: normalizeCity(job.normalized_city || job.city),
      }));

      jobsList = jobsList.filter((job) => job.normalizedCity);

      if (selectedIndustry !== 'all') {
        jobsList = jobsList.filter((job) => job.industry === selectedIndustry);
      }

      if (selectedCity !== 'all') {
        jobsList = jobsList.filter(
          (job) => job.normalizedCity === selectedCity,
        );
      }

      if (jobsList.length === 0) {
        setStats(EMPTY_STATS);
        return;
      }

      let totalMonthly = 0;
      let monthlyCount = 0;
      let totalHourly = 0;
      let hourlyCount = 0;

      jobsList.forEach((job) => {
        const { value, isHourly } = parseSalary(job.salary);

        if (value > 0) {
          if (isHourly) {
            totalHourly += value;
            hourlyCount += 1;
          } else {
            totalMonthly += value;
            monthlyCount += 1;
          }
        }
      });

      const avgSalaryMonthly =
        monthlyCount > 0 ? Math.round(totalMonthly / monthlyCount) : 0;
      const avgSalaryHourly =
        hourlyCount > 0 ? Math.round(totalHourly / hourlyCount) : 0;

      const avgSalary = avgSalaryMonthly || avgSalaryHourly || 0;
      const avgSalaryUnit = avgSalaryMonthly > 0 ? 'Kč/міс' : 'Kč/год';

      const cityMap = new Map();
      jobsList.forEach((job) => {
        const city = job.normalizedCity;
        if (city) {
          cityMap.set(city, (cityMap.get(city) || 0) + 1);
        }
      });

      const topCities = Array.from(cityMap.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6);

      const industryMap = new Map();
      jobsList.forEach((job) => {
        if (job.industry) {
          industryMap.set(
            job.industry,
            (industryMap.get(job.industry) || 0) + 1,
          );
        }
      });

      const topIndustries = Array.from(industryMap.entries())
        .map(([id, count]) => ({
          id,
          name: industryLabels[id] || id,
          count,
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      const salaryByCity = buildSalarySummary(
        jobsList,
        'normalizedCity',
        (city) => city,
      ).map((item) => ({
        city: item.label,
        value: item.value,
        unit: item.unit,
        type: item.type,
      }));

      const salaryByIndustry = buildSalarySummary(
        jobsList,
        'industry',
        (industry) => industryLabels[industry] || industry,
      ).map((item) => ({
        industry: item.label,
        value: item.value,
        unit: item.unit,
        type: item.type,
      }));

      const employmentTypes = {};
      jobsList.forEach((job) => {
        const type = job.schedule || 'Не вказано';
        employmentTypes[type] = (employmentTypes[type] || 0) + 1;
      });

      const contractTypes = {};
      jobsList.forEach((job) => {
        let contract = job.contract_type;

        if (contract === 'hpp') contract = 'HPP (офіційна)';
        else if (contract === 'dpc') contract = 'DPČ (через агентуру)';
        else if (contract === 'dpp') contract = 'DPP (підробіток)';
        else contract = 'Не вказано';

        contractTypes[contract] = (contractTypes[contract] || 0) + 1;
      });

      const housingStats = { provide: 0, help: 0, not: 0 };
      jobsList.forEach((job) => {
        if (job.housing === 'provide') housingStats.provide += 1;
        else if (job.housing === 'help') housingStats.help += 1;
        else if (job.housing === 'not') housingStats.not += 1;
      });

      const remoteCount = jobsList.filter((job) => job.remote === true).length;
      const remotePercent =
        jobsList.length > 0 ? (remoteCount / jobsList.length) * 100 : 0;

      const skillMap = new Map();
      jobsList.forEach((job) => {
        if (job.tags && Array.isArray(job.tags)) {
          job.tags.forEach((tag) => {
            const tagLabel = typeof tag === 'object' ? tag.label : tag;

            if (
              tagLabel &&
              typeof tagLabel === 'string' &&
              tagLabel.length < 30
            ) {
              skillMap.set(tagLabel, (skillMap.get(tagLabel) || 0) + 1);
            }
          });
        }
      });

      const mostDemandedSkills = Array.from(skillMap.entries())
        .map(([skill, count]) => ({ skill, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8);

      const weeklyActivity = [];
      for (let i = 6; i >= 0; i -= 1) {
        const date = new Date();
        date.setDate(date.getDate() - i);

        const dateStr = date.toISOString().split('T')[0];
        const nextDate = new Date(date);
        nextDate.setDate(nextDate.getDate() + 1);
        const nextDateStr = nextDate.toISOString().split('T')[0];

        let dayQuery = supabase
          .from('jobs')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', dateStr)
          .lt('created_at', nextDateStr);

        if (selectedIndustry !== 'all') {
          dayQuery = dayQuery.eq('industry', selectedIndustry);
        }

        const { count } = await dayQuery;

        weeklyActivity.push({
          date: date.toLocaleDateString('uk-UA', { weekday: 'short' }),
          count: count || 0,
        });
      }

      setStats({
        avgSalary,
        avgSalaryHourly,
        avgSalaryUnit,
        totalJobs: jobsList.length,
        totalEmployers: new Set(
          jobsList.map((job) => job.user_id).filter(Boolean),
        ).size,
        topCities,
        topIndustries,
        salaryByCity,
        salaryByIndustry,
        mostDemandedSkills,
        employmentTypes,
        contractTypes,
        housingStats,
        remotePercent: Math.round(remotePercent),
        weeklyActivity,
      });
    } catch (error) {
      console.error('Error fetching market stats:', error);
      setStats(EMPTY_STATS);
    } finally {
      setLoading(false);
    }
  }, [selectedIndustry, selectedCity]);

  useEffect(() => {
    fetchFiltersData();
  }, [fetchFiltersData]);

  useEffect(() => {
    fetchMarketStats();
  }, [fetchMarketStats]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.10),transparent_30%),radial-gradient(circle_at_top_right,rgba(59,130,246,0.07),transparent_25%),linear-gradient(135deg,#f8fafc_0%,#f1f5f9_52%,#edf7f4_100%)] px-3 pb-8 pt-[88px] sm:px-5 sm:pt-[104px] lg:px-8">
        <div className="flex min-h-[62vh] flex-col items-center justify-center gap-4">
          <div className="relative">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-500" />
            <div className="absolute inset-0 rounded-full bg-emerald-400/10 blur-xl" />
          </div>
          <p className="text-sm font-black text-slate-500">
            Завантаження аналітики ринку...
          </p>
        </div>
      </div>
    );
  }

  const maxWeekly = Math.max(
    ...stats.weeklyActivity.map((item) => item.count),
    1,
  );
  const salaryMaxCity = Math.max(
    ...stats.salaryByCity.map((item) => item.value),
    1,
  );
  const salaryMaxIndustry = Math.max(
    ...stats.salaryByIndustry.map((item) => item.value),
    1,
  );
  const hasAnyData = stats.totalJobs > 0;

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.10),transparent_30%),radial-gradient(circle_at_top_right,rgba(59,130,246,0.07),transparent_25%),linear-gradient(135deg,#f8fafc_0%,#f1f5f9_52%,#edf7f4_100%)] px-3 pb-8 pt-[88px] sm:px-5 sm:pt-[104px] lg:px-8">
      <div className="mx-auto w-full max-w-[1320px]">
        <section className="relative overflow-hidden rounded-[30px] border border-white/80 bg-white/90 p-4 shadow-[0_20px_60px_rgba(15,23,42,0.07)] ring-1 ring-slate-200/60 backdrop-blur-xl sm:p-6 lg:p-7">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-300/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-28 left-8 h-64 w-64 rounded-full bg-blue-300/20 blur-3xl" />

          <div className="relative grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-center">
            <div className="min-w-0 text-center xl:text-left">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[24px] border border-emerald-100 bg-emerald-50 text-emerald-600 shadow-inner xl:mx-0">
                <BarChart3 size={32} />
              </div>

              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.12em] text-emerald-700">
                <Sparkles size={13} />
                Аналітика ринку праці Чехії
              </div>

              <h1 className="mt-3 text-[31px] font-black leading-tight tracking-[-0.06em] text-slate-950 max-[380px]:text-[26px] sm:text-5xl">
                Ринок праці в реальному часі
              </h1>

              <p className="mx-auto mt-3 max-w-2xl text-sm font-semibold leading-6 text-slate-500 sm:text-[15px] xl:mx-0">
                Актуальна статистика на основі{' '}
                <span className="font-black text-slate-800">
                  {formatNumber(stats.totalJobs)}
                </span>{' '}
                вакансій від{' '}
                <span className="font-black text-slate-800">
                  {formatNumber(stats.totalEmployers)}
                </span>{' '}
                роботодавців. Фільтруйте місто або галузь і дивіться, де більше
                можливостей.
              </p>
            </div>

            <div className="rounded-[26px] border border-slate-200 bg-white/80 p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2 text-sm font-black text-slate-950">
                <Filter size={17} className="text-emerald-600" />
                Фільтри аналітики
              </div>

              <div className="grid gap-3">
                <label className="grid gap-2">
                  <span className="text-xs font-black uppercase tracking-[0.09em] text-slate-400">
                    Галузь
                  </span>
                  <select
                    value={selectedIndustry}
                    onChange={(e) => setSelectedIndustry(e.target.value)}
                    className="min-h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-800 outline-none transition hover:border-emerald-200 focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100"
                  >
                    <option value="all">Всі галузі</option>
                    {filtersData.industries.map((ind) => (
                      <option key={ind.id} value={ind.id}>
                        {ind.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="grid gap-2">
                  <span className="text-xs font-black uppercase tracking-[0.09em] text-slate-400">
                    Місто
                  </span>
                  <select
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    className="min-h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-800 outline-none transition hover:border-emerald-200 focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100"
                  >
                    <option value="all">Всі міста</option>
                    {filtersData.cities.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <HeroMetric
            Icon={DollarSign}
            label="Середня зарплата"
            value={`${formatNumber(stats.avgSalary)} Kč`}
            sub={stats.avgSalaryUnit}
            extra={
              stats.avgSalaryUnit === 'Kč/міс' && stats.avgSalaryHourly > 0
                ? `≈ ${formatNumber(stats.avgSalaryHourly)} Kč/год`
                : ''
            }
            tone="emerald"
          />

          <HeroMetric
            Icon={Briefcase}
            label="Активних вакансій"
            value={formatNumber(stats.totalJobs)}
            sub="у вибраній вибірці"
            tone="blue"
          />

          <HeroMetric
            Icon={Users}
            label="Роботодавців"
            value={formatNumber(stats.totalEmployers)}
            sub="унікальних авторів"
            tone="violet"
          />

          <HeroMetric
            Icon={Zap}
            label="Віддалена робота"
            value={`${stats.remotePercent}%`}
            sub="вакансій пропонують віддалено"
            tone="amber"
          />
        </section>

        {!hasAnyData && (
          <section className="mt-4 rounded-[28px] border border-white/80 bg-white/90 px-5 py-14 text-center shadow-[0_20px_60px_rgba(15,23,42,0.07)] ring-1 ring-slate-200/60">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[28px] border border-slate-200 bg-slate-50 text-slate-300">
              <Search size={38} />
            </div>
            <h2 className="mt-5 text-xl font-black tracking-[-0.04em] text-slate-950">
              Немає даних для цих фільтрів
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm font-semibold leading-6 text-slate-500">
              Спробуйте обрати інше місто або галузь, щоб побачити аналітику.
            </p>
          </section>
        )}

        <div className="mt-4 grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
          <section className="rounded-[28px] border border-white/80 bg-white/90 p-4 shadow-[0_20px_60px_rgba(15,23,42,0.07)] ring-1 ring-slate-200/60 backdrop-blur-xl sm:p-5">
            <PanelHeader
              Icon={Activity}
              title="Активність за 7 днів"
              subtitle="Скільки вакансій додавалось по днях"
            />

            <div className="mt-6 flex h-56 items-end gap-2 overflow-x-auto pb-2 sm:gap-4">
              {stats.weeklyActivity.map((day, index) => {
                const height = Math.max(10, (day.count / maxWeekly) * 100);

                return (
                  <div
                    key={`${day.date}-${index}`}
                    className="flex min-w-[44px] flex-1 flex-col items-center gap-2"
                  >
                    <div className="relative flex h-40 w-full items-end justify-center rounded-2xl bg-slate-50 p-1 ring-1 ring-slate-100">
                      <div
                        className="w-full max-w-[52px] rounded-xl bg-gradient-to-t from-emerald-600 to-teal-400 shadow-[0_10px_24px_rgba(16,185,129,0.16)] transition-all duration-500 hover:scale-[1.03]"
                        style={{ height: `${height}%` }}
                        title={`${day.count} вакансій`}
                      />
                    </div>

                    <div className="text-center">
                      <div className="text-[11px] font-black text-slate-700">
                        {day.count}
                      </div>
                      <div className="text-[10px] font-bold text-slate-400">
                        {day.date}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-[28px] border border-white/80 bg-white/90 p-4 shadow-[0_20px_60px_rgba(15,23,42,0.07)] ring-1 ring-slate-200/60 backdrop-blur-xl sm:p-5">
            <PanelHeader
              Icon={TrendingUp}
              title="Швидкий висновок"
              subtitle="Що видно з поточної вибірки"
            />

            <div className="mt-5 grid gap-3">
              <InsightRow
                Icon={MapPin}
                label="Найбільше вакансій"
                value={stats.topCities[0]?.name || '—'}
                hint={
                  stats.topCities[0]
                    ? `${formatNumber(stats.topCities[0].count)} вакансій`
                    : 'немає даних'
                }
              />
              <InsightRow
                Icon={Building2}
                label="Найпопулярніша галузь"
                value={stats.topIndustries[0]?.name || '—'}
                hint={
                  stats.topIndustries[0]
                    ? `${formatNumber(stats.topIndustries[0].count)} вакансій`
                    : 'немає даних'
                }
              />
              <InsightRow
                Icon={Home}
                label="Житло надається"
                value={`${percent(stats.housingStats.provide, stats.totalJobs)}%`}
                hint="частка вакансій з житлом"
              />
              <InsightRow
                Icon={Clock}
                label="Графік №1"
                value={topEntry(stats.employmentTypes)?.[0] || '—'}
                hint={
                  topEntry(stats.employmentTypes)
                    ? `${topEntry(stats.employmentTypes)[1]} вакансій`
                    : 'немає даних'
                }
              />
            </div>
          </section>
        </div>

        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <RankingPanel
            Icon={MapPin}
            title="Топ міст за кількістю вакансій"
            items={stats.topCities}
            nameKey="name"
            countKey="count"
            emptyText="Немає даних по містах"
            tone="emerald"
          />

          <RankingPanel
            Icon={Building2}
            title="Популярні галузі"
            items={stats.topIndustries}
            nameKey="name"
            countKey="count"
            emptyText="Немає даних по галузях"
            tone="violet"
          />
        </div>

        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <SalaryPanel
            Icon={DollarSign}
            title="Зарплати по містах"
            items={stats.salaryByCity}
            labelKey="city"
            maxValue={salaryMaxCity}
            emptyText="Немає даних для відображення"
            tone="emerald"
          />

          <SalaryPanel
            Icon={Award}
            title="Найоплачуваніші галузі"
            items={stats.salaryByIndustry}
            labelKey="industry"
            maxValue={salaryMaxIndustry}
            emptyText="Немає даних для відображення"
            tone="violet"
          />
        </div>

        <div className="mt-4 grid gap-4 xl:grid-cols-3">
          <DistributionPanel
            Icon={Clock}
            title="Тип зайнятості"
            data={stats.employmentTypes}
            total={stats.totalJobs}
            tone="emerald"
          />

          <DistributionPanel
            Icon={FileText}
            title="Тип контракту"
            data={stats.contractTypes}
            total={stats.totalJobs}
            tone="violet"
          />

          <HousingPanel stats={stats} />
        </div>

        {stats.mostDemandedSkills.length > 0 && (
          <section className="mt-4 rounded-[28px] border border-white/80 bg-white/90 p-4 shadow-[0_20px_60px_rgba(15,23,42,0.07)] ring-1 ring-slate-200/60 backdrop-blur-xl sm:p-5">
            <PanelHeader
              Icon={Award}
              title="Найзатребуваніші навички"
              subtitle="Теги, які найчастіше зустрічаються у вакансіях"
            />

            <div className="mt-5 flex flex-wrap gap-2">
              {stats.mostDemandedSkills.map((skill, index) => (
                <span
                  key={skill.skill}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-4 text-xs font-black text-emerald-700 transition hover:-translate-y-0.5 hover:bg-emerald-100"
                  style={{
                    animation: `fadeInUp 320ms ease ${Math.min(index * 35, 260)}ms both`,
                  }}
                >
                  {skill.skill}
                  <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] text-emerald-800 ring-1 ring-emerald-100">
                    {skill.count}
                  </span>
                </span>
              ))}
            </div>
          </section>
        )}

        <section className="mt-5 overflow-hidden rounded-[30px] bg-gradient-to-r from-emerald-600 to-teal-600 p-4 text-white shadow-[0_22px_70px_rgba(16,185,129,0.24)] sm:p-6">
          <div className="grid gap-4 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-[24px] bg-white/15 ring-1 ring-white/20">
              <Eye size={30} />
            </div>

            <div className="min-w-0">
              <h3 className="text-2xl font-black tracking-[-0.05em]">
                Шукаєте роботу в Чехії?
              </h3>
              <p className="mt-1 text-sm font-semibold leading-6 text-white/80">
                Використовуйте фільтри Robota-CZ, щоб швидше знайти вакансію з
                потрібною зарплатою, містом і житлом.
              </p>
            </div>

            <button
              type="button"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white px-5 text-sm font-black text-emerald-700 shadow-[0_14px_30px_rgba(15,23,42,0.18)] transition hover:-translate-y-0.5 active:translate-y-0"
              onClick={() => {
                window.location.href = 'https://robota-cz.cz/';
              }}
            >
              Почати пошук
              <ArrowRight size={16} />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

function HeroMetric({ Icon, label, value, sub, extra, tone = 'emerald' }) {
  const tones = {
    emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    blue: 'bg-blue-50 text-blue-600 ring-blue-100',
    violet: 'bg-violet-50 text-violet-600 ring-violet-100',
    amber: 'bg-amber-50 text-amber-600 ring-amber-100',
  };

  return (
    <article className="group rounded-[28px] border border-white/80 bg-white/90 p-4 shadow-[0_20px_60px_rgba(15,23,42,0.07)] ring-1 ring-slate-200/60 backdrop-blur-xl transition hover:-translate-y-1 hover:shadow-[0_24px_70px_rgba(15,23,42,0.10)]">
      <div className="flex items-start gap-4">
        <div
          className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-[22px] ring-1 ${tones[tone]}`}
        >
          <Icon size={23} />
        </div>

        <div className="min-w-0">
          <div className="text-[11px] font-black uppercase tracking-[0.1em] text-slate-400">
            {label}
          </div>
          <div className="mt-1 text-2xl font-black leading-tight tracking-[-0.055em] text-slate-950 max-[380px]:text-xl">
            {value}
          </div>
          {sub && (
            <div className="mt-1 text-xs font-bold text-slate-500">{sub}</div>
          )}
          {extra && (
            <div className="mt-0.5 text-xs font-bold text-emerald-700">
              {extra}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function PanelHeader({ Icon, title, subtitle }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
        <Icon size={19} />
      </div>

      <div className="min-w-0">
        <h2 className="text-lg font-black tracking-[-0.04em] text-slate-950">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 text-sm font-semibold text-slate-500">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

function InsightRow({ Icon, label, value, hint }) {
  return (
    <div className="flex items-center gap-3 rounded-[22px] border border-slate-200 bg-slate-50/70 p-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-600 ring-1 ring-emerald-100">
        <Icon size={17} />
      </div>
      <div className="min-w-0">
        <div className="text-xs font-black uppercase tracking-[0.09em] text-slate-400">
          {label}
        </div>
        <div className="mt-0.5 truncate text-sm font-black text-slate-900">
          {value}
        </div>
        {hint && (
          <div className="mt-0.5 text-xs font-semibold text-slate-500">
            {hint}
          </div>
        )}
      </div>
    </div>
  );
}

function RankingPanel({
  Icon,
  title,
  items,
  nameKey,
  countKey,
  emptyText,
  tone = 'emerald',
}) {
  const max = Math.max(...items.map((item) => item[countKey]), 1);

  return (
    <section className="rounded-[28px] border border-white/80 bg-white/90 p-4 shadow-[0_20px_60px_rgba(15,23,42,0.07)] ring-1 ring-slate-200/60 backdrop-blur-xl sm:p-5">
      <PanelHeader Icon={Icon} title={title} />

      <div className="mt-5 grid gap-3">
        {items.length === 0 ? (
          <EmptyInline text={emptyText} />
        ) : (
          items.map((item, index) => (
            <div
              key={item[nameKey]}
              className="rounded-[22px] border border-slate-200 bg-slate-50/70 p-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-black text-white ${
                      tone === 'violet' ? 'bg-violet-600' : 'bg-emerald-600'
                    }`}
                  >
                    {index + 1}
                  </span>
                  <span className="truncate text-sm font-black text-slate-800">
                    {item[nameKey]}
                  </span>
                </div>
                <span className="shrink-0 text-xs font-black text-slate-500">
                  {formatNumber(item[countKey])}
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full ${
                    tone === 'violet'
                      ? 'bg-gradient-to-r from-violet-600 to-fuchsia-400'
                      : 'bg-gradient-to-r from-emerald-600 to-teal-400'
                  }`}
                  style={{ width: `${(item[countKey] / max) * 100}%` }}
                />
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

function SalaryPanel({
  Icon,
  title,
  items,
  labelKey,
  maxValue,
  emptyText,
  tone = 'emerald',
}) {
  return (
    <section className="rounded-[28px] border border-white/80 bg-white/90 p-4 shadow-[0_20px_60px_rgba(15,23,42,0.07)] ring-1 ring-slate-200/60 backdrop-blur-xl sm:p-5">
      <PanelHeader Icon={Icon} title={title} />

      <div className="mt-5 grid gap-3">
        {items.length === 0 ? (
          <EmptyInline text={emptyText} />
        ) : (
          items.map((item) => (
            <div
              key={item[labelKey]}
              className="rounded-[22px] border border-slate-200 bg-slate-50/70 p-3"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-sm font-black text-slate-800">
                  {item[labelKey]}
                </span>
                <span className="text-sm font-black text-emerald-700">
                  {formatNumber(item.value)} {item.unit}
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full ${
                    tone === 'violet'
                      ? 'bg-gradient-to-r from-violet-600 to-fuchsia-400'
                      : 'bg-gradient-to-r from-emerald-600 to-teal-400'
                  }`}
                  style={{ width: `${(item.value / maxValue) * 100}%` }}
                />
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

function DistributionPanel({ Icon, title, data, total, tone = 'emerald' }) {
  const entries = Object.entries(data || {});

  return (
    <section className="rounded-[28px] border border-white/80 bg-white/90 p-4 shadow-[0_20px_60px_rgba(15,23,42,0.07)] ring-1 ring-slate-200/60 backdrop-blur-xl sm:p-5">
      <PanelHeader Icon={Icon} title={title} />

      <div className="mt-5 grid gap-3">
        {entries.length === 0 ? (
          <EmptyInline text="Немає даних" />
        ) : (
          entries.map(([label, count]) => {
            const value = percent(count, total);

            return (
              <div
                key={label}
                className="rounded-[22px] border border-slate-200 bg-slate-50/70 p-3"
              >
                <div className="flex justify-between gap-3">
                  <span className="truncate text-sm font-black text-slate-800">
                    {label}
                  </span>
                  <span className="text-xs font-black text-slate-500">
                    {value}%
                  </span>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full ${
                      tone === 'violet'
                        ? 'bg-gradient-to-r from-violet-600 to-fuchsia-400'
                        : 'bg-gradient-to-r from-emerald-600 to-teal-400'
                    }`}
                    style={{ width: `${value}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

function HousingPanel({ stats }) {
  const rows = [
    {
      label: 'Надається',
      count: stats.housingStats.provide,
      tone: 'bg-emerald-500',
    },
    {
      label: 'Допомога з пошуком',
      count: stats.housingStats.help,
      tone: 'bg-amber-500',
    },
    {
      label: 'Не надається',
      count: stats.housingStats.not,
      tone: 'bg-slate-400',
    },
  ];

  return (
    <section className="rounded-[28px] border border-white/80 bg-white/90 p-4 shadow-[0_20px_60px_rgba(15,23,42,0.07)] ring-1 ring-slate-200/60 backdrop-blur-xl sm:p-5">
      <PanelHeader Icon={Home} title="Житло від роботодавця" />

      <div className="mt-5 grid gap-3">
        {rows.map((row) => {
          const value = percent(row.count, stats.totalJobs);

          return (
            <div
              key={row.label}
              className="rounded-[22px] border border-slate-200 bg-slate-50/70 p-3"
            >
              <div className="flex justify-between gap-3">
                <span className="truncate text-sm font-black text-slate-800">
                  {row.label}
                </span>
                <span className="text-xs font-black text-slate-500">
                  {value}%
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full ${row.tone}`}
                  style={{ width: `${value}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function EmptyInline({ text }) {
  return (
    <div className="rounded-[22px] border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center">
      <Search className="mx-auto text-slate-300" size={30} />
      <p className="mt-2 text-sm font-bold text-slate-400">{text}</p>
    </div>
  );
}

function percent(value, total) {
  if (!total) return 0;
  return Math.round((Number(value || 0) / Number(total || 1)) * 100);
}

function topEntry(object = {}) {
  const entries = Object.entries(object);
  if (entries.length === 0) return null;

  return entries.sort((a, b) => Number(b[1] || 0) - Number(a[1] || 0))[0];
}

export default MarketInsights;
