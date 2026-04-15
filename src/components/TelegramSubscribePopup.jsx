import { useEffect, useState } from "react";
import "./TelegramSubscribePopup.css";

const TG_CHANNEL_URL = "https://t.me/robotacz_cz";

export default function TelegramSubscribePopup() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const dismissed = localStorage.getItem("tg_popup_dismissed");
    const joined = localStorage.getItem("tg_popup_joined");

    if (dismissed === "true" || joined === "true") return;

    const timer = setTimeout(() => {
      setIsOpen(true);
    }, 7000);

    return () => clearTimeout(timer);
  }, []);

  const handleCloseForever = () => {
    localStorage.setItem("tg_popup_dismissed", "true");
    setIsOpen(false);
  };

  const handleJoin = () => {
    localStorage.setItem("tg_popup_joined", "true");
    window.open(TG_CHANNEL_URL, "_blank", "noopener,noreferrer");
    setIsOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div className="tg-popup-overlay">
      <div className="tg-popup">
        <button className="tg-popup-close" onClick={handleCloseForever}>
          ×
        </button>

        <div className="tg-popup-icon">📢</div>

        <h3>Підписатися на Telegram?</h3>
        <p>
          У каналі публікуються нові вакансії по Чехії. Щоб не пропускати нові
          оголошення — підписуйся.
        </p>

        <div className="tg-popup-actions">
          <button className="tg-popup-secondary" onClick={handleCloseForever}>
            Ні, дякую
          </button>
          <button className="tg-popup-primary" onClick={handleJoin}>
            Перейти в Telegram
          </button>
        </div>
      </div>
    </div>
  );
}
