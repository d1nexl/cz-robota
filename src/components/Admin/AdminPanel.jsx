import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Briefcase,
  Eye,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  ArrowLeft,
  Shield,
  Settings,
  UserCheck,
  UserX,
  Trash2,
  Search,
  Calendar,
  Activity,
  FileText,
  BarChart3,
  ChevronRight,
  AlertCircle,
  CheckCircle,
  Clock,
  MessageSquare,
  Reply,
  X,
  Filter,
  Download,
  Mail,
  Phone,
  MapPin,
  Award,
  Star,
  Zap,
  PieChart,
  TrendingUp as TrendingUpIcon,
  UserPlus,
  FilePlus,
  CheckSquare,
  MoreVertical,
  Edit,
  Copy,
  ExternalLink,
  Home,
  User,
  Info,
  MoreHorizontal,
  MousePointerClick,
  Link2,
  Calculator,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../ToastContainer";
import { supabase } from "../../lib/supabase";
import { useJobs } from "../contexts/JobsContext";
import "./AdminPanel.css";

// Компонент статистичної картки
const StatCard = ({
  icon: Icon,
  title,
  value,
  todayValue,
  trend,
  color,
  onClick,
}) => (
  <div className="stat-card" onClick={onClick}>
    <div
      className="stat-card-icon"
      style={{ background: color.bg, color: color.main }}
    >
      <Icon size={22} />
    </div>
    <div className="stat-card-content">
      <span className="stat-card-title">{title}</span>
      <span className="stat-card-value">{value.toLocaleString()}</span>
      {todayValue !== undefined && (
        <div className="stat-card-today">
          <span className="stat-card-today-badge">+{todayValue}</span>
          <span>сьогодні</span>
        </div>
      )}
      {trend && (
        <div
          className={`stat-card-trend ${trend >= 0 ? "positive" : "negative"}`}
        >
          {trend >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          <span>{Math.abs(trend)}%</span>
        </div>
      )}
    </div>
  </div>
);

// Модальне вікно для деталей користувача
const UserDetailsModal = ({
  user,
  isOpen,
  onClose,
  onUpdateRole,
  onDelete,
  onViewProfile,
}) => {
  const [isUpdating, setIsUpdating] = useState(false);
  const [activeSection, setActiveSection] = useState("info"); // info, activity, stats

  if (!isOpen || !user) return null;

  const handleUpdateRole = async () => {
    setIsUpdating(true);
    await onUpdateRole(user.id, user.is_admin ? "user" : "admin");
    setIsUpdating(false);
    onClose();
  };

  const handleDelete = async () => {
    if (
      confirm(
        `Ви впевнені, що хочете видалити користувача "${user.name || user.email}"? Цю дію не можна скасувати.`,
      )
    ) {
      await onDelete(user.id);
      onClose();
    }
  };

  // Отримання ініціалів для аватара
  const getInitials = () => {
    if (user.name) {
      const names = user.name.split(" ");
      if (names.length >= 2)
        return `${names[0][0]}${names[1][0]}`.toUpperCase();
      return user.name.slice(0, 2).toUpperCase();
    }
    return "U";
  };

  // Форматування дати
  const formatDate = (dateString) => {
    if (!dateString) return "—";
    const date = new Date(dateString);
    return date.toLocaleDateString("uk-UA", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  // Отримання кольору для ролі
  const roleColor = user.is_admin
    ? {
        bg: "linear-gradient(135deg, #1D9E75 0%, #158564 100%)",
        text: "#ffffff",
        label: "Адміністратор",
      }
    : {
        bg: "linear-gradient(135deg, #6b7280 0%, #4b5563 100%)",
        text: "#ffffff",
        label: "Користувач",
      };

  return (
    <div className="modal-overlay modern-modal-overlay" onClick={onClose}>
      <div className="modern-modal" onClick={(e) => e.stopPropagation()}>
        {/* Декоративний фоновий елемент */}
        <div className="modal-glow" />

        {/* Кнопка закриття */}
        <button className="modal-close-btn" onClick={onClose}>
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        {/* Hero секція з аватаром */}
        <div className="modal-hero">
          <div className="modal-avatar-wrapper">
            <div className="modal-avatar-ring">
              <div className="modal-avatar">
                {user.avatar_url ? (
                  <img src={user.avatar_url} alt={user.name} />
                ) : (
                  <span className="avatar-initials">{getInitials()}</span>
                )}
              </div>
            </div>
            <div
              className="modal-role-badge"
              style={{ background: roleColor.bg }}
            >
              {roleColor.label}
            </div>
          </div>
          <h2 className="modal-user-name">{user.name || "Без імені"}</h2>
          <p className="modal-user-email">{user.email}</p>
        </div>

        {/* Навігаційні вкладки */}
        <div className="modal-tabs">
          <button
            className={`modal-tab ${activeSection === "info" ? "active" : ""}`}
            onClick={() => setActiveSection("info")}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <circle
                cx="12"
                cy="8"
                r="0.5"
                fill="currentColor"
                stroke="none"
              />
            </svg>
            Особисті дані
          </button>
          <button
            className={`modal-tab ${activeSection === "activity" ? "active" : ""}`}
            onClick={() => setActiveSection("activity")}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
            Активність
          </button>
          <button
            className={`modal-tab ${activeSection === "stats" ? "active" : ""}`}
            onClick={() => setActiveSection("stats")}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <line x1="18" y1="20" x2="18" y2="10" />
              <line x1="12" y1="20" x2="12" y2="4" />
              <line x1="6" y1="20" x2="6" y2="14" />
            </svg>
            Статистика
          </button>
        </div>

        {/* Вміст вкладок */}
        <div className="modal-body">
          {/* Інформаційна секція */}
          {activeSection === "info" && (
            <div className="modal-info-section">
              <div className="info-grid">
                <div className="info-card">
                  <div
                    className="info-icon"
                    style={{
                      background:
                        "linear-gradient(135deg, #e6f5ef 0%, #d1f0e5 100%)",
                      color: "#1D9E75",
                    }}
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <rect x="2" y="2" width="20" height="20" rx="2.18" />
                      <path d="M7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5" />
                    </svg>
                  </div>
                  <div className="info-content">
                    <label>ID користувача</label>
                    <p className="user-id">{user.id}</p>
                    <button
                      className="copy-id-btn"
                      onClick={() => {
                        navigator.clipboard.writeText(user.id);
                        // можна додати toast повідомлення
                      }}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <rect
                          x="9"
                          y="9"
                          width="13"
                          height="13"
                          rx="2"
                          ry="2"
                        />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </svg>
                      Копіювати
                    </button>
                  </div>
                </div>

                <div className="info-card">
                  <div
                    className="info-icon"
                    style={{
                      background:
                        "linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)",
                      color: "#4f46e5",
                    }}
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                  </div>
                  <div className="info-content">
                    <label>Email</label>
                    <p>{user.email}</p>
                  </div>
                </div>

                <div className="info-card">
                  <div
                    className="info-icon"
                    style={{
                      background:
                        "linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)",
                      color: "#d97706",
                    }}
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.574 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                  </div>
                  <div className="info-content">
                    <label>Телефон</label>
                    <p>
                      {user.phone || (
                        <span className="no-data">Не вказано</span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="info-card">
                  <div
                    className="info-icon"
                    style={{
                      background:
                        "linear-gradient(135deg, #fce7f3 0%, #fbcfe8 100%)",
                      color: "#db2777",
                    }}
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  </div>
                  <div className="info-content">
                    <label>Місто / Локація</label>
                    <p>
                      {user.location || (
                        <span className="no-data">Не вказано</span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="info-card">
                  <div
                    className="info-icon"
                    style={{
                      background:
                        "linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%)",
                      color: "#0284c7",
                    }}
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                      <line x1="16" y1="2" x2="16" y2="6" />
                      <line x1="8" y1="2" x2="8" y2="6" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                  </div>
                  <div className="info-content">
                    <label>Дата реєстрації</label>
                    <p>{formatDate(user.joined_date)}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Секція активності */}
          {activeSection === "activity" && (
            <div className="modal-activity-section">
              <div className="activity-timeline">
                <div className="timeline-item">
                  <div className="timeline-dot success" />
                  <div className="timeline-content">
                    <div className="timeline-title">
                      Реєстрація на платформі
                    </div>
                    <div className="timeline-date">
                      {formatDate(user.joined_date)}
                    </div>
                  </div>
                </div>
                {/* Тут можна додати більше подій активності з API */}
                <div className="timeline-placeholder">
                  <svg
                    width="48"
                    height="48"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <p>Історія активності буде доступна найближчим часом</p>
                </div>
              </div>
            </div>
          )}

          {/* Секція статистики */}
          {activeSection === "stats" && (
            <div className="modal-stats-section">
              <div className="stats-cards">
                <div className="stat-item">
                  <div className="stat-value">0</div>
                  <div className="stat-label">Опубліковано вакансій</div>
                </div>
                <div className="stat-item">
                  <div className="stat-value">0</div>
                  <div className="stat-label">Опубліковано резюме</div>
                </div>
                <div className="stat-item">
                  <div className="stat-value">0</div>
                  <div className="stat-label">Відгуків</div>
                </div>
                <div className="stat-item">
                  <div className="stat-value">0</div>
                  <div className="stat-label">Переглядів профілю</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Футер з кнопками дій */}
        <div className="modal-footer-actions">
          <button
            className="modal-action-btn view-profile"
            onClick={() => onViewProfile(user.id)}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            Переглянути профіль
          </button>

          {user.is_admin ? (
            <button
              className="modal-action-btn warning"
              onClick={handleUpdateRole}
              disabled={isUpdating}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M18 4L20 6L8 18L4 20L6 16L18 4Z" />
                <line x1="16" y1="6" x2="18" y2="8" />
              </svg>
              {isUpdating ? "Оновлення..." : "Зняти права адміна"}
            </button>
          ) : (
            <button
              className="modal-action-btn success"
              onClick={handleUpdateRole}
              disabled={isUpdating}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M20 6L9 17L4 12" />
              </svg>
              {isUpdating ? "Оновлення..." : "Зробити адміністратором"}
            </button>
          )}

          <button className="modal-action-btn danger" onClick={handleDelete}>
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
            Видалити користувача
          </button>
        </div>
      </div>
    </div>
  );
};

// Мобільна картка користувача
const MobileUserCard = ({ user, onOpenDetails, onUpdateRole, onDelete }) => {
  const [showMenu, setShowMenu] = useState(false);

  // Закриття меню при кліку поза ним
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showMenu && !event.target.closest(".mobile-menu-container")) {
        setShowMenu(false);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [showMenu]);

  return (
    <div className="mobile-user-card">
      <div className="mobile-user-header">
        <div className="user-cell">
          {user.avatar_url ? (
            <img
              src={user.avatar_url}
              alt={user.name}
              className="user-avatar"
            />
          ) : (
            <div className="user-avatar-placeholder">
              {user.name?.charAt(0) || "?"}
            </div>
          )}
          <div className="user-info">
            <span className="user-name">{user.name || "Без імені"}</span>
            <span className="user-email">{user.email}</span>
          </div>
        </div>

        <div className="mobile-menu-container">
          <button
            className="mobile-menu-btn"
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
          >
            <MoreVertical size={20} />
          </button>

          {showMenu && (
            <div className="mobile-menu-dropdown">
              <button
                onClick={() => {
                  onOpenDetails();
                  setShowMenu(false);
                }}
              >
                <Info size={16} />
                Деталі
              </button>
              {user.is_admin ? (
                <button
                  onClick={() => {
                    onUpdateRole(user.id, "user");
                    setShowMenu(false);
                  }}
                >
                  <UserX size={16} />
                  Зняти права
                </button>
              ) : (
                <button
                  onClick={() => {
                    onUpdateRole(user.id, "admin");
                    setShowMenu(false);
                  }}
                >
                  <UserCheck size={16} />
                  Зробити адміном
                </button>
              )}
              <button
                className="danger"
                onClick={() => {
                  if (
                    confirm(
                      `Ви впевнені, що хочете видалити користувача "${user.name || user.email}"?`,
                    )
                  ) {
                    onDelete(user.id);
                    setShowMenu(false);
                  }
                }}
              >
                <Trash2 size={16} />
                Видалити
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="mobile-user-badges">
        <span className={`role-badge ${user.is_admin ? "admin" : "user"}`}>
          {user.is_admin ? "Адміністратор" : "Користувач"}
        </span>
        <span className="date-badge">
          <Calendar size={12} />
          {user.formattedDate || "—"}
        </span>
      </div>

      {user.phone && (
        <div className="mobile-user-contact">
          <Phone size={14} />
          <span>{user.phone}</span>
        </div>
      )}

      {user.location && (
        <div className="mobile-user-location">
          <MapPin size={14} />
          <span>{user.location}</span>
        </div>
      )}
    </div>
  );
};

// Компонент таблиці користувачів (адаптивний)
const UsersTable = ({ users, isLoading, onUpdateRole, onDelete, onView }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [selectedUser, setSelectedUser] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch =
        user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesRole =
        roleFilter === "all" ||
        (roleFilter === "admin" && user.is_admin) ||
        (roleFilter === "user" && !user.is_admin);

      return matchesSearch && matchesRole;
    });
  }, [users, searchTerm, roleFilter]);

  const handleOpenDetails = (user) => {
    setSelectedUser(user);
    setIsModalOpen(true);
  };

  const handleViewProfile = (userId) => {
    onView("profile", userId);
  };

  if (isLoading) {
    return (
      <div className="table-loading">
        <div className="spinner" />
        <p>Завантаження користувачів...</p>
      </div>
    );
  }

  return (
    <>
      <div className="data-table-container">
        <div className="table-toolbar">
          <div className="search-wrapper">
            <input
              type="text"
              placeholder="Пошук за ім'ям або email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="filter-wrapper">
            <Filter size={18} />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="all">Всі ролі</option>
              <option value="admin">Адміністратори</option>
              <option value="user">Користувачі</option>
            </select>
          </div>
        </div>

        {isMobile ? (
          // Mobile view - cards
          <div className="mobile-users-list">
            {filteredUsers.length === 0 ? (
              <div className="empty-state">
                <Users size={40} />
                <p>Користувачів не знайдено</p>
              </div>
            ) : (
              filteredUsers.map((user) => (
                <MobileUserCard
                  key={user.id}
                  user={user}
                  onOpenDetails={() => handleOpenDetails(user)}
                  onUpdateRole={onUpdateRole}
                  onDelete={onDelete}
                />
              ))
            )}
          </div>
        ) : (
          // Desktop view - table
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Користувач</th>
                  <th>Контакти</th>
                  <th>Місто</th>
                  <th>Роль</th>
                  <th>Дата реєстрації</th>
                  <th>Дії</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="empty-state">
                      <Users size={40} />
                      <p>Користувачів не знайдено</p>
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <div className="user-cell">
                          {user.avatar_url ? (
                            <img
                              src={user.avatar_url}
                              alt={user.name}
                              className="user-avatar"
                            />
                          ) : (
                            <div className="user-avatar-placeholder">
                              {user.name?.charAt(0) || "?"}
                            </div>
                          )}
                          <div className="user-info">
                            <span className="user-name">
                              {user.name || "Без імені"}
                            </span>
                            <span className="user-email">{user.email}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        {user.phone ? (
                          <div className="contact-cell">
                            <Phone size={14} />
                            <span>{user.phone}</span>
                          </div>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td>
                        {user.location ? (
                          <div className="location-cell">
                            <MapPin size={14} />
                            <span>{user.location}</span>
                          </div>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`role-badge ${user.is_admin ? "admin" : "user"}`}
                        >
                          {user.is_admin ? "Адміністратор" : "Користувач"}
                        </span>
                      </td>
                      <td>
                        <div className="date-cell">
                          <Calendar size={14} />
                          <span>{user.formattedDate || "—"}</span>
                        </div>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button
                            className="action-btn info"
                            onClick={() => handleOpenDetails(user)}
                            title="Деталі"
                          >
                            <Info size={16} />
                            <span className="action-label">Деталі</span>
                          </button>
                          {user.is_admin ? (
                            <button
                              className="action-btn warning"
                              onClick={() => onUpdateRole(user.id, "user")}
                              title="Зняти права адміністратора"
                            >
                              <UserX size={16} />
                              <span className="action-label">Зняти права</span>
                            </button>
                          ) : (
                            <button
                              className="action-btn success"
                              onClick={() => onUpdateRole(user.id, "admin")}
                              title="Зробити адміністратором"
                            >
                              <UserCheck size={16} />
                              <span className="action-label">
                                Зробити адміном
                              </span>
                            </button>
                          )}
                          <button
                            className="action-btn danger"
                            onClick={() => onDelete(user.id)}
                            title="Видалити користувача"
                          >
                            <Trash2 size={16} />
                            <span className="action-label">Видалити</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <UserDetailsModal
        user={selectedUser}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onUpdateRole={onUpdateRole}
        onDelete={onDelete}
        onViewProfile={handleViewProfile}
      />
    </>
  );
};

// Мобільна картка оголошення
const MobilePostCard = ({ post, onView, onDelete }) => {
  const [showMenu, setShowMenu] = useState(false);

  return (
    <div className="mobile-post-card">
      <div className="mobile-post-header">
        <div>
          <span className={`type-badge ${post.type}`}>{post.typeLabel}</span>
          <h4 className="mobile-post-title">{post.title}</h4>
        </div>

        <div className="mobile-menu-container">
          <button
            className="mobile-menu-btn"
            onClick={() => setShowMenu(!showMenu)}
          >
            <MoreHorizontal size={20} />
          </button>

          {showMenu && (
            <div className="mobile-menu-dropdown">
              <button
                onClick={() => {
                  onView(post.type, post.id);
                  setShowMenu(false);
                }}
              >
                <Eye size={16} />
                Переглянути
              </button>
              <button
                className="danger"
                onClick={() => {
                  onDelete(post.id, post.type);
                  setShowMenu(false);
                }}
              >
                <Trash2 size={16} />
                Видалити
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="mobile-post-meta">
        <span className="company-name">{post.company || post.name || "—"}</span>
        {post.city && (
          <span className="location">
            <MapPin size={12} />
            {post.city}
          </span>
        )}
      </div>

      <div className="mobile-post-date">
        <Calendar size={12} />
        <span>{new Date(post.created_at).toLocaleDateString("uk-UA")}</span>
      </div>
    </div>
  );
};

// Компонент таблиці оголошень (адаптивний)
const PostsTable = ({
  jobs,
  resumes,
  isLoading,
  onDelete,
  onView,
  onAddToTop,
  onRemoveFromTop,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  const TOP_DURATION = 3 * 24 * 60 * 60 * 1000;

  const getTopRemaining = (top_at) => {
    if (!top_at) return null;

    const now = Date.now();
    const end = new Date(top_at).getTime() + TOP_DURATION;
    const diff = end - now;

    if (diff <= 0) return "❌ TOP закінчився";

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);

    if (days > 0) return `🔥 ${days} дн. в ТОПі`;
    return `🔥 ${hours} год. в ТОПі`;
  };

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const allPosts = useMemo(() => {
    const jobsList = jobs.map((j) => ({
      ...j,
      type: "job",
      typeLabel: "Вакансія",
    }));
    const resumesList = resumes.map((r) => ({
      ...r,
      type: "resume",
      typeLabel: "Резюме",
    }));
    return [...jobsList, ...resumesList].sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at),
    );
  }, [jobs, resumes]);

  const filteredPosts = useMemo(() => {
    return allPosts.filter((post) => {
      const matchesSearch =
        post.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (post.company || post.name)
          ?.toLowerCase()
          .includes(searchTerm.toLowerCase());
      const matchesType = typeFilter === "all" || post.type === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [allPosts, searchTerm, typeFilter]);

  if (isLoading) {
    return (
      <div className="table-loading">
        <div className="spinner" />
        <p>Завантаження оголошень...</p>
      </div>
    );
  }

  return (
    <div className="data-table-container">
      <div className="table-toolbar">
        <div className="search-wrapper">
          <input
            type="text"
            placeholder="Пошук за назвою або компанією..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="filter-wrapper">
          <Filter size={18} />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="all">Всі оголошення</option>
            <option value="job">Вакансії</option>
            <option value="resume">Резюме</option>
          </select>
        </div>
      </div>

      {isMobile ? (
        <div className="mobile-posts-list">
          {filteredPosts.length === 0 ? (
            <div className="empty-state">
              <FileText size={40} />
              <p>Оголошень не знайдено</p>
            </div>
          ) : (
            filteredPosts.map((post) => (
              <MobilePostCard
                key={`${post.type}-${post.id}`}
                post={post}
                onView={onView}
                onDelete={onDelete}
              />
            ))
          )}
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Тип</th>
                <th>Назва</th>
                <th>Компанія / Ім'я</th>
                <th>Місто</th>
                <th>Дата</th>
                <th>Дії</th>
              </tr>
            </thead>
            <tbody>
              {filteredPosts.length === 0 ? (
                <tr>
                  <td colSpan="6" className="empty-state">
                    <FileText size={40} />
                    <p>Оголошень не знайдено</p>
                  </td>
                </tr>
              ) : (
                filteredPosts.map((post) => (
                  <tr key={`${post.type}-${post.id}`}>
                    <td>
                      <span className={`type-badge ${post.type}`}>
                        {post.typeLabel}
                      </span>
                    </td>
                    <td>
                      <button
                        className="post-link"
                        onClick={() => onView(post.type, post.id)}
                      >
                        {post.title}
                      </button>

                      {/* 🔥 TOP статус */}
                      {post.type === "job" && post.top_at && (
                        <div className="admin-top-status">
                          {getTopRemaining(post.top_at)}
                        </div>
                      )}
                    </td>
                    <td>{post.company || post.name || "—"}</td>
                    <td>
                      {post.city ? (
                        <div className="location-cell">
                          <MapPin size={14} />
                          <span>{post.city}</span>
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      <div className="date-cell">
                        <Calendar size={14} />
                        <span>
                          {new Date(post.created_at).toLocaleDateString(
                            "uk-UA",
                          )}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button
                          className="action-btn info"
                          onClick={() => onView(post.type, post.id)}
                          title="Переглянути"
                        >
                          <Eye size={16} />
                        </button>

                        {post.type === "job" &&
                          (post.top_at ? (
                            <button
                              className="action-btn warning"
                              onClick={() => onRemoveFromTop(post.id)}
                              title="Зняти з ТОПу"
                            >
                              ❌
                            </button>
                          ) : (
                            <button
                              className="action-btn success"
                              onClick={() => onAddToTop(post.id)}
                              title="Додати в ТОП"
                            >
                              🔥
                            </button>
                          ))}

                        <button
                          className="action-btn danger"
                          onClick={() => onDelete(post.id, post.type)}
                          title="Видалити"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// Компонент діаграми активності
const ActivityChart = ({ data }) => {
  const days = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];
  const maxValue = Math.max(...data, 1);

  // Отримуємо назви днів для останніх 7 днів
  const getLast7Days = () => {
    const result = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      result.push(days[date.getDay() === 0 ? 6 : date.getDay() - 1]);
    }
    return result;
  };

  const dayLabels = getLast7Days();

  return (
    <div className="chart-container">
      <div className="chart-header">
        <h3>Активність за тиждень</h3>
        <span className="chart-period">Останні 7 днів</span>
      </div>
      <div className="bar-chart">
        {data.map((value, i) => {
          const height = Math.max(24, (value / maxValue) * 120);
          return (
            <div key={i} className="bar-item">
              <div className="bar" style={{ height: `${height}px` }}>
                <div className="bar-tooltip">{value} відвідувань</div>
              </div>
              <span className="bar-label">{dayLabels[i]}</span>
              <span className="bar-value">{value}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Компонент кругової діаграми
const DonutChart = ({ jobs, resumes, users }) => {
  const total = jobs + resumes + users;
  const jobsPercent = total === 0 ? 0 : (jobs / total) * 100;
  const resumesPercent = total === 0 ? 0 : (resumes / total) * 100;
  const usersPercent = total === 0 ? 0 : (users / total) * 100;

  return (
    <div className="chart-container">
      <div className="chart-header">
        <h3>Розподіл контенту</h3>
        <span className="chart-period">Всього: {total}</span>
      </div>
      <div className="donut-container">
        <div className="donut-chart">
          <svg viewBox="0 0 100 100" className="donut-svg">
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="#eef2f6"
              strokeWidth="12"
            />
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="#1D9E75"
              strokeWidth="12"
              strokeDasharray={`${jobsPercent * 2.51} ${(100 - jobsPercent) * 2.51}`}
              strokeDashoffset="0"
              transform="rotate(-90 50 50)"
              className="donut-segment"
            />
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="12"
              strokeDasharray={`${resumesPercent * 2.51} ${(100 - resumesPercent) * 2.51}`}
              strokeDashoffset={`-${jobsPercent * 2.51}`}
              transform="rotate(-90 50 50)"
              className="donut-segment"
            />
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="#8b5cf6"
              strokeWidth="12"
              strokeDasharray={`${usersPercent * 2.51} ${(100 - usersPercent) * 2.51}`}
              strokeDashoffset={`-${(jobsPercent + resumesPercent) * 2.51}`}
              transform="rotate(-90 50 50)"
              className="donut-segment"
            />
          </svg>
          <div className="donut-center">
            <span className="donut-total">{total}</span>
            <span className="donut-label">всього</span>
          </div>
        </div>
        <div className="donut-legend">
          <div className="legend-item">
            <div className="legend-color jobs" />
            <span>
              Вакансії <strong>{jobs}</strong>
            </span>
          </div>
          <div className="legend-item">
            <div className="legend-color resumes" />
            <span>
              Резюме <strong>{resumes}</strong>
            </span>
          </div>
          <div className="legend-item">
            <div className="legend-color users" />
            <span>
              Користувачі <strong>{users}</strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

// Компонент журналу дій
const ActivityLog = ({ logs, onViewAll }) => {
  const recentLogs = logs.slice(0, 5);

  const getActionIcon = (action) => {
    if (action.includes("видалив")) return <Trash2 size={14} />;
    if (action.includes("додав") || action.includes("створив"))
      return <UserPlus size={14} />;
    if (action.includes("оновив") || action.includes("змінив"))
      return <Edit size={14} />;
    return <Activity size={14} />;
  };

  return (
    <div className="activity-log">
      <div className="log-header">
        <h3>Останні дії</h3>
        {logs.length > 5 && (
          <button className="view-all-btn" onClick={onViewAll}>
            Всі дії <ChevronRight size={14} />
          </button>
        )}
      </div>
      <div className="log-list">
        {recentLogs.length === 0 ? (
          <div className="log-empty">
            <Activity size={24} />
            <p>Ще немає активності</p>
          </div>
        ) : (
          recentLogs.map((log) => (
            <div key={log.id} className="log-item">
              <div className="log-icon">{getActionIcon(log.action)}</div>
              <div className="log-content">
                <div className="log-action">{log.action}</div>
                <div className="log-meta">
                  <span>{log.admin?.name || "Адміністратор"}</span>
                  <span className="log-time">
                    {new Date(log.created_at).toLocaleString("uk-UA")}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const CampaignsTable = ({
  rows,
  isLoading,
  campaignLinks,
  campaignForm,
  setCampaignForm,
  onCreateCampaign,
  isCreatingCampaign,
}) => {
  if (isLoading) {
    return (
      <div className="table-loading">
        <div className="spinner" />
        <p>Завантаження рекламної статистики...</p>
      </div>
    );
  }

  const buildTrackingLink = (campaignCode, targetPath = "/") => {
    const normalizedPath = targetPath?.startsWith("/")
      ? targetPath
      : `/${targetPath || ""}`;
    return `https://robota-cz.cz${normalizedPath}?campaign=${campaignCode}`;
  };

  return (
    <div className="campaigns-page">
      <div className="campaign-link-box">
        <div>
          <h3>Створити нове посилання</h3>
          <p>
            Створи окреме посилання для Telegram, Facebook, постів, реклами чи
            тестів
          </p>
        </div>

        <div className="campaign-generator-grid campaign-generator-grid-4">
          <div className="campaign-field">
            <label>Назва кампанії</label>
            <input
              type="text"
              value={campaignForm.title}
              onChange={(e) =>
                setCampaignForm({ ...campaignForm, title: e.target.value })
              }
              placeholder="Наприклад: квітневі пости"
            />
          </div>

          <div className="campaign-field">
            <label>Канал</label>
            <select
              value={campaignForm.channel}
              onChange={(e) =>
                setCampaignForm({ ...campaignForm, channel: e.target.value })
              }
            >
              <option value="telegram">Telegram</option>
              <option value="facebook">Facebook</option>
              <option value="viber">Viber</option>
              <option value="instagram">Instagram</option>
              <option value="other">Інше</option>
            </select>
          </div>

          <div className="campaign-field">
            <label>Telegram канал / FB група / джерело</label>
            <input
              type="text"
              value={campaignForm.sourceName}
              onChange={(e) =>
                setCampaignForm({ ...campaignForm, sourceName: e.target.value })
              }
              placeholder="Наприклад: Prague Jobs UA"
            />
          </div>

          <div className="campaign-field">
            <label>Сторінка переходу</label>
            <input
              type="text"
              value={campaignForm.targetPath}
              onChange={(e) =>
                setCampaignForm({ ...campaignForm, targetPath: e.target.value })
              }
              placeholder="/"
            />
          </div>
        </div>

        <div className="campaign-generator-actions">
          <button
            className="btn-primary"
            onClick={onCreateCampaign}
            disabled={isCreatingCampaign}
          >
            {isCreatingCampaign ? "Створення..." : "Створити посилання"}
          </button>
        </div>
      </div>

      <div className="data-table-container">
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Назва</th>
                <th>Канал</th>
                <th>Джерело</th>
                <th>Campaign code</th>
                <th>Посилання</th>
                <th>Кліки</th>
                <th>Унікальні</th>
                <th>Реєстрації</th>
                <th>Конверсія</th>
                <th>Сьогодні</th>
                <th>Останній перехід</th>
              </tr>
            </thead>
            <tbody>
              {campaignLinks.length === 0 ? (
                <tr>
                  <td colSpan="11" className="empty-state">
                    <MousePointerClick size={40} />
                    <p>Поки що немає створених посилань</p>
                  </td>
                </tr>
              ) : (
                campaignLinks.map((link) => {
                  const stats = rows.find(
                    (row) => row.campaign_code === link.campaign_code,
                  ) || {
                    total_clicks: 0,
                    unique_clicks: 0,
                    registrations: 0,
                    conversion_rate: 0,
                    today_clicks: 0,
                    last_click_at: null,
                  };

                  const fullLink = buildTrackingLink(
                    link.campaign_code,
                    link.target_path,
                  );

                  return (
                    <tr key={link.id}>
                      <td>{link.title}</td>
                      <td>{link.channel}</td>
                      <td>{link.source_name || "—"}</td>
                      <td>
                        <strong>{link.campaign_code}</strong>
                      </td>
                      <td>
                        <div className="campaign-table-link">
                          <input
                            type="text"
                            value={fullLink}
                            readOnly
                            className="campaign-link-input small"
                          />
                          <button
                            className="btn-outline campaign-copy-btn"
                            onClick={() =>
                              navigator.clipboard.writeText(fullLink)
                            }
                          >
                            Копіювати
                          </button>
                        </div>
                      </td>
                      <td>{stats.total_clicks}</td>
                      <td>{stats.unique_clicks}</td>
                      <td>{stats.registrations}</td>
                      <td>{stats.conversion_rate}%</td>
                      <td>{stats.today_clicks}</td>
                      <td>
                        {stats.last_click_at
                          ? new Date(stats.last_click_at).toLocaleString(
                              "uk-UA",
                            )
                          : "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// Головний компонент адмінпанелі
function AdminPanel() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { fetchJobs: refreshJobs } = useJobs();

  const [reports, setReports] = useState([]);
  const [isLoadingReports, setIsLoadingReports] = useState(false);

  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [stats, setStats] = useState({
    users: 0,
    jobs: 0,
    resumes: 0,
    reviews: 0,
    visits: 0,
    uniqueVisitors: 0,
    todayUsers: 0,
    todayJobs: 0,
    todayResumes: 0,
    todayVisits: 0,
  });
  const [campaignStats, setCampaignStats] = useState({
    totalClicks: 0,
    uniqueClicks: 0,
    todayClicks: 0,
  });
  const [campaignRows, setCampaignRows] = useState([]);
  const [isLoadingCampaigns, setIsLoadingCampaigns] = useState(false);

  const [campaignLinks, setCampaignLinks] = useState([]);
  const [campaignForm, setCampaignForm] = useState({
    title: "",
    channel: "telegram",
    sourceName: "",
    targetPath: "/",
  });
  const [isCreatingCampaign, setIsCreatingCampaign] = useState(false);

  const [weeklyData, setWeeklyData] = useState([0, 0, 0, 0, 0, 0, 0]);
  const [users, setUsers] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [logs, setLogs] = useState([]);
  const [settings, setSettings] = useState({
    siteName: "Robota-CZ",
    contactEmail: "",
    contactPhone: "",
    aboutText: "",
  });
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);

  // Support tickets state
  const [supportTickets, setSupportTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [replyMessage, setReplyMessage] = useState("");
  const [isLoadingTickets, setIsLoadingTickets] = useState(false);
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [ticketFilter, setTicketFilter] = useState("all");

  // Перевірка адміна
  useEffect(() => {
    const checkAdmin = async () => {
      if (!user?.id) {
        setIsLoading(false);
        return;
      }

      try {
        // Перевіряємо наявність user_id в таблиці admins
        const { data, error } = await supabase
          .from("admins")
          .select("user_id, role")
          .eq("user_id", user.id)
          .maybeSingle(); // використовуємо maybeSingle замість single

        setIsAdmin(!!data); // якщо data існує - користувач адмін

        if (data) {
          fetchStats();
          fetchUsers();
          fetchJobsAndResumes();
          fetchLogs();
          fetchSettings();
          fetchSupportTickets();
          fetchReports();
          const links = await fetchCampaignLinks();
          await fetchCampaignStats(links);
        }
      } catch (err) {
        console.error("Admin check error:", err);
        setIsAdmin(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkAdmin();
  }, [user?.id]);

  const fetchStats = async () => {
    try {
      const today = new Date().toISOString().split("T")[0];

      const [
        usersCount,
        jobsCount,
        resumesCount,
        reviewsCount,
        visitsCount,
        todayUsers,
        todayJobs,
        todayResumes,
        todayVisits,
        uniqueVisitorsResult,
      ] = await Promise.all([
        supabase.from("profiles").select("*", { count: "exact", head: true }),
        supabase.from("jobs").select("*", { count: "exact", head: true }),
        supabase.from("resumes").select("*", { count: "exact", head: true }),
        supabase
          .from("profile_reviews")
          .select("*", { count: "exact", head: true }),
        supabase
          .from("page_visits")
          .select("*", { count: "exact", head: true }),

        supabase
          .from("profiles")
          .select("*", { count: "exact", head: true })
          .gte("joined_date", today),

        supabase
          .from("jobs")
          .select("*", { count: "exact", head: true })
          .gte("created_at", today),

        supabase
          .from("resumes")
          .select("*", { count: "exact", head: true })
          .gte("created_at", today),

        supabase
          .from("page_visits")
          .select("*", { count: "exact", head: true })
          .gte("created_at", today),

        supabase.rpc("get_unique_visitors_count"),
      ]);

      if (uniqueVisitorsResult.error) {
        console.error(
          "uniqueVisitorsResult error:",
          uniqueVisitorsResult.error,
        );
      }

      const uniqueVisitors = Number(uniqueVisitorsResult.data || 0);

      // ✅ ВИПРАВЛЕНА ЛОГІКА ДЛЯ weeklyData
      const weekly = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split("T")[0];
        const nextDateStr = new Date(date.getTime() + 86400000)
          .toISOString()
          .split("T")[0];

        const { count: visitsDay } = await supabase
          .from("page_visits")
          .select("*", { count: "exact", head: true })
          .gte("created_at", dateStr)
          .lt("created_at", nextDateStr);

        weekly.push(visitsDay || 0);
      }

      console.log("📊 Статистика завантажена:", {
        users: usersCount.count,
        jobs: jobsCount.count,
        resumes: resumesCount.count,
        weekly: weekly,
      });

      setStats({
        users: usersCount.count || 0,
        jobs: jobsCount.count || 0,
        resumes: resumesCount.count || 0,
        reviews: reviewsCount.count || 0,
        visits: visitsCount.count || 0,
        uniqueVisitors: uniqueVisitors,
        todayUsers: todayUsers.count || 0,
        todayJobs: todayJobs.count || 0,
        todayResumes: todayResumes.count || 0,
        todayVisits: todayVisits.count || 0,
      });

      setWeeklyData(weekly);
    } catch (error) {
      console.error("Error fetching stats:", error);
      showToast("Помилка завантаження статистики", "error");
    }
  };

  const fetchUsers = async () => {
    setIsLoadingUsers(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("joined_date", { ascending: false });

      if (error) throw error;

      const { data: admins, error: adminsError } = await supabase
        .from("admins")
        .select("user_id");

      if (adminsError) throw adminsError;

      const adminIds = new Set((admins || []).map((admin) => admin.user_id));

      const usersWithRole = (data || []).map((u) => ({
        ...u,
        is_admin: adminIds.has(u.id),
        accountType: u.role, // employer / worker / job_seeker
        formattedDate: u.joined_date
          ? new Date(u.joined_date).toLocaleDateString("uk-UA")
          : "—",
      }));

      setUsers(usersWithRole);
    } catch (error) {
      console.error("Error fetching users:", error);
      showToast("Помилка завантаження користувачів", "error");
    } finally {
      setIsLoadingUsers(false);
    }
  };

  const fetchJobsAndResumes = async () => {
    setIsLoadingPosts(true);
    try {
      const [jobsData, resumesData] = await Promise.all([
        supabase
          .from("jobs")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("resumes")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);

      setJobs(jobsData.data || []);
      setResumes(resumesData.data || []);
    } catch (error) {
      console.error("Error fetching posts:", error);
    } finally {
      setIsLoadingPosts(false);
    }
  };

  const fetchLogs = async () => {
    try {
      const { data, error } = await supabase
        .from("admin_logs")
        .select("*, admin:admin_id(name)")
        .order("created_at", { ascending: false })
        .limit(20);

      if (!error && data) setLogs(data);
    } catch (error) {
      console.error("Error fetching logs:", error);
    }
  };

  const logAdminAction = async (action, targetType, targetId, details = {}) => {
    try {
      await supabase.from("admin_logs").insert({
        admin_id: user.id,
        action,
        target_type: targetType,
        target_id: targetId,
        details,
      });
      fetchLogs();
    } catch (error) {
      console.error("Error logging action:", error);
    }
  };

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from("site_settings")
        .select("*")
        .single();

      if (data) {
        setSettings({
          siteName: data.site_name || "Robota-CZ",
          contactEmail: data.contact_email || "",
          contactPhone: data.contact_phone || "",
          aboutText: data.about_text || "",
        });
      }
    } catch (error) {
      console.error("Error fetching settings:", error);
    }
  };

  const saveSettings = async () => {
    try {
      const { error } = await supabase.from("site_settings").upsert({
        id: 1,
        site_name: settings.siteName,
        contact_email: settings.contactEmail,
        contact_phone: settings.contactPhone,
        about_text: settings.aboutText,
        updated_at: new Date().toISOString(),
      });

      if (error) throw error;

      await logAdminAction(
        "Оновлення налаштувань сайту",
        "settings",
        "site",
        settings,
      );
      showToast("Налаштування збережено!", "success");
    } catch (error) {
      console.error("Error saving settings:", error);
      showToast("Помилка збереження", "error");
    }
  };

  const updateUserRole = async (userId, newRole) => {
    try {
      if (newRole === "admin") {
        // Додаємо також значення для поля role
        const { error } = await supabase.from("admins").insert({
          user_id: userId,
          role: "admin", // Додаємо роль
        });

        if (error) throw error;

        await logAdminAction(
          `Додано ${userId} до адміністраторів`,
          "user",
          userId,
        );
        showToast("Користувача додано до адмінів", "success");
      } else {
        const { error } = await supabase
          .from("admins")
          .delete()
          .eq("user_id", userId);

        if (error) throw error;

        await logAdminAction(
          `Видалено адміністратора ${userId}`,
          "user",
          userId,
        );
        showToast("Права адміна видалено", "success");
      }

      fetchUsers();
    } catch (error) {
      console.error("Error updating role:", error);
      showToast(`Помилка оновлення ролі: ${error.message}`, "error");
    }
  };

  const deleteUser = async (userId) => {
    if (!confirm("Ви впевнені, що хочете видалити цього користувача?")) return;

    try {
      await supabase.from("profiles").delete().eq("id", userId);
      await logAdminAction(`Видалення користувача ${userId}`, "user", userId);
      showToast("Користувача видалено", "success");
      fetchUsers();
      fetchStats();
    } catch (error) {
      console.error("Error deleting user:", error);
      showToast("Помилка видалення", "error");
    }
  };

  const deletePost = async (id, type) => {
    if (!id) {
      showToast("Немає ID оголошення", "error");
      return;
    }

    if (!confirm(`Видалити оголошення з ID: ${id}?`)) return;

    try {
      const table = type === "job" ? "jobs" : "resumes";

      const { data, error } = await supabase
        .from(table)
        .delete()
        .eq("id", id)
        .select("id");

      if (error) throw error;

      if (!data || data.length === 0) {
        throw new Error(
          "Оголошення не видалилось. Можливо, немає DELETE policy в RLS або такого ID вже немає.",
        );
      }

      await logAdminAction(
        `Видалення ${type === "job" ? "вакансії" : "резюме"} ${id}`,
        type,
        id,
      );

      showToast("Оголошення видалено", "success");

      fetchJobsAndResumes();
      fetchStats();

      if (type === "job") {
        window.dispatchEvent(new CustomEvent("refresh-jobs"));
      }
    } catch (error) {
      console.error("Error deleting post:", error);
      showToast(`Помилка видалення: ${error.message}`, "error");
    }
  };

  const addToTop = async (jobId) => {
    try {
      const now = new Date().toISOString();

      const { error } = await supabase
        .from("jobs")
        .update({
          is_top: true,
          top_at: now,
        })
        .eq("id", jobId);

      if (error) throw error;

      await logAdminAction("Додано в ТОП", "job", jobId);

      showToast("Вакансія додана в ТОП 🔥", "success");
      fetchJobsAndResumes(); // оновлює адмінку
      window.dispatchEvent(new CustomEvent("refresh-jobs"));
    } catch (error) {
      console.error(error);
      showToast("Помилка додавання в ТОП", "error");
    }
  };

  const removeFromTop = async (jobId) => {
    try {
      const { error } = await supabase
        .from("jobs")
        .update({
          is_top: false,
          top_at: null,
        })
        .eq("id", jobId);

      if (error) throw error;

      await logAdminAction("Знято з ТОПу", "job", jobId);

      showToast("Вакансія знята з ТОПу ❌", "success");
      fetchJobsAndResumes(); // оновлює адмінку
      window.dispatchEvent(new CustomEvent("refresh-jobs"));
    } catch (error) {
      console.error(error);
      showToast("Помилка зняття з ТОПу", "error");
    }
  };

  // Support functions
  const fetchSupportTickets = async () => {
    setIsLoadingTickets(true);
    try {
      let query = supabase
        .from("support_tickets")
        .select(
          `
          *,
          user:user_id(name, email, avatar_url),
          replies:support_replies(count)
        `,
        )
        .order("created_at", { ascending: false });

      if (ticketFilter !== "all") {
        query = query.eq("status", ticketFilter);
      }

      const { data, error } = await query;

      if (error) throw error;
      setSupportTickets(data || []);
    } catch (error) {
      console.error("Error fetching support tickets:", error);
      showToast("Помилка завантаження звернень", "error");
    } finally {
      setIsLoadingTickets(false);
    }
  };

  const fetchReports = async () => {
    setIsLoadingReports(true);
    try {
      const { data, error } = await supabase
        .from("reports")
        .select(
          `
        *,
        reporter:reporter_id(name, email, avatar_url),
        reviewed_by_admin:reviewed_by(name)
      `,
        )
        .order("created_at", { ascending: false });

      if (error) throw error;
      setReports(data || []);
    } catch (error) {
      console.error("Error fetching reports:", error);
      showToast("Помилка завантаження скарг", "error");
    } finally {
      setIsLoadingReports(false);
    }
  };

  // Оновлення статусу скарги
  const updateReportStatus = async (reportId, newStatus) => {
    try {
      const { error } = await supabase
        .from("reports")
        .update({
          status: newStatus,
          reviewed_at: new Date().toISOString(),
          reviewed_by: user.id,
        })
        .eq("id", reportId);

      if (error) throw error;

      await logAdminAction(
        `Оновлено статус скарги на "${newStatus}"`,
        "report",
        reportId,
        { status: newStatus },
      );

      // ✅ Оновлюємо локальний стан
      setReports((prev) =>
        prev.map((r) =>
          r.id === reportId
            ? {
                ...r,
                status: newStatus,
                reviewed_at: new Date().toISOString(),
                reviewed_by: user.id,
              }
            : r,
        ),
      );

      showToast(
        `Статус скарги змінено на ${getStatusText(newStatus)}`,
        "success",
      );
    } catch (error) {
      console.error("Error updating report status:", error);
      showToast("Помилка оновлення статусу", "error");
    }
  };

  // Видалення скарги
  const deleteReport = async (reportId) => {
    console.log("🗑️ Видалення скарги з ID:", reportId);

    if (!confirm("Ви впевнені, що хочете видалити цю скаргу?")) return;

    try {
      const { error } = await supabase
        .from("reports")
        .delete()
        .eq("id", reportId);

      if (error) throw error;

      console.log("✅ Скарга видалена з БД");

      await logAdminAction("Видалення скарги", "report", reportId);

      // ✅ ОНОВЛЮЄМО СПИСОК З БД
      await fetchReports();

      showToast("Скаргу видалено", "success");
    } catch (error) {
      console.error("Error deleting report:", error);
      showToast("Помилка видалення скарги: " + error.message, "error");
    }
  };

  // Видалення цільового контенту (вакансії/резюме/користувача) за скаргою
  const deleteTargetByReport = async (report) => {
    const targetType = report.target_type;
    const targetId = report.target_id;

    let confirmMessage = "";
    if (targetType === "job") confirmMessage = "Видалити цю вакансію?";
    else if (targetType === "resume") confirmMessage = "Видалити це резюме?";
    else confirmMessage = "Видалити цього користувача?";

    if (!confirm(confirmMessage)) return;

    try {
      let table = "";
      if (targetType === "job") table = "jobs";
      else if (targetType === "resume") table = "resumes";
      else if (targetType === "user") table = "profiles";

      if (table) {
        const { error } = await supabase
          .from(table)
          .delete()
          .eq("id", targetId);
        if (error) throw error;

        await logAdminAction(
          `Видалено ${targetType} за скаргою`,
          targetType,
          targetId,
          { report_id: report.id },
        );

        // Оновлюємо статус скарги на approved
        await updateReportStatus(report.id, "approved");

        showToast(
          `${targetType === "job" ? "Вакансію" : targetType === "resume" ? "Резюме" : "Користувача"} видалено`,
          "success",
        );

        // Оновлюємо статистику
        fetchStats();
        fetchJobsAndResumes();
        fetchUsers();

        // ✅ Оновлюємо список скарг
        fetchReports();
      }
    } catch (error) {
      console.error("Error deleting target:", error);
      showToast("Помилка видалення", "error");
    }
  };

  // Отримання кольору статусу
  const getStatusColor = (status) => {
    switch (status) {
      case "pending":
        return { bg: "#fef3c7", color: "#d97706" };
      case "reviewed":
        return { bg: "#e0f2fe", color: "#0284c7" };
      case "dismissed":
        return { bg: "#fee2e2", color: "#dc2626" };
      case "approved":
        return { bg: "#d1fae5", color: "#059669" };
      default:
        return { bg: "#f3f4f6", color: "#6b7280" };
    }
  };

  const fetchTicketDetails = async (ticketId) => {
    try {
      const [ticketRes, repliesRes] = await Promise.all([
        supabase
          .from("support_tickets")
          .select("*, user:user_id(name, email, avatar_url)")
          .eq("id", ticketId)
          .single(),
        supabase
          .from("support_replies")
          .select("*")
          .eq("ticket_id", ticketId)
          .order("created_at", { ascending: true }),
      ]);

      if (ticketRes.error) throw ticketRes.error;

      setSelectedTicket({
        ...ticketRes.data,
        replies: repliesRes.data || [],
      });
    } catch (error) {
      console.error("Error fetching ticket details:", error);
      showToast("Помилка завантаження деталей", "error");
    }
  };

  const sendReplyToTicket = async () => {
    if (!replyMessage.trim()) {
      showToast("Введіть текст відповіді", "error");
      return;
    }

    setIsSendingReply(true);

    try {
      const { error } = await supabase.from("support_replies").insert({
        ticket_id: selectedTicket.id,
        author_id: user.id,
        author_type: "admin",
        message: replyMessage,
      });

      if (error) throw error;

      if (selectedTicket.status === "open") {
        await supabase
          .from("support_tickets")
          .update({ status: "in_progress", updated_at: new Date() })
          .eq("id", selectedTicket.id);
      }

      await logAdminAction(
        "Відповідь на звернення до техпідтримки",
        "support_ticket",
        selectedTicket.id,
        { message: replyMessage },
      );

      showToast("Відповідь надіслано", "success");
      setReplyMessage("");
      fetchTicketDetails(selectedTicket.id);
      fetchSupportTickets();
    } catch (error) {
      console.error("Error sending reply:", error);
      showToast("Помилка надсилання відповіді", "error");
    } finally {
      setIsSendingReply(false);
    }
  };

  const updateTicketStatus = async (ticketId, newStatus) => {
    try {
      const { error } = await supabase
        .from("support_tickets")
        .update({
          status: newStatus,
          updated_at: new Date().toISOString(),
          ...(newStatus === "resolved" && {
            resolved_at: new Date().toISOString(),
          }),
        })
        .eq("id", ticketId);

      if (error) throw error;

      await logAdminAction(
        "Зміна статусу звернення",
        "support_ticket",
        ticketId,
        { status: newStatus },
      );

      const statusMessages = {
        open: "Відкрито",
        in_progress: "В роботі",
        resolved: "Вирішено",
        closed: "Закрито",
      };

      showToast(`Статус змінено на ${statusMessages[newStatus]}`, "success");
      fetchSupportTickets();
      if (selectedTicket?.id === ticketId) {
        setSelectedTicket({ ...selectedTicket, status: newStatus });
      }
    } catch (error) {
      console.error("Error updating ticket status:", error);
      showToast("Помилка зміни статусу", "error");
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case "pending":
        return "Очікує";
      case "reviewed":
        return "Переглянуто";
      case "dismissed":
        return "Відхилено";
      case "approved":
        return "Підтверджено";
      default:
        return status;
    }
  };

  const getCategoryText = (category) => {
    const categories = {
      technical: "Технічна проблема",
      billing: "Оплата",
      question: "Питання",
      complaint: "Скарга",
      other: "Інше",
    };
    return categories[category] || category;
  };

  const refreshAll = () => {
    fetchStats();
    fetchUsers();
    fetchJobsAndResumes();
    fetchLogs();
    fetchSupportTickets();
    fetchCampaignLinks();
    fetchCampaignStats();
    showToast("Дані оновлено", "success");
  };

  const slugifyCampaignPart = (value) => {
    return value
      .toLowerCase()
      .trim()
      .replace(/['"`’]/g, "")
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_]/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_+|_+$/g, "");
  };

  const fetchCampaignLinks = async () => {
    try {
      const { data, error } = await supabase
        .from("campaign_links")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      const links = data || [];
      setCampaignLinks(links);
      return links;
    } catch (error) {
      console.error("Error fetching campaign links:", error);
      showToast("Помилка завантаження створених посилань", "error");
      return [];
    }
  };

  const createCampaignLink = async () => {
    const title = campaignForm.title.trim();
    const channel = campaignForm.channel.trim();
    const sourceName = campaignForm.sourceName.trim();
    const targetPath = campaignForm.targetPath.trim() || "/";

    if (!title) {
      showToast("Введи назву кампанії", "error");
      return;
    }

    if (!sourceName) {
      showToast(
        "Введи назву Telegram каналу, групи Facebook або джерела",
        "error",
      );
      return;
    }

    setIsCreatingCampaign(true);

    try {
      const safeTitle = slugifyCampaignPart(title);
      const safeChannel = slugifyCampaignPart(channel);
      const safeSource = slugifyCampaignPart(sourceName);
      const timestamp = Date.now().toString().slice(-6);

      const campaignCode = `${safeChannel}_${safeSource}_${safeTitle}_${timestamp}`;

      const { error } = await supabase.from("campaign_links").insert({
        title,
        channel,
        source_name: sourceName,
        campaign_code: campaignCode,
        target_path: targetPath.startsWith("/") ? targetPath : `/${targetPath}`,
        created_by: user?.id || null,
      });

      if (error) throw error;

      showToast("Посилання успішно створено", "success");

      setCampaignForm({
        title: "",
        channel: "telegram",
        sourceName: "",
        targetPath: "/",
      });

      const links = await fetchCampaignLinks();
      await fetchCampaignStats(links);
    } catch (error) {
      console.error("Error creating campaign link:", error);
      showToast("Помилка створення посилання", "error");
    } finally {
      setIsCreatingCampaign(false);
    }
  };

  const fetchCampaignStats = async (linksOverride = null) => {
    setIsLoadingCampaigns(true);

    try {
      const today = new Date().toISOString().split("T")[0];

      const [
        { data: clicksData, error: clicksError },
        { data: registrationsData, error: registrationsError },
      ] = await Promise.all([
        supabase
          .from("campaign_clicks")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase
          .from("profiles")
          .select("id, registration_campaign_code, joined_date"),
      ]);

      if (clicksError) throw clicksError;
      if (registrationsError) throw registrationsError;

      const clicksRows = clicksData || [];
      const registrationsRows = registrationsData || [];

      const groupedMap = new Map();

      for (const item of clicksRows) {
        const key = item.campaign_code;

        if (!groupedMap.has(key)) {
          groupedMap.set(key, {
            campaign_code: key,
            total_clicks: 0,
            visitors: new Set(),
            today_clicks: 0,
            last_click_at: null,
            registrations: 0,
          });
        }

        const existing = groupedMap.get(key);
        existing.total_clicks += 1;
        existing.visitors.add(item.visitor_id);

        if (item.created_at && item.created_at >= today) {
          existing.today_clicks += 1;
        }

        if (
          !existing.last_click_at ||
          new Date(item.created_at) > new Date(existing.last_click_at)
        ) {
          existing.last_click_at = item.created_at;
        }
      }

      for (const profile of registrationsRows) {
        const campaignCode = profile.registration_campaign_code;
        if (!campaignCode) continue;

        if (!groupedMap.has(campaignCode)) {
          groupedMap.set(campaignCode, {
            campaign_code: campaignCode,
            total_clicks: 0,
            visitors: new Set(),
            today_clicks: 0,
            last_click_at: null,
            registrations: 0,
          });
        }

        const existing = groupedMap.get(campaignCode);
        existing.registrations += 1;
      }

      const preparedRows = Array.from(groupedMap.values()).map((item) => {
        const uniqueClicks = item.visitors.size;
        const conversionRate =
          uniqueClicks > 0
            ? Number(((item.registrations / uniqueClicks) * 100).toFixed(1))
            : 0;

        return {
          campaign_code: item.campaign_code,
          total_clicks: item.total_clicks,
          unique_clicks: uniqueClicks,
          today_clicks: item.today_clicks,
          last_click_at: item.last_click_at,
          registrations: item.registrations,
          conversion_rate: conversionRate,
        };
      });

      preparedRows.sort((a, b) => b.total_clicks - a.total_clicks);

      const linksToUse = linksOverride ?? campaignLinks ?? [];

      const activeCampaignCodes = new Set(
        linksToUse.map((item) => item.campaign_code),
      );

      const activeClicksRows = clicksRows.filter((item) =>
        activeCampaignCodes.has(item.campaign_code),
      );

      const uniqueActiveVisitors = new Set(
        activeClicksRows.map((item) => item.visitor_id),
      ).size;

      const todayActiveClicks = activeClicksRows.filter(
        (item) => item.created_at && item.created_at >= today,
      ).length;

      setCampaignStats({
        totalClicks: activeClicksRows.length,
        uniqueClicks: uniqueActiveVisitors,
        todayClicks: todayActiveClicks,
      });

      setCampaignRows(preparedRows);
    } catch (error) {
      console.error("Error fetching campaign stats:", error);
      showToast("Помилка завантаження рекламної статистики", "error");
    } finally {
      setIsLoadingCampaigns(false);
    }
  };

  const handleViewPost = (type, id) => {
    if (type === "profile") {
      navigate(`/profile/${id}`);
    } else {
      navigate(type === "job" ? `/job/${id}` : `/resume/${id}`);
    }
  };

  if (isLoading) {
    return (
      <div className="admin-loading">
        <div className="spinner-large" />
        <p>Перевірка прав доступу...</p>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="admin-error-page">
        <div className="error-icon">
          <Shield size={48} />
        </div>
        <h2>Доступ заборонено</h2>
        <p>У вас немає прав адміністратора для доступу до цієї сторінки.</p>
        <button className="btn-primary" onClick={() => navigate("/")}>
          <Home size={18} />
          Повернутись на головну
        </button>
      </div>
    );
  }

  // Компонент таблиці скарг
  const ReportsTable = ({
    reports,
    isLoading,
    onUpdateStatus,
    onDeleteReport,
    onDeleteTarget,
    onViewTarget,
  }) => {
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

    useEffect(() => {
      const handleResize = () => setIsMobile(window.innerWidth <= 768);
      window.addEventListener("resize", handleResize);
      return () => window.removeEventListener("resize", handleResize);
    }, []);

    const filteredReports = useMemo(() => {
      return reports.filter((report) => {
        const matchesSearch =
          report.target_title
            ?.toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          report.reason?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          report.reporter?.name
            ?.toLowerCase()
            .includes(searchTerm.toLowerCase());

        const matchesStatus =
          statusFilter === "all" || report.status === statusFilter;

        return matchesSearch && matchesStatus;
      });
    }, [reports, searchTerm, statusFilter]);

    if (isLoading) {
      return (
        <div className="table-loading">
          <div className="spinner" />
          <p>Завантаження скарг...</p>
        </div>
      );
    }

    return (
      <div className="data-table-container">
        <div className="table-toolbar">
          <div className="search-wrapper">
            <Search size={18} />
            <input
              type="text"
              placeholder="Пошук за назвою, причиною або користувачем..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="filter-wrapper">
            <Filter size={18} />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">Всі статуси</option>
              <option value="pending">Очікує</option>
              <option value="reviewed">Переглянуто</option>
              <option value="dismissed">Відхилено</option>
              <option value="approved">Підтверджено</option>
            </select>
          </div>
        </div>

        {isMobile ? (
          <div className="mobile-reports-list">
            {filteredReports.length === 0 ? (
              <div className="empty-state">
                <AlertCircle size={40} />
                <p>Скарг не знайдено</p>
              </div>
            ) : (
              filteredReports.map((report) => (
                <div key={report.id} className="mobile-report-card">
                  <div className="mobile-report-header">
                    <div className="report-target-info">
                      <span className="report-target-type">
                        {report.target_type === "job"
                          ? "📋 Вакансія"
                          : report.target_type === "resume"
                            ? "📄 Резюме"
                            : "👤 Користувач"}
                      </span>
                      <button
                        className="report-target-link"
                        onClick={() =>
                          onViewTarget(report.target_type, report.target_id)
                        }
                      >
                        {report.target_title || report.target_id.slice(0, 20)}
                      </button>
                    </div>
                    <div
                      className="report-status-badge"
                      style={{
                        background: getStatusColor(report.status).bg,
                        color: getStatusColor(report.status).color,
                      }}
                    >
                      {getStatusText(report.status)}
                    </div>
                  </div>

                  <div className="mobile-report-reason">
                    <strong>Причина:</strong> {report.reason}
                  </div>

                  {report.description && (
                    <div className="mobile-report-description">
                      <strong>Коментар:</strong> {report.description}
                    </div>
                  )}

                  <div className="mobile-report-meta">
                    <div className="report-reporter">
                      👤 {report.reporter?.name || "Користувач"}
                    </div>
                    <div className="report-date">
                      📅{" "}
                      {new Date(report.created_at).toLocaleDateString("uk-UA")}
                    </div>
                  </div>

                  <div className="mobile-report-actions">
                    {report.status === "pending" && (
                      <>
                        <button
                          className="action-btn success"
                          onClick={() => onUpdateStatus(report.id, "reviewed")}
                        >
                          <CheckCircle size={14} />
                          Переглянуто
                        </button>
                        <button
                          className="action-btn warning"
                          onClick={() => onUpdateStatus(report.id, "dismissed")}
                        >
                          <X size={14} />
                          Відхилити
                        </button>
                      </>
                    )}
                    {(report.status === "reviewed" ||
                      report.status === "pending") && (
                      <button
                        className="action-btn danger"
                        onClick={() => onDeleteTarget(report)}
                      >
                        <Trash2 size={14} />
                        Видалити контент
                      </button>
                    )}
                    <button
                      className="action-btn info"
                      onClick={() => onDeleteReport(report.id)}
                    >
                      <Trash2 size={14} />
                      Видалити скаргу
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Тип</th>
                  <th>Ціль</th>
                  <th>Причина</th>
                  <th>Скаржник</th>
                  <th>Дата</th>
                  <th>Статус</th>
                  <th>Дії</th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="empty-state">
                      <AlertCircle size={40} />
                      <p>Скарг не знайдено</p>
                    </td>
                  </tr>
                ) : (
                  filteredReports.map((report) => (
                    <tr key={report.id}>
                      <td>
                        <span className="type-badge">
                          {report.target_type === "job"
                            ? "Вакансія"
                            : report.target_type === "resume"
                              ? "Резюме"
                              : "Користувач"}
                        </span>
                      </td>
                      <td>
                        <button
                          className="post-link"
                          onClick={() =>
                            onViewTarget(report.target_type, report.target_id)
                          }
                        >
                          {report.target_title || report.target_id.slice(0, 20)}
                          ...
                        </button>
                      </td>
                      <td>
                        <div className="report-reason-cell">
                          <strong>{report.reason}</strong>
                          {report.description && (
                            <div
                              className="report-description-hint"
                              title={report.description}
                            >
                              {report.description.length > 50
                                ? report.description.slice(0, 50) + "..."
                                : report.description}
                            </div>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="user-cell">
                          <div
                            className="user-avatar-placeholder"
                            style={{ width: 28, height: 28 }}
                          >
                            {report.reporter?.name?.charAt(0) || "?"}
                          </div>
                          <span className="user-name">
                            {report.reporter?.name || "Невідомий"}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="date-cell">
                          <Calendar size={14} />
                          <span>
                            {new Date(report.created_at).toLocaleDateString(
                              "uk-UA",
                            )}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span
                          className="report-status"
                          style={{
                            background: getStatusColor(report.status).bg,
                            color: getStatusColor(report.status).color,
                            padding: "4px 12px",
                            borderRadius: "999px",
                            fontSize: "12px",
                            fontWeight: 600,
                          }}
                        >
                          {getStatusText(report.status)}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons">
                          {report.status === "pending" && (
                            <>
                              <button
                                className="action-btn success"
                                onClick={() =>
                                  updateReportStatus(report.id, "reviewed")
                                }
                                title="Позначити переглянутим"
                              >
                                <CheckCircle size={16} />
                                <span className="action-label">
                                  Переглянуто
                                </span>
                              </button>
                              <button
                                className="action-btn warning"
                                onClick={() =>
                                  updateReportStatus(report.id, "dismissed")
                                }
                                title="Відхилити скаргу"
                              >
                                <X size={16} />
                                <span className="action-label">Відхилити</span>
                              </button>
                            </>
                          )}
                          {(report.status === "reviewed" ||
                            report.status === "pending") && (
                            <button
                              className="action-btn danger"
                              onClick={() => deleteTargetByReport(report)}
                              title="Видалити цільовий контент"
                            >
                              <Trash2 size={16} />
                              <span className="action-label">
                                Видалити контент
                              </span>
                            </button>
                          )}
                          <button
                            className="action-btn info"
                            onClick={() => deleteReport(report.id)}
                            title="Видалити скаргу"
                          >
                            <Trash2 size={16} />
                            <span className="action-label">
                              Видалити скаргу
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="admin-panel">
      <div className="admin-container">
        {/* Header */}
        <div className="admin-header">
          <div className="header-left">
            <div className="logo-area">
              <div className="logo-icon">
                <Shield size={24} />
              </div>
              <div>
                <h1>Адмін панель</h1>
                <p className="header-subtitle">
                  Управління сайтом {settings.siteName}
                </p>
              </div>
            </div>
          </div>
          <div className="header-right">
            <button className="btn-outline" onClick={refreshAll}>
              <RefreshCw size={16} />
              Оновити
            </button>
            <button className="btn-primary" onClick={() => navigate("/")}>
              <Home size={16} />
              На головну
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="admin-tabs">
          <button
            className={`tab ${activeTab === "dashboard" ? "active" : ""}`}
            onClick={() => setActiveTab("dashboard")}
          >
            <BarChart3 size={16} />
            Огляд
          </button>
          <button
            className={`tab ${activeTab === "users" ? "active" : ""}`}
            onClick={() => setActiveTab("users")}
          >
            <Users size={16} />
            Користувачі
            {users.length > 0 && (
              <span className="tab-badge">{users.length}</span>
            )}
          </button>
          <button
            className={`tab ${activeTab === "posts" ? "active" : ""}`}
            onClick={() => setActiveTab("posts")}
          >
            <FileText size={16} />
            Оголошення
            <span className="tab-badge">{jobs.length + resumes.length}</span>
          </button>
          <button
            className={`tab ${activeTab === "campaigns" ? "active" : ""}`}
            onClick={() => setActiveTab("campaigns")}
          >
            <Link2 size={16} />
            Реклама
          </button>
          <button
            className={`tab ${activeTab === "support" ? "active" : ""}`}
            onClick={() => {
              setActiveTab("support");
              fetchSupportTickets();
            }}
          >
            <MessageSquare size={16} />
            Техпідтримка
            {supportTickets.filter(
              (t) => t.status === "open" || t.status === "in_progress",
            ).length > 0 && (
              <span className="tab-badge warning">
                {
                  supportTickets.filter(
                    (t) => t.status === "open" || t.status === "in_progress",
                  ).length
                }
              </span>
            )}
          </button>
          <button
            className={`tab ${activeTab === "reports" ? "active" : ""}`}
            onClick={() => setActiveTab("reports")}
          >
            <AlertCircle size={16} />
            Скарги
            {reports.filter((r) => r.status === "pending").length > 0 && (
              <span className="tab-badge warning">
                {reports.filter((r) => r.status === "pending").length}
              </span>
            )}
          </button>
          <button
            className={`tab ${activeTab === "settings" ? "active" : ""}`}
            onClick={() => setActiveTab("settings")}
          >
            <Settings size={16} />
            Налаштування
          </button>
        </div>

        {/* Dashboard Tab */}
        {activeTab === "dashboard" && (
          <div className="dashboard-content">
            {/* Stats Grid */}
            <div className="stats-grid">
              <StatCard
                icon={Users}
                title="Користувачі"
                value={stats.users}
                todayValue={stats.todayUsers}
                color={{ bg: "#e6f5ef", main: "#1D9E75" }}
              />
              <StatCard
                icon={Briefcase}
                title="Вакансії"
                value={stats.jobs}
                todayValue={stats.todayJobs}
                color={{ bg: "#eef2ff", main: "#4f46e5" }}
              />
              <StatCard
                icon={FileText}
                title="Резюме"
                value={stats.resumes}
                todayValue={stats.todayResumes}
                color={{ bg: "#fef3c7", main: "#d97706" }}
              />
              <StatCard
                icon={Star}
                title="Відгуки"
                value={stats.reviews}
                color={{ bg: "#fce7f3", main: "#db2777" }}
              />
              <StatCard
                icon={Eye}
                title="Відвідування сайту"
                value={stats.visits}
                todayValue={stats.todayVisits}
                color={{
                  main: "#4f46e5",
                  bg: "#eef2ff",
                }}
              />
              <StatCard
                icon={Users}
                title="Унікальні відвідувачі"
                value={stats.uniqueVisitors}
                color={{
                  main: "#8b5cf6",
                  bg: "#f3e8ff",
                }}
              />

              <StatCard
                icon={MousePointerClick}
                title="Кліки кампаній"
                value={campaignStats.totalClicks}
                todayValue={campaignStats.todayClicks}
                color={{
                  bg: "#eef2ff",
                  main: "#4f46e5",
                }}
                onClick={() => setActiveTab("campaigns")}
              />

              <StatCard
                icon={Users}
                title="Унікальні з кампаній"
                value={campaignStats.uniqueClicks}
                color={{
                  bg: "#f3e8ff",
                  main: "#8b5cf6",
                }}
                onClick={() => setActiveTab("campaigns")}
              />

              <StatCard
                icon={Link2}
                title="Кампаній"
                value={campaignLinks.length}
                color={{
                  bg: "#e6f5ef",
                  main: "#1D9E75",
                }}
                onClick={() => setActiveTab("campaigns")}
              />
            </div>

            {/* Charts Section */}
            <div className="charts-section">
              <ActivityChart data={weeklyData} />
              <DonutChart
                jobs={stats.jobs}
                resumes={stats.resumes}
                users={stats.users}
              />
            </div>

            {/* Quick Actions */}
            <div className="quick-actions">
              <h3>Швидкі дії</h3>
              <div className="actions-grid">
                <button
                  className="action-card"
                  onClick={() => setActiveTab("users")}
                >
                  <div
                    className="action-icon"
                    style={{ background: "#e6f5ef", color: "#1D9E75" }}
                  >
                    <UserPlus size={20} />
                  </div>
                  <span>Користувачі</span>
                </button>
                <button
                  className="action-card"
                  onClick={() => setActiveTab("posts")}
                >
                  <div
                    className="action-icon"
                    style={{ background: "#eef2ff", color: "#4f46e5" }}
                  >
                    <FilePlus size={20} />
                  </div>
                  <span>Оголошення</span>
                </button>
                <button
                  className="action-card"
                  onClick={() => setActiveTab("support")}
                >
                  <div
                    className="action-icon"
                    style={{ background: "#fef3c7", color: "#d97706" }}
                  >
                    <MessageSquare size={20} />
                  </div>
                  <span>Техпідтримка</span>
                </button>
                <button
                  className="action-card"
                  onClick={() => setActiveTab("settings")}
                >
                  <div
                    className="action-icon"
                    style={{ background: "#f3e8ff", color: "#9333ea" }}
                  >
                    <Settings size={20} />
                  </div>
                  <span>Налаштування</span>
                </button>
              </div>
            </div>

            {/* Activity Log */}
            <ActivityLog
              logs={logs}
              onViewAll={() => console.log("View all logs")}
            />
          </div>
        )}

        {/* Users Tab */}
        {activeTab === "users" && (
          <div className="tab-content">
            <div className="content-header">
              <h2>Керування користувачами</h2>
              <p>Управління ролями та видалення користувачів</p>
            </div>
            <UsersTable
              users={users}
              isLoading={isLoadingUsers}
              onUpdateRole={updateUserRole}
              onDelete={deleteUser}
              onView={handleViewPost}
            />
          </div>
        )}

        {/* Posts Tab */}
        {activeTab === "posts" && (
          <div className="tab-content">
            <div className="content-header">
              <h2>Керування оголошеннями</h2>
              <p>Перегляд та видалення вакансій та резюме</p>
            </div>
            <PostsTable
              jobs={jobs}
              resumes={resumes}
              isLoading={isLoadingPosts}
              onDelete={deletePost}
              onView={handleViewPost}
              onAddToTop={addToTop}
              onRemoveFromTop={removeFromTop}
            />
          </div>
        )}

        {/* Support Tab */}
        {activeTab === "support" && (
          <div className="tab-content">
            <div className="content-header">
              <h2>Техпідтримка</h2>
              <p>Відповіді на звернення користувачів</p>
            </div>

            <div className="support-container">
              {/* Tickets List */}
              <div className="tickets-list">
                <div className="tickets-header">
                  <div className="tickets-filter">
                    <select
                      value={ticketFilter}
                      onChange={(e) => {
                        setTicketFilter(e.target.value);
                        fetchSupportTickets();
                      }}
                      className="filter-select"
                    >
                      <option value="all">Всі звернення</option>
                      <option value="open">Відкриті</option>
                      <option value="in_progress">В роботі</option>
                      <option value="resolved">Вирішені</option>
                      <option value="closed">Закриті</option>
                    </select>
                    <button className="btn-icon" onClick={fetchSupportTickets}>
                      <RefreshCw size={16} />
                    </button>
                  </div>
                </div>

                <div className="tickets-scroll">
                  {isLoadingTickets ? (
                    <div className="loading-state">
                      <div className="spinner" />
                      <p>Завантаження...</p>
                    </div>
                  ) : supportTickets.length === 0 ? (
                    <div className="empty-state">
                      <MessageSquare size={48} />
                      <p>Немає звернень</p>
                    </div>
                  ) : (
                    supportTickets.map((ticket) => (
                      <div
                        key={ticket.id}
                        className={`ticket-item ${selectedTicket?.id === ticket.id ? "active" : ""}`}
                        onClick={() => fetchTicketDetails(ticket.id)}
                      >
                        <div className="ticket-header">
                          <div className="ticket-subject">{ticket.subject}</div>
                          <div className={`ticket-status ${ticket.status}`}>
                            {getStatusText(ticket.status)}
                          </div>
                        </div>
                        <div className="ticket-user">
                          <Users size={12} />
                          <span>
                            {ticket.user?.name ||
                              ticket.user?.email ||
                              "Користувач"}
                          </span>
                        </div>
                        <div className="ticket-meta">
                          <span className="ticket-category">
                            {getCategoryText(ticket.category)}
                          </span>
                          <span>
                            {new Date(ticket.created_at).toLocaleDateString(
                              "uk-UA",
                            )}
                          </span>
                          <span className="ticket-replies">
                            <MessageSquare size={10} />
                            {ticket.replies?.[0]?.count || 0}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Ticket Details */}
              <div className="ticket-details">
                {selectedTicket ? (
                  <>
                    <div className="details-header">
                      <div>
                        <h3>{selectedTicket.subject}</h3>
                        <div className="details-meta">
                          <span
                            className={`ticket-status ${selectedTicket.status}`}
                          >
                            {getStatusText(selectedTicket.status)}
                          </span>
                          <span className="ticket-category">
                            {getCategoryText(selectedTicket.category)}
                          </span>
                          <span
                            className={`priority ${selectedTicket.priority}`}
                          >
                            {selectedTicket.priority === "high"
                              ? "Високий"
                              : selectedTicket.priority === "medium"
                                ? "Середній"
                                : "Низький"}{" "}
                            пріоритет
                          </span>
                        </div>
                      </div>
                      <div className="details-actions">
                        {/* Красиві кнопки статусу замість select */}
                        <div className="status-buttons">
                          <button
                            className={`status-btn ${selectedTicket.status === "open" ? "active open" : ""}`}
                            onClick={() =>
                              updateTicketStatus(selectedTicket.id, "open")
                            }
                            disabled={
                              selectedTicket.status === "closed" ||
                              selectedTicket.status === "resolved"
                            }
                            title={
                              selectedTicket.status === "closed" ||
                              selectedTicket.status === "resolved"
                                ? "Неможливо змінити закритий/вирішений тікет"
                                : ""
                            }
                          >
                            <AlertCircle size={14} />
                            Відкрито
                          </button>
                          <button
                            className={`status-btn ${selectedTicket.status === "in_progress" ? "active progress" : ""}`}
                            onClick={() =>
                              updateTicketStatus(
                                selectedTicket.id,
                                "in_progress",
                              )
                            }
                            disabled={
                              selectedTicket.status === "closed" ||
                              selectedTicket.status === "resolved"
                            }
                            title={
                              selectedTicket.status === "closed" ||
                              selectedTicket.status === "resolved"
                                ? "Неможливо змінити закритий/вирішений тікет"
                                : ""
                            }
                          >
                            <Clock size={14} />В роботі
                          </button>
                          <button
                            className={`status-btn ${selectedTicket.status === "resolved" ? "active resolved" : ""}`}
                            onClick={() =>
                              updateTicketStatus(selectedTicket.id, "resolved")
                            }
                            disabled={selectedTicket.status === "closed"}
                            title={
                              selectedTicket.status === "closed"
                                ? "Неможливо змінити закритий тікет"
                                : ""
                            }
                          >
                            <CheckCircle size={14} />
                            Вирішено
                          </button>
                          <button
                            className={`status-btn ${selectedTicket.status === "closed" ? "active closed" : ""}`}
                            onClick={() =>
                              updateTicketStatus(selectedTicket.id, "closed")
                            }
                            disabled={
                              selectedTicket.status === "resolved"
                                ? false
                                : selectedTicket.status === "closed"
                            }
                            title={
                              selectedTicket.status !== "resolved" &&
                              selectedTicket.status !== "closed"
                                ? "Спочатку вирішіть тікет"
                                : ""
                            }
                          >
                            <X size={14} />
                            Закрито
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="user-info-card">
                      <div className="user-avatar">
                        {selectedTicket.user?.avatar_url ? (
                          <img src={selectedTicket.user.avatar_url} alt="" />
                        ) : (
                          <Users size={20} />
                        )}
                      </div>
                      <div className="user-details">
                        <strong>
                          {selectedTicket.user?.name || "Користувач"}
                        </strong>
                        <span>{selectedTicket.user?.email}</span>
                      </div>
                    </div>

                    <div className="original-message">
                      <div className="message-header">
                        <strong>Повідомлення користувача</strong>
                        <span>
                          {new Date(selectedTicket.created_at).toLocaleString(
                            "uk-UA",
                          )}
                        </span>
                      </div>
                      <div className="message-text">
                        {selectedTicket.message}
                      </div>
                    </div>

                    <div className="replies-section">
                      <strong>Історія відповідей</strong>
                      {selectedTicket.replies?.length === 0 ? (
                        <div className="no-replies">
                          <MessageSquare size={24} />
                          <p>Ще немає відповідей</p>
                        </div>
                      ) : (
                        selectedTicket.replies.map((reply) => (
                          <div
                            key={reply.id}
                            className={`reply-item ${reply.author_type === "admin" ? "admin" : "user"}`}
                          >
                            <div className="reply-header">
                              <strong>
                                {reply.author_type === "admin"
                                  ? "Техпідтримка"
                                  : selectedTicket.user?.name || "Користувач"}
                              </strong>
                              <span>
                                {new Date(reply.created_at).toLocaleString(
                                  "uk-UA",
                                )}
                              </span>
                            </div>
                            <div className="reply-text">{reply.message}</div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Блок відповіді - заборонено для закритих/вирішених тікетів */}
                    {selectedTicket.status === "resolved" ||
                    selectedTicket.status === "closed" ? (
                      <div className="reply-form-disabled">
                        <div className="disabled-message">
                          {selectedTicket.status === "resolved" ? (
                            <>
                              <CheckCircle size={24} />
                              <strong>Цей тікет вирішено</strong>
                              <p>
                                Якщо у користувача виникнуть додаткові питання,
                                він зможе відкрити нове звернення.
                              </p>
                            </>
                          ) : (
                            <>
                              <X size={24} />
                              <strong>Цей тікет закрито</strong>
                              <p>
                                Для відповіді на закритий тікет, спочатку
                                змініть його статус на "Відкрито" або "В
                                роботі".
                              </p>
                            </>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="reply-form">
                        <textarea
                          value={replyMessage}
                          onChange={(e) => setReplyMessage(e.target.value)}
                          placeholder="Напишіть відповідь користувачу..."
                          rows={4}
                        />
                        <div className="reply-actions">
                          <button
                            className="btn-send"
                            onClick={sendReplyToTicket}
                            disabled={isSendingReply || !replyMessage.trim()}
                          >
                            {isSendingReply ? (
                              <div className="spinner-small" />
                            ) : (
                              <>
                                <Reply size={16} />
                                Надіслати відповідь
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="no-selection">
                    <MessageSquare size={48} />
                    <p>Виберіть звернення для перегляду</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === "settings" && (
          <div className="tab-content">
            <div className="content-header">
              <h2>Налаштування сайту</h2>
              <p>Основні параметри та контактна інформація</p>
            </div>

            <div className="settings-container">
              <div className="settings-group">
                <h3>Основна інформація</h3>
                <div className="settings-field">
                  <label>Назва сайту</label>
                  <input
                    type="text"
                    value={settings.siteName}
                    onChange={(e) =>
                      setSettings({ ...settings, siteName: e.target.value })
                    }
                    placeholder="Назва сайту"
                  />
                </div>
                <div className="settings-field">
                  <label>Контактний Email</label>
                  <div className="field-icon">
                    <Mail size={18} />
                    <input
                      type="email"
                      value={settings.contactEmail}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          contactEmail: e.target.value,
                        })
                      }
                      placeholder="admin@example.com"
                    />
                  </div>
                </div>
                <div className="settings-field">
                  <label>Контактний телефон</label>
                  <div className="field-icon">
                    <Phone size={18} />
                    <input
                      type="tel"
                      value={settings.contactPhone}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          contactPhone: e.target.value,
                        })
                      }
                      placeholder="+420 XXX XXX XXX"
                    />
                  </div>
                </div>
                <div className="settings-field">
                  <label>Про сайт</label>
                  <textarea
                    value={settings.aboutText}
                    onChange={(e) =>
                      setSettings({ ...settings, aboutText: e.target.value })
                    }
                    placeholder="Інформація про сайт..."
                    rows={5}
                  />
                </div>
              </div>

              <div className="settings-actions">
                <button className="btn-save" onClick={saveSettings}>
                  <CheckSquare size={18} />
                  Зберегти налаштування
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === "campaigns" && (
          <div className="tab-content">
            <div className="content-header">
              <h2>Рекламні переходи</h2>
              <p>Статистика переходів по рекламних посиланнях</p>
            </div>

            <CampaignsTable
              rows={campaignRows}
              isLoading={isLoadingCampaigns}
              campaignLinks={campaignLinks}
              campaignForm={campaignForm}
              setCampaignForm={setCampaignForm}
              onCreateCampaign={createCampaignLink}
              isCreatingCampaign={isCreatingCampaign}
            />
          </div>
        )}

        {activeTab === "reports" && (
          <div className="tab-content">
            <div className="content-header">
              <h2>Керування скаргами</h2>
              <p>
                Перегляд та обробка скарг на вакансії, резюме та користувачів
              </p>
            </div>
            <ReportsTable
              reports={reports}
              isLoading={isLoadingReports}
              onUpdateStatus={updateReportStatus}
              onDeleteReport={deleteReport}
              onDeleteTarget={deleteTargetByReport}
              onViewTarget={handleViewPost}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminPanel;
