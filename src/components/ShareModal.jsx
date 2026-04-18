import { useEffect, useState } from "react";
import {
  FaFacebookF,
  FaLinkedinIn,
  FaTelegramPlane,
  FaWhatsapp,
  FaViber,
} from "react-icons/fa";
import { FiCheck, FiCopy, FiShare2, FiX } from "react-icons/fi";
import "./ShareModal.css";

function ShareModal({ isOpen, onClose, title, url, modalTitle, description }) {
  const [copied, setCopied] = useState(false);
  const [nativeSupported, setNativeSupported] = useState(false);

  useEffect(() => {
    setNativeSupported(typeof navigator !== "undefined" && !!navigator.share);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const scrollY = window.scrollY;

    const handleEsc = (e) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleEsc);

    document.body.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";

    return () => {
      document.removeEventListener("keydown", handleEsc);

      document.body.style.overflow = "";
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.width = "";

      window.scrollTo(0, scrollY);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const safeTitle = title || "Вакансія";
  const safeUrl = url || window.location.href;
  const shareText = `${safeTitle}\n${safeUrl}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(safeUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch (error) {
      console.error("Copy failed:", error);
    }
  };

  const handleNativeShare = async () => {
    try {
      if (!navigator.share) return;

      await navigator.share({
        title: safeTitle,
        text: safeTitle,
        url: safeUrl,
      });
    } catch (error) {
      // Користувач міг просто закрити системне вікно share — це нормально
      console.log("Native share closed/cancelled:", error);
    }
  };

  const shareLinks = [
    {
      name: "Telegram",
      icon: <FaTelegramPlane size={18} />,
      url: `https://t.me/share/url?url=${encodeURIComponent(safeUrl)}&text=${encodeURIComponent(safeTitle)}`,
      className: "telegram",
    },
    {
      name: "WhatsApp",
      icon: <FaWhatsapp size={18} />,
      url: `https://wa.me/?text=${encodeURIComponent(shareText)}`,
      className: "whatsapp",
    },
    {
      name: "Viber",
      icon: <FaViber size={18} />,
      url: `viber://forward?text=${encodeURIComponent(shareText)}`,
      className: "viber",
    },
    {
      name: "Facebook",
      icon: <FaFacebookF size={18} />,
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(safeUrl)}`,
      className: "facebook",
    },
    {
      name: "LinkedIn",
      icon: <FaLinkedinIn size={18} />,
      url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(safeUrl)}`,
      className: "linkedin",
    },
  ];

  return (
    <div className="share-modal-overlay">
      <div
        className="share-modal modern-share-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="share-modal-header modern-share-header">
          <div className="share-modal-header-icon modern-share-header-icon">
            <FiShare2 size={18} />
          </div>

          <div className="modern-share-header-text">
            <h3>{modalTitle || "Поділитися"}</h3>
            <p>{description || "Надішли посилання або скопіюй його"}</p>
          </div>

          <button
            className="share-modal-close modern-share-close"
            onClick={onClose}
          >
            <FiX size={18} />
          </button>
        </div>

        <div className="share-modal-body modern-share-body">
          <div className="modern-job-preview">
            <div className="modern-job-preview-badge">Посилання</div>
            <div className="modern-job-preview-title">{title}</div>
            <div className="modern-job-preview-url">{safeUrl}</div>
          </div>

          {nativeSupported && (
            <button
              className="modern-native-share-btn"
              onClick={handleNativeShare}
            >
              <span className="modern-native-share-icon">
                <FiShare2 size={18} />
              </span>
              <span>
                <strong>Поділитися…</strong>
                <small>Відкрити системне меню для особистих повідомлень</small>
              </span>
            </button>
          )}

          <div className="modern-share-section-title">Швидко поділитися</div>

          <div className="share-buttons-grid modern-share-grid">
            {shareLinks.map((item) => (
              <a
                key={item.name}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`share-btn ${item.className} modern-share-btn`}
              >
                <div className="share-btn-icon modern-share-btn-icon">
                  {item.icon}
                </div>
                <span>{item.name}</span>
              </a>
            ))}
          </div>

          <div className="share-divider modern-share-divider">або</div>

          <div className="share-copy-section modern-copy-section">
            <button
              className="share-copy-btn modern-copy-btn"
              onClick={handleCopy}
            >
              <span className="share-copy-icon">
                {copied ? <FiCheck size={18} /> : <FiCopy size={18} />}
              </span>
              {copied ? "Посилання скопійовано" : "Скопіювати посилання"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ShareModal;
