import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../ToastContainer";
import {
  Mail,
  Phone,
  X,
  ChevronDown,
  CheckCircle,
  RefreshCw,
  Sparkles,
  Gift,
} from "lucide-react";
import "./AuthModal.css";

function RegisterModal() {
  const {
    isRegisterOpen,
    setIsRegisterOpen,
    setIsLoginOpen,
    register,
    isAuthActionLoading,
    showEmailConfirmationMessage,
    lastRegisteredEmail,
    setShowEmailConfirmationMessage,
    resendConfirmation,
  } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    if (isRegisterOpen || showEmailConfirmationMessage) {
      document.body.style.overflow = "hidden";
      document.body.style.position = "fixed";
      document.body.style.width = "100%";
    }

    return () => {
      document.body.style.overflow = "";
      document.body.style.position = "";
      document.body.style.width = "";
    };
  }, [isRegisterOpen, showEmailConfirmationMessage]);

  // Модалка підтвердження email — відображається замість форми реєстрації
  // isRegisterOpen = false після реєстрації, але showEmailConfirmationMessage = true
  const shouldShowConfirmation =
    showEmailConfirmationMessage && !isRegisterOpen;

  if (!isRegisterOpen && !shouldShowConfirmation) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Будь ласка, введіть ім'я");
      return;
    }

    if (!identifier || !password) {
      setError("Будь ласка, заповніть всі поля");
      return;
    }

    if (password !== confirmPassword) {
      setError("Паролі не співпадають");
      return;
    }

    if (password.length < 6) {
      setError("Пароль повинен містити хоча б 6 символів");
      return;
    }

    if (!identifier.includes("@") || !identifier.includes(".")) {
      setError("Введіть коректний email");
      return;
    }

    try {
      await register(name.trim(), identifier, null, password, "email");

      // 🔥 КРАСИВИЙ ТОСТ ПРИ РЕЄСТРАЦІЇ
      showToast(
        "🎉 Ласкаво просимо! Лист з підтвердженням надіслано на вашу пошту 📧",
        "success",
        5000,
      );

      // Скидаємо форму
      setName("");
      setIdentifier("");
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      if (
        err.message.includes("already registered") ||
        err.message.includes("already been registered")
      ) {
        setError("Цей email вже зареєстрований. Спробуйте увійти.");
        showToast(
          "⚠️ Такий акаунт вже існує. Спробуйте увійти.",
          "warning",
          4000,
        );
      } else {
        setError(err.message);
        showToast("❌ Помилка реєстрації. Спробуйте ще раз.", "error", 4000);
      }
    }
  };

  const handleResendEmail = async () => {
    setIsResending(true);
    try {
      await resendConfirmation();
      showToast(
        "✉️ Лист з підтвердженням надіслано повторно! Перевірте пошту.",
        "mail",
        4000,
      );
    } catch (err) {
      showToast(
        "❌ Не вдалося надіслати лист. Спробуйте пізніше.",
        "error",
        4000,
      );
    } finally {
      setIsResending(false);
    }
  };

  // Зміни handleSwitchToLogin:
  const handleSwitchToLogin = () => {
    setShowEmailConfirmationMessage(false);
    setIsRegisterOpen(false);
    setIsLoginOpen(true);
    showToast("🔐 Введіть ваш email та пароль для входу", "info", 3000);
  };
  // ============================
  // UI підтвердження email
  // ============================
  if (shouldShowConfirmation) {
    return (
      <div className="auth-overlay">
        <div className="auth-modal">
          <div className="auth-header">
            <h2>Підтвердіть email</h2>
            <button
              className="auth-close"
              onClick={() => {
                setShowEmailConfirmationMessage(false);
              }}
            >
              <X size={20} />
            </button>
          </div>

          <div className="auth-body">
            <div className="auth-confirmation">
              <div className="auth-confirmation-icon">
                <CheckCircle size={48} />
              </div>
              <h3>Лист надіслано!</h3>
              <p>
                Ми надіслали лист підтвердження на
                <br />
                <strong>{lastRegisteredEmail}</strong>
              </p>
              <p className="auth-confirmation-hint">
                Перейдіть за посиланням у листі щоб підтвердити акаунт.
                <br />
                Після підтвердження ви зможете увійти.
              </p>
              <div className="auth-confirmation-buttons">
                <button
                  className="auth-btn auth-btn-secondary"
                  onClick={handleResendEmail}
                  disabled={isResending}
                >
                  <RefreshCw size={16} />
                  {isResending ? "Надсилання..." : "Надіслати повторно"}
                </button>
                <button
                  className="auth-btn auth-btn-primary"
                  onClick={handleSwitchToLogin}
                >
                  Перейти до входу
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================
  // Форма реєстрації
  // ============================
  return (
    <div className="auth-overlay">
      <div className="auth-modal">
        <div className="auth-header">
          <h2>Реєстрація</h2>
          <button
            className="auth-close"
            onClick={() => setIsRegisterOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="auth-body">
          <form onSubmit={handleSubmit} className="auth-form">
            {error && <div className="auth-error">{error}</div>}

            <div className="form-group">
              <label>Ім'я</label>
              <input
                type="text"
                placeholder="Іван Петренко"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                placeholder="example@email.com"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="form-group">
              <label>Пароль</label>
              <input
                type="password"
                placeholder="••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>

            <div className="form-group">
              <label>Підтвердження пароля</label>
              <input
                type="password"
                placeholder="••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>

            <button
              type="submit"
              className="auth-btn auth-btn-primary"
              disabled={isAuthActionLoading}
            >
              {isAuthActionLoading ? <span className="auth-loader" /> : null}
              {isAuthActionLoading ? "Реєстрація..." : "Зареєструватися"}
            </button>
          </form>

          <div className="auth-footer">
            Вже є акаунт? <button onClick={handleSwitchToLogin}>Увійти</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RegisterModal;
