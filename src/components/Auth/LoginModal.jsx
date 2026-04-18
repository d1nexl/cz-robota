import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../ToastContainer";
import { Mail, Phone, X, ChevronDown } from "lucide-react";
import { supabase } from "../../lib/supabase";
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
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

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

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;
    } catch (err) {
      console.error("Google login error:", err);
      showToast("Помилка входу через Google", "error", 4000);
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!identifier || !password) {
      setError("Будь ласка, заповніть всі поля");
      showToast("Будь ласка, заповніть всі поля", "warning", 3000);
      return;
    }

    try {
      const result = await login(identifier, password);
      showToast(`Вітаємо! Ви успішно увійшли`, "success", 5000);
      setIdentifier("");
      setPassword("");
    } catch (err) {
      let errorMessage = "";
      if (err.message.includes("Invalid login")) {
        errorMessage = "Невірний email або пароль";
      } else {
        errorMessage = err.message;
      }
      setError(errorMessage);
      showToast(errorMessage, "error", 4000);
    }
  };

  const handleSwitchToRegister = () => {
    setIsLoginOpen(false);
    setIsRegisterOpen(true);
  };

  return (
    <div className="auth-overlay">
      <div className="auth-modal">
        <div className="auth-header">
          <h2>Вхід</h2>
          <button className="auth-close" onClick={() => setIsLoginOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <div className="auth-body">
          {/* 🔥 КНОПКА GOOGLE ЗВЕРХУ */}
          <button
            type="button"
            className="auth-google-btn"
            onClick={handleGoogleLogin}
            disabled={isGoogleLoading}
          >
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            {isGoogleLoading ? "Завантаження..." : "Увійти через Google"}
          </button>

          {/* Розділювач */}
          <div className="auth-divider">або</div>

          {/* Стандартна форма */}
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
