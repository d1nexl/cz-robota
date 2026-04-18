import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Heart,
  Building2,
  MapPin,
  Clock,
  MessageCircle,
  Briefcase,
  Phone,
  Mail,
  MessageSquare,
  Eye,
  EyeOff,
  Calendar,
  DollarSign,
  Shield,
  Home,
  Globe,
  User,
  Star,
  GraduationCap,
  Languages,
  CheckCircle,
  Send,
  Share2,
  AlertCircle,
  Award,
  Info,
  FileText,
  Users,
  ThumbsUp,
  Lock,
  ChevronUp,
  Flame,
} from "lucide-react";
import { useSavedJobs } from "../components/contexts/SavedJobsContext";
import { useToast } from "./ToastContainer";
import { useAuth } from "../components/contexts/AuthContext";
import { useJobs } from "../components/contexts/JobsContext";
import { formatRelativeDate } from "../utils/dateUtils";
import { supabase } from "../lib/supabase";
import "./JobDetail.css";
import { getVisitorId } from "../utils/visitorId";
import JobCard from "./JobCard";
import { getJobTags } from "../components/utils/getJobTags";

function JobDetail({ onLoginClick }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isSaved, toggleSaved } = useSavedJobs();
  const { getJobById } = useJobs();
  const { showToast } = useToast();
  const { user } = useAuth();
  const [job, setJob] = useState(null);
  const [employer, setEmployer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applyForm, setApplyForm] = useState({
    name: "",
    phone: "",
    contactMethod: "phone", // phone, whatsapp, viber, telegram
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [applicantProfile, setApplicantProfile] = useState(null);
  const [similarJobs, setSimilarJobs] = useState([]);

  const incrementViewCount = async (id, type) => {
    try {
      const visitorId = getVisitorId();

      const { data: existingView, error: checkError } = await supabase
        .from("unique_views")
        .select("id")
        .eq("visitor_id", visitorId)
        .eq("item_id", id)
        .eq("item_type", type)
        .maybeSingle();

      if (checkError) throw checkError;

      if (existingView) {
        console.log("Цей браузер вже переглядав оголошення");
        return false;
      }

      const { error: insertError } = await supabase
        .from("unique_views")
        .insert({
          user_id: user?.id || null,
          visitor_id: visitorId,
          item_id: id,
          item_type: type,
        });

      if (insertError) throw insertError;

      const { error: incrementError } = await supabase.rpc("increment_views", {
        table_name: type,
        row_id: id,
      });

      if (incrementError) throw incrementError;

      console.log("Унікальний перегляд зараховано +1");
      return true;
    } catch (error) {
      console.error("Error incrementing view count:", error);
      return false;
    }
  };

  useEffect(() => {
    const fetchJob = async () => {
      console.log("🔍 JobDetail: Початок завантаження для id:", id);

      let wasIncremented = false;

      if (id) {
        wasIncremented = await incrementViewCount(id, "jobs");
      }

      const foundJob = await getJobById(id);

      if (!foundJob) {
        setJob(null);
        setLoading(false);
        return;
      }

      const updatedJob = wasIncremented
        ? { ...foundJob, views: (foundJob.views ?? 0) + 1 }
        : foundJob;

      setJob(updatedJob);

      const { data: similarData, error: similarError } = await supabase
        .from("jobs")
        .select("*")
        .neq("id", foundJob.id)
        .eq("city", foundJob.city)
        .order("isVip", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(4);

      if (!similarError && similarData) {
        setSimilarJobs(similarData);
      } else {
        setSimilarJobs([]);
      }

      if (foundJob?.user_id) {
        const { data: profileData, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", foundJob.user_id)
          .single();

        if (!error && profileData) {
          const { data: reviewsData } = await supabase
            .from("profile_reviews")
            .select("rating")
            .eq("profile_id", foundJob.user_id);

          let avgRating = 0;
          if (reviewsData && reviewsData.length > 0) {
            const sum = reviewsData.reduce((acc, rev) => acc + rev.rating, 0);
            avgRating = sum / reviewsData.length;
          }

          setEmployer({
            id: profileData.id,
            name: profileData.name || "Користувач",
            avatar_url: profileData.avatar_url,
            joined_date: profileData.joined_date,
            rating: avgRating,
            reviews_count: reviewsData?.length || 0,
          });
        } else {
          setEmployer({
            id: foundJob.user_id,
            name: `Користувач ${foundJob.user_id.slice(0, 8)}`,
            avatar_url: null,
            joined_date: null,
            rating: 0,
            reviews_count: 0,
          });
        }
      }

      setLoading(false);
    };

    fetchJob();
  }, [id, getJobById, user?.id]);

  useEffect(() => {
    const fetchApplicantProfile = async () => {
      if (!user?.id) return;

      const { data, error } = await supabase
        .from("profiles")
        .select("name, phone, email")
        .eq("id", user.id)
        .single();

      if (!error && data) {
        setApplicantProfile(data);
        setApplyForm((prev) => ({
          ...prev,
          name: data.name || "",
          phone: data.phone || "",
        }));
      }
    };

    if (showApplyModal) {
      fetchApplicantProfile();
    }
  }, [showApplyModal, user?.id]);

  const handleSubmitApplication = async () => {
    if (!user) {
      showToast("Увійдіть в акаунт, щоб відгукнутись", "error", 3000);
      return;
    }

    if (!applyForm.name.trim()) {
      showToast("Введіть ваше ім'я", "error", 3000);
      return;
    }

    if (!applyForm.phone.trim()) {
      showToast("Введіть номер телефону", "error", 3000);
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await supabase.from("job_applications").insert({
        job_id: job.id,
        job_title: job.title,
        employer_id: job.user_id,
        applicant_id: user.id,
        applicant_name: applyForm.name,
        applicant_phone: applyForm.phone,
        applicant_email: applicantProfile?.email || null,
        contact_method: applyForm.contactMethod,
        message: applyForm.message || null,
        status: "pending",
        created_at: new Date().toISOString(),
      });

      if (error) throw error;

      showToast(
        "Відгук успішно надіслано! Роботодавець зв'яжеться з вами",
        "success",
        5000,
      );
      setShowApplyModal(false);
      setApplyForm({
        name: "",
        phone: "",
        contactMethod: "phone",
        message: "",
      });
    } catch (error) {
      console.error("Error submitting application:", error);
      showToast("Помилка при надсиланні відгуку", "error", 3000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatJobDate = (dateString) => {
    if (!dateString) return "";

    const date = new Date(dateString);
    const now = new Date();

    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const jobDate = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
    );

    const diffTime = today - jobDate;
    const diffDays = diffTime / (1000 * 60 * 60 * 24);

    if (diffDays === 0) return "Сьогодні";
    if (diffDays === 1) return "Вчора";

    // красивий формат типу "16 квітня"
    return date.toLocaleDateString("uk-UA", {
      day: "numeric",
      month: "long",
    });
  };

  const handleToggleSaved = () => {
    if (job) {
      toggleSaved(job);
      if (!isSaved(job.id)) {
        showToast(`"${job.title}" додано в обране`, "heart", 5000);
      } else {
        showToast(`"${job.title}" видалено з обраного`, "info", 5000);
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
        return <MessageSquare size={16} />;
      case "telegram":
        return <Send size={16} />;
      case "email":
        return <Mail size={16} />;
      default:
        return <Phone size={16} />;
    }
  };

  const getSalaryDisplay = () => {
    if (!job) return "Не вказано";
    if (!job.salary) return "Не вказано";

    const salary = job.salary.toString();

    if (salary.includes("Kč")) return salary;

    return `${salary} Kč/год`;
  };

  const getDateBadge = () => {
    if (!job) return <span className="detail-date-badge">Не вказано</span>;

    // Якщо є created_at - використовуємо formatRelativeDate
    if (job.created_at) {
      const formattedDate = formatRelativeDate(job.created_at);
      let badgeClass = "detail-date-badge";

      if (formattedDate === "Сьогодні") {
        badgeClass += " today";
      } else if (formattedDate === "Вчора") {
        badgeClass += " yesterday";
      }

      return <span className={badgeClass}>{formattedDate}</span>;
    }

    // Якщо немає created_at, але є старе поле date
    if (job.date === "Сьогодні") {
      return <span className="detail-date-badge today">Сьогодні</span>;
    }
    if (job.date === "Вчора") {
      return <span className="detail-date-badge yesterday">Вчора</span>;
    }
    if (job.date) {
      return <span className="detail-date-badge">{job.date}</span>;
    }

    return <span className="detail-date-badge">Не вказано</span>;
  };

  const getContractLabel = (type) => {
    const contracts = {
      hpp: "HPP (повна офіційна)",
      dpc: "DPČ (через агентуру)",
      dpp: "DPP (підробіток)",
    };
    return contracts[type] || type;
  };

  const getWorkTypeLabel = (type) => {
    const types = {
      direct: "Прямий роботодавець",
      agency: "Через агентство",
    };
    return types[type] || type;
  };

  const getExperienceLabel = (type) => {
    const levels = {
      no: "Без досвіду",
      junior: "1-3 роки",
      senior: "3+ роки",
    };
    return levels[type] || type;
  };

  const getLanguageLabel = (type) => {
    const langs = {
      bez: "Без чеської",
      bazova: "Базова чеська",
      vilna: "Вільна чеська",
    };
    return langs[type] || type;
  };

  const getHousingLabel = (type) => {
    const options = {
      provide: "Надається житло",
      help: "Допомога з пошуком",
      not: "Не надається",
    };
    return options[type] || type;
  };

  const getGenderAudienceLabel = (value) => {
    switch (value) {
      case "male":
        return "Для чоловіків";
      case "female":
        return "Для жінок";
      case "all":
        return "Для всіх";
      default:
        return value || "";
    }
  };

  const getBooleanLabel = (value, yes = "Є", no = "Немає") => {
    if (value === true) return yes;
    if (value === false) return no;
    return "";
  };

  const detailTags = getJobTags(job);

  const formatDate = (dateString) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return null;
    return date.toLocaleDateString("uk-UA", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="detail-loading">
        <div className="detail-loading-spinner" />
        <p>Завантаження вакансії...</p>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="detail-not-found">
        <AlertCircle size={64} />
        <h2>Вакансію не знайдено</h2>
        <p>Можливо, її було видалено або термін дії минув</p>
        <button onClick={() => navigate("/")} className="detail-back-btn">
          <ArrowLeft size={16} />
          Повернутись до списку
        </button>
      </div>
    );
  }

  const saved = isSaved(job.id);

  return (
    <div className="job-detail-page">
      <div className="job-detail-container">
        <button className="detail-back-button" onClick={() => navigate("/")}>
          <ArrowLeft size={18} />
          <span>Назад до списку</span>
        </button>

        <div className="detail-grid">
          <div className="detail-main">
            <div className="detail-card">
              {job.image_url && (
                <div className="detail-cover-wrap">
                  <img
                    src={job.image_url}
                    alt={job.title || "Фото вакансії"}
                    className="detail-cover-image"
                    loading="lazy"
                  />
                </div>
              )}
              <div className="detail-header">
                <div className="detail-title-section">
                  <h1 className="detail-title">{job.title}</h1>
                  {job.isVip && (
                    <span className="detail-vip-badge">
                      <Award size={14} />
                      VIP
                    </span>
                  )}
                </div>

                <div className="detail-header-actions">
                  <button
                    className={`detail-save-btn ${saved ? "saved" : ""}`}
                    onClick={handleToggleSaved}
                  >
                    <Heart size={20} fill={saved ? "currentColor" : "none"} />
                  </button>
                </div>
              </div>

              <div className="detail-company-row">
                <Building2 size={16} />
                <span className="detail-company">
                  {job.company || "Роботодавець"}
                </span>
              </div>

              <div className="detail-meta-row">
                <div className="detail-meta-grid">
                  <div className="detail-meta-item">
                    <MapPin size={16} />
                    <span>{job.city}</span>
                  </div>

                  <div className="detail-meta-item">
                    <Briefcase size={16} />
                    <span>{job.schedule}</span>
                  </div>

                  <div className="detail-meta-item detail-meta-item--date-views">
                    <Calendar size={14} />
                    <span
                      className={
                        formatJobDate(job.created_at) === "Сьогодні"
                          ? "date-today"
                          : formatJobDate(job.created_at) === "Вчора"
                            ? "date-yesterday"
                            : ""
                      }
                    >
                      {formatJobDate(job.created_at)}
                    </span>
                    <Eye size={14} />
                    <span>{job.views ?? 0}</span>
                  </div>

                  {job.is_top && (
                    <div className="detail-meta-item detail-meta-item--top-badge">
                      <ChevronUp size={14} />
                      <span>TOP</span>
                    </div>
                  )}

                  {(job.views || 0) >= 350 && (
                    <div className="detail-meta-item detail-meta-item--hot-badge">
                      <Flame size={14} />
                      <span>HOT</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="detail-salary-card">
                <DollarSign size={20} />
                <span className="detail-salary-value">
                  {getSalaryDisplay()}
                </span>
              </div>

              <div className="detail-tags">
                {detailTags.map((tag, i) => (
                  <span
                    key={`${tag.label}-${i}`}
                    className={`detail-tag ${tag.color ? `tag--${tag.color}` : ""}`}
                  >
                    {tag.label}
                  </span>
                ))}
              </div>

              <div className="detail-info-section">
                <div className="detail-info-header">
                  <FileText size={16} />
                  <h3>Деталі вакансії</h3>
                </div>
                <div className="detail-info-grid">
                  {(job.contractType || job.contract_type) && (
                    <div className="detail-info-row">
                      <Shield size={16} />
                      <span>
                        Тип контракту:{" "}
                        <strong>
                          {getContractLabel(
                            job.contractType || job.contract_type,
                          )}
                        </strong>
                      </span>
                    </div>
                  )}
                  {(job.workType || job.work_type) && (
                    <div className="detail-info-row">
                      <Building2 size={16} />
                      <span>
                        Тип роботодавця:{" "}
                        <strong>
                          {getWorkTypeLabel(job.workType || job.work_type)}
                        </strong>
                      </span>
                    </div>
                  )}
                  {job.experience && (
                    <div className="detail-info-row">
                      <GraduationCap size={16} />
                      <span>
                        Досвід:{" "}
                        <strong>{getExperienceLabel(job.experience)}</strong>
                      </span>
                    </div>
                  )}
                  {job.language && (
                    <div className="detail-info-row">
                      <Languages size={16} />
                      <span>
                        Мова: <strong>{getLanguageLabel(job.language)}</strong>
                      </span>
                    </div>
                  )}
                  {job.housing && (
                    <div className="detail-info-row">
                      <Home size={16} />
                      <span>
                        Житло: <strong>{getHousingLabel(job.housing)}</strong>
                      </span>
                    </div>
                  )}

                  {job.medical_insurance !== null &&
                    job.medical_insurance !== undefined && (
                      <div className="detail-info-row">
                        <Shield size={16} />
                        <span>
                          Медстраховка:{" "}
                          <strong>
                            {getBooleanLabel(
                              job.medical_insurance,
                              "Є",
                              "Немає",
                            )}
                          </strong>
                        </span>
                      </div>
                    )}

                  {job.advances !== null && job.advances !== undefined && (
                    <div className="detail-info-row">
                      <DollarSign size={16} />
                      <span>
                        Аванси:{" "}
                        <strong>
                          {getBooleanLabel(job.advances, "Є", "Немає")}
                        </strong>
                      </span>
                    </div>
                  )}

                  {job.gender_audience && (
                    <div className="detail-info-row">
                      <Users size={16} />
                      <span>
                        Для кого:{" "}
                        <strong>
                          {getGenderAudienceLabel(job.gender_audience)}
                        </strong>
                      </span>
                    </div>
                  )}

                  {job.remote && (
                    <div className="detail-info-row">
                      <Globe size={16} />
                      <span>
                        <strong>Віддалена робота</strong>
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="detail-description">
                <div className="detail-info-header">
                  <Info size={16} />
                  <h3>Опис вакансії</h3>
                </div>
                <div className="detail-description-content">
                  {job.description && job.description.length > 0 ? (
                    job.description.split("\n").map((line, i) => {
                      if (
                        line.startsWith("Обов'язки:") ||
                        line.startsWith("Вимоги:") ||
                        line.startsWith("Умови:")
                      ) {
                        return (
                          <strong key={i} className="detail-section-title">
                            {line}
                          </strong>
                        );
                      } else if (line.startsWith("•")) {
                        return (
                          <li key={i} className="detail-list-item">
                            {line}
                          </li>
                        );
                      } else if (line.trim() === "") {
                        return <br key={i} />;
                      } else {
                        return <p key={i}>{line}</p>;
                      }
                    })
                  ) : (
                    <p className="detail-no-description">Опис відсутній</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="detail-sidebar">
            <div className="detail-card contacts-card">
              <div className="detail-info-header">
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
                    роботодавця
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
              ) : job.contacts && job.contacts.length > 0 ? (
                <>
                  <div className="detail-contacts-list">
                    {job.contacts.map((contact, i) => (
                      <button
                        key={i}
                        className={`detail-contact-btn ${contact.type}`}
                        onClick={() => handleContactClick(contact)}
                      >
                        {getContactIcon(contact.type)}
                        <span className="job-contact-value">
                          {contact.value}
                        </span>
                        <span className="job-contact-label">
                          ({getContactLabel(contact.type)})
                        </span>
                      </button>
                    ))}
                  </div>
                  <button
                    className="detail-respond-btn"
                    onClick={() => setShowApplyModal(true)}
                  >
                    <Send size={16} />
                    <span>Відгукнутись</span>
                  </button>
                  <p className="detail-contacts-note">
                    Натисніть на контакт для зв'язку
                  </p>
                  <a
                    href="https://t.me/robotacz_cz"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="detail-telegram-btn"
                  >
                    <Send size={16} />
                    <span>Більше вакансій в Telegram</span>
                  </a>
                </>
              ) : (
                <p className="detail-no-contacts">Контакти не додані</p>
              )}
            </div>

            <div className="detail-card author-card">
              <div className="detail-info-header">
                <Users size={16} />
                <h3>Роботодавець</h3>
              </div>
              <Link
                to={`/profile/${employer?.id || job.user_id}`}
                className="detail-author-link"
              >
                <div className="detail-author-avatar">
                  {employer?.avatar_url ? (
                    <img src={employer.avatar_url} alt={employer.name} />
                  ) : (
                    <span>{employer?.name?.charAt(0) || "?"}</span>
                  )}
                </div>
                <div className="detail-author-info">
                  <div className="detail-author-name">
                    {employer?.name || "Користувач"}
                  </div>
                  <div className="detail-author-rating">
                    <Star
                      size={12}
                      fill={employer?.rating > 0 ? "#EF9F27" : "none"}
                      color="#EF9F27"
                    />
                    <span>
                      {employer?.rating > 0
                        ? employer.rating.toFixed(1)
                        : "Немає відгуків"}
                    </span>
                  </div>
                  <div className="detail-author-date">
                    <Calendar size={10} />
                    <span>
                      {employer?.joined_date && formatDate(employer.joined_date)
                        ? `на сайті з ${formatDate(employer.joined_date)}`
                        : "Новий користувач"}
                    </span>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {similarJobs.length > 0 && (
        <div className="detail-similar-section">
          <div className="detail-similar-header">
            <h2>Схожі вакансії</h2>
            <span>{similarJobs.length} знайдено</span>
          </div>

          <div className="detail-similar-list">
            {similarJobs.map((job) => (
              <div
                key={job.id}
                className="similar-card"
                onClick={() => navigate(`/job/${job.id}`)}
              >
                <div className="similar-title">{job.title}</div>

                <div className="similar-company">
                  {job.company} • {job.city}
                </div>

                <div className="similar-meta">
                  {job.work_type && (
                    <span className="similar-badge">
                      {job.work_type === "direct"
                        ? "Прямий роботодавець"
                        : job.work_type === "agency"
                          ? "Через агентство"
                          : job.work_type}
                    </span>
                  )}
                  {job.schedule && (
                    <span className="similar-badge">{job.schedule}</span>
                  )}
                </div>

                {job.salary && (
                  <div className="similar-salary">{job.salary}</div>
                )}

                <div className="similar-footer">
                  <span>{job.views || 0}</span>
                  <span className="similar-view-btn">Дивитись</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Модалка відгуку */}
      {showApplyModal && (
        <div
          className="detail-modal-overlay"
          onClick={() => setShowApplyModal(false)}
        >
          <div className="detail-modal" onClick={(e) => e.stopPropagation()}>
            <div className="detail-modal-header">
              <h3>Відгукнутись на вакансію</h3>
              <button onClick={() => setShowApplyModal(false)}>×</button>
            </div>
            <div className="detail-modal-form">
              <div className="detail-modal-job">
                <strong>{job.title}</strong> — {job.company}, {job.city}
              </div>

              <input
                type="text"
                placeholder="Ваше ім'я *"
                value={applyForm.name}
                onChange={(e) =>
                  setApplyForm({ ...applyForm, name: e.target.value })
                }
              />

              <input
                type="tel"
                placeholder="Номер телефону *"
                value={applyForm.phone}
                onChange={(e) =>
                  setApplyForm({ ...applyForm, phone: e.target.value })
                }
              />

              <div className="detail-contact-method">
                <label>Як з вами зв'язатись?</label>
                <div className="detail-method-buttons">
                  <button
                    type="button"
                    className={`detail-method-btn ${applyForm.contactMethod === "phone" ? "active" : ""}`}
                    onClick={() =>
                      setApplyForm({ ...applyForm, contactMethod: "phone" })
                    }
                    data-method="phone"
                  >
                    <Phone size={14} /> Телефон
                  </button>
                  <button
                    type="button"
                    className={`detail-method-btn ${applyForm.contactMethod === "whatsapp" ? "active" : ""}`}
                    onClick={() =>
                      setApplyForm({ ...applyForm, contactMethod: "whatsapp" })
                    }
                    data-method="whatsapp"
                  >
                    <MessageCircle size={14} /> WhatsApp
                  </button>
                  <button
                    type="button"
                    className={`detail-method-btn ${applyForm.contactMethod === "viber" ? "active" : ""}`}
                    onClick={() =>
                      setApplyForm({ ...applyForm, contactMethod: "viber" })
                    }
                    data-method="viber"
                  >
                    <MessageSquare size={14} /> Viber
                  </button>
                  <button
                    type="button"
                    className={`detail-method-btn ${applyForm.contactMethod === "telegram" ? "active" : ""}`}
                    onClick={() =>
                      setApplyForm({ ...applyForm, contactMethod: "telegram" })
                    }
                    data-method="telegram"
                  >
                    <Send size={14} /> Telegram
                  </button>
                </div>
              </div>

              <textarea
                placeholder="Додаткове повідомлення (необов'язково)"
                rows={3}
                value={applyForm.message}
                onChange={(e) =>
                  setApplyForm({ ...applyForm, message: e.target.value })
                }
              />

              <button onClick={handleSubmitApplication} disabled={isSubmitting}>
                {isSubmitting ? "Відправляється..." : "Надіслати відгук"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default JobDetail;
