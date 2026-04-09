// SupportPage.jsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  HelpCircle,
  Send,
  Paperclip,
  X,
  Clock,
  CheckCircle,
  AlertCircle,
  MessageCircle,
  Plus,
  Trash2,
  User,
  Shield,
  File,
  Image,
  ChevronRight,
  Search,
  Filter,
  Star,
  Award,
  Zap,
  Phone,
  Mail,
  MessageSquare,
  CornerDownRight,
  MinusCircle,
  PlusCircle,
  ArrowRight,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../components/contexts/AuthContext";
import { useToast } from "../components/ToastContainer";
import "../components/SupportPage.css";

function SupportPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [tickets, setTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isResolvingTicket, setIsResolvingTicket] = useState(false);

  // Form state
  const [newTicket, setNewTicket] = useState({
    subject: "",
    message: "",
    category: "technical",
    priority: "medium",
  });
  const [attachments, setAttachments] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [stats, setStats] = useState({
    total: 0,
    open: 0,
    resolved: 0,
    inProgress: 0,
    avgResponseTime: "2-4",
  });

  useEffect(() => {
    if (user) {
      fetchTickets();
    }
  }, [user]);

  const fetchTickets = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("support_tickets")
        .select(
          `
          *,
          replies:support_replies(count)
        `,
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      setTickets(data || []);

      const statsData = {
        total: data?.length || 0,
        open: data?.filter((t) => t.status === "open").length || 0,
        resolved: data?.filter((t) => t.status === "resolved").length || 0,
        inProgress: data?.filter((t) => t.status === "in_progress").length || 0,
        avgResponseTime: "2-4",
      };
      setStats(statsData);
    } catch (error) {
      console.error("Error fetching tickets:", error);
      showToast("Помилка завантаження звернень", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchTicketDetails = async (ticketId) => {
    try {
      const [ticketRes, repliesRes] = await Promise.all([
        supabase
          .from("support_tickets")
          .select("*")
          .eq("id", ticketId)
          .single(),
        supabase
          .from("support_replies")
          .select("*, author:author_id(name, avatar_url)")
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

  const uploadAttachment = async (file) => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `support/${user.id}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from("support-attachments")
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const {
      data: { publicUrl },
    } = supabase.storage.from("support-attachments").getPublicUrl(filePath);

    return {
      url: publicUrl,
      name: file.name,
      size: file.size,
      type: file.type,
    };
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!newTicket.subject.trim() || !newTicket.message.trim()) {
      showToast("Заповніть всі обов'язкові поля", "error");
      return;
    }

    setIsSubmitting(true);

    try {
      const { data: ticket, error: ticketError } = await supabase
        .from("support_tickets")
        .insert({
          user_id: user.id,
          subject: newTicket.subject,
          message: newTicket.message,
          category: newTicket.category,
          priority: newTicket.priority,
          status: "open",
        })
        .select()
        .single();

      if (ticketError) throw ticketError;

      if (attachments.length > 0) {
        const uploadedAttachments = [];
        for (const file of attachments) {
          try {
            const uploaded = await uploadAttachment(file);
            uploadedAttachments.push(uploaded);
          } catch (err) {
            console.error("Error uploading attachment:", err);
          }
        }

        if (uploadedAttachments.length > 0) {
          await supabase.from("support_attachments").insert(
            uploadedAttachments.map((att) => ({
              ticket_id: ticket.id,
              file_url: att.url,
              file_name: att.name,
              file_size: att.size,
              file_type: att.type,
            })),
          );
        }
      }

      showToast(
        "Звернення створено! Ми відповімо найближчим часом.",
        "success",
      );
      setShowCreateModal(false);
      resetForm();
      fetchTickets();
    } catch (error) {
      console.error("Error creating ticket:", error);
      showToast("Помилка створення звернення", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendReply = async () => {
    if (!replyText.trim()) {
      showToast("Введіть текст відповіді", "error");
      return;
    }

    setIsSendingReply(true);

    try {
      const { error } = await supabase.from("support_replies").insert({
        ticket_id: selectedTicket.id,
        author_id: user.id,
        author_type: "user",
        message: replyText,
      });

      if (error) throw error;

      if (selectedTicket.status === "resolved") {
        await supabase
          .from("support_tickets")
          .update({ status: "open", updated_at: new Date() })
          .eq("id", selectedTicket.id);
      }

      showToast("Відповідь надіслано", "success");
      setReplyText("");
      fetchTicketDetails(selectedTicket.id);
      fetchTickets();
    } catch (error) {
      console.error("Error sending reply:", error);
      showToast("Помилка надсилання відповіді", "error");
    } finally {
      setIsSendingReply(false);
    }
  };

  // Нова функція для позначення тікета як вирішеного
  const handleResolveTicket = async () => {
    if (!selectedTicket) return;

    setIsResolvingTicket(true);

    try {
      const { error } = await supabase
        .from("support_tickets")
        .update({
          status: "resolved",
          resolved_at: new Date(),
          updated_at: new Date(),
        })
        .eq("id", selectedTicket.id);

      if (error) throw error;

      showToast(
        "Звернення позначено як вирішене. Дякуємо за звернення!",
        "success",
      );

      // Оновлюємо локальний стан
      setSelectedTicket({
        ...selectedTicket,
        status: "resolved",
      });

      // Оновлюємо список тікетів
      fetchTickets();
    } catch (error) {
      console.error("Error resolving ticket:", error);
      showToast("Помилка при спробі закрити звернення", "error");
    } finally {
      setIsResolvingTicket(false);
    }
  };

  const resetForm = () => {
    setNewTicket({
      subject: "",
      message: "",
      category: "technical",
      priority: "medium",
    });
    setAttachments([]);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "open":
        return <AlertCircle size={14} />;
      case "in_progress":
        return <Clock size={14} />;
      case "resolved":
        return <CheckCircle size={14} />;
      default:
        return <MessageCircle size={14} />;
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case "open":
        return "Відкрито";
      case "in_progress":
        return "В роботі";
      case "resolved":
        return "Вирішено";
      case "closed":
        return "Закрито";
      default:
        return status;
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "open":
        return "support-status-open";
      case "in_progress":
        return "support-status-progress";
      case "resolved":
        return "support-status-resolved";
      default:
        return "";
    }
  };

  const getCategoryText = (category) => {
    const categories = {
      technical: "Технічна проблема",
      billing: "Питання оплати",
      question: "Загальне питання",
      complaint: "Скарга",
      other: "Інше",
    };
    return categories[category] || category;
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case "technical":
        return <Zap size={14} />;
      case "billing":
        return <Award size={14} />;
      case "question":
        return <HelpCircle size={14} />;
      case "complaint":
        return <AlertCircle size={14} />;
      default:
        return <MessageCircle size={14} />;
    }
  };

  const getPriorityClass = (priority) => {
    switch (priority) {
      case "high":
        return "priority-high";
      case "medium":
        return "priority-medium";
      case "low":
        return "priority-low";
      default:
        return "";
    }
  };

  const getPriorityText = (priority) => {
    switch (priority) {
      case "high":
        return "Високий";
      case "medium":
        return "Середній";
      case "low":
        return "Низький";
      default:
        return priority;
    }
  };

  const filteredTickets = tickets.filter((ticket) => {
    const matchesSearch =
      ticket.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.message.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      statusFilter === "all" || ticket.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (!user) {
    return (
      <div className="support-page">
        <div className="support-container">
          <div className="support-auth-required">
            <div className="auth-icon-wrapper">
              <HelpCircle size={56} strokeWidth={1.5} />
            </div>
            <h2>Вхід до технічної підтримки</h2>
            <p>
              Увійдіть в акаунт, щоб створити звернення або переглянути історію
              звернень
            </p>
            <button className="support-login-btn" onClick={() => navigate("/")}>
              Увійти в акаунт
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="support-page">
      <div className="support-page-wrapper">
        {/* Hero Section */}
        <div className="support-hero">
          <div className="support-hero-content">
            <div className="support-hero-badge">
              <Star size={14} />
              <span>Підтримка 24/7</span>
            </div>
            <h1>Як ми можемо вам допомогти?</h1>
            <p>
              Наша команда технічної підтримки готова відповісти на ваші
              запитання та вирішити будь-які проблеми
            </p>
            <button
              className="support-hero-btn"
              onClick={() => setShowCreateModal(true)}
            >
              <PlusCircle size={18} />
              Створити нове звернення
            </button>
          </div>
          <div className="support-hero-stats">
            <div className="hero-stat">
              <div className="hero-stat-value">{stats.total}</div>
              <div className="hero-stat-label">Всього звернень</div>
            </div>
            <div className="hero-stat-divider"></div>
            <div className="hero-stat">
              <div className="hero-stat-value">
                {stats.open + stats.inProgress}
              </div>
              <div className="hero-stat-label">Активні</div>
            </div>
            <div className="hero-stat-divider"></div>
            <div className="hero-stat">
              <div className="hero-stat-value">{stats.resolved}</div>
              <div className="hero-stat-label">Вирішено</div>
            </div>
            <div className="hero-stat-divider"></div>
            <div className="hero-stat">
              <div className="hero-stat-value">{stats.avgResponseTime} год</div>
              <div className="hero-stat-label">Середній час відповіді</div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="support-quick-actions">
          <button
            className="quick-action"
            onClick={() => setShowCreateModal(true)}
          >
            <div className="quick-action-icon green">
              <MessageSquare size={20} />
            </div>
            <div className="quick-action-info">
              <h4>Нове звернення</h4>
              <p>Опишіть вашу проблему</p>
            </div>
            <ChevronRight size={18} className="quick-action-arrow" />
          </button>
          {/* <a href="tel:+380442345678" className="quick-action">
          <div className="quick-action-icon blue">
            <Phone size={20} />
          </div>
          <div className="quick-action-info">
            <h4>Гаряча лінія</h4>
            <p>+380 44 234 56 78</p>
          </div>
          <ChevronRight size={18} className="quick-action-arrow" />
        </a> */}
          <a href="mailto:support@robota-cz.cz" className="quick-action">
            <div className="quick-action-icon purple">
              <Mail size={20} />
            </div>
            <div className="quick-action-info">
              <h4>Email підтримка</h4>
              <p>support@robota-cz.cz</p>
            </div>
            <ChevronRight size={18} className="quick-action-arrow" />
          </a>
        </div>

        {/* Main Content Grid */}
        <div className="support-main-grid">
          {/* Tickets List */}
          <div className="support-tickets-card">
            <div className="card-header">
              <div className="card-header-title">
                <MessageCircle size={18} />
                <h3>Мої звернення</h3>
              </div>
              <div className="card-header-badge">{filteredTickets.length}</div>
            </div>

            {/* Search and Filter */}
            <div className="tickets-filters">
              <div className="support-search-wrapper">
                <Search size={16} />
                <input
                  type="text"
                  placeholder="Пошук за темою..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="support-filter-wrapper">
                <Filter size={16} />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">Всі статуси</option>
                  <option value="open">Відкриті</option>
                  <option value="in_progress">В роботі</option>
                  <option value="resolved">Вирішені</option>
                </select>
              </div>
            </div>

            {isLoading ? (
              <div className="support-loading">
                <div className="support-loading-spinner" />
                <p>Завантаження звернень...</p>
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className="support-empty">
                <div className="empty-icon-wrapper">
                  <MessageCircle size={48} strokeWidth={1.5} />
                </div>
                <h4>Ще немає звернень</h4>
                <p>
                  Створіть перше звернення, і ми відповімо вам найближчим часом
                </p>
                <button
                  className="empty-btn"
                  onClick={() => setShowCreateModal(true)}
                >
                  <Plus size={16} />
                  Створити звернення
                </button>
              </div>
            ) : (
              <div className="support-tickets-list">
                {filteredTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className={`support-ticket-item ${selectedTicket?.id === ticket.id ? "active" : ""}`}
                    onClick={() => fetchTicketDetails(ticket.id)}
                  >
                    <div className="ticket-item-header">
                      <div className="ticket-item-title">
                        <div
                          className={`ticket-priority-dot ${getPriorityClass(ticket.priority)}`}
                        />
                        <span className="support-ticket-subject">
                          {ticket.subject}
                        </span>
                      </div>
                      <div
                        className={`support-ticket-status ${getStatusClass(ticket.status)}`}
                      >
                        {getStatusIcon(ticket.status)}
                        {getStatusText(ticket.status)}
                      </div>
                    </div>
                    <div className="support-ticket-meta">
                      <div className="support-ticket-category">
                        {getCategoryIcon(ticket.category)}
                        {getCategoryText(ticket.category)}
                      </div>
                      <div className="support-ticket-date">
                        {new Date(ticket.created_at).toLocaleDateString(
                          "uk-UA",
                          {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          },
                        )}
                      </div>
                    </div>
                    <div className="ticket-item-footer">
                      <div className="support-ticket-replies">
                        <MessageCircle size={12} />
                        {ticket.replies?.[0]?.count || 0} відповідей
                      </div>
                      {ticket.priority === "high" && (
                        <div className="ticket-high-priority">
                          <AlertCircle size={12} />
                          Високий пріоритет
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Ticket Details */}
          {selectedTicket ? (
            <div className="support-details-card">
              <div className="details-header">
                <div className="details-header-top">
                  <div className="details-title-section">
                    <h3>{selectedTicket.subject}</h3>
                    <div
                      className={`details-status ${getStatusClass(selectedTicket.status)}`}
                    >
                      {getStatusText(selectedTicket.status)}
                    </div>
                  </div>
                  <div className="support-details-meta">
                    <div className="meta-item">
                      {getCategoryIcon(selectedTicket.category)}
                      {getCategoryText(selectedTicket.category)}
                    </div>
                    <div className="meta-divider"></div>
                    <div className="meta-item">
                      <Clock size={12} />
                      {new Date(selectedTicket.created_at).toLocaleDateString(
                        "uk-UA",
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="details-message">
                <div className="message-avatar">
                  <User size={20} />
                </div>
                <div className="message-content">
                  <div className="message-author">
                    <span className="author-name">Ви</span>
                    <span className="message-date">
                      {new Date(selectedTicket.created_at).toLocaleString(
                        "uk-UA",
                      )}
                    </span>
                  </div>
                  <div className="support-message-text">
                    {selectedTicket.message}
                  </div>
                </div>
              </div>

              <div className="details-replies">
                {selectedTicket.replies?.map((reply) => (
                  <div
                    key={reply.id}
                    className={`support-reply-item ${reply.author_type === "admin" ? "admin-reply" : "user-reply"}`}
                  >
                    <div className="support-reply-avatar">
                      {reply.author_type === "admin" ? (
                        <Shield size={18} />
                      ) : (
                        <User size={18} />
                      )}
                    </div>
                    <div className="reply-content">
                      <div className="reply-author">
                        <span className="author-name">
                          {reply.author_type === "admin"
                            ? "Команда підтримки"
                            : "Ви"}
                        </span>
                        <span className="support-reply-date">
                          {new Date(reply.created_at).toLocaleString("uk-UA")}
                        </span>
                      </div>
                      <div className="support-reply-text">{reply.message}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Кнопка "Позначити як вирішено" - показується тільки для невирішених тікетів */}
              {selectedTicket.status !== "resolved" &&
                selectedTicket.status !== "closed" && (
                  <div className="details-resolve-section">
                    <button
                      className="resolve-ticket-btn"
                      onClick={handleResolveTicket}
                      disabled={isResolvingTicket}
                    >
                      {isResolvingTicket ? (
                        <div className="resolve-spinner" />
                      ) : (
                        <>
                          <CheckCircle size={18} />
                          Позначити як вирішено
                        </>
                      )}
                    </button>
                    <p className="resolve-hint">
                      Якщо ваше питання вирішене, ви можете закрити це звернення
                    </p>
                  </div>
                )}

              {selectedTicket.status !== "resolved" &&
              selectedTicket.status !== "closed" ? (
                <div className="details-reply-form">
                  <div className="reply-form-header">
                    <CornerDownRight size={16} />
                    <span>Ваша відповідь</span>
                  </div>
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Напишіть вашу відповідь..."
                    rows={4}
                  />
                  <div className="reply-form-actions">
                    <button
                      className="send-reply-btn"
                      onClick={handleSendReply}
                      disabled={isSendingReply || !replyText.trim()}
                    >
                      {isSendingReply ? (
                        <div className="sending-spinner" />
                      ) : (
                        <>
                          <Send size={16} />
                          Надіслати відповідь
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="resolved-notice">
                  <CheckCircle size={20} />
                  <div className="resolved-notice-content">
                    <strong>Звернення вирішено</strong>
                    <p>
                      Якщо у вас залишились питання, створіть нове звернення.
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="support-empty-details">
              <div className="empty-details-icon">
                <MessageSquare size={56} strokeWidth={1.5} />
              </div>
              <h4>Виберіть звернення</h4>
              <p>
                Натисніть на будь-яке звернення ліворуч, щоб переглянути деталі
                та відповіді
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Create Ticket Modal */}
      {showCreateModal && (
        <div
          className="support-modal-overlay"
          onClick={() => setShowCreateModal(false)}
        >
          <div className="support-modal" onClick={(e) => e.stopPropagation()}>
            <div className="support-modal-header">
              <div className="modal-header-content">
                <div className="modal-icon">
                  <MessageSquare size={20} />
                </div>
                <div>
                  <h3>Нове звернення</h3>
                  <p>Опишіть вашу проблему, і ми допоможемо вам</p>
                </div>
              </div>
              <button
                className="support-modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateTicket} className="support-modal-form">
              <div className="form-row">
                <div className="support-form-group">
                  <label>Категорія</label>
                  <div className="category-selector">
                    {[
                      "technical",
                      "billing",
                      "question",
                      "complaint",
                      "other",
                    ].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        className={`category-option ${newTicket.category === cat ? "active" : ""}`}
                        onClick={() =>
                          setNewTicket({ ...newTicket, category: cat })
                        }
                      >
                        {getCategoryIcon(cat)}
                        {getCategoryText(cat)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="support-form-group">
                  <label>Пріоритет</label>
                  <div className="priority-selector">
                    {["low", "medium", "high"].map((pri) => (
                      <button
                        key={pri}
                        type="button"
                        className={`priority-option ${newTicket.priority === pri ? `active ${getPriorityClass(pri)}` : ""}`}
                        onClick={() =>
                          setNewTicket({ ...newTicket, priority: pri })
                        }
                      >
                        {getPriorityText(pri)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="support-form-group">
                <label>Тема звернення</label>
                <input
                  type="text"
                  value={newTicket.subject}
                  onChange={(e) =>
                    setNewTicket({ ...newTicket, subject: e.target.value })
                  }
                  placeholder="Коротко опишіть суть проблеми"
                  required
                />
              </div>

              <div className="support-form-group">
                <label>Повідомлення</label>
                <textarea
                  value={newTicket.message}
                  onChange={(e) =>
                    setNewTicket({ ...newTicket, message: e.target.value })
                  }
                  placeholder="Детально опишіть вашу проблему. Вкажіть, що саме трапилось, коли і які дії виконували..."
                  rows={6}
                  required
                />
              </div>

              <div className="support-form-group">
                <label>Прикріплення</label>
                <div className="attachments-area">
                  <input
                    type="file"
                    id="support-file-input"
                    multiple
                    accept="image/*,.pdf,.doc,.docx,.txt"
                    onChange={(e) =>
                      setAttachments([
                        ...attachments,
                        ...Array.from(e.target.files),
                      ])
                    }
                    style={{ display: "none" }}
                  />
                  <label
                    htmlFor="support-file-input"
                    className="attachments-label"
                  >
                    <Paperclip size={18} />
                    Додати файли
                    <span className="attachments-hint">
                      (максимум 10 файлів, до 10MB кожен)
                    </span>
                  </label>
                  {attachments.length > 0 && (
                    <div className="attachments-list">
                      {attachments.map((file, idx) => (
                        <div key={idx} className="attachment-item">
                          {file.type.startsWith("image/") ? (
                            <Image size={14} />
                          ) : (
                            <File size={14} />
                          )}
                          <span className="attachment-name">{file.name}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setAttachments(
                                attachments.filter((_, i) => i !== idx),
                              )
                            }
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="support-modal-footer">
                <button
                  type="button"
                  className="support-cancel-btn"
                  onClick={() => setShowCreateModal(false)}
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  className="support-submit-btn"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <div className="support-submitting-spinner" />
                  ) : (
                    <>
                      Надіслати звернення
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default SupportPage;
