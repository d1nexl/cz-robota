import { filterItems } from "../utils/jobFilters";
import { useState, useMemo } from "react";
import { Users } from "lucide-react";
import ResumeCard from "./ResumeCard";
import { useResumes } from "../components/contexts/ResumesContext";
import ListHeader from "./ListHeader";
import { salaryRank } from "../utils/salary";
import { PageError } from "./page/parts";

function ResumeList({ filters, searchQuery = "", onAddPostClick }) {
  const { resumes, isLoading, error, refreshResumes } = useResumes();

  const [sort, setSort] = useState("newest");

  const isSearchMatch = (resume, searchQueryValue) => {
    if (!searchQueryValue || searchQueryValue.trim() === "") return true;

    const query = searchQueryValue.toLowerCase().trim();
    return [resume.title, resume.name, resume.city, ...(resume.skills || [])].some((value) =>
      String(value ?? "").toLowerCase().includes(query),
    );
  };

  const filteredResumes = useMemo(() => {
    return filterItems("resume", resumes, filters).filter((resume) =>
      isSearchMatch(resume, searchQuery),
    );
  }, [resumes, filters, searchQuery]);

  const getSortedResumes = () => {
    if (!filteredResumes || !Array.isArray(filteredResumes)) return [];

    const sorted = [...filteredResumes];

    if (sort === "newest") {
      const time = (item) => new Date(item?.created_at || 0).getTime() || 0;
      sorted.sort((a, b) => time(b) - time(a));
    } else if (sort === "salary") {
      sorted.sort((a, b) => salaryRank(b?.salary) - salaryRank(a?.salary));
    }

    return sorted;
  };

  const displayedResumes = getSortedResumes();

  const total = displayedResumes.length;
  const failed = Boolean(error) && !resumes.length;

  return (
    <div id="resumes-section" className="w-full min-w-0 pb-14">
      <ListHeader
        title={failed ? "Резюме" : isLoading && total === 0 ? "Завантажуємо резюме" : `${total} резюме`}
        sort={sort}
        onSortChange={setSort}
        salaryLabel="з вищою зарплатою"
        addLabel="Додати резюме"
        onAdd={onAddPostClick}
      />

      {failed ? (
        <PageError onRetry={refreshResumes} />
      ) : total === 0 && !isLoading ? (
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
    </div>
  );
}

export default ResumeList;
