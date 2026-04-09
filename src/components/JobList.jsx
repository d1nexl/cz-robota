import { useState, useMemo, useEffect } from "react";
import {
  LayoutList,
  LayoutGrid,
  TrendingUp,
  DollarSign,
  Search,
  Plus,
} from "lucide-react";
import JobCard from "./JobCard";
import { useJobs } from "../components/contexts/JobsContext";
import { useAuth } from "../components/contexts/AuthContext";
import "./JobList.css";

function JobList({ listingType, filters, searchQuery = "" }) {
  const { getUserRole } = useAuth();

  const { jobs } = useJobs();
  const [sort, setSort] = useState("newest");

  const [viewMode, setViewMode] = useState(() => {
    const saved = localStorage.getItem("jobsViewMode");
    return saved === "grid" ? "grid" : "list";
  });

  useEffect(() => {
    localStorage.setItem("jobsViewMode", viewMode);
  }, [viewMode]);

  // Функція для перевірки міста
  const normalizeCity = (value = "") =>
    value
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // прибирає діакритику
      .replace(/[-_/]/g, " ") // Praha-4 -> Praha 4
      .replace(/\s+/g, " ") // зайві пробіли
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

  // Функція для пошуку за текстом з перевіркою на undefined
  const isSearchMatch = (job, searchQuery) => {
    if (!searchQuery || searchQuery.trim() === "") return true;

    const query = searchQuery.toLowerCase().trim();

    // Перевіряємо основні поля
    const titleMatch = job.title?.toLowerCase().includes(query) || false;
    const companyMatch = job.company?.toLowerCase().includes(query) || false;
    const cityMatch = job.city?.toLowerCase().includes(query) || false;

    // Перевіряємо теги з обережністю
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

  // Фільтрація вакансій
  const filteredJobs = useMemo(() => {
    if (!jobs || !Array.isArray(jobs)) return [];

    let result = [...jobs];

    // Фільтр за містом
    if (filters.cities && filters.cities.length > 0) {
      result = result.filter(
        (job) => job?.city && isCityMatch(job.city, filters.cities),
      );
    }

    // Фільтр за галуззю
    // Фільтр за галуззю
    if (filters.industries && filters.industries.length > 0) {
      console.log("Selected industries:", filters.industries);
      console.log("Jobs before industry filter:", result.length);

      // 🔍 ЛОГ ВСІХ JOB TA ЇХ INDUSTRY
      console.log("=== ALL JOBS INDUSTRY VALUES ===");
      result.forEach((job) => {
        console.log(
          `Job ID: ${job.id}, Title: ${job.title}, Industry: "${job.industry}", Type: ${typeof job.industry}`,
        );
      });

      result = result.filter((job) => {
        // Перевіряємо пряме співпадіння з industry полем
        const hasIndustryMatch =
          job.industry &&
          filters.industries.includes(job.industry.toLowerCase());

        if (hasIndustryMatch) {
          console.log(`✅ MATCH by industry: ${job.title} -> ${job.industry}`);
          return true;
        }

        // Якщо industry не співпадає, перевіряємо через мапу ключових слів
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

        const matchByKeywords = filters.industries.some((industryId) => {
          const keywords = industryMap[industryId] || [];

          // Перевіряємо в title
          const titleMatch =
            job.title &&
            keywords.some((keyword) =>
              job.title.toLowerCase().includes(keyword),
            );

          // Перевіряємо в company
          const companyMatch =
            job.company &&
            keywords.some((keyword) =>
              job.company.toLowerCase().includes(keyword),
            );

          // Перевіряємо в tags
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

          const matched = titleMatch || companyMatch || tagsMatch;
          if (matched) {
            console.log(`✅ MATCH by keywords for ${industryId}: ${job.title}`);
          }
          return matched;
        });

        if (!hasIndustryMatch && !matchByKeywords) {
          console.log(
            `❌ NO MATCH: ${job.title} (industry: "${job.industry}")`,
          );
        }

        return hasIndustryMatch || matchByKeywords;
      });

      console.log("Jobs after industry filter:", result.length);
    }

    // Фільтр за мовою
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

    // Фільтр за типом контракту
    if (filters.contracts && filters.contracts.length > 0) {
      result = result.filter((job) => {
        if (!job.tags || !Array.isArray(job.tags)) return false;

        // Мапа для відповідності ID контракту до можливих значень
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

          // Перевіряємо в тегах
          const hasInTags = job.tags.some((tag) => {
            const tagLabel = typeof tag === "object" ? tag.label : tag;
            return (
              tagLabel &&
              possibleValues.some((val) =>
                tagLabel.toUpperCase().includes(val.toUpperCase()),
              )
            );
          });

          // Перевіряємо в полі contract_type
          const hasInField =
            job.contractType &&
            possibleValues.some((val) =>
              job.contractType.toUpperCase().includes(val.toUpperCase()),
            );

          return hasInTags || hasInField;
        });
      });
    }

    // Фільтр за типом роботодавця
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

    // Фільтр за типом зайнятості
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

    // Фільтр за досвідом роботи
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

    // Фільтр за житлом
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

    // Фільтр за віддаленою роботою
    if (filters.remote !== null && filters.remote !== undefined) {
      result = result.filter((job) => job.remote === filters.remote);
    }

    // Фільтр за пошуковим запитом
    result = result.filter((job) => isSearchMatch(job, searchQuery));

    return result;
  }, [jobs, filters, searchQuery]);

  // Сортування
  const getSortedJobs = () => {
    if (!filteredJobs || !Array.isArray(filteredJobs)) return [];

    const sorted = [...filteredJobs];

    if (sort === "newest") {
      const order = {
        Сьогодні: 1,
        "1 день тому": 2,
        "2 дні тому": 3,
        "3 дні тому": 4,
        "4 дні тому": 5,
      };
      sorted.sort((a, b) => (order[a?.date] || 99) - (order[b?.date] || 99));
    } else if (sort === "salary") {
      sorted.sort((a, b) => {
        const getNumber = (str) => parseInt(str?.replace(/[^0-9]/g, "")) || 0;
        return getNumber(b?.salary) - getNumber(a?.salary);
      });
    }

    return sorted;
  };

  const displayedJobs = getSortedJobs();

  const getSortIcon = () => {
    switch (sort) {
      case "newest":
        return <TrendingUp size={14} />;
      case "salary":
        return <DollarSign size={14} />;
      default:
        return <LayoutList size={14} />;
    }
  };

  const getSortText = () => {
    switch (sort) {
      case "newest":
        return "Новіші спочатку";
      case "salary":
        return "За зарплатою";
      default:
        return "Сортувати";
    }
  };

  const handleSortChange = (e) => {
    setSort(e.target.value);
  };

  return (
    <div className="job-list">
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

          <div className="sort-wrapper">
            <div className="sort-trigger">
              <div className="sort-icon">{getSortIcon()}</div>
              <span className="sort-text">{getSortText()}</span>
              <svg
                className="sort-arrow"
                width="12"
                height="12"
                viewBox="0 0 12 12"
                fill="none"
              >
                <path
                  d="M3 4.5L6 7.5L9 4.5"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <select
              className="sort-select"
              value={sort}
              onChange={handleSortChange}
            >
              <option value="newest">Новіші спочатку</option>
              <option value="salary">За зарплатою</option>
            </select>
          </div>
        </div>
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
        <>
          <div
            className={`jobs-list ${viewMode === "grid" ? "grid-view" : "list-view"}`}
          >
            {displayedJobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
          <button
            className="btn-add-post"
            onClick={() => document.querySelector(".post-modal-open")?.click()}
          >
            <Plus size={16} />
            Додати своє оголошення
          </button>
        </>
      )}
    </div>
  );
}

export default JobList;
