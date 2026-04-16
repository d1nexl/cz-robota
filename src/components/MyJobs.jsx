import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Briefcase, Trash2, Award, Eye, ArrowLeft } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../components/contexts/AuthContext";
import { useToast } from "../components/ToastContainer";
import "./MyJobs.css";

function MyJobs() {
  const { user } = useAuth();
  const { showToast } = useToast();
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
      .order("isVip", { ascending: false })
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

  const handlePromote = async (jobId, currentVip) => {
    setProcessingId(jobId);

    const { error } = await supabase
      .from("jobs")
      .update({ isVip: !currentVip })
      .eq("id", jobId);

    if (error) {
      console.error(error);
      showToast("Не вдалося оновити статус вакансії", "error", 3000);
    } else {
      setJobs((prev) =>
        prev
          .map((job) =>
            job.id === jobId ? { ...job, isVip: !currentVip } : job,
          )
          .sort((a, b) => {
            if (a.isVip === b.isVip) {
              return new Date(b.created_at) - new Date(a.created_at);
            }
            return a.isVip ? -1 : 1;
          }),
      );

      showToast(
        !currentVip ? "Вакансію піднято в топ" : "Вакансію прибрано з топу",
        "success",
        2500,
      );
    }

    setProcessingId(null);
  };

  if (!user) {
    return (
      <div className="my-jobs-page">
        <div className="my-jobs-empty">
          <h2>Спочатку увійдіть в акаунт</h2>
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
            <p>Тут ви можете видаляти свої вакансії та піднімати їх в топ</p>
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
            {jobs.map((job) => (
              <div key={job.id} className="my-job-card">
                <div
                  className="my-job-main"
                  onClick={() => navigate(`/job/${job.id}`)}
                >
                  <div className="my-job-top">
                    <h3>{job.title}</h3>
                    {job.isVip && <span className="my-job-badge">В ТОП</span>}
                  </div>

                  <div className="my-job-sub">
                    <span>{job.company || "Роботодавець"}</span>
                    <span>•</span>
                    <span>{job.city || "Не вказано"}</span>
                  </div>

                  <div className="my-job-meta">
                    <span>
                      <Eye size={14} />
                      {job.views || 0} переглядів
                    </span>
                    <span>{job.salary || "Без зарплати"}</span>
                  </div>
                </div>

                <div className="my-job-actions">
                  <button
                    className="my-job-btn promote"
                    disabled={processingId === job.id}
                    onClick={() => handlePromote(job.id, job.isVip)}
                  >
                    <Award size={16} />
                    {job.isVip ? "Прибрати з топу" : "В топ"}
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
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default MyJobs;
