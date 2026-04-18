import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  MessageSquare,
  Send,
  Phone,
  Mail,
  MessageCircle,
} from "lucide-react";
import { useAuth } from "../components/contexts/AuthContext";
import { supabase } from "../lib/supabase";
import "./MyApplications.css";

function MyApplications() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [applications, setApplications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    fetchMyApplications();
  }, [user?.id]);

  const fetchMyApplications = async () => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("job_applications")
        .select("*")
        .eq("applicant_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setApplications(data || []);
    } catch (error) {
      console.error("Error fetching my applications:", error);
    } finally {
      setIsLoading(false);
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

  const getContactIcon = (type) => {
    switch (type) {
      case "phone":
        return <Phone size={14} />;
      case "whatsapp":
        return <MessageCircle size={14} />;
      case "viber":
        return <MessageSquare size={14} />;
      case "telegram":
        return <Send size={14} />;
      case "email":
        return <Mail size={14} />;
      default:
        return <Phone size={14} />;
    }
  };

  const getContactLabel = (type) => {
    const labels = {
      phone: "Телефон",
      whatsapp: "WhatsApp",
      viber: "Viber",
      telegram: "Telegram",
      email: "Email",
    };
    return labels[type] || type;
  };

  const handleContactClick = (contact) => {
    if (!contact?.value) return;

    let link = "";

    switch (contact.type) {
      case "phone":
        link = `tel:${contact.value.replace(/[^0-9+]/g, "")}`;
        break;
      case "whatsapp":
        link = `https://wa.me/${contact.value.replace(/[^0-9]/g, "")}`;
        break;
      case "viber":
        link = `viber://chat?number=${contact.value.replace(/[^0-9]/g, "")}`;
        break;
      case "telegram":
        link = `https://t.me/${contact.value.replace("@", "")}`;
        break;
      case "email":
        link = `mailto:${contact.value}`;
        break;
      default:
        break;
    }

    if (link) {
      window.open(link, "_blank");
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
        <p>Завантаження моїх відгуків...</p>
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
          <h1>Мої відгуки</h1>
          <p className="employer-subtitle">
            Вакансії, на які ви вже відгукнулись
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
            <Send size={48} />
            <h3>Ви ще не відгукувались</h3>
            <p>Коли ви відгукнетесь на вакансії, вони з'являться тут</p>
          </div>
        ) : (
          <div className="employer-applications-list">
            {filteredApplications.map((app) => {
              const status = getStatusBadge(app.status);

              return (
                <div key={app.id} className="employer-application-card">
                  <div className="application-header">
                    <div className="applicant-info">
                      <h3>{app.job_title || "Вакансія"}</h3>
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
                    <span>
                      {app.company || "Роботодавець"}
                      {app.city ? `, ${app.city}` : ""}
                    </span>
                  </div>

                  {app.message && (
                    <div className="application-message">
                      <p>
                        <strong>Ваше повідомлення:</strong> {app.message}
                      </p>
                    </div>
                  )}

                  {app.employer_reply && (
                    <div className="application-message employer-reply">
                      <p>
                        <strong>Відповідь роботодавця:</strong>{" "}
                        {app.employer_reply}
                      </p>
                    </div>
                  )}

                  {app.employer_reply &&
                    Array.isArray(app.job_contacts) &&
                    app.job_contacts.length > 0 && (
                      <div className="application-contact">
                        {app.job_contacts.map((contact, index) => (
                          <button
                            key={`${contact.type}-${contact.value}-${index}`}
                            type="button"
                            className="action-btn view"
                            onClick={() => handleContactClick(contact)}
                          >
                            {getContactIcon(contact.type)}
                            <span>
                              {getContactLabel(contact.type)}: {contact.value}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                  {app.replied_at && (
                    <div className="application-date">
                      <MessageSquare size={12} />
                      Відповідь:{" "}
                      {new Date(app.replied_at).toLocaleDateString("uk-UA")}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default MyApplications;
