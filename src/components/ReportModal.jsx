import { useState } from "react";
import { X, AlertTriangle, Flag } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useToast } from "./ToastContainer";
import "./ReportModal.css";

const REASONS = [
  { id: "spam", label: "Спам або реклама" },
  { id: "fraud", label: "Шахрайство або обман" },
  { id: "inappropriate", label: "Недопустимий вміст" },
  { id: "fake", label: "Фейкове оголошення" },
  { id: "duplicate", label: "Дублікат" },
  { id: "other", label: "Інша причина" },
];

function ReportModal({ isOpen, onClose, targetType, targetId, targetTitle }) {
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { showToast } = useToast();

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!reason) {
      showToast("Виберіть причину скарги", "error");
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await supabase.from("reports").insert({
        reporter_id: (await supabase.auth.getUser()).data.user?.id,
        target_type: targetType,
        target_id: targetId,
        reason: REASONS.find((r) => r.id === reason)?.label || reason,
        description: description.trim() || null,
      });

      if (error) throw error;

      showToast(
        "Скаргу надіслано. Ми розглянемо її найближчим часом.",
        "success",
        5000,
      );
      onClose();
      setReason("");
      setDescription("");
    } catch (error) {
      console.error("Error submitting report:", error);
      showToast("Помилка при надсиланні скарги", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="report-modal-overlay" onClick={onClose}>
      <div className="report-modal" onClick={(e) => e.stopPropagation()}>
        <div className="report-modal-header">
          <div className="report-modal-header-icon">
            <Flag size={20} />
          </div>
          <h3>
            Поскаржитись на{" "}
            {targetType === "job"
              ? "вакансію"
              : targetType === "resume"
                ? "резюме"
                : targetType === "user"
                  ? "користувача"
                  : "відгук"}
          </h3>
          <button className="report-modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="report-modal-form">
          <div className="report-target">
            <strong>Оголошення:</strong> {targetTitle}
          </div>

          <div className="report-form-group">
            <label>Причина скарги *</label>
            <div className="report-reasons">
              {REASONS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={`report-reason-btn ${reason === r.id ? "active" : ""}`}
                  onClick={() => setReason(r.id)}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="report-form-group">
            <label>Додатковий коментар (необов'язково)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Опишіть детальніше, що саме викликає підозру..."
              rows={4}
            />
          </div>

          <div className="report-modal-footer">
            <button
              type="button"
              className="report-cancel-btn"
              onClick={onClose}
            >
              Скасувати
            </button>
            <button
              type="submit"
              className="report-submit-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Надсилання..." : "Надіслати скаргу"}
              <AlertTriangle size={16} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ReportModal;
