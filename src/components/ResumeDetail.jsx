// src/components/ResumeDetail.jsx
import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  Clock,
  Crown,
  FileText,
  GraduationCap,
  Heart,
  Languages,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
  Star,
  User,
} from "lucide-react";
import { useSavedJobs } from "../components/contexts/SavedJobsContext";
import { useResumes } from "../components/contexts/ResumesContext";
import { useAuth } from "../components/contexts/AuthContext";
import { useToast } from "./ToastContainer";
import { formatRelativeDate } from "../utils/dateUtils";
import { supabase } from "../lib/supabase";
import { getVisitorId } from "../utils/visitorId";
import { salaryParts } from "../utils/salary";
import { avatarTone, experienceLabel, languageLabel } from "../utils/resumeLook";
import { useGoBack } from "../utils/useDetailLink";
import DetailSkeleton from "./DetailSkeleton";
import NotFound from "./NotFound";

const card =
  "rounded-[28px] bg-white p-4 shadow-[0_10px_30px_-18px_rgba(4,90,72,0.35)] sm:p-7";

function SectionTitle({ icon: Icon, children }) {
  return (
    <h2 className="mb-4 flex items-center gap-2.5 text-xl font-semibold text-ink">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#DDF7EC] text-emerald-700">
        <Icon size={18} />
      </span>
      {children}
    </h2>
  );
}

function Fact({ icon: Icon, label, value }) {
  if (!value) return null;
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-2xl bg-white p-3">
      <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#DDF7EC] text-emerald-700">
        <Icon size={16} />
      </span>
      <div className="min-w-0 leading-snug">
        <div className="text-sm text-[#48655C]">{label}</div>
        <div className="mt-0.5 break-words text-base font-semibold text-ink">{value}</div>
      </div>
    </div>
  );
}

