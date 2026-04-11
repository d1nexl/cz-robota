// src/components/ResumeDetail.jsx
import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Heart,
  User,
  MapPin,
  Calendar,
  Briefcase,
  Phone,
  Mail,
  MessageCircle,
  Send,
  AlertCircle,
  Star,
  GraduationCap,
  Languages,
  FileText,
  Info,
  Award,
  ThumbsUp,
  Building2,
  Users,
  Lock,
} from "lucide-react";
import { useSavedJobs } from "../components/contexts/SavedJobsContext";
import { useResumes } from "../components/contexts/ResumesContext";
import { useAuth } from "../components/contexts/AuthContext";
import { useToast } from "./ToastContainer";
import { formatRelativeDate } from "../utils/dateUtils";
import { supabase } from "../lib/supabase";
import "./ResumeDetail.css";

function ResumeDetail({ onLoginClick }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isSaved, toggleSaved } = useSavedJobs();
  const { getResumeById } = useResumes();
  const { showToast } = useToast();
  const { user } = useAuth();
  const [resume, setResume] = useState(null);
  const [candidate, setCandidate] = useState(null);
  const [loading, setLoading] = useState(true);

  const incrementViewCount = async (id, type) => {
    // Перевіряємо, чи користувач авторизований
    if (!user?.id) {
      console.log("Користувач не авторизований, перегляд не враховується");
      return;
    }

    try {
      // Перевіряємо, чи вже був перегляд від цього користувача
      const { data: existingView, error: checkError } = await supabase
        .from("unique_views")
        .select("id")
        .eq("user_id", user.id)
        .eq("item_id", id)
        .eq("item_type", type)
        .maybeSingle();

      if (checkError) throw checkError;

      // Якщо перегляд вже був - не збільшуємо лічильник
      if (existingView) {
        console.log("Користувач вже переглядав це резюме");
        return;
      }

      // Додаємо запис про перегляд
      const { error: insertError } = await supabase
        .from("unique_views")
        .insert({
          user_id: user.id,
          item_id: id,
          item_type: type,
        });

      if (insertError) throw insertError;

      // Збільшуємо лічильник переглядів в основній таблиці
      const { error: incrementError } = await supabase.rpc("increment_views", {
        table_name: type,
        row_id: id,
      });

      if (incrementError) throw incrementError;

      console.log("Перегляд зараховано +1");
    } catch (error) {
      console.error("Error incrementing view count:", error);
    }
  };

  useEffect(() => {
    const fetchResume = async () => {
      if (id) {
        // або resumeId - дивись як називається параметр
        await incrementViewCount(id, "resumes");
      }

      const foundResume = await getResumeById(id);
      setResume(foundResume || null);

      // Отримуємо дані про кандидата
      if (foundResume?.user_id) {
        const { data: profileData, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", foundResume.user_id)
          .single();

        if (!error && profileData) {
          // Отримуємо рейтинг з відгуків
          const { data: reviewsData } = await supabase
            .from("profile_reviews")
            .select("rating")
            .eq("profile_id", foundResume.user_id);

          let avgRating = 0;
          if (reviewsData && reviewsData.length > 0) {
            const sum = reviewsData.reduce((acc, rev) => acc + rev.rating, 0);
            avgRating = sum / reviewsData.length;
          }

          setCandidate({
            id: profileData.id,
            name: profileData.name || foundResume.name || "Користувач",
            avatar_url: profileData.avatar_url,
            joined_date: profileData.joined_date,
            rating: avgRating,
            reviews_count: reviewsData?.length || 0,
          });
        } else {
          setCandidate({
            id: foundResume.user_id,
            name: foundResume.name || "Користувач",
            avatar_url: null,
            joined_date: new Date().toISOString(),
            rating: 0,
            reviews_count: 0,
          });
        }
      }

      setLoading(false);
    };

    fetchResume();
  }, [id, getResumeById]);

  const handleToggleSaved = () => {
    if (resume) {
      toggleSaved(resume);
      if (!isSaved(resume.id)) {
        showToast(`"${resume.title}" додано в обране`, "heart", 5000);
      } else {
        showToast(`"${resume.title}" видалено з обраного`, "info", 5000);
      }
    }
  };

  const handleContactClick = (contact) => {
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
        return <Phone size={16} />;
      case "whatsapp":
        return <MessageCircle size={16} />;
      case "viber":
        return <MessageCircle size={16} />;
      case "telegram":
        return <Send size={16} />;
      case "email":
        return <Mail size={16} />;
      default:
        return <Phone size={16} />;
    }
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

  if (loading) {
    return (
      <div className="resume-detail-loading">
        <div className="resume-detail-loading-spinner" />
        <p>Завантаження резюме...</p>
      </div>
    );
  }

  if (!resume) {
    return (
      <div className="resume-detail-not-found">
        <AlertCircle size={64} />
        <h2>Резюме не знайдено</h2>
        <p>Можливо, його було видалено</p>
        <button
          onClick={() => navigate("/")}
          className="resume-detail-back-btn"
        >
          <ArrowLeft size={16} />
          Повернутись до списку
        </button>
      </div>
    );
  }

  const saved = isSaved(resume.id);

  return (
    <div className="resume-detail-page">
      <div className="resume-detail-container">
        <button
          className="resume-detail-back-button"
          onClick={() => navigate("/")}
        >
          <ArrowLeft size={18} />
          <span>Назад до списку</span>
        </button>

        <div className="resume-detail-grid">
          <div className="resume-detail-main">
            <div className="resume-detail-card">
              <div className="resume-detail-header">
                <div className="resume-detail-title-section">
                  <h1 className="resume-detail-title">{resume.title}</h1>
                  {resume.isVip && (
                    <span className="resume-detail-vip-badge">
                      <Award size={14} />
                      VIP
                    </span>
                  )}
                </div>
                <button
                  className={`resume-detail-save-btn ${saved ? "saved" : ""}`}
                  onClick={handleToggleSaved}
                >
                  <Heart size={20} fill={saved ? "currentColor" : "none"} />
                </button>
              </div>

              <div className="resume-detail-person-row">
                <User size={16} />
                <span className="resume-detail-name">{resume.name}</span>
                <MapPin size={16} />
                <span className="resume-detail-location">{resume.city}</span>
              </div>

              <div className="resume-detail-meta-grid">
                <div className="resume-detail-meta-item">
                  <Briefcase size={16} />
                  <span>{getExperienceLabel(resume.experience)}</span>
                </div>
                <div className="resume-detail-meta-item">
                  <GraduationCap size={16} />
                  <span>{resume.education}</span>
                </div>
                <div className="resume-detail-meta-item">
                  <Languages size={16} />
                  <span>{getLanguageLabel(resume.language)}</span>
                </div>
                <div className="resume-detail-meta-item resume-detail-date-item">
                  <Calendar size={16} />
                  <span className="resume-detail-date-badge">
                    {formatRelativeDate(resume.created_at || resume.date)}
                  </span>
                </div>
              </div>

              <div className="resume-detail-salary-card">
                <Briefcase size={20} />
                <span className="resume-detail-salary-value">
                  {resume.salary}
                </span>
              </div>

              <div className="resume-detail-skills">
                <div className="resume-detail-info-header">
                  <Star size={16} />
                  <h3>Навички</h3>
                </div>
                <div className="resume-detail-skills-list">
                  {resume.skills?.map((skill, i) => (
                    <span key={i} className="resume-detail-skill">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="resume-detail-description">
                <div className="resume-detail-info-header">
                  <FileText size={16} />
                  <h3>Про себе</h3>
                </div>
                <div className="resume-detail-description-content">
                  {resume.description?.split("\n").map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="resume-detail-sidebar">
            <div className="resume-detail-contact-card">
              <div className="resume-detail-info-header">
                <Phone size={16} />
                <h3>Контакти</h3>
              </div>

              {!user ? (
                <div className="contacts-auth-required">
                  <div className="contacts-auth-icon">
                    <Lock size={24} />
                  </div>
                  <p className="contacts-auth-title">
                    Контакти доступні тільки зареєстрованим користувачам
                  </p>
                  <p className="contacts-auth-text">
                    Увійдіть в акаунт, щоб побачити телефон та інші контакти
                    кандидата
                  </p>
                  <button
                    className="contacts-auth-btn"
                    onClick={() => {
                      if (onLoginClick) {
                        onLoginClick(); // Викликаємо пропс, який відкриє модалку
                      } else {
                        showToast(
                          "🔐 Будь ласка, увійдіть в акаунт",
                          "info",
                          3000,
                        );
                      }
                    }}
                  >
                    Увійти в акаунт
                  </button>
                </div>
              ) : resume.contacts && resume.contacts.length > 0 ? (
                <>
                  <div className="resume-detail-contacts-list">
                    {resume.contacts.map((contact, i) => (
                      <button
                        key={i}
                        className={`resume-detail-contact-btn ${contact.type}`}
                        onClick={() => handleContactClick(contact)}
                      >
                        {getContactIcon(contact.type)}
                        <span className="resume-contact-value">
                          {contact.value}
                        </span>
                        <span className="resume-contact-label">
                          ({getContactLabel(contact.type)})
                        </span>
                      </button>
                    ))}
                  </div>
                  <p className="resume-detail-contacts-note">
                    Натисніть на контакт для зв'язку
                  </p>
                </>
              ) : (
                <p className="detail-no-contacts">Контакти не додані</p>
              )}
            </div>

            <div className="resume-detail-author-card">
              <div className="resume-detail-info-header">
                <Users size={16} />
                <h3>Кандидат</h3>
              </div>
              <Link
                to={`/profile/${candidate?.id || resume.user_id}`}
                className="resume-detail-author-link"
              >
                <div className="resume-detail-author-avatar">
                  {candidate?.avatar_url ? (
                    <img src={candidate.avatar_url} alt={candidate.name} />
                  ) : (
                    <span>{candidate?.name?.charAt(0) || "?"}</span>
                  )}
                </div>
                <div className="resume-detail-author-info">
                  <div className="resume-detail-author-name">
                    {candidate?.name || resume.name}
                  </div>
                  <div className="resume-detail-author-rating">
                    <Star
                      size={12}
                      fill={candidate?.rating > 0 ? "#EF9F27" : "none"}
                      color="#EF9F27"
                    />
                    <span>
                      {candidate?.rating > 0
                        ? candidate.rating.toFixed(1)
                        : "Немає відгуків"}
                    </span>
                  </div>
                  <div className="resume-detail-author-date">
                    <Calendar size={10} />
                    <span>
                      {candidate?.joined_date
                        ? `на сайті з ${new Date(candidate.joined_date).toLocaleDateString("uk-UA")}`
                        : "Новий користувач"}
                    </span>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ResumeDetail;
