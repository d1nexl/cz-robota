import { useSavedJobs } from "../components/contexts/SavedJobsContext";
import { useToast } from "./ToastContainer";
import JobCard from "./JobCard";
import "./SavedJobs.css";

function SavedJobs() {
  const { savedJobs } = useSavedJobs();
  const { showToast } = useToast();

  return (
    <div className="saved-jobs">
      <div className="saved-jobs-header">
        <h1 className="h1-title">Обрані вакансії</h1>
        <p>Тут зберігаються вакансії, які ви додали в обране</p>
      </div>

      {savedJobs.length === 0 ? (
        <div className="empty-saved">
          <svg
            width="80"
            height="80"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          >
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
          <h3>Список обраних порожній</h3>
          <p>
            Додавайте вакансії в обране, натискаючи на сердечко біля кожної
            вакансії
          </p>
        </div>
      ) : (
        <div className="saved-jobs-list">
          {savedJobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      )}
    </div>
  );
}

export default SavedJobs;
