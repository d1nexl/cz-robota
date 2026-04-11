// src/components/ResumeCard.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSavedJobs } from "../components/contexts/SavedJobsContext";
import { useToast } from "./ToastContainer";
import { useAuth } from "../components/contexts/AuthContext";
import { formatRelativeDate } from "../utils/dateUtils";
import {
  Heart,
  User,
  MapPin,
  Clock,
  Briefcase,
  Phone,
  Mail,
  MessageCircle,
  Eye,
  EyeOff,
  Calendar,
  GraduationCap,
  Languages,
  ChevronRight,
  Send,
  Lock,
} from "lucide-react";
import "./ResumeCard.css";

function ResumeCard({ resume, onLoginClick }) {
  const navigate = useNavigate();
  const { isSaved, toggleSaved } = useSavedJobs();
  const { showToast } = useToast();
  const { user } = useAuth();
  const saved = isSaved(resume.id);
  const [showContacts, setShowContacts] = useState(false);

  const handleCardClick = (e) => {
    if (
      e.target.closest(".btn-contacts") ||
      e.target.closest(".contact-item") ||
      e.target.closest(".save-btn") ||
      e.target.closest(".resume-details-btn")
    ) {
      return;
    }
    navigate(`/resume/${resume.id}`);
  };

  const handleDetailsClick = (e) => {
    e.stopPropagation();
    navigate(`/resume/${resume.id}`);
  };

  const handleToggleSaved = (e) => {
    e.stopPropagation();
    toggleSaved(resume);
    if (!saved) {
      showToast(`"${resume.title}" додано в обране`, "heart", 5000);
    } else {
      showToast(`"${resume.title}" видалено з обраного`, "info", 5000);
    }
  };

  const handleShowContacts = (e) => {
    e.stopPropagation();

    // Перевірка авторизації
    if (!user) {
      showToast(
        "🔒 Увійдіть в акаунт, щоб побачити контакти кандидата",
        "warning",
        4000,
      );
      return;
    }

    setShowContacts(!showContacts);
    if (!showContacts) {
      showToast(`Контакти відкриті. Зв'яжіться з кандидатом!`, "info", 5000);
    }
  };

  const handleContactClick = (contact, e) => {
    e.stopPropagation();

    if (!user) {
      showToast("🔒 Увійдіть в акаунт, щоб зв'язатись", "warning", 4000);
      return;
    }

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
    }
    if (link) {
      window.open(link, "_blank");
    }
    showToast(`Зв'язок через ${getContactLabel(contact.type)}`, "info", 2000);
  };

  const getContactLabel = (type) => {
    const labels = {
      phone: "телефон",
      whatsapp: "WhatsApp",
      viber: "Viber",
      telegram: "Telegram",
      email: "email",
    };
    return labels[type] || type;
  };

  const getContactIcon = (type) => {
    switch (type) {
      case "phone":
        return <Phone size={14} />;
      case "whatsapp":
        return <MessageCircle size={14} />;
      case "viber":
        return <MessageCircle size={14} />;
      case "telegram":
        return <Send size={14} />;
      case "email":
        return <Mail size={14} />;
      default:
        return <Phone size={14} />;
    }
  };

  const getDateBadge = () => {
    return (
      <span className="resume-date-badge">
        <Calendar size={10} />
        <span>{formatRelativeDate(resume.created_at || resume.date)}</span>
      </span>
    );
  };

  const getExperienceLabel = (exp) => {
    const labels = {
      no: "Без досвіду",
      junior: "1-3 роки",
      senior: "3+ роки",
    };
    return labels[exp] || exp;
  };

  const getLanguageLabel = (lang) => {
    const labels = {
      bez: "Без чеської",
      bazova: "Базова чеська",
      vilna: "Вільна чеська",
    };
    return labels[lang] || lang;
  };

  const resumeContacts = resume.contacts || [];

  return (
    <div
      className={`resume-card ${resume.isVip ? "resume-card--vip" : ""}`}
      onClick={handleCardClick}
      style={{ cursor: "pointer" }}
    >
      {resume.isVip && <div className="resume-vip-ribbon">VIP</div>}

      <div className="resume-card-top">
        <div className="resume-card-info">
          <div className="resume-title-row">
            <h2 className="resume-title">{resume.title}</h2>
          </div>

          <div className="resume-person-info">
            <User size={14} />
            <span className="resume-name">{resume.name}</span>
            <MapPin size={14} />
            <span className="resume-location">{resume.city}</span>
          </div>

          <div className="resume-details">
            <span className="resume-detail">
              <Briefcase size={12} />
              {getExperienceLabel(resume.experience)}
            </span>
            <span className="resume-detail">
              <GraduationCap size={12} />
              {resume.education || "Не вказано"}
            </span>
            <span className="resume-detail">
              <Languages size={12} />
              {getLanguageLabel(resume.language)}
            </span>
          </div>

          <div className="resume-tags">
            {resume.skills?.map((skill, i) => (
              <span key={i} className="resume-tag">
                {skill}
              </span>
            ))}
          </div>
        </div>

        <div className="resume-card-right">
          <div className="resume-card-actions-top">
            <button
              className={`resume-save-btn ${saved ? "saved" : ""}`}
              onClick={handleToggleSaved}
              aria-label={saved ? "Видалити з обраного" : "Додати в обране"}
            >
              <Heart size={18} fill={saved ? "currentColor" : "none"} />
            </button>

            <div className="resume-salary-wrapper">
              <Briefcase size={14} />
              <span className="resume-salary">{resume.salary}</span>
            </div>
          </div>

          {getDateBadge()}
        </div>
      </div>

      <div className="resume-card-bottom">
        <div className="resume-meta">
          <div className="resume-meta-item">
            <Clock size={12} />
            <span>{resume.schedule || "Гнучкий графік"}</span>
          </div>
        </div>
        <div className="resume-bottom-buttons">
          <button className="resume-details-btn" onClick={handleDetailsClick}>
            <ChevronRight size={14} />
            <span>Детальніше</span>
          </button>
          <button
            className={`resume-btn-contacts ${showContacts ? "active" : ""}`}
            onClick={handleShowContacts}
          >
            {showContacts ? (
              <>
                <EyeOff size={14} />
                <span>Сховати</span>
              </>
            ) : (
              <>
                <Eye size={14} />
                <span>Контакти</span>
              </>
            )}
          </button>
        </div>
      </div>

      {showContacts && (
        <div className="resume-contacts-section">
          {!user ? (
            <div className="contacts-auth-required">
              <div className="contacts-auth-icon">
                <Lock size={24} />
              </div>
              <p className="contacts-auth-title">
                Контакти доступні тільки зареєстрованим користувачам
              </p>
              <p className="contacts-auth-text">
                Увійдіть в акаунт, щоб побачити телефон, email та месенджери
                кандидата
              </p>
              <button
                className="contacts-auth-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  showToast("🔐 Будь ласка, увійдіть в акаунт", "info", 3000);
                }}
              >
                Увійти в акаунт
              </button>
            </div>
          ) : resumeContacts.length > 0 ? (
            <>
              <div className="resume-contacts-title">
                <Phone size={12} />
                <span>Контакти кандидата</span>
              </div>
              <div className="resume-contacts-list">
                {resumeContacts.map((contact, index) => (
                  <button
                    key={index}
                    className={`resume-contact-item ${contact.type}`}
                    onClick={(e) => handleContactClick(contact, e)}
                  >
                    {getContactIcon(contact.type)}
                    <span>{contact.value}</span>
                    <span className="resume-contact-hint">
                      ({getContactLabel(contact.type)})
                    </span>
                  </button>
                ))}
              </div>
              <div className="resume-contacts-note">
                Натисніть на контакт для зв'язку
              </div>
            </>
          ) : (
            <div className="contacts-empty">
              <p>Контакти не додані</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ResumeCard;
