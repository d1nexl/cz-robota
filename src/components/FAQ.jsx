// components/FAQ.jsx
import { useState } from "react";
import {
  ChevronDown,
  FileText,
  Clock,
  Shield,
  Home,
  Briefcase,
  Languages,
  Building2,
  Heart,
  Zap,
  Search,
  X,
  Users,
  GraduationCap,
  DollarSign,
  Phone,
  MapPin,
  Globe,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import "./FAQ.css";

const FAQ_ITEMS = [
  {
    id: 1,
    category: "Типи контрактів",
    icon: <FileText size={14} />,
    question: "Що таке HPP?",
    answer:
      "HPP — це офіційна робота:\n\n✅ стабільна зарплата\n✅ оплачувана відпустка\n✅ лікарняні\n\n👉 Найкращий варіант",
  },
  {
    id: 2,
    category: "Типи контрактів",
    icon: <FileText size={14} />,
    question: "Що таке DPČ?",
    answer:
      "DPČ — це найчастіший варіант через агентуру. Можна працювати багато годин, але умови простіші ніж на HPP. Часто немає повних бонусів (типу відпустки), але це нормальний варіант для швидкого старту.",
  },
  {
    id: 3,
    category: "Типи контрактів",
    icon: <FileText size={14} />,
    question: "Що таке DPP?",
    answer:
      "DPP — це підробіток або тимчасова робота. Є обмеження по годинах (до 300 на рік). Зазвичай використовують для коротких робіт або на старті, але не для стабільної довгострокової роботи.",
  },
  {
    id: 4,
    category: "Пошук роботи",
    icon: <Search size={14} />,
    question: "Як правильно відгукнутись на вакансію?",
    answer:
      '1. Натисніть "Відгукнутись" або напишіть роботодавцю (часто це телефон або WhatsApp).\n2. Коротко напишіть: хто ви і що шукаєте.\n3. Якщо є — скиньте резюме.\n4. Далі домовляєтесь про дзвінок або вихід на роботу.\n\n💡 Часто відповідь приходить в той же день.',
  },
  {
    id: 5,
    category: "Мова",
    icon: <Globe size={14} />,
    question: "Чи потрібна чеська мова для роботи?",
    answer:
      "Залежить від роботи.\n\nБез чеської: склад, завод, прибирання — реально знайти.\nБазова чеська: більше вакансій і кращі умови.\nДобра чеська: ресторани, офіс, робота з людьми.\n\n💡 Чим краще мова — тим вища зарплата і легше життя.",
  },
  {
    id: 6,
    category: "Права",
    icon: <Shield size={14} />,
    question: "Які права мають працівники в Чехії?",
    answer:
      "По закону у вас є право на мінімальну зарплату, відпустку і лікарняні.\n\nАле:\n— на HPP це працює нормально\n— через агентство не завжди все ідеально\n\n💡 Якщо щось не платять або є проблеми — краще міняти роботу.",
  },
  {
    id: 7,
    category: "Права",
    icon: <Clock size={14} />,
    question: "Скільки триває випробувальний термін?",
    answer:
      "Випробувальний термін в Чехії може тривати максимум 3 місяці для звичайних працівників. Для керівних посад — до 6 місяців. Під час випробувального терміну звільнення відбувається негайно без попередження.",
  },
  {
    id: 8,
    category: "Житло",
    icon: <Home size={14} />,
    question: "Чи допомагають роботодавці з житлом?",
    answer:
      'Так! Багато роботодавців пропонують допомогу з житлом: надання місця в гуртожитку, допомога в пошуку квартири, компенсація частини оренди. Дивіться фільтр "Житло" — там вказано, чи пропонує роботодавець допомогу.',
  },
  {
    id: 9,
    category: "Документи",
    icon: <FileText size={14} />,
    question: "Які документи потрібні для працевлаштування?",
    answer:
      "Основне що потрібно:\n— паспорт\n— віза / тимчасовий захист\n— медична страховка\n\nІнше зазвичай допомагає зробити роботодавець або агентство.",
  },
  {
    id: 10,
    category: "Зарплата",
    icon: <DollarSign size={14} />,
    question: "Як розраховується зарплата?",
    answer:
      'Зарплата може бути за годину або за місяць.\n\n💡 Важливо: часто вказують "брутто" (до податків).\nРеально на руки виходить менше.\n\nПриблизно:\n185 Kč/год → ~150 Kč чистими\n\n👉 Точна сума залежить від контракту (HPP, DPČ, DPP).',
  },
  {
    id: 11,
    category: "Роботодавець",
    icon: <Building2 size={14} />,
    question: "Прямий роботодавець чи через агентство — що краще?",
    answer:
      "Прямий роботодавець:\n+ кращі умови і зарплата\n+ більше стабільності\n\nАгентство:\n+ легше і швидше влаштуватись\n+ часто без мови і з житлом\n\n− іноді нижча зарплата\n− можуть бути гірші умови\n\n💡 Багато українців починають з агентства, а потім переходять напряму.",
  },
  {
    id: 12,
    category: "Житло",
    icon: <Heart size={14} />,
    question: 'Що означає "Надається житло" у фільтрах?',
    answer:
      '"Надається житло" — роботодавець дає готове житло (часто з вирахуванням з зарплати). "Допомога з пошуком" — допоможуть знайти квартиру. "Не надається" — потрібно шукати житло самостійно. Це важливий фільтр для українців, які тільки приїжджають до Чехії!',
  },
  {
    id: 13,
    category: "Безпека",
    icon: <Shield size={14} />,
    question: "Як не попасти на обман?",
    answer:
      'Не платіть гроші наперед за роботу.\nПеревіряйте роботодавця.\nЧитайте відгуки.\n\n💡 Якщо обіцяють "золоті гори" — це часто обман.',
  },
  {
    id: 14,
    category: "Зарплата",
    icon: <DollarSign size={14} />,
    question: 'Що таке "чистими" і "брутто"?',
    answer:
      '"Брутто" — це зарплата до податків.\n"Чистими" — це те, що ви реально отримуєте на руки.\n\n💡 Завжди уточнюйте це перед виходом на роботу.',
  },
];

const CATEGORIES = [
  { id: "all", name: "Всі питання", icon: null },
  {
    id: "Типи контрактів",
    name: "Типи контрактів",
    icon: <FileText size={14} />,
  },
  { id: "Пошук роботи", name: "Пошук роботи", icon: <Search size={14} /> },
  { id: "Права", name: "Права", icon: <Shield size={14} /> },
  { id: "Житло", name: "Житло", icon: <Home size={14} /> },
  { id: "Документи", name: "Документи", icon: <FileText size={14} /> },
  { id: "Зарплата", name: "Зарплата", icon: <DollarSign size={14} /> },
  { id: "Мова", name: "Мова", icon: <Globe size={14} /> },
  { id: "Роботодавець", name: "Роботодавець", icon: <Building2 size={14} /> },
];

function FAQ({ onNavigate }) {
  const [openItems, setOpenItems] = useState([]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const toggleItem = (id) => {
    setOpenItems((prev) => {
      const isOpen = prev.includes(id);
      const newState = isOpen ? [] : [id];

      if (!isOpen) {
        setTimeout(() => {
          const el = document.getElementById(`faq-item-${id}`);
          if (el) {
            const headerOffset = 130;
            const rect = el.getBoundingClientRect();
            const scrollTop =
              window.pageYOffset || document.documentElement.scrollTop;
            const targetY = rect.top + scrollTop - headerOffset;

            window.scrollTo({
              top: Math.max(targetY, 0),
              behavior: "smooth",
            });
          }
        }, 180);
      }

      return newState;
    });
  };

  const filteredItems = FAQ_ITEMS.filter((item) => {
    const matchesCategory =
      activeCategory === "all" || item.category === activeCategory;
    const matchesSearch =
      searchQuery === "" ||
      item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.answer.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const getCategoryIcon = (categoryName) => {
    const category = CATEGORIES.find((c) => c.name === categoryName);
    return category?.icon || <FileText size={14} />;
  };

  return (
    <div className="faq-page-wrapper">
      <div className="faq-page-container">
        <div className="faq-page-hero">
          <div className="faq-page-header">
            <div className="faq-page-header-icon">
              <Zap size={32} />
            </div>
            <h1 className="faq-page-title">Часті запитання</h1>
            <p className="faq-page-subtitle">
              Відповіді на найважливіші питання про роботу в Чехії
            </p>
          </div>

          <div className="faq-page-popular">
            <h3 className="faq-page-popular-title">
              <span className="faq-page-popular-title-icon">
                <Sparkles size={16} />
              </span>
              Популярні питання
            </h3>

            <div className="faq-page-popular-list">
              {[1, 5, 10].map((id) => {
                const item = FAQ_ITEMS.find((q) => q.id === id);
                if (!item) return null;

                return (
                  <button
                    key={item.id}
                    className="faq-page-popular-item"
                    onClick={() => {
                      setActiveCategory("all");
                      setSearchQuery("");
                      toggleItem(item.id);
                    }}
                  >
                    {item.question}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="faq-page-search">
            <div className="faq-page-search-wrapper">
              <Search className="faq-page-search-icon" size={18} />
              <input
                type="text"
                className="faq-page-search-input"
                placeholder="Пошук запитань..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  className="faq-page-clear-search"
                  onClick={() => setSearchQuery("")}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          <div className="faq-page-categories">
            {CATEGORIES.map((category) => (
              <button
                key={category.id}
                className={`faq-page-category-btn ${
                  activeCategory === category.id ? "active" : ""
                }`}
                onClick={() => setActiveCategory(category.id)}
              >
                {category.icon}
                <span>{category.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="faq-page-list">
          {filteredItems.length === 0 ? (
            <div className="faq-page-empty">
              <Search size={48} strokeWidth={1.2} />
              <h3>Нічого не знайдено</h3>
              <p>Спробуйте змінити пошуковий запит або категорію</p>
            </div>
          ) : (
            filteredItems.map((item) => (
              <div
                key={item.id}
                id={`faq-item-${item.id}`}
                className="faq-page-item"
              >
                <button
                  className={`faq-page-question ${
                    openItems.includes(item.id) ? "open" : ""
                  }`}
                  onClick={() => toggleItem(item.id)}
                >
                  <div className="faq-page-question-left">
                    <div className="faq-page-category-badge">
                      {getCategoryIcon(item.category)}
                      <span>{item.category}</span>
                    </div>
                    <span className="faq-page-question-text">
                      {item.question}
                    </span>
                  </div>

                  <ChevronDown
                    size={18}
                    className={`faq-page-chevron ${
                      openItems.includes(item.id) ? "open" : ""
                    }`}
                  />
                </button>

                <div
                  className={`faq-page-answer ${
                    openItems.includes(item.id) ? "open" : ""
                  }`}
                >
                  <div className="faq-page-answer-content">
                    {item.answer.split("\n").map((line, index) => {
                      if (line.startsWith("✅")) {
                        return (
                          <p key={index} style={{ color: "#16a34a" }}>
                            {line}
                          </p>
                        );
                      }

                      if (line.startsWith("👉")) {
                        return (
                          <p key={index} style={{ fontWeight: 600 }}>
                            {line}
                          </p>
                        );
                      }

                      return <p key={index}>{line}</p>;
                    })}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="faq-page-footer">
          <p>Залишились питання? Ми завжди раді допомогти!</p>
          <button
            className="faq-page-contact-btn"
            onClick={() => onNavigate("support")}
          >
            <MessageCircle size={16} />
            Написати в підтримку
          </button>
        </div>
      </div>
    </div>
  );
}

export default FAQ;
