import { useState, useRef, useEffect, useMemo } from "react";
import {
  X,
  Briefcase,
  Users,
  Building2,
  MapPin,
  DollarSign,
  Clock,
  Globe,
  Home,
  Shield,
  Check,
  User,
  Building,
  ArrowLeft,
  Briefcase as BriefcaseIcon,
  GraduationCap,
  Languages,
  Building as BuildingIcon,
  HelpCircle,
  Phone,
  Mail,
  MessageCircle,
  MessageSquare,
  School,
  ChevronDown,
  Image as ImageIcon,
  Upload,
  Trash2,
} from "lucide-react";
import { useAuth } from "../components/contexts/AuthContext";
import { useToast } from "./ToastContainer";
import { useJobs } from "../components/contexts/JobsContext";
import { useResumes } from "../components/contexts/ResumesContext";
import "./PostModal.css";
import { supabase } from "../lib/supabase";

const CONTRACT_TYPES = [
  { id: "hpp", label: "HPP (повна офіційна)" },
  { id: "dpc", label: "DPČ (через агентуру)" },
  { id: "dpp", label: "DPP (підробіток)" },
];

const EMPLOYMENT_TYPES = [
  { id: "full", label: "Повна зайнятість" },
  { id: "part", label: "Часткова зайнятість" },
  { id: "shift", label: "Змінний графік" },
];

const INDUSTRIES = [
  { id: "sklad", label: "Склад / логістика" },
  { id: "vodiy", label: "Водій" },
  { id: "zavod", label: "Завод / виробництво" },
  { id: "budivn", label: "Будівництво" },
  { id: "kuhnia", label: "Кухня / ресторан" },
  { id: "pryb", label: "Прибирання" },
  { id: "it", label: "IT / Технології" },
  { id: "office", label: "Офіс / Адміністрування" },
  { id: "med", label: "Медицина / Фармацевтика" },
  { id: "education", label: "Освіта / Наука" },
];

const WORK_TYPES = [
  { id: "direct", label: "Прямий роботодавець" },
  { id: "agency", label: "Через агентство" },
];

const EXPERIENCE_LEVELS = [
  { id: "no", label: "Без досвіду" },
  { id: "junior", label: "1-3 роки" },
  { id: "senior", label: "3+ роки" },
];

const LANGUAGES = [
  { id: "bez", label: "Без чеської" },
  { id: "bazova", label: "Базова чеська" },
  { id: "vilna", label: "Вільна чеська" },
];

const HOUSING_OPTIONS = [
  { id: "provide", label: "Житло надається" },
  { id: "help", label: "Допомога з житлом" },
  { id: "not", label: "Житло не надається" },
];

const HOUSING_PAYMENT_OPTIONS = [
  { id: "free", label: "Безкоштовно" },
  { id: "paid", label: "Платно" },
];

const HOUSING_PRICE_PERIOD_OPTIONS = [
  { id: "month", label: "Kč/міс" },
  { id: "day", label: "Kč/доба" },
];

const GENDER_AUDIENCE_OPTIONS = [
  { id: "male", label: "Для чоловіків" },
  { id: "female", label: "Для жінок" },
  { id: "all", label: "Для всіх" },
];

const EDUCATION_LEVELS = [
  { id: "basic", label: "Середня освіта" },
  { id: "vocational", label: "Професійно-технічна" },
  { id: "bachelor", label: "Бакалавр" },
  { id: "master", label: "Магістр" },
  { id: "other", label: "Інше" },
];

const CONTACT_TYPES = [
  { id: "phone", label: "Телефон", icon: Phone },
  { id: "whatsapp", label: "WhatsApp", icon: MessageCircle },
  { id: "viber", label: "Viber", icon: MessageSquare },
  { id: "telegram", label: "Telegram", icon: MessageCircle },
  { id: "email", label: "Email", icon: Mail },
];

const USD_TO_CZK = 21;
const HOURS_PER_MONTH = 160;

const normalizeSalary = (salary, period) => {
  const clean = String(salary || "")
    .trim()
    .replace(/[–—]/g, "-");
  const parts = clean.split("-").map((n) => Number(n.trim()));

  if (parts.some((n) => Number.isNaN(n))) return salary;

  // Якщо ввели дуже велику "годинну" ставку, скоріш за все це USD/міс
  if (period === "hour" && parts[0] >= 1000) {
    return `${Math.round(parts[0] * USD_TO_CZK)}-${Math.round(
      parts[1] * USD_TO_CZK,
    )} Kč/міс`;
  }

  // Якщо вибрали місяць і сума 1000-5000 — скоріш за все USD/міс
  if (period === "month" && parts[0] >= 1000 && parts[0] <= 5000) {
    return `${Math.round(parts[0] * USD_TO_CZK)}-${Math.round(
      parts[1] * USD_TO_CZK,
    )} Kč/міс`;
  }

  // Нормальна годинна ставка в кронах
  if (period === "hour") {
    return `${clean} Kč/год`;
  }

  return `${clean} Kč/міс`;
};

