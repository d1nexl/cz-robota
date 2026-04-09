import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../ToastContainer";
import { Mail, Phone, X, ChevronDown } from "lucide-react";
import "./AuthModal.css";

function LoginModal() {
  const {
    isLoginOpen,
    setIsLoginOpen,
    setIsRegisterOpen,
    login,
    isAuthActionLoading,
  } = useAuth();
  const { showToast } = useToast();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (isLoginOpen) {
      document.body.style.overflow = "hidden";
      document.body.style.position = "fixed";
      document.body.style.width = "100%";
    }

    return () => {
      document.body.style.overflow = "";
      document.body.style.position = "";
      document.body.style.width = "";
    };
  }, [isLoginOpen]);

  if (!isLoginOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    console.log("🔐 LoginModal: Початок входу");
    console.log("  - identifier:", identifier);
    console.log("  - password length:", password?.length);

    if (!identifier || !password) {
      console.log("❌ LoginModal: Порожні поля");
      setError("Будь ласка, заповніть всі поля");
      showToast("Будь ласка, заповніть всі поля", "warning", 3000);
      return;
    }

    // let finalIdentifier = identifier;
    // if (identifierType === "phone") {
    //   finalIdentifier = `${selectedCountry.code}${identifier}`;
    // }

    console.log("🔄 LoginModal: Виклик login()...");

    try {
      const result = await login(identifier, password);
      console.log("✅ LoginModal: Вхід успішний!", result);
      showToast(`Вітаємо! Ви успішно увійшли`, "success", 5000);
      setIdentifier("");
      setPassword("");
    } catch (err) {
      console.log("❌ LoginModal: Помилка входу:", err);
      console.log("  - message:", err.message);

      let errorMessage = "";
      if (err.message.includes("Invalid login")) {
        errorMessage = "Невірний email або пароль";
      } else if (err.message.includes("Email not confirmed")) {
        errorMessage = "Будь ласка, підтвердіть email перед входом";
      } else {
        errorMessage = err.message;
      }

      setError(errorMessage);
      showToast(errorMessage, "error", 4000);
    }
  };

  const handleSwitchToRegister = () => {
    console.log("🔄 LoginModal: Перехід до реєстрації");
    setIsLoginOpen(false);
    setIsRegisterOpen(true);
  };

  return (
    <div className="auth-overlay">
      <div className="auth-modal">
        <div className="auth-header">
          <h2>Вхід</h2>
          <button
            className="auth-close"
            onClick={() => {
              console.log("❌ LoginModal: Закриття модалки");
              setIsLoginOpen(false);
            }}
          >
            <X size={20} />
          </button>
        </div>

        <div className="auth-body">
          <form onSubmit={handleSubmit} className="auth-form">
            {error && <div className="auth-error">{error}</div>}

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
                autoComplete="current-password"
                required
              />
            </div>

            <button
              type="submit"
              className="auth-btn auth-btn-primary"
              disabled={isAuthActionLoading}
            >
              {isAuthActionLoading ? <span className="auth-loader" /> : null}
              {isAuthActionLoading ? "Вхід..." : "Увійти"}
            </button>
          </form>

          <div className="auth-footer">
            Немає акаунту?{" "}
            <button onClick={handleSwitchToRegister}>Створити аккаунт</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginModal;
