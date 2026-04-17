import { useState, useMemo, useEffect, useRef } from "react";
import {
  LayoutList,
  LayoutGrid,
  TrendingUp,
  DollarSign,
  Search,
  Plus,
  ChevronDown,
} from "lucide-react";
import JobCard from "./JobCard";
import { useJobs } from "../components/contexts/JobsContext";
import { useAuth } from "../components/contexts/AuthContext";
import "./JobList.css";
import ScrollToTop from "./ScrollToTop";

const TOP_DURATION = 3 * 24 * 60 * 60 * 1000;

function JobList({ listingType, filters, searchQuery = "", onAddPostClick }) {
  const { getUserRole } = useAuth();
  const { jobs } = useJobs();

  const [sort, setSort] = useState("newest");
  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortRef = useRef(null);

  const [viewMode, setViewMode] = useState(() => {
    const saved = localStorage.getItem("jobsViewMode");
    return saved === "grid" ? "grid" : "list";
  });

  useEffect(() => {
    localStorage.setItem("jobsViewMode", viewMode);
  }, [viewMode]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (sortRef.current && !sortRef.current.contains(event.target)) {
        setIsSortOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsSortOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Функція для перевірки міста
  const normalizeCity = (value = "") =>
    value
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[-_/]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const isCityMatch = (jobCity, selectedCities) => {
    if (!selectedCities || selectedCities.length === 0) return true;
    if (!jobCity || typeof jobCity !== "string") return false;

    const normalizedJobCity = normalizeCity(jobCity);

    const cityMap = {
      praha: [
        "praha",
        "prague",
        "praha 1",
        "praha 2",
        "praha 3",
        "praha 4",
        "praha 5",
        "praha 6",
        "praha 7",
        "praha 8",
        "praha 9",
        "praha 10",
      ],
      brno: ["brno", "brno mesto"],
      plzen: ["plzen", "pilsen", "plzensky kraj"],
      ostrava: ["ostrava", "ostrava mesto"],
      mlada: ["mlada boleslav"],
      liberec: ["liberec"],
      olomouc: ["olomouc"],
      ceske: ["ceske budejovice"],
      hradec: ["hradec kralove"],
      other: [],
    };

    const knownCities = Object.entries(cityMap)
      .filter(([cityId]) => cityId !== "other")
      .flatMap(([, cityNames]) => cityNames);

    return selectedCities.some((cityId) => {
      if (cityId === "other") {
        return !knownCities.some((knownCity) =>
          normalizedJobCity.includes(knownCity),
        );
      }

      const cityNames = cityMap[cityId] || [];

      return cityNames.some((cityName) => {
        return (
          normalizedJobCity === cityName ||
          normalizedJobCity.includes(cityName) ||
          cityName.includes(normalizedJobCity)
        );
      });
    });
  };

  const isSearchMatch = (job, searchQueryValue) => {
    if (!searchQueryValue || searchQueryValue.trim() === "") return true;

    const query = searchQueryValue.toLowerCase().trim();

    const titleMatch = job.title?.toLowerCase().includes(query) || false;
    const companyMatch = job.company?.toLowerCase().includes(query) || false;
    const cityMatch = job.city?.toLowerCase().includes(query) || false;

    let tagsMatch = false;
    if (job.tags && Array.isArray(job.tags)) {
      tagsMatch = job.tags.some((tag) => {
        if (!tag) return false;
        const tagLabel = typeof tag === "object" ? tag.label : tag;
        return tagLabel?.toLowerCase().includes(query) || false;
      });
    }

    return titleMatch || companyMatch || cityMatch || tagsMatch;
  };

  const filteredJobs = useMemo(() => {
    if (!jobs || !Array.isArray(jobs)) return [];

    let result = [...jobs];

    if (filters.cities && filters.cities.length > 0) {
      result = result.filter(
        (job) => job?.city && isCityMatch(job.city, filters.cities),
      );
    }

    if (filters.industries && filters.industries.length > 0) {
      result = result.filter((job) => {
        const hasIndustryMatch =
          job.industry &&
          filters.industries.includes(job.industry.toLowerCase());

        if (hasIndustryMatch) return true;

        const industryMap = {
          sklad: ["склад", "логістика", "складський", "amazon", "dpd"],
          zavod: ["виробництво", "оператор", "škoda", "завод"],
          budivn: ["будівництво", "будівельник"],
          kuhnia: ["ресторан", "кухня", "кухар", "kozlovna"],
          pryb: ["прибирання", "прибиральниця", "hilton"],
          it: ["it", "технології", "програміст", "розробник", "developer"],
          office: ["офіс", "адміністрування", "менеджер", "секретар", "office"],
          med: ["медицина", "фармацевтика", "лікар", "медсестра"],
          education: ["освіта", "наука", "викладач", "вчитель"],
        };

        return filters.industries.some((industryId) => {
          const keywords = industryMap[industryId] || [];

          const titleMatch =
            job.title &&
            keywords.some((keyword) =>
              job.title.toLowerCase().includes(keyword),
            );

          const companyMatch =
            job.company &&
            keywords.some((keyword) =>
              job.company.toLowerCase().includes(keyword),
            );

          let tagsMatch = false;
          if (job.tags && Array.isArray(job.tags)) {
            tagsMatch = job.tags.some((tag) => {
              const tagLabel = typeof tag === "object" ? tag.label : tag;
              return (
                tagLabel &&
                keywords.some((keyword) =>
                  tagLabel.toLowerCase().includes(keyword),
                )
              );
            });
          }

          return titleMatch || companyMatch || tagsMatch;
        });
      });
    }

    if (filters.languages && filters.languages.length > 0) {
      result = result.filter((job) => {
        if (!job.tags || !Array.isArray(job.tags)) return false;

        const languageMap = {
          bez: ["Без чеської", "bez"],
          bazova: ["Базова чеська", "bazova"],
          vilna: ["Вільна чеська", "vilna"],
        };

        return filters.languages.some((langId) => {
          const possibleValues = languageMap[langId] || [langId];

          return job.tags.some((tag) => {
            const tagLabel = typeof tag === "object" ? tag.label : tag;
            return (
              tagLabel &&
              possibleValues.some((val) =>
                tagLabel.toLowerCase().includes(val.toLowerCase()),
              )
            );
          });
        });
      });
    }

    if (filters.contracts && filters.contracts.length > 0) {
      result = result.filter((job) => {
        if (!job.tags || !Array.isArray(job.tags)) return false;

        const contractMap = {
          hpp: ["HPP", "HPP (повна офіційна)", "HPP (повна, офіційна)"],
          dpc: [
            "DPČ",
            "DPČ (основна робота через агентуру)",
            "DPC",
            "DPC (основна робота через агентуру)",
          ],
          dpp: ["DPP", "DPP (підробіток)"],
        };

        return filters.contracts.some((contractId) => {
          const possibleValues = contractMap[contractId] || [
            contractId.toUpperCase(),
          ];

          const hasInTags = job.tags.some((tag) => {
            const tagLabel = typeof tag === "object" ? tag.label : tag;
            return (
              tagLabel &&
              possibleValues.some((val) =>
                tagLabel.toUpperCase().includes(val.toUpperCase()),
              )
            );
          });

          const hasInField =
            job.contractType &&
            possibleValues.some((val) =>
              job.contractType.toUpperCase().includes(val.toUpperCase()),
            );

          return hasInTags || hasInField;
        });
      });
    }

    if (filters.workType && filters.workType.length > 0) {
      result = result.filter((job) => {
        const workTypeMap = {
          direct: ["Прямий роботодавець", "direct", "Direct"],
          agency: ["Через агентство", "agency", "Agency"],
        };

        return filters.workType.some((workTypeId) => {
          const possibleValues = workTypeMap[workTypeId] || [workTypeId];

          const hasInTags =
            job.tags &&
            job.tags.some((tag) => {
              const tagLabel = typeof tag === "object" ? tag.label : tag;
              return (
                tagLabel &&
                possibleValues.some((val) =>
                  tagLabel.toLowerCase().includes(val.toLowerCase()),
                )
              );
            });

          const hasInField =
            job.workType &&
            possibleValues.some((val) =>
              job.workType.toLowerCase().includes(val.toLowerCase()),
            );

          return hasInTags || hasInField;
        });
      });
    }

    if (filters.employment && filters.employment.length > 0) {
      result = result.filter((job) => {
        return filters.employment.some((employmentId) => {
          if (employmentId === "full")
            return job.schedule === "Повна зайнятість";
          if (employmentId === "part")
            return job.schedule === "Часткова зайнятість";
          if (employmentId === "shift")
            return job.schedule === "Змінний графік";
          return false;
        });
      });
    }

    if (filters.experience && filters.experience.length > 0) {
      result = result.filter((job) => {
        return filters.experience.some((expId) => {
          if (expId === "no") return job.experience === "no";
          if (expId === "junior") return job.experience === "junior";
          if (expId === "senior") return job.experience === "senior";
          return false;
        });
      });
    }

    if (filters.housing && filters.housing.length > 0) {
      result = result.filter((job) => {
        return filters.housing.some((housingId) => {
          if (housingId === "provide") return job.housing === "provide";
          if (housingId === "help") return job.housing === "help";
          if (housingId === "not") return job.housing === "not";
          return false;
        });
      });
    }

    if (filters.insurance && filters.insurance.length > 0) {
      result = result.filter((job) => {
        return filters.insurance.some((insuranceId) => {
          if (insuranceId === "yes") return job.medical_insurance === true;
          if (insuranceId === "no") return job.medical_insurance === false;
          return false;
        });
      });
    }

    if (filters.advances && filters.advances.length > 0) {
      result = result.filter((job) => {
        return filters.advances.some((advancesId) => {
          if (advancesId === "yes") return job.advances === true;
          if (advancesId === "no") return job.advances === false;
          return false;
        });
      });
    }

    if (filters.genderAudience && filters.genderAudience.length > 0) {
      result = result.filter((job) => {
        return filters.genderAudience.includes(job.gender_audience);
      });
    }

    if (filters.couples !== null && filters.couples !== undefined) {
      result = result.filter((job) => job.couples === filters.couples);
    }

    if (filters.remote !== null && filters.remote !== undefined) {
      result = result.filter((job) => job.remote === filters.remote);
    }

    result = result.filter((job) => isSearchMatch(job, searchQuery));

    return result;
  }, [jobs, filters, searchQuery]);

  const displayedJobs = useMemo(() => {
    if (!filteredJobs || !Array.isArray(filteredJobs)) return [];

    const sorted = [...filteredJobs];

    sorted.sort((a, b) => {
      const now = Date.now();

      const aTopValid =
        a?.top_at && now - new Date(a.top_at).getTime() < TOP_DURATION;

      const bTopValid =
        b?.top_at && now - new Date(b.top_at).getTime() < TOP_DURATION;

      const aTop = aTopValid ? 1 : 0;
      const bTop = bTopValid ? 1 : 0;

      // 🔝 TOP вище
      if (aTop !== bTop) {
        return bTop - aTop;
      }

      // 🔝 серед TOP — новіші вище
      if (aTop === 1 && bTop === 1) {
        const aTopAt = a?.top_at ? new Date(a.top_at).getTime() : 0;
        const bTopAt = b?.top_at ? new Date(b.top_at).getTime() : 0;

        if (aTopAt !== bTopAt) {
          return bTopAt - aTopAt;
        }
      }

      // 💰 сортування по зарплаті
      if (sort === "salary") {
        const getNumber = (str) => parseInt(str?.replace(/[^0-9]/g, "")) || 0;
        return getNumber(b?.salary) - getNumber(a?.salary);
      }

      // 🆕 стандарт — новіші
      const aCreated = a?.created_at ? new Date(a.created_at).getTime() : 0;
      const bCreated = b?.created_at ? new Date(b.created_at).getTime() : 0;

      return bCreated - aCreated;
    });

    return sorted;
  }, [filteredJobs, sort]);

  const sortOptions = [
    {
      value: "newest",
      label: "Новіші спочатку",
      icon: <TrendingUp size={14} />,
    },
    {
      value: "salary",
      label: "За зарплатою",
      icon: <DollarSign size={14} />,
    },
  ];

  const currentSort =
    sortOptions.find((option) => option.value === sort) || sortOptions[0];

  const handleSortSelect = (value) => {
    setSort(value);
    setIsSortOpen(false);
  };

  return (
    <div className="job-list">
      <div className="telegram-bot-block">
        <div className="tg-block-content">
          <div className="tg-block-text">
            <strong>🚀 Не пропускай нові вакансії</strong>
            <p>
              Отримуй вакансії прямо в Telegram по своїх фільтрах (місто,
              зарплата, житло, для пар і т.д.)
            </p>
          </div>

          <a
            href="https://t.me/robotacz1_bot"
            target="_blank"
            rel="noopener noreferrer"
            className="tg-block-btn"
          >
            <span className="tg-btn-icon">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M9.04 15.46l-.38 5.35c.54 0 .77-.23 1.05-.5l2.52-2.4 5.23 3.82c.96.53 1.64.25 1.9-.89l3.44-16.13c.32-1.5-.54-2.08-1.48-1.73L1.4 9.6c-1.46.57-1.44 1.39-.25 1.76l4.93 1.54L17.3 6.1c.53-.33 1.01-.15.61.18" />
              </svg>
            </span>

            <span>Увімкнути вакансії в Telegram</span>
          </a>
        </div>
      </div>
      <div className="job-list-header">
        <div className="job-list-count">
          <LayoutList size={14} />
          Знайдено <strong>{displayedJobs.length}</strong> вакансій
        </div>

        <div className="job-list-controls">
          <div className="view-toggle" aria-label="Вигляд списку вакансій">
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === "list" ? "active" : ""}`}
              onClick={() => setViewMode("list")}
              title="Список"
            >
              <LayoutList size={16} />
            </button>

            <button
              type="button"
              className={`view-toggle-btn ${viewMode === "grid" ? "active" : ""}`}
              onClick={() => setViewMode("grid")}
              title="Плитка"
            >
              <LayoutGrid size={16} />
            </button>
          </div>

          <div
            className={`sort-wrapper ${isSortOpen ? "open" : ""}`}
            ref={sortRef}
          >
            <button
              type="button"
              className="sort-trigger"
              onClick={() => setIsSortOpen((prev) => !prev)}
              aria-expanded={isSortOpen}
              aria-haspopup="menu"
            >
              <div className="sort-icon">{currentSort.icon}</div>
              <span className="sort-text">{currentSort.label}</span>
              <ChevronDown size={14} className="sort-arrow" />
            </button>

            {isSortOpen && (
              <div className="sort-dropdown" role="menu">
                {sortOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`sort-option ${sort === option.value ? "active" : ""}`}
                    onClick={() => handleSortSelect(option.value)}
                    role="menuitem"
                  >
                    <span className="sort-option-icon">{option.icon}</span>
                    <span className="sort-option-label">{option.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="list-add-cta">
        <button className="list-add-btn" onClick={onAddPostClick}>
          <span className="list-add-btn-icon">
            <Plus size={16} />
          </span>
          <span className="list-add-btn-text">Додати оголошення</span>
        </button>
      </div>

      {displayedJobs.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <Search size={48} strokeWidth={1.2} />
          </div>
          <h3>Нічого не знайдено</h3>
          <p>Спробуйте змінити параметри фільтрації або пошуку</p>
        </div>
      ) : (
        <div
          className={`jobs-list ${viewMode === "grid" ? "grid-view" : "list-view"}`}
        >
          {displayedJobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      )}
      <ScrollToTop />
    </div>
  );
}

export default JobList;
