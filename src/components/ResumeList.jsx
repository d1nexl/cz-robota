import { useState, useMemo } from "react";
import { Users } from "lucide-react";
import ResumeCard from "./ResumeCard";
import { useResumes } from "../components/contexts/ResumesContext";
import ListHeader from "./ListHeader";
import ScrollToTop from "./ScrollToTop";

function ResumeList({ filters, searchQuery = "", onAddPostClick }) {
  const { resumes, isLoading } = useResumes();

  const [sort, setSort] = useState("newest");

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
      const time = (item) => new Date(item?.created_at || 0).getTime() || 0;
      sorted.sort((a, b) => time(b) - time(a));
    } else if (sort === "salary") {
      sorted.sort((a, b) => {
        const getNumber = (str) => parseInt(str?.replace(/[^0-9]/g, "")) || 0;
        return getNumber(b?.salary) - getNumber(a?.salary);
      });
    }

    return sorted;
  };

  const displayedResumes = getSortedResumes();

  const total = displayedResumes.length;

  return (
    <div id="resumes-section" className="w-full min-w-0 pb-14">
      <ListHeader
        title={isLoading && total === 0 ? "Завантажуємо резюме" : `${total} резюме`}
        sort={sort}
        onSortChange={setSort}
        salaryLabel="з вищою зарплатою"
        addLabel="Додати резюме"
        onAdd={onAddPostClick}
      />

      {total === 0 && !isLoading ? (
        <div className="flex flex-col items-start gap-6 rounded-[28px] bg-white p-7 sm:flex-row sm:items-center sm:p-9">
          <span className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl bg-[#DCEEFB] text-[#0B4A6F]">
            <Users size={38} strokeWidth={1.7} />
          </span>
          <div className="min-w-0">
            <p className="text-xl font-semibold text-ink">
              За цими умовами резюме немає
            </p>
            <p className="mt-1.5 text-[17px] leading-normal text-[#48655C]">
              Змініть місто або приберіть одну з умов.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-[18px] md:grid-cols-2 xl:grid-cols-3">
          {displayedResumes.map((resume) => (
            <ResumeCard key={resume.id} resume={resume} />
          ))}
        </div>
      )}
      <ScrollToTop />
    </div>
  );
}

export default ResumeList;
