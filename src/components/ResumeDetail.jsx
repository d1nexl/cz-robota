// src/components/ResumeDetail.jsx
import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  Clock,
  Crown,
  GraduationCap,
  Heart,
  Languages,
  MapPin,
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
import ActionBar from "./detail/ActionBar";
import ContactCard from "./detail/ContactCard";
import DetailCover from "./detail/DetailCover";
import PersonCard from "./detail/PersonCard";
import RichText from "./detail/RichText";
import { CoverButton, Facts, SectionTitle, Tags, card } from "./detail/parts";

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
  const facts = [
    {
      icon: Briefcase,
      label: "Досвід",
      value: experienceLabel(resume.experience)?.replace(/^Досвід (.)/, (_, first) => first.toUpperCase()),
      look: "strong",
      wide: true,
    },
    { icon: Languages, label: "Чеська мова", value: languageLabel(resume.language) },
    { icon: GraduationCap, label: "Освіта", value: resume.education },
    { icon: Clock, label: "Графік", value: resume.schedule },
  ].filter((item) => item.value);

  const login = () => {
    if (onLoginClick) onLoginClick();
    else showToast("🔐 Будь ласка, увійдіть в акаунт", "info", 3000);
  };
  const showContacts = () =>
    document
      .getElementById("resume-contacts")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });

  return (
    <Shell
      className={
        inPanel
          ? "px-3 pt-4 sm:px-6"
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

        <div className="grid min-w-0 gap-4 pb-6 lg:grid-cols-[1fr_360px] xl:gap-6">
          <div className="grid min-w-0 content-start gap-4 xl:gap-5">
            <DetailCover
              vip={resume.isVip}
              badge={
                <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className={`grid h-[72px] w-[72px] shrink-0 place-items-center rounded-full text-[32px] font-bold ring-4 ring-white/80 ${avatarTone(resume.name)}`}
                  >
                    {resume.name?.trim().charAt(0).toUpperCase() || "?"}
                  </span>
                  {resume.isVip && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD75E] px-3 py-1.5 text-sm font-semibold text-ink">
                      <Crown size={15} />
                      Преміум
                    </span>
                  )}
                </div>
              }
              actions={
                <CoverButton
                  label={saved ? "Видалити з обраного" : "Зберегти"}
                  pressed={saved}
                  danger
                  onClick={handleToggleSaved}
                  className="heart-btn"
                >
                  <Heart size={21} fill={saved ? "currentColor" : "none"} />
                </CoverButton>
              }
              title={resume.title}
              byline={resume.name}
              chips={resume.city ? [{ icon: MapPin, text: resume.city }] : []}
              payPrefix={salary.amount ? "Хоче" : ""}
              pay={salary}
              meta={
                <span className="inline-flex items-center gap-1.5">
                  <Calendar size={16} />
                  {formatRelativeDate(resume.created_at || resume.date)}
                </span>
              }
            />

            {(facts.length > 0 || resume.skills?.length > 0) && (
              <section className={card}>
                <SectionTitle>Що вміє</SectionTitle>
                <Facts items={facts} />
                <Tags tags={resume.skills} />
              </section>
            )}

            {resume.description && (
              <section className={card}>
                <SectionTitle>Про себе</SectionTitle>
                <RichText text={resume.description} />
              </section>
            )}
          </div>

          <aside
            className={`grid content-start gap-4 lg:sticky lg:self-start xl:gap-5 ${inPanel ? "lg:top-20" : "lg:top-24"}`}
          >
            <ContactCard
              id="resume-contacts"
              contacts={resume.contacts}
              unlocked={Boolean(user)}
              onLogin={login}
              lockedText="Телефон кандидата бачать лише ті, хто увійшов в акаунт."
            />
            <PersonCard
              title="Кандидат"
              person={candidate}
              userId={resume.user_id}
              fallbackName={resume.name}
            />
          </aside>
        </div>
      </div>

      {inPanel && (
        <ActionBar
          contacts={resume.contacts}
          unlocked={Boolean(user)}
          onLogin={login}
          onContacts={showContacts}
        />
      )}
    </Shell>
  );
}

export default ResumeDetail;
