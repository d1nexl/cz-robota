// src/components/ResumeList.jsx
import { useState, useMemo, useEffect } from "react";
import {
  LayoutList,
  LayoutGrid,
  TrendingUp,
  DollarSign,
  Search,
  Plus,
} from "lucide-react";
import ResumeCard from "./ResumeCard";
import { useResumes } from "../components/contexts/ResumesContext";
import "./ResumeList.css";

function ResumeList({ filters, searchQuery = "" }) {
  const { resumes } = useResumes();
  const [sort, setSort] = useState("newest");

  const [viewMode, setViewMode] = useState(() => {
    const saved = localStorage.getItem("resumesViewMode");
    return saved === "grid" ? "grid" : "list";
  });

  useEffect(() => {
    localStorage.setItem("resumesViewMode", viewMode);
  }, [viewMode]);

  const isSearchMatch = (resume, searchQuery) => {
    if (!searchQuery || searchQuery.trim() === "") return true;

    const query = searchQuery.toLowerCase().trim();
    return (
      resume.title.toLowerCase().includes(query) ||
      resume.name.toLowerCase().includes(query) ||
      resume.city.toLowerCase().includes(query) ||
      (resume.skills &&
        resume.skills.some((skill) => skill.toLowerCase().includes(query)))
    );
  };

  // Функція для перевірки міста в резюме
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

    // Всі відомі міста для перевірки "інших"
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
        // Перевіряємо, чи місто НЕ входить до відомих
        return !knownCities.some((knownCity) => resumeCity.includes(knownCity));
      }
      const cityNames = cityMap[cityId] || [];
      return cityNames.some((cityName) => resumeCity.includes(cityName));
    });
  };

  const filteredResumes = useMemo(() => {
    if (!resumes || !Array.isArray(resumes)) return [];

    let result = [...resumes];

    // Фільтр за містом
    if (filters.cities && filters.cities.length > 0) {
      result = result.filter(
        (resume) => resume?.city && isCityMatch(resume.city, filters.cities),
      );
    }

    // Фільтр за досвідом
    if (filters.experience && filters.experience.length > 0) {
      result = result.filter((resume) => {
        return filters.experience.includes(resume.experience);
      });
    }

    // Фільтр за мовою
    if (filters.languages && filters.languages.length > 0) {
      result = result.filter((resume) => {
        return filters.languages.includes(resume.language);
      });
    }

    // Фільтр за типом зайнятості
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

    // Фільтр за пошуковим запитом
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

          <div className="resume-sort-wrapper">
            <div className="resume-sort-trigger">
              <div className="resume-sort-icon">{getSortIcon()}</div>
              <span className="resume-sort-text">{getSortText()}</span>
              <svg
                className="resume-sort-arrow"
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
              className="resume-sort-select"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="newest">Новіші спочатку</option>
              <option value="salary">За зарплатою</option>
            </select>
          </div>
        </div>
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
