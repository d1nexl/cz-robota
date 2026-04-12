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
import ResumeCard from "./ResumeCard";
import { useResumes } from "../components/contexts/ResumesContext";
import "./ResumeList.css";

function ResumeList({ filters, searchQuery = "", onAddPostClick }) {
  const { resumes } = useResumes();

  const [sort, setSort] = useState("newest");
  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortRef = useRef(null);

  const [viewMode, setViewMode] = useState(() => {
    const saved = localStorage.getItem("resumesViewMode");
    return saved === "grid" ? "grid" : "list";
  });

  useEffect(() => {
    localStorage.setItem("resumesViewMode", viewMode);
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

  const isSearchMatch = (resume, searchQueryValue) => {
    if (!searchQueryValue || searchQueryValue.trim() === "") return true;

    const query = searchQueryValue.toLowerCase().trim();
    return (
      resume.title.toLowerCase().includes(query) ||
      resume.name.toLowerCase().includes(query) ||
      resume.city.toLowerCase().includes(query) ||
      (resume.skills &&
        resume.skills.some((skill) => skill.toLowerCase().includes(query)))
    );
  };

  const isCityMatch = (resumeCity, selectedCities) => {
    if (!selectedCities || selectedCities.length === 0) return true;

    const cityMap = {
      praha: ["Praha", "Prague"],
      brno: ["Brno"],
      plzen: ["Plzeň", "Pilsen"],
      ostrava: ["Ostrava"],
      mlada: ["Mladá Boleslav", "Mlada Boleslav"],
      liberec: ["Liberec"],
      olomouc: ["Olomouc"],
      ceske: ["České Budějovice", "Ceske Budejovice"],
      hradec: ["Hradec Králové", "Hradec Kralove"],
      other: [],
    };

    const knownCities = [
      "Praha",
      "Prague",
      "Brno",
      "Plzeň",
      "Pilsen",
      "Ostrava",
      "Mladá Boleslav",
      "Mlada Boleslav",
      "Liberec",
      "Olomouc",
      "České Budějovice",
      "Ceske Budejovice",
      "Hradec Králové",
      "Hradec Kralove",
    ];

    return selectedCities.some((cityId) => {
      if (cityId === "other") {
        return !knownCities.some((knownCity) => resumeCity.includes(knownCity));
      }
      const cityNames = cityMap[cityId] || [];
      return cityNames.some((cityName) => resumeCity.includes(cityName));
    });
  };

  const filteredResumes = useMemo(() => {
    if (!resumes || !Array.isArray(resumes)) return [];

    let result = [...resumes];

    if (filters.cities && filters.cities.length > 0) {
      result = result.filter(
        (resume) => resume?.city && isCityMatch(resume.city, filters.cities),
      );
    }

    if (filters.experience && filters.experience.length > 0) {
      result = result.filter((resume) =>
        filters.experience.includes(resume.experience),
      );
    }

    if (filters.languages && filters.languages.length > 0) {
      result = result.filter((resume) =>
        filters.languages.includes(resume.language),
      );
    }

    if (filters.employment && filters.employment.length > 0) {
      result = result.filter((resume) => {
        return filters.employment.some((empId) => {
          if (empId === "full") return resume.schedule === "Повна зайнятість";
          if (empId === "part")
            return resume.schedule === "Часткова зайнятість";
          if (empId === "shift") return resume.schedule === "Змінний графік";
          return false;
        });
      });
    }

    result = result.filter((resume) => isSearchMatch(resume, searchQuery));

    return result;
  }, [resumes, filters, searchQuery]);

  const getSortedResumes = () => {
    if (!filteredResumes || !Array.isArray(filteredResumes)) return [];

    const sorted = [...filteredResumes];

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

  const displayedResumes = getSortedResumes();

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
    <div className="resume-list">
      <div className="resume-list-header">
        <div className="resume-list-count">
          <LayoutList size={14} />
          Знайдено <strong>{displayedResumes.length}</strong> резюме
        </div>

        <div className="resume-list-controls">
          <div className="resume-view-toggle" aria-label="Вигляд списку резюме">
            <button
              type="button"
              className={`resume-view-toggle-btn ${viewMode === "list" ? "active" : ""}`}
              onClick={() => setViewMode("list")}
              title="Список"
            >
              <LayoutList size={16} />
            </button>

            <button
              type="button"
              className={`resume-view-toggle-btn ${viewMode === "grid" ? "active" : ""}`}
              onClick={() => setViewMode("grid")}
              title="Плитка"
            >
              <LayoutGrid size={16} />
            </button>
          </div>

          <div
            className={`resume-sort-wrapper ${isSortOpen ? "open" : ""}`}
            ref={sortRef}
          >
            <button
              type="button"
              className="resume-sort-trigger"
              onClick={() => setIsSortOpen((prev) => !prev)}
              aria-expanded={isSortOpen}
              aria-haspopup="menu"
            >
              <div className="resume-sort-icon">{currentSort.icon}</div>
              <span className="resume-sort-text">{currentSort.label}</span>
              <ChevronDown size={14} className="resume-sort-arrow" />
            </button>

            {isSortOpen && (
              <div className="resume-sort-dropdown" role="menu">
                {sortOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`resume-sort-option ${sort === option.value ? "active" : ""}`}
                    onClick={() => handleSortSelect(option.value)}
                    role="menuitem"
                  >
                    <span className="resume-sort-option-icon">
                      {option.icon}
                    </span>
                    <span className="resume-sort-option-label">
                      {option.label}
                    </span>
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

      {displayedResumes.length === 0 ? (
        <div className="resume-empty-state">
          <div className="resume-empty-state-icon">
            <Search size={48} strokeWidth={1.2} />
          </div>
          <h3>Нічого не знайдено</h3>
          <p>Спробуйте змінити параметри фільтрації або пошуку</p>
        </div>
      ) : (
        <div
          className={`resumes-list ${viewMode === "grid" ? "grid-view" : "list-view"}`}
        >
          {displayedResumes.map((resume) => (
            <ResumeCard key={resume.id} resume={resume} />
          ))}
        </div>
      )}
    </div>
  );
}

export default ResumeList;
