// Profile.jsx
import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Phone,
  Calendar,
  MapPin,
  Briefcase,
  FileText,
  Star,
  Shield,
  MessageCircle,
  Building2,
  UserCheck,
  Camera,
  Send,
  Award,
  ThumbsUp,
  Trash2,
  AlertCircle,
  X,
  Settings,
  Edit2,
  UserCog,
  PenSquare,
  Crown,
  Users,
  Heart,
  Share2,
  Bookmark,
  CheckCircle,
  Globe,
  Sparkles,
  Clock,
  TrendingUp,
  Zap,
  Eye,
  BarChart3,
} from "lucide-react";
import { useAuth } from "../components/contexts/AuthContext";
import { useToast } from "./ToastContainer";
import { supabase } from "../lib/supabase";
import ShareModal from "./ShareModal";
import "./Profile.css";

function getInitials(name) {
  if (!name) return "?";
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function formatPhoneNumber(phone) {
  if (!phone) return phone;
  let cleaned = phone.replace(/\D/g, "");
  const hasPlus = phone.trim().startsWith("+");
  if (!cleaned) return phone;
  if (!hasPlus && cleaned.startsWith("0")) {
    cleaned = cleaned.substring(1);
  }
  const groups = [];
  let remaining = cleaned;
  if (remaining.length >= 3) {
    groups.push(remaining.slice(0, 3));
    remaining = remaining.slice(3);
  } else {
    groups.push(remaining);
    remaining = "";
  }
  while (remaining.length > 0) {
    const groupSize = remaining.length >= 3 ? 3 : remaining.length;
    groups.push(remaining.slice(0, groupSize));
    remaining = remaining.slice(groupSize);
  }
  const formatted = groups.join(" ");
  return hasPlus ? `+${formatted}` : formatted;
}

const handlePhoneClick = (phone) => {
  const cleanPhone = phone.replace(/\D/g, "");
  window.location.href = `tel:+${cleanPhone}`;
};

const handleEmailClick = (email) => {
  window.location.href = `mailto:${email}`;
};

function isUserOnline(profile) {
  if (!profile?.isOnline || !profile?.lastSeen) return false;

  const lastSeenTime = new Date(profile.lastSeen).getTime();
  const now = Date.now();
  const diffMs = now - lastSeenTime;

  return diffMs <= 2 * 60 * 1000;
}

function formatLastSeen(lastSeen) {
  if (!lastSeen) return "був у мережі давно";

  const date = new Date(lastSeen);
  const now = new Date();

  const diffMs = now - date;
  const diffMinutes = Math.floor(diffMs / (1000 * 60));

  if (diffMinutes < 1) return "в мережі зараз";
  if (diffMinutes < 60) return `був у мережі ${diffMinutes} хв тому`;

  const isToday = date.toDateString() === now.toDateString();

  if (isToday) {
    return `був у мережі сьогодні о ${date.toLocaleTimeString("uk-UA", {
      hour: "2-digit",
      minute: "2-digit",
    })}`;
  }

  return `був у мережі ${date.toLocaleDateString("uk-UA", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })} о ${date.toLocaleTimeString("uk-UA", {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

function Profile({ onNavigate, onAddPostClick, onSettingsClick, profileData }) {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const isVerySmallScreen = window.innerWidth <= 400;

  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const fileInputRef = useRef(null);

  const [privacySettings, setPrivacySettings] = useState({
    showEmail: false,
    showPhone: false,
    showLocation: false,
    showSocial: false,
  });
  const [tempPrivacySettings, setTempPrivacySettings] = useState(null);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  const [reviewText, setReviewText] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviews, setReviews] = useState([]);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const [showPostsModal, setShowPostsModal] = useState(false);
  const [userPosts, setUserPosts] = useState([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);
  const [postToDelete, setPostToDelete] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [showEditBio, setShowEditBio] = useState(false);
  const [tempBio, setTempBio] = useState("");
  const [showEditSkills, setShowEditSkills] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [tempSkills, setTempSkills] = useState([]);
  const [newSkill, setNewSkill] = useState("");
  const [activeTab, setActiveTab] = useState("about");

  const fetchUserPostsCount = async (targetUserId) => {
    try {
      const { count: jobsCount, error: jobsError } = await supabase
        .from("jobs")
        .select("*", { count: "exact", head: true })
        .eq("user_id", targetUserId);

      if (jobsError) console.error("Error counting jobs:", jobsError);

      const { count: resumesCount, error: resumesError } = await supabase
        .from("resumes")
        .select("*", { count: "exact", head: true })
        .eq("user_id", targetUserId);

      if (resumesError) console.error("Error counting resumes:", resumesError);

      return (jobsCount || 0) + (resumesCount || 0);
    } catch (error) {
      console.error("Error fetching posts count:", error);
      return 0;
    }
  };

  const fetchUserPosts = async (targetUserId) => {
    setIsLoadingPosts(true);
    try {
      const { data: jobs, error: jobsError } = await supabase
        .from("jobs")
        .select("*")
        .eq("user_id", targetUserId)
        .order("created_at", { ascending: false });

      if (jobsError) console.error("Error fetching jobs:", jobsError);

      const { data: resumes, error: resumesError } = await supabase
        .from("resumes")
        .select("*")
        .eq("user_id", targetUserId)
        .order("created_at", { ascending: false });

      if (resumesError) console.error("Error fetching resumes:", resumesError);

      const formattedJobs = (jobs || []).map((job) => ({
        id: job.id,
        title: job.title,
        type: "job",
        typeLabel: "Вакансія",
        created_at: job.created_at,
        views: job.views || 0, // ← views вже актуальні
        icon: "Briefcase",
      }));

      const formattedResumes = (resumes || []).map((resume) => ({
        id: resume.id,
        title: resume.title,
        type: "resume",
        typeLabel: "Резюме",
        created_at: resume.created_at,
        views: resume.views || 0, // ← views вже актуальні
        icon: "User",
      }));

      const allPosts = [...formattedJobs, ...formattedResumes].sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at),
      );

      setUserPosts(allPosts);
    } catch (error) {
      console.error("Error fetching user posts:", error);
    } finally {
      setIsLoadingPosts(false);
    }
  };
  const handleDeletePost = async () => {
    if (!postToDelete) return;

    try {
      let error;
      if (postToDelete.type === "job") {
        const { error: deleteError } = await supabase
          .from("jobs")
          .delete()
          .eq("id", postToDelete.id);
        error = deleteError;
      } else {
        const { error: deleteError } = await supabase
          .from("resumes")
          .delete()
          .eq("id", postToDelete.id);
        error = deleteError;
      }

      if (error) throw error;

      setUserPosts((prev) => prev.filter((p) => p.id !== postToDelete.id));

      const newCount = userPosts.length - 1;
      setProfile((prev) => ({
        ...prev,
        stats: { ...prev.stats, jobsPosted: newCount },
      }));

      showToast("Оголошення успішно видалено!", "success", 2000);
    } catch (error) {
      console.error("Error deleting post:", error);
      showToast("Помилка при видаленні оголошення", "error", 2000);
    } finally {
      setShowDeleteConfirm(false);
      setPostToDelete(null);
    }
  };

  const handleStatsClick = async () => {
    const targetUserId = userId || currentUser?.id;
    if (targetUserId) {
      await fetchUserPosts(targetUserId);
      setShowPostsModal(true);
    }
  };

  useEffect(() => {
    const fetchProfile = async () => {
      const targetUserId = userId || currentUser?.id;
      if (!targetUserId) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      try {
        const { data: profileData, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", targetUserId)
          .single();

        if (error && error.code !== "PGRST116") {
          console.error("Error fetching profile:", error);
        }

        let profileObject;

        let isAdmin = false;
        if (profileData) {
          const { data: adminData, error: adminError } = await supabase
            .from("admins")
            .select("user_id")
            .eq("user_id", targetUserId)
            .maybeSingle();

          if (!adminError && adminData) {
            isAdmin = true;
          }
        }

        if (profileData) {
          let savedPrivacy = {
            showEmail: true,
            showPhone: true,
            showLocation: true,
            showSocial: false,
          };
          if (profileData?.privacy_settings) {
            savedPrivacy = profileData.privacy_settings;
          }

          const { data: reviewsData } = await supabase
            .from("profile_reviews")
            .select("rating")
            .eq("profile_id", targetUserId);

          let avgRating = 0;
          if (reviewsData && reviewsData.length > 0) {
            const sum = reviewsData.reduce((acc, rev) => acc + rev.rating, 0);
            avgRating = sum / reviewsData.length;
          }

          const userPostsCount = await fetchUserPostsCount(targetUserId);

          profileObject = {
            id: targetUserId,
            name: profileData.name || `Користувач ${targetUserId.slice(0, 8)}`,
            email: profileData.email || "",
            phone: profileData.phone || "",
            location: profileData.location || "",
            bio: profileData.bio || "",
            experience: profileData.experience || "",
            skills: profileData.skills || [],
            joinedDate: profileData.joined_date || new Date().toISOString(),
            role: profileData.role || "jobseeker",
            isAdmin: isAdmin,
            avatarUrl: profileData.avatar_url || null,
            socialLinks: profileData.social_links || {},
            isOnline: profileData.is_online || false,
            lastSeen: profileData.last_seen || null,
            stats: {
              jobsPosted: userPostsCount,
              responses: profileData.responses || 0,
              reviews: reviewsData?.length || 0,
              rating: avgRating,
              profileViews: profileData.profile_views || 0,
            },
            lastNameChange:
              profileData.last_name_change || new Date().toISOString(),
          };

          if (profileData?.privacy_settings) {
            setPrivacySettings(profileData.privacy_settings);
          } else {
            setPrivacySettings({
              showEmail: false,
              showPhone: false,
              showLocation: false,
              showSocial: false,
            });
          }
        } else {
          profileObject = {
            id: targetUserId,
            name: `Користувач ${targetUserId.slice(0, 8)}`,
            email: "",
            phone: "",
            location: "",
            bio: "",
            experience: "",
            skills: [],
            joinedDate: new Date().toISOString(),
            role: "jobseeker",
            isAdmin: false,
            avatarUrl: null,
            socialLinks: {},
            isOnline: false,
            lastSeen: null,
            stats: {
              jobsPosted: 0,
              responses: 0,
              reviews: 0,
              rating: 0,
              profileViews: 0,
            },
            lastNameChange: new Date().toISOString(),
          };
        }

        setProfile(profileObject);
        setTempBio(profileObject.bio);
        setTempSkills([...profileObject.skills]);

        if (profileObject.avatarUrl) {
          setAvatarPreview(profileObject.avatarUrl);
        }

        await fetchReviews(targetUserId);
      } catch (error) {
        console.error("Error in fetchProfile:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, [userId, currentUser?.id]);

  useEffect(() => {
    if (showPostsModal) {
      document.body.style.overflow = "hidden";
      document.body.style.position = "fixed";
      document.body.style.width = "100%";
    } else {
      document.body.style.overflow = "";
      document.body.style.position = "";
      document.body.style.width = "";
    }

    return () => {
      document.body.style.overflow = "";
      document.body.style.position = "";
      document.body.style.width = "";
    };
  }, [showPostsModal]);

  const fetchReviews = async (targetUserId) => {
    try {
      const { data, error } = await supabase
        .from("profile_reviews")
        .select("*, reviewer:reviewer_id(name, avatar_url)")
        .eq("profile_id", targetUserId)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const formattedReviews = data.map((review) => ({
        id: review.id,
        reviewerId: review.reviewer_id,
        author: review.reviewer?.name || "Користувач",
        authorAvatar: review.reviewer?.avatar_url,
        rating: review.rating,
        text: review.text,
        date: new Date(review.created_at).toLocaleDateString("uk-UA", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      }));

      setReviews(formattedReviews);
    } catch (error) {
      console.error("Error fetching reviews:", error);
    }
  };

  const checkIfUserReviewed = async (targetUserId) => {
    if (!currentUser) return false;

    try {
      const { data, error } = await supabase
        .from("profile_reviews")
        .select("id")
        .eq("reviewer_id", currentUser.id)
        .eq("profile_id", targetUserId)
        .maybeSingle();

      if (error) throw error;
      return !!data;
    } catch (error) {
      console.error("Error checking review:", error);
      return false;
    }
  };

  useEffect(() => {
    setIsOwnProfile(userId === currentUser?.id || (!userId && currentUser));
  }, [userId, currentUser?.id]);

  const openPrivacyModal = () => {
    const currentProfile = profileData || profile;

    const canShowEmail =
      currentProfile?.email && currentProfile.email.trim() !== "";
    const canShowPhone =
      currentProfile?.phone && currentProfile.phone.trim() !== "";
    const canShowLocation =
      currentProfile?.location && currentProfile.location.trim() !== "";

    setTempPrivacySettings({
      showEmail: canShowEmail ? privacySettings.showEmail : false,
      showPhone: canShowPhone ? privacySettings.showPhone : false,
      showLocation: canShowLocation ? privacySettings.showLocation : false,
      showSocial: privacySettings.showSocial || false,
    });
    setShowPrivacyModal(true);
  };

  const savePrivacySettings = async () => {
    if (!tempPrivacySettings) return;

    try {
      const { error } = await supabase
        .from("profiles")
        .update({ privacy_settings: tempPrivacySettings })
        .eq("id", profile.id);

      if (error) throw error;

      setPrivacySettings(tempPrivacySettings);
      setShowPrivacyModal(false);
      showToast("Налаштування конфіденційності збережено", "success", 2000);
    } catch (error) {
      console.error("Error saving privacy settings:", error);
      showToast("Помилка при збереженні налаштувань", "error", 2000);
    }
  };

  const handleAddReview = async () => {
    if (!reviewText.trim()) {
      showToast("Будь ласка, напишіть відгук", "error", 5000);
      return;
    }

    if (!currentUser) {
      showToast("Увійдіть в акаунт, щоб залишити відгук", "error", 5000);
      return;
    }

    const hasReviewed = await checkIfUserReviewed(profile.id);
    if (hasReviewed) {
      showToast("Ви вже залишили відгук цьому користувачу", "warning", 5000);
      return;
    }

    setIsSubmittingReview(true);

    try {
      const { error } = await supabase.from("profile_reviews").insert({
        reviewer_id: currentUser.id,
        profile_id: profile.id,
        rating: reviewRating,
        text: reviewText,
        created_at: new Date().toISOString(),
      });

      if (error) throw error;

      await fetchReviews(profile.id);

      const { data: reviewsData } = await supabase
        .from("profile_reviews")
        .select("rating")
        .eq("profile_id", profile.id);

      if (reviewsData && reviewsData.length > 0) {
        const sum = reviewsData.reduce((acc, rev) => acc + rev.rating, 0);
        const avgRating = sum / reviewsData.length;
        setProfile((prev) => ({
          ...prev,
          stats: {
            ...prev.stats,
            rating: avgRating,
            reviews: reviewsData.length,
          },
        }));
      }

      setReviewText("");
      setReviewRating(5);
      showToast("Відгук додано!", "success", 2000);
    } catch (error) {
      console.error("Error adding review:", error);
      showToast("Помилка при додаванні відгуку", "error", 2000);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    try {
      const { error } = await supabase
        .from("profile_reviews")
        .delete()
        .eq("id", reviewId)
        .eq("reviewer_id", currentUser.id);

      if (error) throw error;

      await fetchReviews(profile.id);

      const { data: reviewsData } = await supabase
        .from("profile_reviews")
        .select("rating")
        .eq("profile_id", profile.id);

      let avgRating = 0;
      if (reviewsData && reviewsData.length > 0) {
        const sum = reviewsData.reduce((acc, rev) => acc + rev.rating, 0);
        avgRating = sum / reviewsData.length;
      }

      setProfile((prev) => ({
        ...prev,
        stats: {
          ...prev.stats,
          rating: avgRating,
          reviews: reviewsData?.length || 0,
        },
      }));

      showToast("Відгук видалено", "success", 5000);
    } catch (error) {
      console.error("Error deleting review:", error);
      showToast("Помилка при видаленні відгуку", "error", 2000);
    }
  };

  const handleAvatarClick = () => {
    if (isOwnProfile) {
      fileInputRef.current?.click();
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showToast("Файл занадто великий. Максимум 2MB", "error", 2000);
      return;
    }
    if (!file.type.startsWith("image/")) {
      showToast("Будь ласка, оберіть зображення", "error", 2000);
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      const avatarData = reader.result;
      setAvatarPreview(avatarData);

      const { error } = await supabase
        .from("profiles")
        .update({ avatar_url: avatarData })
        .eq("id", profile.id);

      if (error) {
        console.error("Error saving avatar:", error);
        showToast("Помилка при збереженні аватара", "error", 2000);
      } else {
        showToast("Аватар успішно оновлено!", "success", 2000);
      }
    };
    reader.readAsDataURL(file);
  };

  const updateBio = async () => {
    if (!isOwnProfile) return;

    try {
      const { error } = await supabase
        .from("profiles")
        .update({ bio: tempBio })
        .eq("id", profile.id);

      if (error) throw error;

      setProfile((prev) => ({ ...prev, bio: tempBio }));
      setShowEditBio(false);
      showToast("Біографію оновлено", "success", 2000);
    } catch (error) {
      console.error("Error updating bio:", error);
      showToast("Помилка при оновленні", "error", 2000);
    }
  };

  const updateSkills = async () => {
    if (!isOwnProfile) return;

    try {
      const { error } = await supabase
        .from("profiles")
        .update({ skills: tempSkills })
        .eq("id", profile.id);

      if (error) throw error;

      setProfile((prev) => ({ ...prev, skills: tempSkills }));
      setShowEditSkills(false);
      showToast("Навички оновлено", "success", 2000);
    } catch (error) {
      console.error("Error updating skills:", error);
      showToast("Помилка при оновленні", "error", 2000);
    }
  };

  const addSkill = () => {
    if (newSkill.trim() && !tempSkills.includes(newSkill.trim())) {
      setTempSkills([...tempSkills, newSkill.trim()]);
      setNewSkill("");
    }
  };

  const removeSkill = (skillToRemove) => {
    setTempSkills(tempSkills.filter((s) => s !== skillToRemove));
  };

  const isFieldFilled = (fieldName) => {
    const currentProfile = profileData || profile;

    let actualField = fieldName;
    if (fieldName === "showEmail") actualField = "email";
    if (fieldName === "showPhone") actualField = "phone";
    if (fieldName === "showLocation") actualField = "location";

    switch (actualField) {
      case "email":
        return currentProfile?.email && currentProfile.email.trim() !== "";
      case "phone":
        return currentProfile?.phone && currentProfile.phone.trim() !== "";
      case "location":
        return (
          currentProfile?.location && currentProfile.location.trim() !== ""
        );
      default:
        return false;
    }
  };

  const handlePrivacyToggle = (field, value) => {
    if (value && !isFieldFilled(field)) {
      let fieldName = "";
      if (field === "showEmail") fieldName = "Email";
      if (field === "showPhone") fieldName = "Телефон";
      if (field === "showLocation") fieldName = "Місто";
      showToast(
        `Спочатку заповніть поле ${fieldName} в налаштуваннях профілю`,
        "warning",
        3000,
      );
      return;
    }
    setTempPrivacySettings((prev) => ({ ...prev, [field]: value }));
  };

  const showOnlineIndicator = isUserOnline(profile);
  const lastSeenLabel = formatLastSeen(profile?.lastSeen);

  if (isLoading) {
    return (
      <div className="profile-loading">
        <div className="profile-loading-spinner" />
        <p>Завантаження профілю...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="profile-error">
        <Sparkles size={48} />
        <h2>Профіль не знайдено</h2>
        <p>Користувача з таким ID не існує</p>
        <button
          className="profile-error-btn"
          onClick={() => onNavigate("home", "vacancies")}
        >
          Повернутись на головну
        </button>
      </div>
    );
  }

  const isAdmin = profile.isAdmin || profile.role === "admin";
  const isEmployer = profile.role === "employer";

  const profileUrl = `${window.location.origin}/profile/${profile.id}`;
  const profileShareTitle = `Профіль ${profile.name} на Robota-CZ`;

  const profileRoleLabel = isEmployer ? "Роботодавець" : "Шукач роботи";
  const profileRoleIcon = isEmployer ? (
    <Building2 size={14} />
  ) : (
    <UserCheck size={14} />
  );
  const profileRoleColor = isEmployer ? "#10b981" : "#3b82f6";

  const renderStars = (rating) => {
    return (
      <div className="profile-star-display">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={16}
            fill={star <= rating ? "#f59e0b" : "none"}
            stroke="#f59e0b"
            strokeWidth={1.5}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="profile-page">
      <div className="profile-container">
        {/* Hero Section */}
        <div className="profile-hero profile-hero-minimal">
          <div className="profile-hero-top-actions">
            {isOwnProfile && (
              <button
                className="profile-hero-settings-btn"
                onClick={() => onSettingsClick?.()}
                aria-label="Налаштування профілю"
                title="Налаштування профілю"
              >
                <Settings size={18} />
              </button>
            )}

            <button
              className="profile-hero-share-btn"
              onClick={() => setShareOpen(true)}
              aria-label="Поділитися профілем"
              title="Поділитися профілем"
            >
              <Share2 size={18} />
            </button>
          </div>

          <div className="profile-hero-bg">
            <div className="profile-hero-bg-gradient" />
          </div>

          <div className="profile-hero-content">
            <div className="profile-hero-main">
              <div className="profile-hero-left">
                <div className="profile-avatar-section">
                  <div
                    className={`profile-avatar-wrapper ${isOwnProfile ? "editable" : ""}`}
                    onClick={handleAvatarClick}
                  >
                    {avatarPreview ? (
                      <img
                        src={avatarPreview}
                        alt={profile.name}
                        className="profile-avatar-img"
                      />
                    ) : (
                      <div className="profile-avatar-placeholder">
                        <span className="profile-avatar-initials">
                          {getInitials(profile.name)}
                        </span>
                      </div>
                    )}
                    {isOwnProfile && (
                      <div className="profile-avatar-overlay">
                        <Camera size={20} />
                      </div>
                    )}
                    {showOnlineIndicator && (
                      <div className="profile-online-indicator" />
                    )}
                  </div>

                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleAvatarChange}
                    accept="image/*"
                    style={{ display: "none" }}
                  />
                </div>

                <div className="profile-info-section profile-info-section-left">
                  <div className="profile-name-row">
                    <h1 className="profile-name">{profile.name}</h1>

                    <div className="profile-badges-row">
                      <div
                        className="profile-role-badge"
                        style={{
                          background: `${profileRoleColor}15`,
                          color: profileRoleColor,
                          borderColor: `${profileRoleColor}25`,
                        }}
                      >
                        {profileRoleIcon}
                        {profileRoleLabel}
                      </div>

                      {isAdmin && (
                        <div
                          className="profile-role-badge profile-team-badge"
                          style={{
                            background: "#6366f115",
                            color: "#6366f1",
                            borderColor: "#6366f125",
                          }}
                        >
                          <Crown size={14} />
                          Команда Robota-CZ
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="profile-hero-right">
                <div className="profile-hero-secondary profile-hero-secondary-right">
                  <div className="profile-joined-box">
                    <Calendar size={14} />
                    <span>
                      на сайті з{" "}
                      {new Date(profile.joinedDate).toLocaleDateString(
                        "uk-UA",
                        {
                          month: "long",
                          year: "numeric",
                        },
                      )}
                    </span>
                  </div>

                  <div className="profile-last-seen-box">
                    <Clock size={14} />
                    <span>
                      {showOnlineIndicator ? "в мережі зараз" : lastSeenLabel}
                    </span>
                  </div>

                  {profile.location && privacySettings.showLocation && (
                    <div className="profile-hero-location">
                      <MapPin size={14} />
                      <span>{profile.location}</span>
                    </div>
                  )}
                </div>

                <div className="profile-actions-row profile-actions-row-minimal profile-actions-row-desktop-hidden">
                  {isOwnProfile && (
                    <button
                      className="profile-action-btn primary"
                      onClick={() => onSettingsClick?.()}
                    >
                      <Edit2 size={16} />
                      Редагувати профіль
                    </button>
                  )}

                  <button
                    className="profile-action-btn secondary"
                    onClick={() => setShareOpen(true)}
                  >
                    <Share2 size={16} />
                    Поділитися профілем
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="profile-stats-grid profile-stats-grid-single">
          <div className="profile-stat-card" onClick={handleStatsClick}>
            <div className="profile-stat-icon">
              <FileText size={20} />
            </div>
            <div className="profile-stat-content">
              <div className="profile-stat-value">
                {profile.stats.jobsPosted}
              </div>
              <div className="profile-stat-label">Активних оголошень</div>
            </div>
          </div>

          <div
            className="profile-stat-card"
            onClick={() => setActiveTab("reviews")}
          >
            <div className="profile-stat-icon">
              <Star size={20} />
            </div>
            <div className="profile-stat-content">
              <div className="profile-stat-value">{profile.stats.reviews}</div>
              <div className="profile-stat-label">Відгуків</div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="profile-tabs">
          <button
            className={`profile-tab ${activeTab === "about" ? "active" : ""}`}
            onClick={() => setActiveTab("about")}
          >
            <User size={16} />
            {isVerySmallScreen ? "Про" : "Про мене"}
          </button>

          <button
            className={`profile-tab ${activeTab === "info" ? "active" : ""}`}
            onClick={() => setActiveTab("info")}
          >
            <Shield size={16} />
            {isVerySmallScreen ? "Інфо" : "Інформація"}
          </button>

          <button
            className={`profile-tab ${activeTab === "skills" ? "active" : ""}`}
            onClick={() => setActiveTab("skills")}
          >
            <Zap size={16} />
            Навички
          </button>

          <button
            className={`profile-tab ${activeTab === "reviews" ? "active" : ""}`}
            onClick={() => setActiveTab("reviews")}
          >
            <Star size={16} />
            Відгуки
            {!isVerySmallScreen && reviews.length > 0 && (
              <span className="profile-tab-badge">{reviews.length}</span>
            )}
          </button>
        </div>

        {/* Tab Content */}
        <div className="profile-tab-content">
          {activeTab === "about" && (
            <div className="profile-about-section">
              <div className="profile-bio-card">
                <div className="profile-card-header">
                  <h3>Біографія</h3>
                  {isOwnProfile && !showEditBio && (
                    <button
                      className="profile-edit-btn-small"
                      onClick={() => setShowEditBio(true)}
                    >
                      <Edit2 size={14} />
                      Редагувати
                    </button>
                  )}
                </div>
                {showEditBio ? (
                  <div className="profile-edit-area">
                    <textarea
                      className="profile-edit-textarea"
                      value={tempBio}
                      onChange={(e) => setTempBio(e.target.value)}
                      rows={4}
                      placeholder="Розкажіть про себе..."
                    />
                    <div className="profile-edit-actions">
                      <button className="profile-save-btn" onClick={updateBio}>
                        Зберегти
                      </button>
                      <button
                        className="profile-cancel-btn"
                        onClick={() => {
                          setShowEditBio(false);
                          setTempBio(profile.bio);
                        }}
                      >
                        Скасувати
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="profile-bio-text">
                    {profile.bio ||
                      "Користувач поки нічого не розповів про себе"}
                  </p>
                )}
              </div>

              {profile.experience && (
                <div className="profile-experience-card">
                  <div className="profile-card-header">
                    <Briefcase size={18} />
                    <h3>Досвід роботи</h3>
                  </div>
                  <p className="profile-experience-text">
                    {profile.experience}
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === "info" && (
            <div className="profile-info-tab-section">
              <div className="profile-info-card">
                <div className="profile-card-header">
                  <h3>
                    <Shield size={18} />
                    Контактна інформація
                  </h3>
                  {isOwnProfile && (
                    <button
                      className="profile-edit-btn-small"
                      onClick={openPrivacyModal}
                    >
                      <Shield size={14} />
                      Приватність
                    </button>
                  )}
                </div>

                <div className="profile-info-list">
                  {privacySettings.showEmail && profile.email && (
                    <div
                      className="profile-info-row clickable"
                      onClick={() => handleEmailClick(profile.email)}
                    >
                      <div className="profile-info-row-icon">
                        <Mail size={16} />
                      </div>
                      <div className="profile-info-row-content">
                        <span className="profile-info-label">Email</span>
                        <strong>{profile.email}</strong>
                      </div>
                    </div>
                  )}

                  {privacySettings.showPhone && profile.phone && (
                    <div
                      className="profile-info-row clickable"
                      onClick={() => handlePhoneClick(profile.phone)}
                    >
                      <div className="profile-info-row-icon">
                        <Phone size={16} />
                      </div>
                      <div className="profile-info-row-content">
                        <span className="profile-info-label">Телефон</span>
                        <strong>{formatPhoneNumber(profile.phone)}</strong>
                      </div>
                    </div>
                  )}

                  {privacySettings.showLocation && profile.location && (
                    <div className="profile-info-row">
                      <div className="profile-info-row-icon">
                        <MapPin size={16} />
                      </div>
                      <div className="profile-info-row-content">
                        <span className="profile-info-label">Місто</span>
                        <strong>{profile.location}</strong>
                      </div>
                    </div>
                  )}

                  <div className="profile-info-row">
                    <div className="profile-info-row-icon">
                      <Calendar size={16} />
                    </div>
                    <div className="profile-info-row-content">
                      <span className="profile-info-label">
                        Дата реєстрації
                      </span>
                      <strong>
                        {new Date(profile.joinedDate).toLocaleDateString(
                          "uk-UA",
                          {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          },
                        )}
                      </strong>
                    </div>
                  </div>

                  {profile.stats.profileViews > 0 && (
                    <div className="profile-info-row">
                      <div className="profile-info-row-icon">
                        <Eye size={16} />
                      </div>
                      <div className="profile-info-row-content">
                        <span className="profile-info-label">
                          Перегляди профілю
                        </span>
                        <strong>{profile.stats.profileViews}</strong>
                      </div>
                    </div>
                  )}

                  <div className="profile-info-row">
                    <div className="profile-info-row-icon">
                      <Star size={16} />
                    </div>
                    <div className="profile-info-row-content">
                      <span className="profile-info-label">Рейтинг</span>
                      <strong>
                        {profile.stats.reviews > 0
                          ? `${profile.stats.rating.toFixed(1)} (${profile.stats.reviews} відгуків)`
                          : "Ще немає відгуків"}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "skills" && (
            <div className="profile-skills-section">
              <div className="profile-skills-card">
                <div className="profile-card-header">
                  <h3>Професійні навички</h3>
                  {isOwnProfile && !showEditSkills && (
                    <button
                      className="profile-edit-btn-small"
                      onClick={() => setShowEditSkills(true)}
                    >
                      <Edit2 size={14} />
                      Редагувати
                    </button>
                  )}
                </div>

                {showEditSkills ? (
                  <div className="profile-skills-edit">
                    <div className="profile-skills-list">
                      {tempSkills.map((skill, index) => (
                        <div key={index} className="profile-skill-edit-item">
                          <span>{skill}</span>
                          <button onClick={() => removeSkill(skill)}>
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="profile-add-skill">
                      <input
                        type="text"
                        className="profile-add-skill-input"
                        value={newSkill}
                        onChange={(e) => setNewSkill(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addSkill();
                          }
                        }}
                        placeholder="Додати навичку..."
                      />
                      <button
                        className="profile-add-skill-btn"
                        onClick={addSkill}
                      >
                        +
                      </button>
                    </div>
                    <div className="profile-edit-actions">
                      <button
                        className="profile-save-btn"
                        onClick={updateSkills}
                      >
                        Зберегти
                      </button>
                      <button
                        className="profile-cancel-btn"
                        onClick={() => {
                          setShowEditSkills(false);
                          setTempSkills([...profile.skills]);
                        }}
                      >
                        Скасувати
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="profile-skills-list-view">
                    {profile.skills.length > 0 ? (
                      profile.skills.map((skill, index) => (
                        <span key={index} className="profile-skill-tag">
                          {skill}
                        </span>
                      ))
                    ) : (
                      <p className="profile-empty-text">Навички не додані</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "reviews" && (
            <div className="profile-reviews-section reviews-section">
              {!isOwnProfile && currentUser && (
                <div className="profile-add-review-card">
                  <h4>Залишити відгук</h4>
                  <div className="profile-review-rating-input">
                    <span>Ваша оцінка:</span>
                    <div className="profile-star-rating">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          className={`profile-star-btn ${reviewRating >= star ? "active" : ""}`}
                          onClick={() => setReviewRating(star)}
                        >
                          <Star
                            size={24}
                            fill={reviewRating >= star ? "#f59e0b" : "none"}
                            stroke="#f59e0b"
                            strokeWidth={1.8}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    className="profile-review-textarea"
                    placeholder="Напишіть ваш відгук про цього користувача..."
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    rows={3}
                  />
                  <button
                    className="profile-submit-review"
                    onClick={handleAddReview}
                    disabled={isSubmittingReview}
                  >
                    <Send size={16} />
                    {isSubmittingReview
                      ? "Відправляється..."
                      : "Залишити відгук"}
                  </button>
                </div>
              )}

              <div className="profile-reviews-list">
                {reviews.length > 0 ? (
                  reviews.map((review) => (
                    <div key={review.id} className="profile-review-card">
                      <div className="profile-review-header">
                        <div className="profile-review-author">
                          <div className="profile-review-avatar">
                            {review.authorAvatar ? (
                              <img
                                src={review.authorAvatar}
                                alt={review.author}
                              />
                            ) : (
                              <span>{getInitials(review.author)}</span>
                            )}
                          </div>
                          <div>
                            <strong>{review.author}</strong>
                            {renderStars(review.rating)}
                          </div>
                        </div>
                        <div className="profile-review-meta">
                          <span className="profile-review-date">
                            {review.date}
                          </span>
                          {currentUser &&
                            review.reviewerId === currentUser.id && (
                              <button
                                className="profile-review-delete"
                                onClick={() => handleDeleteReview(review.id)}
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                        </div>
                      </div>
                      <p className="profile-review-text">{review.text}</p>
                    </div>
                  ))
                ) : (
                  <div className="profile-no-reviews">
                    <MessageCircle size={48} />
                    <p>Ще немає відгуків</p>
                    {!isOwnProfile && currentUser && (
                      <span>Будьте першим, хто залишить відгук!</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Privacy Modal */}
      {showPrivacyModal && tempPrivacySettings && (
        <div
          className="profile-modal-overlay"
          onClick={() => setShowPrivacyModal(false)}
        >
          <div className="profile-modal" onClick={(e) => e.stopPropagation()}>
            <div className="profile-modal-header">
              <h3>
                <Shield size={18} />
                Конфіденційність
              </h3>
              <button onClick={() => setShowPrivacyModal(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="profile-modal-body">
              <div className="profile-privacy-option">
                <div className="profile-privacy-option-info">
                  <Mail size={18} />
                  <span>Показувати email</span>
                </div>
                <label
                  className={`profile-toggle-switch ${!isFieldFilled("email") ? "disabled" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={tempPrivacySettings.showEmail}
                    onChange={(e) =>
                      handlePrivacyToggle("showEmail", e.target.checked)
                    }
                    disabled={!isFieldFilled("email")}
                  />
                  <span className="profile-toggle-slider"></span>
                </label>
              </div>

              <div className="profile-privacy-option">
                <div className="profile-privacy-option-info">
                  <Phone size={18} />
                  <span>Показувати телефон</span>
                </div>
                <label
                  className={`profile-toggle-switch ${!isFieldFilled("phone") ? "disabled" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={tempPrivacySettings.showPhone}
                    onChange={(e) =>
                      handlePrivacyToggle("showPhone", e.target.checked)
                    }
                    disabled={!isFieldFilled("phone")}
                  />
                  <span className="profile-toggle-slider"></span>
                </label>
              </div>

              <div className="profile-privacy-option">
                <div className="profile-privacy-option-info">
                  <MapPin size={18} />
                  <span>Показувати місто</span>
                </div>
                <label
                  className={`profile-toggle-switch ${!isFieldFilled("location") ? "disabled" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={tempPrivacySettings.showLocation}
                    onChange={(e) =>
                      handlePrivacyToggle("showLocation", e.target.checked)
                    }
                    disabled={!isFieldFilled("location")}
                  />
                  <span className="profile-toggle-slider"></span>
                </label>
              </div>
            </div>
            <div className="profile-modal-footer">
              <button
                className="profile-modal-save"
                onClick={savePrivacySettings}
              >
                Зберегти налаштування
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Posts Modal */}
      {showPostsModal && (
        <div
          className="profile-modal-overlay"
          onClick={() => setShowPostsModal(false)}
        >
          <div
            className="profile-modal large"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="profile-modal-header">
              <h3>
                <FileText size={18} />
                Мої оголошення
              </h3>
              <button onClick={() => setShowPostsModal(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="profile-modal-body">
              {isLoadingPosts ? (
                <div className="profile-posts-loading">
                  <div className="profile-loading-spinner-small" />
                  <p>Завантаження...</p>
                </div>
              ) : userPosts.length > 0 ? (
                <div className="profile-posts-list">
                  {userPosts.map((post) => (
                    <div key={post.id} className="profile-post-item">
                      <div
                        className="profile-post-content"
                        onClick={() => {
                          setShowPostsModal(false);
                          if (post.type === "job") {
                            navigate(`/job/${post.id}`);
                          } else {
                            navigate(`/resume/${post.id}`);
                          }
                        }}
                      >
                        <div className="profile-post-icon">
                          {post.type === "job" ? (
                            <Briefcase size={18} />
                          ) : (
                            <User size={18} />
                          )}
                        </div>
                        <div className="profile-post-info">
                          <div className="profile-post-title">{post.title}</div>
                          <div className="profile-post-stats">
                            <span className="profile-post-type">
                              {post.typeLabel}
                            </span>
                            <span className="profile-post-stat">
                              <Eye size={12} />
                              {post.views || 0}
                            </span>
                          </div>
                        </div>
                        <div className="profile-post-date">
                          {new Date(post.created_at).toLocaleDateString(
                            "uk-UA",
                          )}
                        </div>
                      </div>
                      {isOwnProfile && (
                        <button
                          className="profile-post-delete"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPostToDelete(post);
                            setShowDeleteConfirm(true);
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="profile-posts-empty">
                  <FileText size={48} />
                  <p>У вас ще немає оголошень</p>
                  <button
                    className="profile-create-btn"
                    onClick={() => {
                      setShowPostsModal(false);
                      if (onAddPostClick) {
                        onAddPostClick();
                      }
                    }}
                  >
                    Створити оголошення
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && postToDelete && (
        <div
          className="profile-modal-overlay"
          onClick={() => setShowDeleteConfirm(false)}
        >
          <div
            className="profile-modal small"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="profile-modal-header warning">
              <AlertCircle size={24} />
              <h3>Видалити оголошення?</h3>
            </div>
            <div className="profile-modal-body">
              <p>
                Ви впевнені, що хочете видалити{" "}
                <strong>"{postToDelete.title}"</strong>?
              </p>
              <p className="profile-modal-warning">
                Цю дію не можна скасувати.
              </p>
            </div>
            <div className="profile-modal-footer two-buttons">
              <button
                className="profile-modal-cancel"
                onClick={() => setShowDeleteConfirm(false)}
              >
                Скасувати
              </button>
              <button
                className="profile-modal-confirm"
                onClick={handleDeletePost}
              >
                <Trash2 size={16} />
                Видалити
              </button>
            </div>
          </div>
        </div>
      )}
      <ShareModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        title={profileShareTitle}
        description="Поділись профілем або скопіюй посилання"
        modalTitle="Поділитися профілем"
        url={profileUrl}
      />
    </div>
  );
}

export default Profile;
