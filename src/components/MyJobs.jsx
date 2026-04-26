import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Briefcase,
  Trash2,
  ArrowLeft,
  Eye,
  ChevronUp,
  Calendar,
  MapPin,
  BadgeDollarSign,
  Sparkles,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../components/contexts/AuthContext";
import { useToast } from "../components/ToastContainer";
import { useJobs } from "../components/contexts/JobsContext"; // ← ДОДАТИ
import "./MyJobs.css";
import ScrollToTop from "./ScrollToTop";

const TOP_DURATION = 3 * 24 * 60 * 60 * 1000;

const isTopActive = (job) =>
  job?.is_top === true &&
  job?.top_at &&
  Date.now() - new Date(job.top_at).getTime() < TOP_DURATION;

function MyJobs() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { fetchJobs: refreshJobs } = useJobs();
  const navigate = useNavigate();

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  const fetchMyJobs = async () => {
    if (!user?.id) {
      setJobs([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const { data, error } = await supabase
      .from("jobs")
      .select("*")
      .eq("user_id", user.id)
      .order("is_top", { ascending: false })
      .order("top_at", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      showToast("Не вдалося завантажити ваші вакансії", "error", 3000);
      setJobs([]);
    } else {
      setJobs(data || []);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchMyJobs();
  }, [user?.id]);

  const handleDelete = async (jobId) => {
    const confirmed = window.confirm("Точно видалити цю вакансію?");
    if (!confirmed) return;

    setProcessingId(jobId);

    const { error } = await supabase.from("jobs").delete().eq("id", jobId);

    if (error) {
      console.error(error);
      showToast("Помилка при видаленні вакансії", "error", 3000);
    } else {
      setJobs((prev) => prev.filter((job) => job.id !== jobId));
      showToast("Вакансію видалено", "success", 2500);
    }

    setProcessingId(null);
  };

  const handlePromote = async (jobId, currentTop) => {
    setProcessingId(jobId);

    const payload = currentTop
      ? { is_top: false, top_at: null }
      : { is_top: true, top_at: new Date().toISOString() };

    const { error } = await supabase
      .from("jobs")
      .update(payload)
      .eq("id", jobId);

    if (error) {
      console.error(error);
      showToast("Не вдалося оновити статус вакансії", "error", 3000);
    } else {
      setJobs((prev) =>
        prev
          .map((job) =>
            job.id === jobId
              ? { ...job, is_top: payload.is_top, top_at: payload.top_at }
              : job,
          )
          .sort((a, b) => {
            const aTop = a.is_top ? 1 : 0;
            const bTop = b.is_top ? 1 : 0;

            if (aTop !== bTop) return bTop - aTop;

            if (aTop === 1 && bTop === 1) {
              const aTopAt = a.top_at ? new Date(a.top_at).getTime() : 0;
              const bTopAt = b.top_at ? new Date(b.top_at).getTime() : 0;
              if (aTopAt !== bTopAt) return bTopAt - aTopAt;
            }

            return new Date(b.created_at) - new Date(a.created_at);
          }),
      );

      window.dispatchEvent(new CustomEvent("refresh-jobs"));

      if (!currentTop) {
        showToast(
          "🚀 Вакансія в ТОП на 3 дні. Більше переглядів гарантовано",
          "success",
          4500,
        );
      } else {
        showToast("Вакансію прибрано з топу", "success", 2500);
      }
    }

    setProcessingId(null);
  };

  const topCount = useMemo(
    () => jobs.filter((job) => isTopActive(job)).length,
    [jobs],
  );

  const totalViews = useMemo(
    () => jobs.reduce((sum, job) => sum + (job.views || 0), 0),
    [jobs],
  );

  const formatDate = (dateString) => {
    if (!dateString) return "Без дати";

    const date = new Date(dateString);
    const now = new Date();

    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const itemDate = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
    );

    const diffDays = Math.floor((today - itemDate) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Сьогодні";
    if (diffDays === 1) return "Вчора";

    return date.toLocaleDateString("uk-UA", {
      day: "numeric",
      month: "long",
    });
  };

  if (!user) {
    return (
      <div className="my-jobs-page">
        <div className="my-jobs-container">
          <div className="my-jobs-empty">
            <Briefcase size={42} />
            <h2>Спочатку увійдіть в акаунт</h2>
            <p>Щоб переглядати свої вакансії</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="my-jobs-page">
      <div className="my-jobs-container">
        <button className="my-jobs-back" onClick={() => navigate("/")}>
          <ArrowLeft size={16} />
          Назад
        </button>

        <div className="my-jobs-header">
          <div>
            <h1>Мої вакансії</h1>
            <p>
              Тут ви можете керувати своїми вакансіями: піднімати їх в топ,
              переглядати статистику та видаляти непотрібні.
            </p>
          </div>

          <div className="my-jobs-summary">
            <div className="my-summary-pill">
              <Briefcase size={15} />
              Всього: <strong>{jobs.length}</strong>
            </div>
            <div className="my-summary-pill">
              <Sparkles size={15} />В топі: <strong>{topCount}</strong>
            </div>
            <div className="my-summary-pill">
              <Eye size={15} />
              Переглядів: <strong>{totalViews}</strong>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="my-jobs-empty">Завантаження...</div>
        ) : jobs.length === 0 ? (
          <div className="my-jobs-empty">
            <Briefcase size={42} />
            <h2>У вас поки немає вакансій</h2>
            <p>Створіть перше оголошення</p>
          </div>
        ) : (
          <div className="my-jobs-list">
            {jobs.map((job) => {
              const topActive = isTopActive(job);

              return (
                <div
                  key={job.id}
                  className={`my-job-card ${topActive ? "my-job-card--top" : ""}`}
                >
                  <div
                    className="my-job-main"
                    onClick={() => navigate(`/job/${job.id}`)}
                  >
                    <div className="my-job-top">
                      <h3>{job.title}</h3>

                      {topActive && (
                        <span className="my-job-badge">
                          <ChevronUp size={13} />В ТОП
                        </span>
                      )}
                    </div>

                    <div className="my-job-sub">
                      <span>{job.company || "Роботодавець"}</span>
                      <span className="my-job-sub-separator">•</span>
                      <span>{job.city || "Не вказано"}</span>
                    </div>

                    <div className="my-job-meta">
                      <span className="my-job-meta-pill">
                        <Eye size={14} />
                        {job.views || 0} переглядів
                      </span>

                      <span className="my-job-meta-pill">
                        <Calendar size={14} />
                        {formatDate(job.created_at)}
                      </span>

                      <span className="my-job-meta-pill">
                        <MapPin size={14} />
                        {job.city || "Без міста"}
                      </span>

                      <span className="my-job-meta-pill my-job-meta-pill--salary">
                        <BadgeDollarSign size={14} />
                        {job.salary || "Без зарплати"}
                      </span>
                    </div>
                  </div>

                  <div className="my-job-actions">
                    <button
                      className={`my-job-btn promote ${topActive ? "active" : ""}`}
                      disabled={processingId === job.id}
                      onClick={() => handlePromote(job.id, topActive)}
                    >
                      <ChevronUp size={16} />
                      {topActive ? "Прибрати з топу" : "🔥 Підняти в топ"}
                    </button>

                    <button
                      className="my-job-btn delete"
                      disabled={processingId === job.id}
                      onClick={() => handleDelete(job.id)}
                    >
                      <Trash2 size={16} />
                      Видалити
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <ScrollToTop />
    </div>
  );
}

export default MyJobs;
