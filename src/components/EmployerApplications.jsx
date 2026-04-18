import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
  Phone,
  MessageCircle,
  MessageSquare,
  Send,
  ArrowLeft,
  Mail,
  Calendar,
  Briefcase,
  MapPin,
  ExternalLink,
} from "lucide-react";
import { useAuth } from "../components/contexts/AuthContext";
import { useToast } from "./ToastContainer";
import { supabase } from "../lib/supabase";
import "./EmployerApplications.css";

function EmployerApplications() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  const [replyText, setReplyText] = useState({});
  const [replyOpenId, setReplyOpenId] = useState(null);

  useEffect(() => {
    fetchApplications();
  }, [user?.id]);

  const fetchApplications = async () => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("job_applications")
        .select("*")
        .eq("employer_id", user.id) // Це має працювати, якщо колонка називається employer_id
        .order("created_at", { ascending: false });

      if (error) throw error;

      console.log("=== DEBUG ===");
      console.log("First app applicant_id:", data[0]?.applicant_id); // <-- ЗМІНИТИ НА applicant_id
      console.log("All keys:", Object.keys(data[0] || {}));

      setApplications(data || []);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateStatus = async (applicationId, newStatus) => {
    try {
      // Отримуємо дані про відгук для сповіщення
      const { data: application, error: fetchError } = await supabase
        .from("job_applications")
        .select("*")
        .eq("id", applicationId)
        .single();

      if (fetchError) throw fetchError;

      const { error } = await supabase
        .from("job_applications")
        .update({
          status: newStatus,
          viewed_at:
            newStatus === "viewed" ? new Date().toISOString() : undefined,
        })
        .eq("id", applicationId);

      if (error) throw error;

      // Створюємо сповіщення для шукача (якщо є user_id)
      if (application?.user_id && newStatus !== "viewed") {
        const statusMessages = {
          accepted: "прийняв",
          rejected: "відхилив",
        };

        const { error: notifError } = await supabase
          .from("notifications")
          .insert({
            user_id: application.user_id,
            title: "Статус вашого відгуку змінено",
            message: `Роботодавець ${statusMessages[newStatus]} ваш відгук на вакансію "${application.job_title || ""}"`,
            type: "status_change",
            related_id: applicationId,
            metadata: { old_status: application.status, new_status: newStatus },
          });

        if (notifError) {
          console.error("Error creating notification:", notifError);
        }
      }

      setApplications((prev) =>
        prev.map((app) =>
          app.id === applicationId ? { ...app, status: newStatus } : app,
        ),
      );

      const statusLabels = {
        viewed: "Позначено як переглянуто",
        accepted: "Відгук прийнято",
        rejected: "Відгук відхилено",
      };
      showToast(statusLabels[newStatus], "success", 2000);
    } catch (error) {
      console.error("Error updating status:", error);
      showToast("Помилка оновлення статусу", "error", 3000);
    }
  };

  const getContactIcon = (method) => {
    switch (method) {
      case "phone":
        return <Phone size={14} />;
      case "whatsapp":
        return <MessageCircle size={14} />;
      case "viber":
        return <MessageSquare size={14} />;
      case "telegram":
        return <Send size={14} />;
      default:
        return <Phone size={14} />;
    }
  };

  const sendReply = async (applicationId) => {
    const text = replyText[applicationId]?.trim();
    if (!text) return;

    try {
      const { data: application, error: fetchError } = await supabase
        .from("job_applications")
        .select("*")
        .eq("id", applicationId)
        .single();

      if (fetchError) throw fetchError;

      const { error } = await supabase
        .from("job_applications")
        .update({
          employer_reply: text,
          replied_at: new Date().toISOString(),
        })
        .eq("id", applicationId);

      if (error) throw error;

      if (application?.applicant_id) {
        const { error: notifError } = await supabase
          .from("notifications")
          .insert({
            user_id: application.applicant_id,
            title: "Нова відповідь від роботодавця",
            message: `Роботодавець відповів на ваш відгук по вакансії "${application.job_title || ""}"`,
            type: "employer_reply",
            related_id: applicationId,
            metadata: {
              application_id: applicationId,
              reply: text,
            },
          });

        if (notifError) {
          console.error("Notification insert error:", notifError);
          throw notifError;
        }
      }

      setApplications((prev) =>
        prev.map((app) =>
          app.id === applicationId
            ? {
                ...app,
                employer_reply: text,
                replied_at: new Date().toISOString(),
              }
            : app,
        ),
      );

      setReplyText((prev) => ({ ...prev, [applicationId]: "" }));
      setReplyOpenId(null);
      showToast("Відповідь надіслано", "success", 2000);
    } catch (error) {
      console.error("Error sending reply:", error);
      showToast("Не вдалося надіслати відповідь", "error", 3000);
    }
  };

  const getStatusBadge = (status) => {
    const statuses = {
      pending: { label: "Новий", icon: <Clock size={12} />, class: "pending" },
      viewed: {
        label: "Переглянуто",
        icon: <Eye size={12} />,
        class: "viewed",
      },
      accepted: {
        label: "Прийнято",
        icon: <CheckCircle size={12} />,
        class: "accepted",
      },
      rejected: {
        label: "Відхилено",
        icon: <XCircle size={12} />,
        class: "rejected",
      },
    };
    return statuses[status] || statuses.pending;
  };

  const handleProfileClick = (userId) => {
    if (userId) {
      navigate(`/profile/${userId}`);
    }
  };

  const filteredApplications = applications.filter((app) => {
    if (filter === "all") return true;
    return app.status === filter;
  });

  if (isLoading) {
    return (
      <div className="employer-loading">
        <div className="employer-loading-spinner" />
        <p>Завантаження відгуків...</p>
      </div>
    );
  }

  return (
    <div className="employer-applications">
      <div className="employer-container">
        <div className="employer-header">
          <button className="employer-back-btn" onClick={() => navigate("/")}>
            <ArrowLeft size={16} />
            На головну
          </button>
          <h1>Відгуки на вакансії</h1>
          <p className="employer-subtitle">
            Кандидати, які відгукнулись на ваші оголошення
          </p>
        </div>

        <div className="employer-filters">
          <button
            className={`filter-btn ${filter === "all" ? "active" : ""}`}
            onClick={() => setFilter("all")}
          >
            Всі ({applications.length})
          </button>
          <button
            className={`filter-btn ${filter === "pending" ? "active" : ""}`}
            onClick={() => setFilter("pending")}
          >
            <Clock size={12} /> Нові (
            {applications.filter((a) => a.status === "pending").length})
          </button>
          <button
            className={`filter-btn ${filter === "viewed" ? "active" : ""}`}
            onClick={() => setFilter("viewed")}
          >
            <Eye size={12} /> Переглянуті (
            {applications.filter((a) => a.status === "viewed").length})
          </button>
          <button
            className={`filter-btn ${filter === "accepted" ? "active" : ""}`}
            onClick={() => setFilter("accepted")}
          >
            <CheckCircle size={12} /> Прийняті (
            {applications.filter((a) => a.status === "accepted").length})
          </button>
          <button
            className={`filter-btn ${filter === "rejected" ? "active" : ""}`}
            onClick={() => setFilter("rejected")}
          >
            <XCircle size={12} /> Відхилені (
            {applications.filter((a) => a.status === "rejected").length})
          </button>
        </div>

        {filteredApplications.length === 0 ? (
          <div className="employer-empty">
            <Users size={48} />
            <h3>Немає відгуків</h3>
            <p>
              Коли кандидати відгукнуться на ваші вакансії, вони з'являться тут
            </p>
          </div>
        ) : (
          <div className="employer-applications-list">
            {filteredApplications.map((app) => {
              const status = getStatusBadge(app.status);
              return (
                <div key={app.id} className="employer-application-card">
                  <div className="application-header">
                    <div className="applicant-info">
                      {app.applicant_id ? ( // <-- ЗМІНИТИ З user_id НА applicant_id
                        <button
                          className="applicant-name-link"
                          onClick={() => handleProfileClick(app.applicant_id)} // <-- ЗМІНИТИ ТУТ
                          title="Перейти до профілю кандидата"
                        >
                          <h3>{app.applicant_name}</h3>
                          <ExternalLink size={12} />
                        </button>
                      ) : (
                        <h3>{app.applicant_name}</h3>
                      )}
                      <span className={`status-badge ${status.class}`}>
                        {status.icon} {status.label}
                      </span>
                    </div>
                    <div className="application-date">
                      <Calendar size={12} />
                      {new Date(app.created_at).toLocaleDateString("uk-UA")}
                    </div>
                  </div>

                  <div className="application-job">
                    <Briefcase size={14} />
                    <span>{app.job_title}</span>
                  </div>

                  <div className="application-contact">
                    <div className="contact-method">
                      {getContactIcon(app.contact_method)}
                      <span className="contact-label">
                        {app.contact_method === "phone"
                          ? "Телефон"
                          : app.contact_method === "whatsapp"
                            ? "WhatsApp"
                            : app.contact_method === "viber"
                              ? "Viber"
                              : "Telegram"}
                      </span>
                      <a
                        href={`tel:${app.applicant_phone}`}
                        className="contact-value"
                      >
                        {app.applicant_phone}
                      </a>
                    </div>
                    {app.applicant_email && (
                      <div className="contact-method">
                        <Mail size={14} />
                        <span className="contact-label">Email:</span>
                        <a href={`mailto:${app.applicant_email}`}>
                          {app.applicant_email}
                        </a>
                      </div>
                    )}
                  </div>

                  {app.message && (
                    <div className="application-message">
                      <p>
                        <strong>Повідомлення:</strong> {app.message}
                      </p>
                    </div>
                  )}

                  {app.employer_reply && (
                    <div className="application-message employer-reply">
                      <p>
                        <strong>Ваша відповідь:</strong> {app.employer_reply}
                      </p>
                    </div>
                  )}

                  {replyOpenId === app.id && (
                    <div className="reply-box">
                      <textarea
                        className="reply-textarea"
                        placeholder="Напишіть відповідь кандидату..."
                        value={replyText[app.id] || ""}
                        onChange={(e) =>
                          setReplyText((prev) => ({
                            ...prev,
                            [app.id]: e.target.value,
                          }))
                        }
                      />
                      <div className="reply-actions">
                        <button
                          className="action-btn view"
                          onClick={() => setReplyOpenId(null)}
                        >
                          Скасувати
                        </button>
                        <button
                          className="action-btn accept"
                          onClick={() => sendReply(app.id)}
                        >
                          <Send size={14} /> Надіслати відповідь
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="application-actions">
                    {app.status === "pending" && (
                      <button
                        className="action-btn view"
                        onClick={() => updateStatus(app.id, "viewed")}
                      >
                        <Eye size={14} /> Позначити переглянутим
                      </button>
                    )}

                    {app.status !== "accepted" && app.status !== "rejected" && (
                      <>
                        <button
                          className="action-btn accept"
                          onClick={() => updateStatus(app.id, "accepted")}
                        >
                          <CheckCircle size={14} /> Прийняти
                        </button>

                        <button
                          className="action-btn reject"
                          onClick={() => updateStatus(app.id, "rejected")}
                        >
                          <XCircle size={14} /> Відхилити
                        </button>
                      </>
                    )}

                    {/* 🔥 ОСЬ ТУТ ДОДАЄШ */}
                    <button
                      className="action-btn view"
                      onClick={() =>
                        setReplyOpenId(replyOpenId === app.id ? null : app.id)
                      }
                    >
                      <MessageSquare size={14} /> Відповісти
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default EmployerApplications;