function CustomSelect({
  value,
  onChange,
  options,
  placeholder = "Виберіть",
  icon = null,
  className = "",
  error = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef(null);
  const dropdownRef = useRef(null);

  const selectedOption = useMemo(
    () => options.find((option) => option.value === value),
    [options, value],
  );

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    if (!isOpen || !rootRef.current) return;

    const scrollIntoViewNicely = () => {
      const modalBody = rootRef.current.closest(".post-modal-form-body");
      const dropdownEl = dropdownRef.current;
      const triggerEl = rootRef.current;

      if (!modalBody || !dropdownEl || !triggerEl) return;

      const bodyRect = modalBody.getBoundingClientRect();
      const dropdownRect = dropdownEl.getBoundingClientRect();
      const triggerRect = triggerEl.getBoundingClientRect();

      const currentScroll = modalBody.scrollTop;
      const topInside = triggerRect.top - bodyRect.top + currentScroll;
      const bottomInside = dropdownRect.bottom - bodyRect.top + currentScroll;

      const visibleTop = currentScroll;
      const visibleBottom = currentScroll + modalBody.clientHeight;

      const offsetTop = 12;
      const offsetBottom = 16;

      if (bottomInside + offsetBottom > visibleBottom) {
        modalBody.scrollTo({
          top: bottomInside - modalBody.clientHeight + offsetBottom,
          behavior: "smooth",
        });
      } else if (topInside - offsetTop < visibleTop) {
        modalBody.scrollTo({
          top: Math.max(0, topInside - offsetTop),
          behavior: "smooth",
        });
      }
    };

    requestAnimationFrame(() => {
      scrollIntoViewNicely();
      setTimeout(scrollIntoViewNicely, 140);
    });
  }, [isOpen]);

  const handleSelect = (nextValue) => {
    onChange({
      target: {
        value: nextValue,
      },
    });
    setIsOpen(false);
  };

  return (
    <div
      ref={rootRef}
      className={`post-custom-select ${isOpen ? "open" : ""} ${error ? "error" : ""} ${className}`}
    >
      <button
        type="button"
        className="post-custom-select-trigger"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
      >
        {icon && <span className="post-custom-select-icon">{icon}</span>}

        <span
          className={`post-custom-select-value ${selectedOption ? "selected" : ""}`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>

        <span className="post-custom-select-hint">Обрати</span>
        <ChevronDown size={18} className="post-custom-select-arrow" />
      </button>

      {isOpen && (
        <div ref={dropdownRef} className="post-custom-select-dropdown">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`post-custom-select-option ${
                value === option.value ? "active" : ""
              }`}
              onClick={() => handleSelect(option.value)}
            >
              <span>{option.label}</span>
              {value === option.value && <Check size={16} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function PostModal({ isOpen, onClose, onSuccess }) {
  const { user, setIsLoginOpen } = useAuth();
  const { showToast } = useToast();
  const { addJob } = useJobs();
  const { addResume } = useResumes();
  const [postType, setPostType] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const modalRef = useRef(null);
  const [formData, setFormData] = useState({
    title: "",
    company: "",
    city: "",
    salary: "",
    salaryPeriod: "hour",
    schedule: "",
    contractType: "",
    industry: "",
    workType: "",
    experience: "",
    language: "",
    education: "",
    housing: "",
    housingPaymentType: "",
    housingPrice: "",
    housingPricePeriod: "month",
    housingNote: "",
    medicalInsurance: null,
    advances: null,
    couples: null,
    genderAudience: "",
    description: "",
    tags: [],
    remote: false,
    contacts: [],
    imageFile: null,
    imagePreview: "",
  });
  const [customTag, setCustomTag] = useState("");
  const [newContact, setNewContact] = useState({ type: "phone", value: "" });
  const [errors, setErrors] = useState({});

  const salaryPeriodOptions = [
    { value: "hour", label: "Kč/год" },
    { value: "month", label: "Kč/міс" },
  ];

  const employmentOptions = EMPLOYMENT_TYPES.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const industryOptions = INDUSTRIES.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const contractOptions = CONTRACT_TYPES.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const workTypeOptions = WORK_TYPES.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const experienceOptions = EXPERIENCE_LEVELS.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const languageOptions = LANGUAGES.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const housingOptions = HOUSING_OPTIONS.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const housingPaymentOptions = HOUSING_PAYMENT_OPTIONS.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const housingPricePeriodOptions = HOUSING_PRICE_PERIOD_OPTIONS.map(
    (item) => ({
      value: item.id,
      label: item.label,
    }),
  );

  const genderAudienceOptions = GENDER_AUDIENCE_OPTIONS.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const educationOptions = EDUCATION_LEVELS.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const contactTypeOptions = CONTACT_TYPES.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  useEffect(() => {
    if (!isOpen) {
      setPostType(null);
      setFormData({
        title: "",
        company: "",
        city: "",
        salary: "",
        salaryPeriod: "hour",
        schedule: "",
        contractType: "",
        industry: "",
        workType: "",
        experience: "",
        language: "",
        education: "",
        housing: "",
        housingPaymentType: "",
        housingPrice: "",
        housingPricePeriod: "month",
        housingNote: "",
        medicalInsurance: null,
        advances: null,
        couples: null,
        genderAudience: "",
        description: "",
        tags: [],
        remote: false,
        contacts: [],
        imageFile: null,
        imagePreview: "",
      });
      setCustomTag("");
      setNewContact({ type: "phone", value: "" });
      setErrors({});
    }
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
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
  }, [isOpen]);

  useEffect(() => {
    if (postType === "resume" && user?.name && !formData.company) {
      setFormData((prev) => ({
        ...prev,
        company: user.name,
      }));
    }
  }, [postType, user?.name, formData.company]);

  if (!isOpen) return null;

  if (!user) {
    return (
      <div className="post-modal-overlay">
        <div className="post-modal">
          <button className="post-modal-close" onClick={onClose}>
            <X size={20} />
          </button>
          <div className="post-modal-auth">
            <div className="post-modal-auth-icon">
              <Users size={48} />
            </div>
            <h3>Увійдіть в акаунт</h3>
            <p>Щоб створити оголошення, потрібно авторизуватися</p>
            <div className="post-modal-auth-buttons">
              <button
                className="post-modal-auth-btn primary"
                onClick={() => {
                  onClose();
                  setIsLoginOpen(true);
                }}
              >
                Увійти
              </button>
              <button
                className="post-modal-auth-btn secondary"
                onClick={onClose}
              >
                Скасувати
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const validateForm = () => {
    const newErrors = {};
    const errorMessages = [];

    // Загальні обов'язкові поля
    if (!formData.title.trim()) {
      newErrors.title = "Вкажіть назву";
      errorMessages.push("Вкажіть назву оголошення");
    }

    if (!formData.city.trim()) {
      newErrors.city = "Вкажіть місто";
      errorMessages.push("Вкажіть місто");
    }

    if (!formData.salary.trim()) {
      newErrors.salary = "Вкажіть зарплату";
      errorMessages.push("Вкажіть зарплату");
    } else {
      const salaryPattern = /^\d+([\-–—]\d+)?$/;
      if (!salaryPattern.test(formData.salary.trim())) {
        newErrors.salary =
          "Зарплата має бути числом або діапазоном (наприклад: 150 або 150-170)";
        errorMessages.push(
          "Зарплата має бути числом або діапазоном (наприклад: 150 або 150-170)",
        );
      }
    }

    if (!formData.schedule) {
      newErrors.schedule = "Оберіть тип зайнятості";
      errorMessages.push("Оберіть тип зайнятості");
    }

    if (!formData.description.trim()) {
      newErrors.description = "Додайте опис";
      errorMessages.push("Додайте опис оголошення");
    }

    if (formData.contacts.length === 0) {
      newErrors.contacts = "Додайте хоча б один спосіб зв'язку";
      errorMessages.push("Додайте хоча б один спосіб зв'язку");
    }

    // Специфічні для вакансій
    if (postType === "job") {
      if (!formData.company.trim()) {
        newErrors.company = "Вкажіть назву компанії";
        errorMessages.push("Вкажіть назву компанії");
      }

      // Перевірка: хоча б один з полів (тип контракту або тип роботодавця) має бути заповнений
      const hasContractOrWorkType = formData.contractType || formData.workType;
      if (!hasContractOrWorkType) {
        newErrors.typeRequired =
          "Оберіть хоча б один: Тип контракту або Тип роботодавця";
        errorMessages.push(
          "Оберіть хоча б один: Тип контракту або Тип роботодавця",
        );
      }

      // Житло - обов'язкове поле
      if (!formData.housing) {
        newErrors.housing = "Оберіть варіант із житлом";
        errorMessages.push("Оберіть варіант із житлом");
      } else if (formData.housing === "provide") {
        if (!formData.housingPaymentType) {
          newErrors.housingPaymentType = "Оберіть, житло безкоштовне чи платне";
          errorMessages.push("Оберіть, житло безкоштовне чи платне");
        }

        if (
          formData.housingPaymentType === "paid" &&
          !formData.housingPrice.trim()
        ) {
          newErrors.housingPrice = "Вкажіть ціну житла";
          errorMessages.push("Вкажіть ціну житла");
        }
      }

      // Медстраховка - обов'язкове поле
      if (formData.medicalInsurance === null) {
        newErrors.medicalInsurance = "Оберіть наявність медстраховки";
        errorMessages.push("Оберіть наявність медстраховки");
      }

      // Аванси - обов'язкове поле
      if (formData.advances === null) {
        newErrors.advances = "Оберіть наявність авансів";
        errorMessages.push("Оберіть наявність авансів");
      }

      // Для сімейних пар - обов'язкове поле
      if (formData.couples === null) {
        newErrors.couples = "Оберіть, чи підходить вакансія для сімейних пар";
        errorMessages.push("Оберіть, чи підходить вакансія для сімейних пар");
      }
    }

    // Специфічні для резюме
    if (postType === "resume") {
      if (!formData.company.trim()) {
        newErrors.company = "Вкажіть ваше ім'я";
        errorMessages.push("Вкажіть ваше ім'я");
      }

      if (!formData.experience) {
        newErrors.experience = "Оберіть досвід роботи";
        errorMessages.push("Оберіть досвід роботи");
      }

      if (!formData.language) {
        newErrors.language = "Оберіть рівень мови";
        errorMessages.push("Оберіть рівень мови");
      }

      if (!formData.education) {
        newErrors.education = "Оберіть освіту";
        errorMessages.push("Оберіть освіту");
      }
    }

    setErrors(newErrors);

    // Показуємо першу помилку у вигляді тосту
    if (errorMessages.length > 0) {
      showToast(errorMessages[0], "warning", 4000);
    }

    return errorMessages.length === 0;
  };

  const handleAddContact = () => {
    if (newContact.value.trim()) {
      setFormData((prev) => ({
        ...prev,
        contacts: [
          ...prev.contacts,
          { ...newContact, value: newContact.value.trim() },
        ],
      }));
      setNewContact({ type: "phone", value: "" });
      if (errors.contacts) {
        setErrors((prev) => ({ ...prev, contacts: "" }));
      }
    } else {
      showToast("Введіть контактні дані", "warning", 3000);
    }
  };

  const handleRemoveContact = (index) => {
    setFormData((prev) => ({
      ...prev,
      contacts: prev.contacts.filter((_, i) => i !== index),
    }));
  };

  const handleAddTag = () => {
    if (customTag.trim() && !formData.tags.includes(customTag.trim())) {
      setFormData((prev) => ({
        ...prev,
        tags: [...prev.tags, customTag.trim()],
      }));
      setCustomTag("");
    } else if (customTag.trim() && formData.tags.includes(customTag.trim())) {
      showToast("Такий тег вже додано", "info", 2000);
    }
  };

  const handleRemoveTag = (tag) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t !== tag),
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Можна завантажити тільки зображення", "error", 3000);
      return;
    }

    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      showToast("Фото має бути до 5 MB", "error", 3000);
      return;
    }

    const previewUrl = URL.createObjectURL(file);

    setFormData((prev) => ({
      ...prev,
      imageFile: file,
      imagePreview: previewUrl,
    }));

    showToast("Фото успішно завантажено", "success", 2000);
  };

  const handleRemoveImage = () => {
    if (formData.imagePreview) {
      URL.revokeObjectURL(formData.imagePreview);
    }

    setFormData((prev) => ({
      ...prev,
      imageFile: null,
      imagePreview: "",
    }));

    showToast("Фото видалено", "info", 2000);
  };

  const uploadJobImage = async (file) => {
    if (!file || !user?.id) return null;

    const fileExt = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const fileName = `${user.id}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2)}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("job-images")
      .upload(fileName, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from("job-images").getPublicUrl(fileName);

    return data?.publicUrl || null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      if (postType === "job") {
        const salaryDisplay = `${formData.salary} ${formData.salaryPeriod === "hour" ? "Kč/год" : "Kč/міс"}`;

        const tags = [
          ...(formData.language
            ? [LANGUAGES.find((l) => l.id === formData.language)?.label]
            : []),
          ...(formData.contractType
            ? [
                CONTRACT_TYPES.find((c) => c.id === formData.contractType)
                  ?.label,
              ]
            : []),
          ...(formData.experience
            ? [
                EXPERIENCE_LEVELS.find((e) => e.id === formData.experience)
                  ?.label,
              ]
            : []),
          ...(formData.housing
            ? [HOUSING_OPTIONS.find((h) => h.id === formData.housing)?.label]
            : []),
          ...(formData.medicalInsurance === true ? ["Медстраховка"] : []),
          ...(formData.advances === true ? ["Є аванси"] : []),
          ...(formData.genderAudience
            ? [
                GENDER_AUDIENCE_OPTIONS.find(
                  (g) => g.id === formData.genderAudience,
                )?.label,
              ]
            : []),
          ...formData.tags,
          ...(formData.remote ? ["Віддалена робота"] : []),
        ].filter(Boolean);

        let imageUrl = null;

        if (formData.imageFile) {
          try {
            imageUrl = await uploadJobImage(formData.imageFile);
          } catch (uploadError) {
            console.error("Image upload error:", uploadError);
            showToast(
              "Не вдалося завантажити фото, але оголошення буде створено",
              "warning",
              4000,
            );
          }
        }

        const newJob = {
          title: formData.title,
          company: formData.company,
          city: formData.city,
          salary: normalizeSalary(formData.salary, formData.salaryPeriod),
          schedule:
            EMPLOYMENT_TYPES.find((t) => t.id === formData.schedule)?.label ||
            formData.schedule,
          industry: formData.industry,
          tags: tags,
          contacts: formData.contacts,
          description: formData.description,
          contract_type: formData.contractType,
          work_type: formData.workType,
          experience: formData.experience,
          language: formData.language,
          housing: formData.housing,
          housing_payment_type: formData.housingPaymentType || null,
          housing_price:
            formData.housingPaymentType === "paid" && formData.housingPrice
              ? Number(formData.housingPrice)
              : null,
          housing_price_period:
            formData.housingPaymentType === "paid"
              ? formData.housingPricePeriod
              : null,
          housing_note:
            formData.housing === "help"
              ? formData.housingNote?.trim() || null
              : null,
          medical_insurance: formData.medicalInsurance,
          advances: formData.advances,
          couples: formData.couples,
          gender_audience: formData.genderAudience || null,
          remote: formData.remote,
          image_url: imageUrl,
          is_vip: false,
        };

        await addJob(newJob);
      } else {
        const salaryDisplay = `${formData.salary} ${formData.salaryPeriod === "hour" ? "Kč/год" : "Kč/міс"}`;

        const newResume = {
          title: formData.title,
          name: formData.company,
          city: formData.city,
          salary: salaryDisplay,
          schedule:
            EMPLOYMENT_TYPES.find((t) => t.id === formData.schedule)?.label ||
            formData.schedule,
          experience: formData.experience,
          language: formData.language,
          education:
            EDUCATION_LEVELS.find((e) => e.id === formData.education)?.label ||
            formData.education,
          skills: formData.tags,
          contacts: formData.contacts,
          description: formData.description,
          is_vip: false,
        };

        await addResume(newResume);
      }

      showToast(
        "Оголошення успішно створено! Сторінка оновиться...",
        "success",
        3000,
      );
      onSuccess?.();

      setTimeout(() => {
        window.location.reload();
      }, 1500);

      onClose();
    } catch (error) {
      console.error("Error creating post:", error);

      // Детальне повідомлення про помилку
      let errorMessage = "Помилка при створенні оголошення";

      if (error.message) {
        if (error.message.includes("duplicate")) {
          errorMessage = "Таке оголошення вже існує";
        } else if (error.message.includes("permission")) {
          errorMessage = "Немає прав для створення оголошення";
        } else if (error.message.includes("network")) {
          errorMessage = "Проблема з мережею. Перевірте з'єднання";
        } else {
          errorMessage = `Помилка: ${error.message}`;
        }
      }

      showToast(errorMessage, "error", 5000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBooleanFieldChange = (name, value) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;

    let nextValue = type === "checkbox" ? checked : value;

    if (name === "salary") {
      nextValue = value.replace(/[^\d\s\-–—]/g, "").replace(/\s+/g, "");
    }

    if (name === "housingPrice") {
      nextValue = value.replace(/[^\d]/g, "");
    }

    if (
      name === "housing" ||
      name === "housingPaymentType" ||
      name === "housingPrice"
    ) {
      setErrors((prev) => ({
        ...prev,
        housingPaymentType: "",
        housingPrice: "",
      }));
    }

    // Очищаємо помилки для boolean полів при зміні
    if (
      name === "medicalInsurance" ||
      name === "advances" ||
      name === "couples"
    ) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }

    setFormData((prev) => {
      const updated = {
        ...prev,
        [name]: nextValue,
      };

      if (name === "housing") {
        if (value !== "provide") {
          updated.housingPaymentType = "";
          updated.housingPrice = "";
          updated.housingPricePeriod = "month";
        }

        if (value !== "help") {
          updated.housingNote = "";
        }
      }

      if (name === "housingPaymentType" && value !== "paid") {
        updated.housingPrice = "";
        updated.housingPricePeriod = "month";
      }

      return updated;
    });

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleClose = () => {
    onClose();
  };

  const renderJobFilters = () => (
    <>
      <div className="post-form-group">
        <label>Галузь</label>
        <CustomSelect
          value={formData.industry}
          onChange={(e) =>
            handleInputChange({
              target: {
                name: "industry",
                value: e.target.value,
              },
            })
          }
          options={industryOptions}
          placeholder="Виберіть галузь"
          icon={<BriefcaseIcon size={14} />}
        />
      </div>

      <div className="post-form-row">
        <div className="post-form-group">
          <label>Тип контракту</label>
          <CustomSelect
            value={formData.contractType}
            onChange={(e) =>
              handleInputChange({
                target: {
                  name: "contractType",
                  value: e.target.value,
                },
              })
            }
            options={contractOptions}
            placeholder="Виберіть тип"
            icon={<Shield size={14} />}
          />
        </div>

        <div className="post-form-group">
          <label>Тип роботодавця</label>
          <CustomSelect
            value={formData.workType}
            onChange={(e) =>
              handleInputChange({
                target: {
                  name: "workType",
                  value: e.target.value,
                },
              })
            }
            options={workTypeOptions}
            placeholder="Виберіть тип"
            icon={<BuildingIcon size={14} />}
          />
        </div>
      </div>

      {errors.typeRequired && (
        <div className="post-form-error">{errors.typeRequired}</div>
      )}

      <div className="post-form-row">
        <div className="post-form-group">
          <label>Досвід</label>
          <CustomSelect
            value={formData.experience}
            onChange={(e) =>
              handleInputChange({
                target: {
                  name: "experience",
                  value: e.target.value,
                },
              })
            }
            options={experienceOptions}
            placeholder="Виберіть досвід"
            icon={<GraduationCap size={14} />}
          />
        </div>

        <div className="post-form-group">
          <label>Рівень мови</label>
          <CustomSelect
            value={formData.language}
            onChange={(e) =>
              handleInputChange({
                target: {
                  name: "language",
                  value: e.target.value,
                },
              })
            }
            options={languageOptions}
            placeholder="Виберіть рівень"
            icon={<Languages size={14} />}
          />
        </div>
      </div>

      <div className="post-form-row">
        <div className="post-form-group">
          <label>Житло *</label>
          <CustomSelect
            value={formData.housing}
            onChange={(e) =>
              handleInputChange({
                target: {
                  name: "housing",
                  value: e.target.value,
                },
              })
            }
            options={housingOptions}
            placeholder="Виберіть варіант"
            icon={<Home size={14} />}
            error={!!errors.housing}
          />
          {errors.housing && (
            <div className="post-form-error-small">{errors.housing}</div>
          )}

          {formData.housing === "provide" && (
            <div className="post-housing-extra">
              <CustomSelect
                value={formData.housingPaymentType}
                onChange={(e) =>
                  handleInputChange({
                    target: {
                      name: "housingPaymentType",
                      value: e.target.value,
                    },
                  })
                }
                options={housingPaymentOptions}
                placeholder="Безкоштовно чи платно"
                error={!!errors.housingPaymentType}
              />

              {errors.housingPaymentType && (
                <div className="post-form-error-small">
                  {errors.housingPaymentType}
                </div>
              )}

              {formData.housingPaymentType === "paid" && (
                <>
                  <div className="post-price-row">
                    <input
                      type="text"
                      name="housingPrice"
                      value={formData.housingPrice}
                      onChange={handleInputChange}
                      placeholder="Ціна"
                      inputMode="numeric"
                      className={errors.housingPrice ? "error" : ""}
                    />

                    <CustomSelect
                      value={formData.housingPricePeriod}
                      onChange={(e) =>
                        handleInputChange({
                          target: {
                            name: "housingPricePeriod",
                            value: e.target.value,
                          },
                        })
                      }
                      options={housingPricePeriodOptions}
                      placeholder="Період"
                    />
                  </div>

                  {errors.housingPrice && (
                    <div className="post-form-error-small">
                      {errors.housingPrice}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {formData.housing === "help" && (
            <div className="post-housing-extra">
              <input
                type="text"
                name="housingNote"
                value={formData.housingNote}
                onChange={handleInputChange}
                placeholder="Наприклад: Допомагаємо знайти житло"
              />
            </div>
          )}
        </div>

        <div className="post-form-group">
          <label>Для кого вакансія</label>
          <CustomSelect
            value={formData.genderAudience}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                genderAudience: e.target.value,
              }))
            }
            options={genderAudienceOptions}
            placeholder="Оберіть"
            icon={<Users size={16} />}
          />
        </div>
      </div>

      <div className="post-form-group">
        <label>Медстраховка *</label>
        <div className="post-toggle-group">
          <button
            type="button"
            className={`post-toggle-btn ${formData.medicalInsurance === true ? "active" : ""}`}
            onClick={() => handleBooleanFieldChange("medicalInsurance", true)}
          >
            Є
          </button>
          <button
            type="button"
            className={`post-toggle-btn ${formData.medicalInsurance === false ? "active" : ""}`}
            onClick={() => handleBooleanFieldChange("medicalInsurance", false)}
          >
            Немає
          </button>
          {formData.medicalInsurance !== null && (
            <button
              type="button"
              className="post-toggle-reset"
              onClick={() => handleBooleanFieldChange("medicalInsurance", null)}
            >
              ✕
            </button>
          )}
        </div>
        {errors.medicalInsurance && (
          <div className="post-form-error-small">{errors.medicalInsurance}</div>
        )}
      </div>

      <div className="post-form-group">
        <label>Аванси *</label>
        <div className="post-toggle-group">
          <button
            type="button"
            className={`post-toggle-btn ${formData.advances === true ? "active" : ""}`}
            onClick={() => handleBooleanFieldChange("advances", true)}
          >
            Є
          </button>
          <button
            type="button"
            className={`post-toggle-btn ${formData.advances === false ? "active" : ""}`}
            onClick={() => handleBooleanFieldChange("advances", false)}
          >
            Немає
          </button>
          {formData.advances !== null && (
            <button
              type="button"
              className="post-toggle-reset"
              onClick={() => handleBooleanFieldChange("advances", null)}
            >
              ✕
            </button>
          )}
        </div>
        {errors.advances && (
          <div className="post-form-error-small">{errors.advances}</div>
        )}
      </div>

      <div className="post-form-group">
        <label>Для сімейних пар *</label>
        <div className="post-toggle-group">
          <button
            type="button"
            className={`post-toggle-btn ${formData.couples === true ? "active" : ""}`}
            onClick={() => handleBooleanFieldChange("couples", true)}
          >
            Так
          </button>

          <button
            type="button"
            className={`post-toggle-btn ${formData.couples === false ? "active" : ""}`}
            onClick={() => handleBooleanFieldChange("couples", false)}
          >
            Ні
          </button>

          {formData.couples !== null && (
            <button
              type="button"
              className="post-toggle-reset"
              onClick={() => handleBooleanFieldChange("couples", null)}
            >
              ✕
            </button>
          )}
        </div>
        {errors.couples && (
          <div className="post-form-error-small">{errors.couples}</div>
        )}
      </div>
    </>
  );

  const renderResumeFilters = () => (
    <>
      <div className="post-form-row">
        <div className="post-form-group">
          <label>Досвід роботи *</label>
          <CustomSelect
            value={formData.experience}
            onChange={(e) =>
              handleInputChange({
                target: {
                  name: "experience",
                  value: e.target.value,
                },
              })
            }
            options={experienceOptions}
            placeholder="Виберіть досвід"
            icon={<GraduationCap size={14} />}
            error={!!errors.experience}
          />
          {errors.experience && (
            <div className="post-form-error-small">{errors.experience}</div>
          )}
        </div>

        <div className="post-form-group">
          <label>Рівень мови *</label>
          <CustomSelect
            value={formData.language}
            onChange={(e) =>
              handleInputChange({
                target: {
                  name: "language",
                  value: e.target.value,
                },
              })
            }
            options={languageOptions}
            placeholder="Виберіть рівень"
            icon={<Languages size={14} />}
            error={!!errors.language}
          />
          {errors.language && (
            <div className="post-form-error-small">{errors.language}</div>
          )}
        </div>
      </div>

      <div className="post-form-group">
        <label>Освіта *</label>
        <CustomSelect
          value={formData.education}
          onChange={(e) =>
            handleInputChange({
              target: {
                name: "education",
                value: e.target.value,
              },
            })
          }
          options={educationOptions}
          placeholder="Виберіть освіту"
          icon={<School size={14} />}
          error={!!errors.education}
        />
        {errors.education && (
          <div className="post-form-error-small">{errors.education}</div>
        )}
      </div>
    </>
  );

  return (
    <div className="post-modal-overlay">
      <div className="post-modal" ref={modalRef}>
        {!postType ? (
          <div className="post-modal-type-selector">
            <button className="post-modal-close" onClick={handleClose}>
              <X size={20} />
            </button>
            <div className="post-modal-type-header">
              <h2>Створити оголошення</h2>
              <p>Оберіть тип оголошення</p>
            </div>
            <div className="post-modal-type-cards">
              <button
                className="post-type-card"
                onClick={() => setPostType("job")}
              >
                <div className="post-type-icon">
                  <Briefcase size={32} />
                </div>
                <h3>Я шукаю працівника</h3>
                <p>Розмістіть вакансію та знайдіть співробітників</p>
                <span className="post-type-badge">Для роботодавців</span>
              </button>
              <button
                className="post-type-card"
                onClick={() => setPostType("resume")}
              >
                <div className="post-type-icon">
                  <Users size={32} />
                </div>
                <h3>Я шукаю роботу</h3>
                <p>Розмістіть резюме та знайдіть роботодавця</p>
                <span className="post-type-badge">Для шукачів</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="post-modal-form">
            <div className="post-modal-form-header">
              <button
                type="button"
                className="post-modal-back"
                onClick={() => setPostType(null)}
              >
                <ArrowLeft size={18} />
                <span>Назад</span>
              </button>
              <h2>{postType === "job" ? "Нова вакансія" : "Нове резюме"}</h2>
              <button
                type="button"
                className="post-modal-close-form"
                onClick={handleClose}
              >
                <X size={20} />
              </button>
            </div>

            <div className="post-modal-form-body">
              {/* 1. ОСНОВНЕ */}
              <div className="post-form-section">
                <div className="post-section-title">
                  <Briefcase size={14} />
                  Основне
                </div>

                <div className="post-form-group">
                  <label>
                    {postType === "job"
                      ? "Назва вакансії *"
                      : "Бажана посада *"}
                  </label>
                  <input
                    type="text"
                    name="title"
                    placeholder={
                      postType === "job"
                        ? "Наприклад: Складський працівник"
                        : "Наприклад: Водій, Кухар..."
                    }
                    value={formData.title}
                    onChange={handleInputChange}
                    className={errors.title ? "error" : ""}
                  />
                  {errors.title && (
                    <div className="post-form-error-small">{errors.title}</div>
                  )}
                </div>

                {postType === "job" ? (
                  <div className="post-main-info-grid">
                    <div className="post-main-info-fields">
                      <div className="post-form-group">
                        <label>Назва компанії *</label>
                        <div className="post-input-icon">
                          <Building size={16} />
                          <input
                            type="text"
                            name="company"
                            placeholder="Введіть назву компанії"
                            value={formData.company}
                            onChange={handleInputChange}
                            className={errors.company ? "error" : ""}
                          />
                        </div>
                        {errors.company && (
                          <div className="post-form-error-small">
                            {errors.company}
                          </div>
                        )}
                      </div>

                      <div className="post-form-group">
                        <label>Місто *</label>
                        <div className="post-input-icon">
                          <MapPin size={16} />
                          <input
                            type="text"
                            name="city"
                            placeholder="Наприклад: Praha, Brno, Ostrava..."
                            value={formData.city}
                            onChange={handleInputChange}
                            className={errors.city ? "error" : ""}
                          />
                        </div>
                        {errors.city && (
                          <div className="post-form-error-small">
                            {errors.city}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="post-form-group post-form-group-image">
                      <label>
                        Фото вакансії <span>(необов’язково)</span>
                      </label>

                      {!formData.imagePreview ? (
                        <label className="post-image-upload">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageChange}
                            hidden
                          />
                          <div className="post-image-upload-inner">
                            <div className="post-image-upload-icon">
                              <Upload size={20} />
                            </div>

                            <div className="post-image-upload-text">
                              <span>Додати фото</span>
                              <small>
                                Перетягніть або натисніть для вибору
                              </small>
                            </div>

                            <div className="post-image-upload-meta">
                              <span className="post-image-upload-badge">
                                PNG / JPG / WEBP
                              </span>
                              <span className="post-image-upload-limit">
                                до 5 MB
                              </span>
                            </div>
                          </div>
                        </label>
                      ) : (
                        <div className="post-image-preview-card">
                          <img
                            src={formData.imagePreview}
                            alt="Попередній перегляд"
                            className="post-image-preview"
                          />

                          <div className="post-image-preview-actions">
                            <label className="post-image-change-btn">
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageChange}
                                hidden
                              />
                              Змінити
                            </label>

                            <button
                              type="button"
                              className="post-image-remove-btn"
                              onClick={handleRemoveImage}
                            >
                              <Trash2 size={16} />
                              Видалити
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="post-form-group">
                      <label>Ваше ім'я *</label>
                      <div className="post-input-icon">
                        <User size={16} />
                        <input
                          type="text"
                          name="company"
                          placeholder="Введіть ваше ім'я"
                          value={formData.company}
                          onChange={handleInputChange}
                          className={errors.company ? "error" : ""}
                        />
                      </div>
                      {errors.company && (
                        <div className="post-form-error-small">
                          {errors.company}
                        </div>
                      )}
                    </div>

                    <div className="post-form-group">
                      <label>Місто *</label>
                      <div className="post-input-icon">
                        <MapPin size={16} />
                        <input
                          type="text"
                          name="city"
                          placeholder="Наприклад: Praha, Brno, Ostrava..."
                          value={formData.city}
                          onChange={handleInputChange}
                          className={errors.city ? "error" : ""}
                        />
                      </div>
                      {errors.city && (
                        <div className="post-form-error-small">
                          {errors.city}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* 2. ЗАРПЛАТА І ГРАФІК */}
              <div className="post-form-section">
                <div className="post-section-title">
                  <DollarSign size={14} />
                  Зарплата і графік
                </div>

                <div className="post-form-row">
                  <div className="post-form-group">
                    <label>Зарплата *</label>
                    <div className="post-salary-wrapper">
                      <input
                        type="text"
                        name="salary"
                        placeholder={
                          formData.salaryPeriod === "hour"
                            ? "Наприклад: 150 або 150-170"
                            : "Наприклад: 35000 або 35000-42000"
                        }
                        value={formData.salary}
                        onChange={handleInputChange}
                        className={errors.salary ? "error" : ""}
                      />
                      <CustomSelect
                        value={formData.salaryPeriod}
                        onChange={(e) =>
                          handleInputChange({
                            target: {
                              name: "salaryPeriod",
                              value: e.target.value,
                            },
                          })
                        }
                        options={salaryPeriodOptions}
                        placeholder="Період"
                      />
                    </div>
                    {errors.salary && (
                      <div className="post-form-error-small">
                        {errors.salary}
                      </div>
                    )}
                  </div>

                  <div className="post-form-group">
                    <label>Тип зайнятості *</label>
                    <CustomSelect
                      value={formData.schedule}
                      onChange={(e) =>
                        handleInputChange({
                          target: {
                            name: "schedule",
                            value: e.target.value,
                          },
                        })
                      }
                      options={employmentOptions}
                      placeholder="Виберіть тип"
                      icon={<Clock size={14} />}
                      error={!!errors.schedule}
                    />
                    {errors.schedule && (
                      <div className="post-form-error-small">
                        {errors.schedule}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 3. ДЕТАЛІ */}
              <div className="post-form-section">
                <div className="post-section-title">
                  <Shield size={14} />
                  Деталі
                </div>

                {postType === "job" && renderJobFilters()}
                {postType === "resume" && renderResumeFilters()}
              </div>

              {/* 4. ОПИС */}
              <div className="post-form-section">
                <div className="post-section-title">
                  <HelpCircle size={14} />
                  Опис
                </div>

                <div className="post-form-group">
                  <label>Опис *</label>
                  <textarea
                    name="description"
                    rows="4"
                    placeholder={
                      postType === "job"
                        ? "Опишіть обов'язки, вимоги до кандидата, умови роботи..."
                        : "Розкажіть про себе, свій досвід, навички..."
                    }
                    value={formData.description}
                    onChange={handleInputChange}
                    className={errors.description ? "error" : ""}
                  />
                  {errors.description && (
                    <div className="post-form-error-small">
                      {errors.description}
                    </div>
                  )}
                </div>
              </div>

              {/* 5. ТЕГИ */}
              <div className="post-form-section">
                <div className="post-section-title">
                  <Check size={14} />
                  Теги і навички
                </div>

                <div className="post-form-group">
                  <label>Теги</label>
                  <div className="post-tags-input">
                    <input
                      type="text"
                      placeholder="Наприклад: водійські права, англійська мова..."
                      value={customTag}
                      onChange={(e) => setCustomTag(e.target.value)}
                      onKeyDown={(e) =>
                        e.key === "Enter" &&
                        (e.preventDefault(), handleAddTag())
                      }
                    />
                    <button
                      type="button"
                      onClick={handleAddTag}
                      className="post-tags-add-btn"
                    >
                      + Додати
                    </button>
                  </div>

                  <div className="post-tags-list">
                    {formData.tags.map((tag) => (
                      <span key={tag} className="post-tag">
                        {tag}
                        <button
                          type="button"
                          onClick={() => handleRemoveTag(tag)}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* 6. ВІДДАЛЕНА РОБОТА */}
              {postType === "job" && (
                <div className="post-form-section">
                  <div className="post-section-title">
                    <Globe size={14} />
                    Формат роботи
                  </div>

                  <div className="post-form-row-checkbox">
                    <label className="post-checkbox-label">
                      <input
                        type="checkbox"
                        name="remote"
                        checked={formData.remote}
                        onChange={handleInputChange}
                      />
                      <Globe size={16} />
                      <span>Віддалена робота</span>
                    </label>
                  </div>
                </div>
              )}

              {/* 7. КОНТАКТИ */}
              <div className="post-form-section">
                <div className="post-section-title">
                  <Phone size={14} />
                  Контакти
                </div>

                <div className="post-form-group">
                  <label>Контакти для зв'язку *</label>

                  <div className="post-contacts-input">
                    <div className="post-contacts-row">
                      <CustomSelect
                        value={newContact.type}
                        onChange={(e) =>
                          setNewContact({
                            ...newContact,
                            type: e.target.value,
                          })
                        }
                        options={contactTypeOptions}
                        placeholder="Тип контакту"
                        className="post-contact-custom-select"
                      />

                      <input
                        type="text"
                        placeholder={
                          newContact.type === "email"
                            ? "example@email.com"
                            : "+420 XXX XXX XXX"
                        }
                        value={newContact.value}
                        onChange={(e) =>
                          setNewContact({
                            ...newContact,
                            value: e.target.value,
                          })
                        }
                        onKeyDown={(e) =>
                          e.key === "Enter" &&
                          (e.preventDefault(), handleAddContact())
                        }
                        className="post-contact-value-input"
                      />

                      <button
                        type="button"
                        onClick={handleAddContact}
                        className="post-add-contact-btn"
                      >
                        + Додати
                      </button>
                    </div>
                  </div>

                  {formData.contacts.length > 0 && (
                    <div className="post-contacts-list">
                      {formData.contacts.map((contact, index) => {
                        const ContactIcon =
                          CONTACT_TYPES.find((t) => t.id === contact.type)
                            ?.icon || Phone;
                        const contactLabel =
                          CONTACT_TYPES.find((t) => t.id === contact.type)
                            ?.label || contact.type;

                        return (
                          <span key={index} className="post-contact-item">
                            <ContactIcon size={14} />
                            <span>{contact.value}</span>
                            <span className="post-contact-label">
                              ({contactLabel})
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveContact(index)}
                            >
                              ×
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {errors.contacts && (
                    <div className="post-form-error">{errors.contacts}</div>
                  )}

                  <div className="post-contacts-hint">
                    * Додайте хоча б один спосіб зв&apos;язку
                  </div>
                </div>
              </div>
            </div>

            <div className="post-modal-form-footer">
              <button
                type="submit"
                className="post-submit-btn"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Публікація..." : "Опублікувати"}
                {!isSubmitting && <Check size={16} />}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default PostModal;
