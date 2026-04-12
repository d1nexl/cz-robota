import { useState, useEffect, useRef } from "react";
import { supabase } from "../lib/supabase";
import "./Hero.css";

// хук який рахує від 0 до target числа за duration мілісекунд
function useCountUp(target, duration = 1800) {
  const [count, setCount] = useState(0);
  const rafRef = useRef(null);

  useEffect(() => {
    let startTime = null;

    function step(timestamp) {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // easeOutExpo — швидко на початку, плавно в кінці
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setCount(Math.floor(eased * target));

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      }
    }

    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration]);

  return count;
}

// форматуємо число з пробілом: 1240 → "1 240"
function formatNumber(n) {
  return n.toLocaleString("uk-UA").replace(",", " ");
}

function AnimatedStat({ target, label, delay = 0 }) {
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setStarted(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  const count = useCountUp(started ? target : 0);

  return (
    <div className="hero-stat">
      <strong>{formatNumber(count)}</strong> {label}
    </div>
  );
}

function Hero({ onSearch, onReset, hasActiveFilters, onAddListing }) {
  const [query, setQuery] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const [stats, setStats] = useState({ jobsCount: 0, resumesCount: 0 });
  const [isLoadingStats, setIsLoadingStats] = useState(true);

  // Завантаження реальної кількості з БД
  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Отримуємо кількість вакансій
        const { count: jobsCount, error: jobsError } = await supabase
          .from("jobs")
          .select("*", { count: "exact", head: true });

        if (jobsError) console.error("Error fetching jobs count:", jobsError);

        // Отримуємо кількість резюме
        const { count: resumesCount, error: resumesError } = await supabase
          .from("resumes")
          .select("*", { count: "exact", head: true });

        if (resumesError)
          console.error("Error fetching resumes count:", resumesError);

        setStats({
          jobsCount: jobsCount || 0,
          resumesCount: resumesCount || 0,
        });
      } catch (error) {
        console.error("Error fetching stats:", error);
      } finally {
        setIsLoadingStats(false);
      }
    };

    fetchStats();
  }, []);

  function handleSearch() {
    if (onSearch) {
      onSearch(query);
      setHasSearched(true);
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter") handleSearch();
  }

  function handleReset() {
    setQuery("");
    setHasSearched(false);
    if (onReset) onReset();
  }

  // Показуємо кнопку скидання тільки якщо був пошук АБО є активні фільтри
  const showResetButton = hasSearched || hasActiveFilters;

  // Якщо ще завантажуємо статистику, показуємо скелетон
  if (isLoadingStats) {
    return (
      <section className="hero">
        <div className="hero-badge">Робота в Чехії для українців</div>
        <h1 className="hero-title">Знайти роботу в Чехії</h1>
        <p className="hero-subtitle">
          Прямий контакт з роботодавцем. Фільтри за містом, галуззю та
          зарплатою.
        </p>

        <div className="hero-search-wrapper">
          <div className="search-bar">
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              className="search-icon"
            >
              <circle
                cx="6.5"
                cy="6.5"
                r="4.5"
                stroke="#9a9a96"
                strokeWidth="1.5"
              />
              <path
                d="M10 10L14 14"
                stroke="#9a9a96"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            <input
              className="search-input"
              placeholder={
                window.innerWidth <= 480
                  ? "Посада або місто..."
                  : "Посада, місто, ключове слово..."
              }
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <button className="hero-search-btn" onClick={handleSearch}>
              Шукати
            </button>
          </div>
        </div>

        <div className="hero-stats hero-stats-loading">
          <div className="hero-stat-skeleton"></div>
          <div className="hero-stat-divider" />
          <div className="hero-stat-skeleton"></div>
          <div className="hero-stat-divider" />
          <div className="hero-stat-skeleton wide"></div>
        </div>

        {/* Скелетон для кнопки */}
        <div className="hero-add-wrapper">
          <div className="hero-add-btn-skeleton"></div>
        </div>
      </section>
    );
  }

  return (
    <section className="hero">
      <div className="hero-badge">Робота в Чехії для українців</div>
      <h1 className="hero-title">Знайти роботу в Чехії</h1>
      <p className="hero-subtitle">
        Прямий контакт з роботодавцем. Фільтри за містом, галуззю та зарплатою.
      </p>

      <div className="hero-search-wrapper">
        <div className="search-bar">
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            className="search-icon"
          >
            <circle
              cx="6.5"
              cy="6.5"
              r="4.5"
              stroke="#9a9a96"
              strokeWidth="1.5"
            />
            <path
              d="M10 10L14 14"
              stroke="#9a9a96"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <input
            className="search-input"
            placeholder={
              window.innerWidth <= 480
                ? "Посада або місто..."
                : "Посада, місто, ключове слово..."
            }
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button className="hero-search-btn" onClick={handleSearch}>
            Шукати
          </button>
        </div>

        {showResetButton && (
          <button className="search-reset-btn" onClick={handleReset}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path
                d="M1 1l12 12M13 1L1 13"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            Скинути пошук
          </button>
        )}
      </div>

      <div className="hero-stats">
        <div className="hero-stats-counts">
          <AnimatedStat target={stats.jobsCount} label="вакансій" delay={400} />
          <div className="hero-stat-divider" />
          <AnimatedStat
            target={stats.resumesCount}
            label="резюме"
            delay={600}
          />
        </div>

        <div className="hero-stats-cities">
          <strong>Praha, Brno, Plzeň</strong> та інші міста
        </div>
      </div>
    </section>
  );
}

export default Hero;
