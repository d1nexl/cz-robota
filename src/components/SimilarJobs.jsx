import { Link } from "react-router-dom";
import {
  MapPin,
  Briefcase,
  Eye,
  ChevronRight,
  Sparkles,
  Clock3,
  Award,
} from "lucide-react";
import { formatRelativeDate } from "../utils/dateUtils";
import "./SimilarJobs.css";

function SimilarJobs({ jobs = [], currentJobId }) {
  const filteredJobs = jobs
    .filter((job) => job.id !== currentJobId)
    .slice(0, 4);

  const getSalaryDisplay = (salary) => {
    if (!salary) return "Зарплата не вказана";
    const value = salary.toString();
    if (value.includes("Kč")) return value;
    return `${value} Kč/год`;
  };

  if (!filteredJobs.length) return null;

  return (
    <section className="similar-jobs-section">
      <div className="similar-jobs-header">
        <div className="similar-jobs-title-wrap">
          <span className="similar-jobs-kicker">
            <Sparkles size={14} />
            Підібрано для вас
          </span>

          <h2 className="similar-jobs-title">Схожі вакансії</h2>

          <p className="similar-jobs-subtitle">
            Інші пропозиції, які можуть вам підійти
          </p>
        </div>
      </div>

      <div className="similar-jobs-grid">
        {filteredJobs.map((job) => (
          <Link key={job.id} to={`/job/${job.id}`} className="similar-job-card">
            <div className="similar-job-card-top">
              <div className="similar-job-main">
                <h3 className="similar-job-name">{job.title}</h3>

                <div className="similar-job-company-row">
                  <span className="similar-job-company">
                    {job.company || "Роботодавець"}
                  </span>

                  {job.isVip && (
                    <span className="similar-job-vip">
                      <Award size={12} />
                      VIP
                    </span>
                  )}
                </div>
              </div>

              <div className="similar-job-arrow">
                <ChevronRight size={18} />
              </div>
            </div>

            <div className="similar-job-meta">
              {job.city && (
                <span className="similar-job-pill">
                  <MapPin size={13} />
                  {job.city}
                </span>
              )}

              {job.schedule && (
                <span className="similar-job-pill">
                  <Briefcase size={13} />
                  {job.schedule}
                </span>
              )}

              <span className="similar-job-pill similar-job-pill--muted">
                <Clock3 size={13} />
                {job.created_at
                  ? formatRelativeDate(job.created_at)
                  : "Нещодавно"}
              </span>

              <span className="similar-job-pill similar-job-pill--views">
                <Eye size={13} />
                {job.views ?? 0}
              </span>
            </div>

            <div className="similar-job-footer">
              <div className="similar-job-salary">
                {getSalaryDisplay(job.salary)}
              </div>

              <div className="similar-job-link">
                Дивитись
                <ChevronRight size={15} />
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default SimilarJobs;
