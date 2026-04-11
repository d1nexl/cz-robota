import { useState, useEffect } from "react";
import {
  X,
  User,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Star,
  Save,
  Check,
  Building2,
  UserCheck,
  AlertTriangle,
  Trash2,
} from "lucide-react";
import { useAuth } from "../components/contexts/AuthContext";
import { useToast } from "./ToastContainer";
import { supabase } from "../lib/supabase";
import "./SettingsModal.css";

function SettingsModal({ isOpen, onClose, profile, onProfileUpdate }) {
  const { user: currentUser, updateUserRole, logout } = useAuth();
  const { showToast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    email: "",
    location: "",
    bio: "",
    experience: "",
    skills: [],
    role: "",
  });
  const [newSkill, setNewSkill] = useState("");

  // Блокуємо скрол при відкритті модалки
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  useEffect(() => {
    if (profile && isOpen) {
      console.log("🔄 SettingsModal: Updating form with profile:", profile);
      setEditForm({
        name: profile.name || "",
        phone: profile.phone || "",
        email: profile.email || "",
        location: profile.location || "",
        bio: profile.bio || "",
        experience: profile.experience || "",
        skills: [...(profile.skills || [])],
        role: profile.role || "jobseeker",
      });
    }
  }, [profile, isOpen]);

  if (!isOpen) return null;

  const canChangeName = () => {
    const lastChange = new Date(profile.lastNameChange);
    const now = new Date();
    const diffMonths =
      (now.getFullYear() - lastChange.getFullYear()) * 12 +
      now.getMonth() -
      lastChange.getMonth();
    return diffMonths >= 1;
  };

  const handleAddSkill = () => {
    if (newSkill.trim() && !editForm.skills.includes(newSkill.trim())) {
      setEditForm((prev) => ({
        ...prev,
        skills: [...prev.skills, newSkill.trim()],
      }));
      setNewSkill("");
    }
  };

  const handleRemoveSkill = (skill) => {
    setEditForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skill),
    }));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleRoleChange = (role) => {
    setEditForm((prev) => ({ ...prev, role }));
  };

  const handleSave = async () => {
    setIsLoading(true);

    try {
      const updates = {};

      if (editForm.name !== profile.name) {
        if (!canChangeName()) {
          showToast(
            "Змінювати ім'я можна не частіше 1 разу на місяць",
            "error",
            3000,
          );
          setEditForm((prev) => ({ ...prev, name: profile.name }));
          setIsLoading(false);
          return;
        }
        updates.name = editForm.name;
        updates.last_name_change = new Date().toISOString();
      }

      if (editForm.email !== profile.email) {
        updates.email = editForm.email;
      }

      if (editForm.phone !== profile.phone) {
        updates.phone = editForm.phone;
      }

      if (editForm.location !== profile.location) {
        updates.location = editForm.location;
      }

      if (editForm.bio !== profile.bio) {
        updates.bio = editForm.bio;
      }

      if (editForm.experience !== profile.experience) {
        updates.experience = editForm.experience;
      }

      if (JSON.stringify(editForm.skills) !== JSON.stringify(profile.skills)) {
        updates.skills = editForm.skills;
      }

      if (editForm.role !== profile.role) {
        updates.role = editForm.role;
      }

      updates.updated_at = new Date().toISOString();

      if (Object.keys(updates).length === 1 && updates.updated_at) {
        showToast("Немає змін для збереження", "info", 2000);
        setIsLoading(false);
        return;
      }

      console.log("Saving updates:", updates);

      const { error } = await supabase
        .from("profiles")
        .update(updates)
        .eq("id", profile.id);

      if (error) {
        console.error("Supabase error:", error);
        throw error;
      }

      if (updateUserRole && editForm.role !== profile.role) {
        updateUserRole(editForm.role);
      }

      const updatedProfile = { ...profile, ...updates };
      onProfileUpdate?.(updatedProfile);

      if (onProfileUpdate) {
        const updatedProfile = { ...profile, ...updates };
        onProfileUpdate(updatedProfile);

        setEditForm((prev) => ({
          ...prev,
          ...updates,
        }));
      }

      showToast(
        "Налаштування збережено! Сторінка оновиться...",
        "success",
        2000,
      );

      setTimeout(() => {
        window.location.reload();
      }, 3000);

      onClose();
    } catch (error) {
      console.error("Error saving settings:", error);
      showToast("Помилка при збереженні: " + error.message, "error", 3000);
      setIsLoading(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== "ВИДАЛИТИ") {
      showToast('Введіть "ВИДАЛИТИ" для підтвердження', "error", 3000);
      return;
    }

    setIsDeleting(true);

    try {
      // Видаляємо всі оголошення користувача
      await supabase.from("jobs").delete().eq("user_id", profile.id);
      await supabase.from("resumes").delete().eq("user_id", profile.id);

      // Видаляємо відгуки
      await supabase
        .from("profile_reviews")
        .delete()
        .eq("reviewer_id", profile.id);
      await supabase
        .from("profile_reviews")
        .delete()
        .eq("profile_id", profile.id);

      // Видаляємо з адмінів (якщо був)
      await supabase.from("admins").delete().eq("user_id", profile.id);

      // Видаляємо профіль
      await supabase.from("profiles").delete().eq("id", profile.id);

      // Видаляємо акаунт автентифікації
      const { error } = await supabase.auth.admin.deleteUser(profile.id);

      // Якщо немає прав адміна для видалення через admin API, використовуємо альтернативу
      if (error) {
        console.error("Admin delete error:", error);
        // Просто виходимо, користувач видалить акаунт через підтримку
        showToast(
          "Для повного видалення зверніться в підтримку",
          "warning",
          3000,
        );
      }

      // Виходимо з акаунта
      await logout();

      showToast("Ваш акаунт видалено", "success", 3000);

      // Перезавантажуємо сторінку через 1 секунду
      setTimeout(() => {
        window.location.href = "/";
      }, 1000);

      onClose();
    } catch (error) {
      console.error("Error deleting account:", error);
      showToast("Помилка при видаленні акаунта", "error", 3000);
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
      setDeleteConfirmText("");
    }
  };

  const handleClose = () => {
    setShowDeleteConfirm(false);
    setDeleteConfirmText("");
    onClose();
  };

  return (
    <div className="settings-modal-overlay">
      <div className="settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="settings-modal-header">
          <h3>Налаштування профілю</h3>
          <button onClick={handleClose}>
            <X size={20} />
          </button>
        </div>

        <div className="settings-modal-body">
          <div className="settings-settings-field">
            <label>
              <User size={16} />
              <span>Ім'я</span>
            </label>
            <input
              type="text"
              name="name"
              value={editForm.name}
              onChange={handleInputChange}
              placeholder="Ваше ім'я"
            />
          </div>

          <div className="settings-settings-field">
            <label>
              <Mail size={16} />
              <span>Email</span>
            </label>
            <input
              type="email"
              name="email"
              value={editForm.email}
              onChange={handleInputChange}
              placeholder="Email"
            />
          </div>

          <div className="settings-settings-field">
            <label>
              <Phone size={16} />
              <span>Телефон</span>
            </label>
            <input
              type="tel"
              name="phone"
              value={editForm.phone}
              onChange={handleInputChange}
              placeholder="+420 XXX XXX XXX"
            />
          </div>

          <div className="settings-settings-field">
            <label>
              <MapPin size={16} />
              <span>Місто</span>
            </label>
            <input
              type="text"
              name="location"
              value={editForm.location}
              onChange={handleInputChange}
              placeholder="Praha, Brno, Ostrava..."
            />
          </div>

          <div className="settings-settings-field">
            <label>Роль</label>
            <div className="settings-role-toggle">
              <button
                type="button"
                className={`settings-role-option ${editForm.role === "jobseeker" ? "active" : ""}`}
                onClick={() => handleRoleChange("jobseeker")}
              >
                <UserCheck size={16} />
                <span>Шукаю роботу</span>
                {editForm.role === "jobseeker" && <Check size={14} />}
              </button>
              <button
                type="button"
                className={`settings-role-option ${editForm.role === "employer" ? "active" : ""}`}
                onClick={() => handleRoleChange("employer")}
              >
                <Building2 size={16} />
                <span>Роботодавець</span>
                {editForm.role === "employer" && <Check size={14} />}
              </button>
            </div>
          </div>

          <div className="settings-settings-field">
            <label>
              <User size={16} />
              <span>Про себе</span>
            </label>
            <textarea
              name="bio"
              value={editForm.bio}
              onChange={handleInputChange}
              rows="3"
              placeholder="Розкажіть про себе..."
            />
          </div>

          <div className="settings-settings-field">
            <label>
              <Briefcase size={16} />
              <span>Досвід роботи</span>
            </label>
            <textarea
              name="experience"
              value={editForm.experience}
              onChange={handleInputChange}
              rows="3"
              placeholder="Опишіть ваш досвід..."
            />
          </div>

          <div className="settings-settings-field">
            <label>
              <Star size={16} />
              <span>Навички</span>
            </label>
            <div className="settings-skills">
              <div className="settings-skills-list">
                {editForm.skills.map((skill, i) => (
                  <span key={i} className="settings-skill">
                    {skill}
                    <button onClick={() => handleRemoveSkill(skill)}>×</button>
                  </span>
                ))}
              </div>
              <div className="settings-add-skill">
                <input
                  type="text"
                  placeholder="Додати навичку..."
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyPress={(e) =>
                    e.key === "Enter" && (e.preventDefault(), handleAddSkill())
                  }
                />
                <button onClick={handleAddSkill}>+</button>
              </div>
            </div>
          </div>

          {/* Розділювач та кнопка видалення аккаунта */}
          <div className="settings-divider">
            <span>Небезпечна зона</span>
          </div>

          {!showDeleteConfirm ? (
            <button
              className="settings-delete-btn"
              onClick={() => setShowDeleteConfirm(true)}
            >
              <Trash2 size={16} />
              Видалити акаунт
            </button>
          ) : (
            <div className="settings-delete-confirm">
              <div className="settings-delete-warning">
                <AlertTriangle size={20} />
                <p>Ви впевнені? Цю дію не можна скасувати.</p>
              </div>
              <p className="settings-delete-hint">
                Введіть <strong>ВИДАЛИТИ</strong> для підтвердження
              </p>
              <input
                type="text"
                placeholder="Введіть ВИДАЛИТИ"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                className="settings-delete-input"
              />
              <div className="settings-delete-actions">
                <button
                  className="settings-cancel-delete"
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setDeleteConfirmText("");
                  }}
                >
                  Скасувати
                </button>
                <button
                  className="settings-confirm-delete"
                  onClick={handleDeleteAccount}
                  disabled={isDeleting}
                >
                  {isDeleting ? "Видалення..." : "Підтвердити видалення"}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="settings-modal-footer">
          <button className="settings-cancel" onClick={handleClose}>
            Скасувати
          </button>
          <button
            className="settings-save"
            onClick={handleSave}
            disabled={isLoading}
          >
            <Save size={16} />
            {isLoading ? "Збереження..." : "Зберегти"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default SettingsModal;
