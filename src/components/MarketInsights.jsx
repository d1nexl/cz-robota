// src/components/MarketInsights.jsx
import { useState, useEffect, useCallback } from "react";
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
} from "lucide-react";
import { supabase } from "../lib/supabase";
import "./MarketInsights.css";

// =========================
// НОРМАЛІЗАЦІЯ МІСТ
// =========================

const removeDiacritics = (value = "") =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const toTitleCase = (value = "") =>
  value
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const transliterateUkrainianCity = (value = "") => {
  return value
    .toLowerCase()
    .replace(/є/g, "e")
    .replace(/ї/g, "i")
    .replace(/і/g, "i")
    .replace(/ґ/g, "g")
    .replace(/ю/g, "yu")
    .replace(/я/g, "ya")
    .replace(/ж/g, "zh")
    .replace(/ч/g, "ch")
    .replace(/ш/g, "sh")
    .replace(/щ/g, "shch")
    .replace(/ц/g, "ts")
    .replace(/й/g, "y")
    .replace(/х/g, "kh")
    .replace(/а/g, "a")
    .replace(/б/g, "b")
    .replace(/в/g, "v")
    .replace(/г/g, "h")
    .replace(/д/g, "d")
    .replace(/е/g, "e")
    .replace(/з/g, "z")
    .replace(/и/g, "y")
    .replace(/к/g, "k")
    .replace(/л/g, "l")
    .replace(/м/g, "m")
    .replace(/н/g, "n")
    .replace(/о/g, "o")
    .replace(/п/g, "p")
    .replace(/р/g, "r")
    .replace(/с/g, "s")
    .replace(/т/g, "t")
    .replace(/у/g, "u")
    .replace(/ф/g, "f")
    .replace(/ь/g, "")
    .replace(/'/g, "")
    .replace(/ъ/g, "");
};

const cleanCityString = (value) => {
  if (!value || typeof value !== "string") return "";

  let result = value.toLowerCase();

  result = transliterateUkrainianCity(result);
  result = removeDiacritics(result);

  result = result
    .replace(/[.,/\\;:_|]+/g, " ")
    .replace(/[()[\]{}]+/g, " ")
    .replace(/[-–—]+/g, " ")
    .replace(/\bčr\b/g, "cesko")
    .replace(/\bcz\b/g, "cesko")
    .replace(/\bceska republika\b/g, "cesko")
    .replace(/\bchehiya\b/g, "cesko")
    .replace(/\bchexiya\b/g, "cesko")
    .replace(/\bokres\b/g, " ")
    .replace(/\bokoli\b/g, " ")
    .replace(/\bokolice\b/g, " ")
    .replace(/\bbilya\b/g, " ")
    .replace(/\bnear\b/g, " ")
    .replace(/\bmesto\b/g, " mesto ")
    .replace(/\s+/g, " ")
    .trim();

  return result;
};

const CITY_RULES = [
  {
    canonical: "Praha",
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
    canonical: "Brno",
    patterns: [/^brno$/, /^brno mesto$/, /^brno venkov$/, /^brno \d+$/],
  },
  {
    canonical: "Ostrava",
    patterns: [
      /^ostrava$/,
      /^ostrava mesto$/,
      /^ostrava jih$/,
      /^ostrava poruba$/,
      /^ostrava \d+$/,
    ],
  },
  {
    canonical: "Plzeň",
    patterns: [/^plzen$/, /^plzen mesto$/, /^pilsen$/, /^plzen \d+$/],
  },
  {
    canonical: "Liberec",
    patterns: [/^liberec$/, /^liberec \d+$/],
  },
  {
    canonical: "Olomouc",
    patterns: [/^olomouc$/, /^olomouc \d+$/],
  },
  {
    canonical: "Pardubice",
    patterns: [/^pardubice$/, /^pardubice \d+$/],
  },
  {
    canonical: "Hradec Králové",
    patterns: [/^hradec kralove$/, /^hradec kralove \d+$/],
  },
  {
    canonical: "Mladá Boleslav",
    patterns: [/^mlada boleslav$/, /^mlada boleslav \d+$/],
  },
  {
    canonical: "České Budějovice",
    patterns: [/^ceske budejovice$/, /^budejovice$/],
  },
  {
    canonical: "Karlovy Vary",
    patterns: [/^karlovy vary$/],
  },
  {
    canonical: "Ústí nad Labem",
    patterns: [/^usti nad labem$/],
  },
  {
    canonical: "Zlín",
    patterns: [/^zlin$/],
  },
  {
    canonical: "Jihlava",
    patterns: [/^jihlava$/],
  },
  {
    canonical: "Kladno",
    patterns: [/^kladno$/],
  },
  {
    canonical: "Teplice",
    patterns: [/^teplice$/],
  },
  {
    canonical: "Most",
    patterns: [/^most$/],
  },
  {
    canonical: "Chomutov",
    patterns: [/^chomutov$/],
  },
  {
    canonical: "Opava",
    patterns: [/^opava$/],
  },
  {
    canonical: "Frýdek-Místek",
    patterns: [/^frydek mistek$/, /^frydekmistek$/],
  },
  {
    canonical: "Havířov",
    patterns: [/^havirov$/],
  },
  {
    canonical: "Karviná",
    patterns: [/^karvina$/],
  },
  {
    canonical: "Znojmo",
    patterns: [/^znojmo$/],
  },
  {
    canonical: "Cheb",
    patterns: [/^cheb$/],
  },
  {
    canonical: "Tábor",
    patterns: [/^tabor$/],
  },
  {
    canonical: "Kolín",
    patterns: [/^kolin$/],
  },
  {
    canonical: "Jablonec nad Nisou",
    patterns: [/^jablonec nad nisou$/],
  },
  {
    canonical: "Česká Kamenice",
    patterns: [/^ceska kamenice$/],
  },
  {
    canonical: "Blatná",
    patterns: [/^blatna$/],
  },
  {
    canonical: "Byšice",
    patterns: [/^bysice$/],
  },
  {
    canonical: "Jilemnice",
    patterns: [/^jilemnice$/],
  },
  {
    canonical: "Dašice",
    patterns: [/^dasice$/, /^dasice pardubice$/],
  },
  {
    canonical: "Hněvotín",
    patterns: [/^hnevotin$/],
  },
  {
    canonical: "Police nad Metují",
    patterns: [
      /^police nad metuji$/,
      /^police nad metuyi$/,
      /^m police nad metuji$/,
      /^police nad metuji nachod$/,
    ],
  },
];

const CITY_ALIASES = {
  прага: "Praha",
  прага9: "Praha",
  "прага 9": "Praha",
  прага10: "Praha",
  "прага 10": "Praha",
  "прага 1": "Praha",
  "прага 2": "Praha",
  "прага 3": "Praha",
  "прага 4": "Praha",
  "прага 5": "Praha",
  "прага 6": "Praha",
  "прага 7": "Praha",
  "прага 8": "Praha",
  praha: "Praha",
  "praha 1": "Praha",
  "praha 2": "Praha",
  "praha 3": "Praha",
  "praha 4": "Praha",
  "praha 5": "Praha",
  "praha 6": "Praha",
  "praha 7": "Praha",
  "praha 8": "Praha",
  "praha 9": "Praha",
  "praha 10": "Praha",
  "praha 11": "Praha",
  "praha 12": "Praha",
  "praha 13": "Praha",
  "praha 14": "Praha",
  "praha 15": "Praha",
  "praha .": "Praha",
  "praha,": "Praha",
  prague: "Praha",
  "prague 1": "Praha",
  "prague 9": "Praha",
  praga: "Praha",
  "praga 9": "Praha",

  brno: "Brno",
  брно: "Brno",
  ostrava: "Ostrava",
  острава: "Ostrava",
  plzen: "Plzeň",
  "plzen mesto": "Plzeň",
  plzeň: "Plzeň",
  пльзень: "Plzeň",
  плзень: "Plzeň",
  pilsen: "Plzeň",
  liberec: "Liberec",
  ліберець: "Liberec",
  olomouc: "Olomouc",
  оломоуц: "Olomouc",
  pardubice: "Pardubice",
  пардубіце: "Pardubice",
  "hradec kralove": "Hradec Králové",
  "градец кралове": "Hradec Králové",
  "mlada boleslav": "Mladá Boleslav",
  "млада болеслав": "Mladá Boleslav",
  "ceske budejovice": "České Budějovice",
  "чеське будейовіце": "České Budějovice",
  "karlovy vary": "Karlovy Vary",
  "карлові вари": "Karlovy Vary",
  "usti nad labem": "Ústí nad Labem",
  "усті над лабем": "Ústí nad Labem",
  zlin: "Zlín",
  zlín: "Zlín",
  jihlava: "Jihlava",
  kladno: "Kladno",
  кладно: "Kladno",
  teplice: "Teplice",
  most: "Most",
  chomutov: "Chomutov",
  opava: "Opava",
  "frydek mistek": "Frýdek-Místek",
  havirov: "Havířov",
  karvina: "Karviná",
  znojmo: "Znojmo",
  cheb: "Cheb",
  tabor: "Tábor",
  kolin: "Kolín",
};

const normalizeCity = (cityName) => {
  const raw = cleanCityString(cityName);
  if (!raw) return null;

  let city = raw
    .replace(/\b(\d{3}\s?\d{2})\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (CITY_ALIASES[city]) {
    return CITY_ALIASES[city];
  }

  city = city
    .replace(/\bcesko\b/g, " ")
    .replace(/\bnachod\b/g, " ")
    .replace(/\spardubice\s/g, " ")
    .replace(/\s+/g, " ")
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
    city.startsWith("praha ") ||
    city.startsWith("prague ") ||
    city.startsWith("praga ") ||
    /^praha\d+$/.test(city) ||
    /^prague\d+$/.test(city) ||
    /^praga\d+$/.test(city)
  ) {
    return "Praha";
  }

  return toTitleCase(city);
};

// =========================
// ПАРСИНГ ЗАРПЛАТИ
// =========================

const parseSalary = (salaryStr) => {
  if (!salaryStr || typeof salaryStr !== "string") {
    return { value: 0, isHourly: false };
  }

  const raw = salaryStr.trim();
  const normalized = raw
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/,/g, ".")
    .replace(/крон/g, "kč")
    .replace(/kc/g, "kč");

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
    .map((item) => Number(item.replace(/\s/g, "").replace(/,/g, ".")))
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
          unit: "Kč/міс",
          type: "monthly",
        };
      }

      if (hourlyAvg > 0) {
        return {
          key,
          label: labelResolver(key),
          value: hourlyAvg,
          unit: "Kč/год",
          type: "hourly",
        };
      }

      return null;
    })
    .filter(Boolean)
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);
};