function ResumeDetail({ onLoginClick, inPanel = false }) {
  const { id } = useParams();
  const goBack = useGoBack();
  const { isSaved, toggleSaved } = useSavedJobs();
  const { resumes, getResumeById } = useResumes();
  const { showToast } = useToast();
  const { user } = useAuth();
  // Зі списку резюме вже завантажене, тому показуємо його одразу
  const [resume, setResume] = useState(
    () => resumes?.find((item) => item.id === id) || null,
  );
  const [candidate, setCandidate] = useState(null);
  const [loading, setLoading] = useState(!resume);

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
        console.log("Цей браузер вже переглядав це резюме");
        return;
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
    } catch (error) {
      console.error("Error incrementing view count:", error);
    }
  };

  useEffect(() => {
    const fetchResume = async () => {
      if (id) {
        await incrementViewCount(id, "resumes");
      }

      const foundResume = await getResumeById(id);
      setResume(foundResume || null);

      if (foundResume?.user_id) {
        const { data: profileData, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", foundResume.user_id)
          .single();

        if (!error && profileData) {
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

  if (loading) {
    return (
      <div className={inPanel ? "" : "min-h-screen pt-10"}>
        <DetailSkeleton />
      </div>
    );
  }

  if (!resume) {
    return (
      <NotFound
        title="Резюме не знайдено"
        text="Можливо, кандидат уже знайшов роботу й видалив його."
      />
    );
  }

  const saved = isSaved(resume.id);
  const salary = salaryParts(resume.salary);
  const Shell = inPanel ? "div" : "main";

  return (
    <Shell
      className={
        inPanel
          ? "px-3 pb-10 pt-4 sm:px-6"
          : "under-header min-h-screen bg-[linear-gradient(180deg,#BDF3E0_0,#F2FAF7_420px)] px-3 pb-8 pt-24 sm:px-6 sm:pt-28"
      }
    >
      <div className="mx-auto w-full max-w-[1200px] text-ink">
        {!inPanel && (
          <button
            type="button"
            onClick={goBack}
            className="back-btn mb-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-[15px] font-semibold shadow-[0_6px_18px_-10px_rgba(4,90,72,0.5)] transition hover:text-emerald-700"
          >
            <ArrowLeft size={18} />
            Назад
          </button>
        )}

        <div className="grid min-w-0 gap-4 lg:grid-cols-[1fr_360px] xl:gap-6">
          <article className={`min-w-0 ${card}`}>
            <div className="flex items-start gap-4">
              <span
                aria-hidden="true"
                className={`hidden h-[72px] w-[72px] shrink-0 place-items-center rounded-full text-[30px] font-bold sm:grid ${avatarTone(resume.name)}`}
              >
                {resume.name?.trim().charAt(0).toUpperCase() || "?"}
              </span>
              <div className="min-w-0 flex-1">
                <h1 className="break-words text-[25px] font-bold leading-tight tracking-[-0.03em] sm:text-4xl">
                  {resume.title}
                </h1>
                <p className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-base text-[#48655C]">
                  <span className="font-semibold text-ink">{resume.name}</span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={16} />
                    {resume.city}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar size={16} />
                    {formatRelativeDate(resume.created_at || resume.date)}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleSaved}
                aria-pressed={saved}
                aria-label={saved ? "Видалити з обраного" : "Додати в обране"}
                className={`heart-btn grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#EEF4F2] transition hover:bg-[#FCE4EC] hover:text-rose-600 ${
                  saved ? "text-rose-600" : "text-[#48655C]"
                }`}
              >
                <Heart size={22} fill={saved ? "currentColor" : "none"} />
              </button>
            </div>

            {resume.isVip && (
              <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#FFD75E] px-3 py-1.5 text-sm font-semibold">
                <Crown size={15} />
                Преміум
              </span>
            )}

            {salary.amount && (
              <p className="mt-6 flex flex-wrap items-baseline gap-x-2.5">
                <span className="text-lg text-[#48655C]">Хоче</span>
                <span className="text-[32px] font-bold leading-tight tracking-[-0.015em] text-emerald-700 [word-spacing:0.08em] sm:text-[40px]">
                  {salary.amount}
                </span>
                <span className="text-lg text-[#48655C]">{salary.period}</span>
              </p>
            )}

            <div className="mt-5 grid gap-3 rounded-[24px] bg-[#F2FAF7] p-4 sm:grid-cols-2 sm:p-5">
              <Fact icon={Briefcase} label="Досвід" value={experienceLabel(resume.experience)} />
              <Fact icon={Languages} label="Чеська мова" value={languageLabel(resume.language)} />
              <Fact icon={GraduationCap} label="Освіта" value={resume.education} />
              <Fact icon={Clock} label="Графік" value={resume.schedule} />
            </div>

            {resume.skills?.length > 0 && (
              <section className="mt-7">
                <SectionTitle icon={Sparkles}>Навички</SectionTitle>
                <div className="flex flex-wrap gap-2">
                  {resume.skills.map((skill, i) => (
                    <span
                      key={i}
                      className="rounded-full bg-[#DDF7EC] px-3.5 py-2 text-[15px] font-medium leading-tight"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {resume.description && (
              <section className="mt-7">
                <SectionTitle icon={FileText}>Про себе</SectionTitle>
                <div className="grid max-w-[68ch] gap-3 text-base leading-7 text-[#23463B]">
                  {resume.description
                    .split("\n")
                    .filter((line) => line.trim())
                    .map((line, i) => (
                      <p key={i} className="break-words">
                        {line}
                      </p>
                    ))}
                </div>
              </section>
            )}
          </article>

          <aside
              className={`grid gap-4 lg:sticky lg:self-start ${inPanel ? 'lg:top-20' : 'lg:top-24'}`}
            >
            <section className={card}>
              <SectionTitle icon={Phone}>Контакти</SectionTitle>
              {!user ? (
                <div className="rounded-[24px] bg-[#FFF8E1] p-5 text-center">
                  <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-white text-amber-600">
                    <Lock size={22} />
                  </span>
                  <p className="text-base font-semibold">
                    Увійдіть, щоб побачити телефон кандидата
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (onLoginClick) onLoginClick();
                      else showToast("🔐 Будь ласка, увійдіть в акаунт", "info", 3000);
                    }}
                    className="brand-gradient mt-4 min-h-12 w-full rounded-2xl px-4 text-base font-semibold text-white transition"
                  >
                    Увійти в акаунт
                  </button>
                </div>
              ) : resume.contacts?.length > 0 ? (
                <div className="grid gap-2">
                  {resume.contacts.map((contact, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleContactClick(contact)}
                      className="press flex min-h-14 min-w-0 items-center gap-3 rounded-2xl bg-[#EFFAF6] px-4 text-left font-semibold transition hover:bg-[#D5F6E9]"
                    >
                      <span className="shrink-0 text-emerald-700">
                        {getContactIcon(contact.type)}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{contact.value}</span>
                      <span className="shrink-0 text-sm font-normal text-[#48655C]">
                        {getContactLabel(contact.type)}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-[15px] text-[#48655C]">Контакти не додані</p>
              )}
            </section>

            <section className={card}>
              <SectionTitle icon={User}>Кандидат</SectionTitle>
              <Link
                to={`/profile/${candidate?.id || resume.user_id}`}
                className="flex min-w-0 items-center gap-3 rounded-[24px] bg-[#F2FAF7] p-3 transition hover:bg-[#DDF7EC]"
              >
                <span
                  className={`grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full text-xl font-bold ${avatarTone(candidate?.name || resume.name)}`}
                >
                  {candidate?.avatar_url ? (
                    <img
                      src={candidate.avatar_url}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (candidate?.name || resume.name)?.charAt(0) || "?"
                  )}
                </span>
                <span className="min-w-0 flex-1 text-sm text-[#48655C]">
                  <span className="block truncate text-base font-semibold text-ink">
                    {candidate?.name || resume.name}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Star
                      size={13}
                      fill={candidate?.rating > 0 ? "#EF9F27" : "none"}
                      color="#EF9F27"
                    />
                    {candidate?.rating > 0
                      ? candidate.rating.toFixed(1)
                      : "Немає відгуків"}
                  </span>
                  <span className="block truncate">
                    {candidate?.joined_date
                      ? `на сайті з ${new Date(candidate.joined_date).toLocaleDateString("uk-UA")}`
                      : "Новий користувач"}
                  </span>
                </span>
              </Link>
            </section>
          </aside>
        </div>
      </div>
    </Shell>
  );
}

export default ResumeDetail;