const EMPTY_STATS = {
  avgSalary: 0,
  avgSalaryHourly: 0,
  avgSalaryUnit: "Kč/міс",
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
  const [selectedIndustry, setSelectedIndustry] = useState("all");
  const [selectedCity, setSelectedCity] = useState("all");
  const [stats, setStats] = useState(EMPTY_STATS);

  const [filtersData, setFiltersData] = useState({
    cities: [],
    industries: [],
  });

  const industryLabels = {
    sklad: "Склад/логістика",
    zavod: "Завод/виробництво",
    budivn: "Будівництво",
    kuhnia: "Кухня/ресторан",
    pryb: "Прибирання",
    it: "IT/Технології",
    office: "Офіс/Адміністрування",
    med: "Медицина",
    education: "Освіта",
  };

  const formatNumber = (num) => {
    if (!num) return "0";
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  };

  const fetchFiltersData = useCallback(async () => {
    try {
      const { data: jobs, error } = await supabase
        .from("jobs")
        .select("industry, city, normalized_city");

      if (error) throw error;

      const industries = new Set();
      const citiesSet = new Set();

      jobs?.forEach((job) => {
        if (job.industry) industries.add(job.industry);

        const normalizedCity = normalizeCity(job.normalized_city || job.city);
        if (normalizedCity) citiesSet.add(normalizedCity);
      });

      const sortedCities = Array.from(citiesSet).sort((a, b) => {
        if (a === "Praha") return -1;
        if (b === "Praha") return 1;
        return a.localeCompare(b, "cs");
      });

      setFiltersData({
        industries: Array.from(industries).map((id) => ({
          id,
          label: industryLabels[id] || id,
        })),
        cities: sortedCities,
      });
    } catch (error) {
      console.error("Error fetching filters data:", error);
    }
  }, []);

  const fetchMarketStats = useCallback(async () => {
    setLoading(true);

    try {
      const { data: jobs, error } = await supabase.from("jobs").select("*");
      if (error) throw error;

      let jobsList = (jobs || []).map((job) => ({
        ...job,
        normalizedCity: normalizeCity(job.normalized_city || job.city),
      }));

      jobsList = jobsList.filter((job) => job.normalizedCity);

      if (selectedIndustry !== "all") {
        jobsList = jobsList.filter((job) => job.industry === selectedIndustry);
      }

      if (selectedCity !== "all") {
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
      const avgSalaryUnit = avgSalaryMonthly > 0 ? "Kč/міс" : "Kč/год";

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
        "normalizedCity",
        (city) => city,
      ).map((item) => ({
        city: item.label,
        value: item.value,
        unit: item.unit,
        type: item.type,
      }));

      const salaryByIndustry = buildSalarySummary(
        jobsList,
        "industry",
        (industry) => industryLabels[industry] || industry,
      ).map((item) => ({
        industry: item.label,
        value: item.value,
        unit: item.unit,
        type: item.type,
      }));

      const employmentTypes = {};
      jobsList.forEach((job) => {
        const type = job.schedule || "Не вказано";
        employmentTypes[type] = (employmentTypes[type] || 0) + 1;
      });

      const contractTypes = {};
      jobsList.forEach((job) => {
        let contract = job.contract_type;

        if (contract === "hpp") contract = "HPP (офіційна)";
        else if (contract === "dpc") contract = "DPČ (через агентуру)";
        else if (contract === "dpp") contract = "DPP (підробіток)";
        else contract = "Не вказано";

        contractTypes[contract] = (contractTypes[contract] || 0) + 1;
      });

      const housingStats = { provide: 0, help: 0, not: 0 };
      jobsList.forEach((job) => {
        if (job.housing === "provide") housingStats.provide += 1;
        else if (job.housing === "help") housingStats.help += 1;
        else if (job.housing === "not") housingStats.not += 1;
      });

      const remoteCount = jobsList.filter((job) => job.remote === true).length;
      const remotePercent =
        jobsList.length > 0 ? (remoteCount / jobsList.length) * 100 : 0;

      const skillMap = new Map();
      jobsList.forEach((job) => {
        if (job.tags && Array.isArray(job.tags)) {
          job.tags.forEach((tag) => {
            const tagLabel = typeof tag === "object" ? tag.label : tag;

            if (
              tagLabel &&
              typeof tagLabel === "string" &&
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

        const dateStr = date.toISOString().split("T")[0];
        const nextDate = new Date(date);
        nextDate.setDate(nextDate.getDate() + 1);
        const nextDateStr = nextDate.toISOString().split("T")[0];

        let dayQuery = supabase
          .from("jobs")
          .select("*", { count: "exact", head: true })
          .gte("created_at", dateStr)
          .lt("created_at", nextDateStr);

        if (selectedIndustry !== "all") {
          dayQuery = dayQuery.eq("industry", selectedIndustry);
        }

        const { count } = await dayQuery;

        weeklyActivity.push({
          date: date.toLocaleDateString("uk-UA", { weekday: "short" }),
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
      console.error("Error fetching market stats:", error);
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
      <div className="market-insights-loading">
        <div className="loading-spinner" />
        <p>Завантаження аналітики ринку...</p>
      </div>
    );
  }

  return (
    <div className="market-insights">
      <div className="insights-container">
        <div className="insights-header">
          <div className="insights-header-badge">
            <Sparkles size={16} />
            <span>Аналітика ринку праці Чехії</span>
          </div>

          <h1>Ринок праці в реальному часі</h1>

          <p>
            Актуальна статистика на основі {formatNumber(stats.totalJobs)}{" "}
            вакансій від {formatNumber(stats.totalEmployers)} роботодавців
          </p>

          <div className="insights-filters">
            <div className="filter-group">
              <label>Галузь</label>
              <select
                value={selectedIndustry}
                onChange={(e) => setSelectedIndustry(e.target.value)}
              >
                <option value="all">Всі галузі</option>
                {filtersData.industries.map((ind) => (
                  <option key={ind.id} value={ind.id}>
                    {ind.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label>Місто</label>
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
              >
                <option value="all">Всі міста</option>
                {filtersData.cities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="insights-hero-grid">
          <div className="hero-card">
            <div className="hero-card-icon green">
              <DollarSign size={24} />
            </div>
            <div className="hero-card-content">
              <span className="hero-card-label">Середня зарплата</span>
              <div className="hero-card-value">
                {formatNumber(stats.avgSalary)} <span>Kč</span>
              </div>
              <div className="hero-card-sub">{stats.avgSalaryUnit}</div>
              {stats.avgSalaryUnit === "Kč/міс" &&
                stats.avgSalaryHourly > 0 && (
                  <div className="hero-card-sub">
                    або {formatNumber(stats.avgSalaryHourly)} Kč/год
                  </div>
                )}
            </div>
          </div>

          <div className="hero-card">
            <div className="hero-card-icon blue">
              <Briefcase size={24} />
            </div>
            <div className="hero-card-content">
              <span className="hero-card-label">Активних вакансій</span>
              <div className="hero-card-value">
                {formatNumber(stats.totalJobs)}
              </div>
            </div>
          </div>

          <div className="hero-card">
            <div className="hero-card-icon purple">
              <Zap size={24} />
            </div>
            <div className="hero-card-content">
              <span className="hero-card-label">Віддалена робота</span>
              <div className="hero-card-value">{stats.remotePercent}%</div>
              <div className="hero-card-sub">вакансій пропонують віддалено</div>
            </div>
          </div>
        </div>

        <div className="insights-two-columns">
          <div className="insights-section">
            <div className="section-header">
              <div className="section-title">
                <MapPin size={20} />
                <h2>Топ міст за кількістю вакансій</h2>
              </div>
            </div>

            <div className="ranking-list">
              {stats.topCities.map((city, idx) => (
                <div key={city.name} className="ranking-item">
                  <div className="ranking-number">{idx + 1}</div>
                  <div className="ranking-name">{city.name}</div>
                  <div className="ranking-count">
                    {formatNumber(city.count)} вакансій
                  </div>
                  <div className="ranking-bar">
                    <div
                      className="ranking-bar-fill"
                      style={{
                        width: `${(city.count / (stats.topCities[0]?.count || 1)) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="insights-section">
            <div className="section-header">
              <div className="section-title">
                <Building2 size={20} />
                <h2>Популярні галузі</h2>
              </div>
            </div>

            <div className="ranking-list">
              {stats.topIndustries.map((industry, idx) => (
                <div key={industry.id} className="ranking-item">
                  <div className="ranking-number">{idx + 1}</div>
                  <div className="ranking-name">{industry.name}</div>
                  <div className="ranking-count">
                    {formatNumber(industry.count)} вакансій
                  </div>
                  <div className="ranking-bar">
                    <div
                      className="ranking-bar-fill secondary"
                      style={{
                        width: `${(industry.count / (stats.topIndustries[0]?.count || 1)) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="insights-two-columns">
          <div className="insights-section">
            <div className="section-header">
              <div className="section-title">
                <DollarSign size={20} />
                <h2>💰 Зарплати по містах</h2>
              </div>
            </div>

            <div className="salary-list">
              {stats.salaryByCity.map((item) => {
                const maxSalary = Math.max(
                  ...stats.salaryByCity.map((s) => s.value),
                  1,
                );

                return (
                  <div key={item.city} className="salary-item">
                    <div className="salary-info">
                      <span className="salary-city">{item.city}</span>
                      <span className="salary-value">
                        {formatNumber(item.value)} {item.unit}
                      </span>
                    </div>
                    <div className="salary-bar">
                      <div
                        className="salary-bar-fill"
                        style={{
                          width: `${(item.value / maxSalary) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}

              {stats.salaryByCity.length === 0 && (
                <div className="empty-message">
                  Немає даних для відображення
                </div>
              )}
            </div>
          </div>

          <div className="insights-section">
            <div className="section-header">
              <div className="section-title">
                <TrendingUp size={20} />
                <h2>🏆 Найоплачуваніші галузі</h2>
              </div>
            </div>

            <div className="salary-list">
              {stats.salaryByIndustry.map((item) => {
                const maxSalary = Math.max(
                  ...stats.salaryByIndustry.map((s) => s.value),
                  1,
                );

                return (
                  <div key={item.industry} className="salary-item">
                    <div className="salary-info">
                      <span className="salary-city">{item.industry}</span>
                      <span className="salary-value">
                        {formatNumber(item.value)} {item.unit}
                      </span>
                    </div>
                    <div className="salary-bar">
                      <div
                        className="salary-bar-fill purple"
                        style={{ width: `${(item.value / maxSalary) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              {stats.salaryByIndustry.length === 0 && (
                <div className="empty-message">
                  Немає даних для відображення
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="insights-grid-three">
          <div className="insights-section">
            <div className="section-header">
              <div className="section-title">
                <Clock size={18} />
                <h3>Тип зайнятості</h3>
              </div>
            </div>

            <div className="stats-list">
              {Object.entries(stats.employmentTypes).map(([type, count]) => (
                <div key={type} className="stats-item">
                  <span>{type}</span>
                  <div className="stats-bar">
                    <div
                      className="stats-bar-fill green"
                      style={{
                        width: `${stats.totalJobs ? (count / stats.totalJobs) * 100 : 0}%`,
                      }}
                    />
                  </div>
                  <span className="stats-percent">
                    {stats.totalJobs
                      ? Math.round((count / stats.totalJobs) * 100)
                      : 0}
                    %
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="insights-section">
            <div className="section-header">
              <div className="section-title">
                <FileText size={18} />
                <h3>Тип контракту</h3>
              </div>
            </div>

            <div className="stats-list">
              {Object.entries(stats.contractTypes).map(([type, count]) => (
                <div key={type} className="stats-item">
                  <span>{type}</span>
                  <div className="stats-bar">
                    <div
                      className="stats-bar-fill purple"
                      style={{
                        width: `${stats.totalJobs ? (count / stats.totalJobs) * 100 : 0}%`,
                      }}
                    />
                  </div>
                  <span className="stats-percent">
                    {stats.totalJobs
                      ? Math.round((count / stats.totalJobs) * 100)
                      : 0}
                    %
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="insights-section">
            <div className="section-header">
              <div className="section-title">
                <Home size={18} />
                <h3>Житло від роботодавця</h3>
              </div>
            </div>

            <div className="stats-list">
              <div className="stats-item">
                <span>Надається</span>
                <div className="stats-bar">
                  <div
                    className="stats-bar-fill success"
                    style={{
                      width: `${stats.totalJobs ? (stats.housingStats.provide / stats.totalJobs) * 100 : 0}%`,
                    }}
                  />
                </div>
                <span>
                  {stats.totalJobs
                    ? Math.round(
                        (stats.housingStats.provide / stats.totalJobs) * 100,
                      )
                    : 0}
                  %
                </span>
              </div>

              <div className="stats-item">
                <span>Допомога з пошуком</span>
                <div className="stats-bar">
                  <div
                    className="stats-bar-fill warning"
                    style={{
                      width: `${stats.totalJobs ? (stats.housingStats.help / stats.totalJobs) * 100 : 0}%`,
                    }}
                  />
                </div>
                <span>
                  {stats.totalJobs
                    ? Math.round(
                        (stats.housingStats.help / stats.totalJobs) * 100,
                      )
                    : 0}
                  %
                </span>
              </div>

              <div className="stats-item">
                <span>Не надається</span>
                <div className="stats-bar">
                  <div
                    className="stats-bar-fill gray"
                    style={{
                      width: `${stats.totalJobs ? (stats.housingStats.not / stats.totalJobs) * 100 : 0}%`,
                    }}
                  />
                </div>
                <span>
                  {stats.totalJobs
                    ? Math.round(
                        (stats.housingStats.not / stats.totalJobs) * 100,
                      )
                    : 0}
                  %
                </span>
              </div>
            </div>
          </div>
        </div>

        {stats.mostDemandedSkills.length > 0 && (
          <div className="insights-section">
            <div className="section-header">
              <div className="section-title">
                <Award size={20} />
                <h2>Найзатребуваніші навички</h2>
              </div>
            </div>

            <div className="skills-cloud">
              {stats.mostDemandedSkills.map((skill) => (
                <div key={skill.skill} className="skill-tag">
                  {skill.skill}
                  <span className="skill-count">{skill.count}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="insights-cta">
          <div className="cta-content">
            <div className="cta-icon">
              <Eye size={28} />
            </div>
            <div>
              <h3>Шукаєте роботу в Чехії?</h3>
              <p>Використовуйте наші фільтри, щоб знайти ідеальну вакансію</p>
            </div>

            <button
              className="cta-button"
              onClick={() => {
                window.location.href = "https://robota-cz.cz/";
              }}
            >
              Почати пошук
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default MarketInsights;
