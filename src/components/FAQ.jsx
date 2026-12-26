import { useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  FileSearch,
  FileText,
  Globe,
  Heart,
  Home,
  MessageCircle,
  Search,
  Shield,
  Sparkles,
  Wallet,
  X,
  Zap,
} from 'lucide-react';

const FAQ_ITEMS = [
  {
    id: 1,
    category: 'Типи контрактів',
    icon: FileText,
    question: 'Що таке HPP?',
    answer:
      'HPP — це офіційна робота:\n\n✅ стабільна зарплата\n✅ оплачувана відпустка\n✅ лікарняні\n\n👉 Найкращий варіант',
  },
  {
    id: 2,
    category: 'Типи контрактів',
    icon: FileText,
    question: 'Що таке DPČ?',
    answer:
      'DPČ — це угода про часткову роботу: у середньому не більше половини повного тижня, тобто до 20 годин. Захисту менше, ніж на HPP, але відпустка теж належить, якщо відпрацювати досить годин. Якщо пропонують повний день на DPČ, просіть HPP.',
  },
  {
    id: 3,
    category: 'Типи контрактів',
    icon: FileText,
    question: 'Що таке DPP?',
    answer:
      'DPP — це підробіток або тимчасова робота. Є обмеження по годинах (до 300 на рік). Зазвичай використовують для коротких робіт або на старті, але не для стабільної довгострокової роботи.',
  },
  {
    id: 4,
    category: 'Пошук роботи',
    icon: Search,
    question: 'Як правильно відгукнутись на вакансію?',
    answer:
      '1. Натисніть "Відгукнутись" або напишіть роботодавцю (часто це телефон або WhatsApp).\n2. Коротко напишіть: хто ви і що шукаєте.\n3. Якщо є — скиньте резюме.\n4. Далі домовляєтесь про дзвінок або вихід на роботу.\n\n💡 Часто відповідь приходить в той же день.',
  },
  {
    id: 5,
    category: 'Мова',
    icon: Globe,
    question: 'Чи потрібна чеська мова для роботи?',
    answer:
      'Залежить від роботи.\n\nБез чеської: склад, завод, прибирання — реально знайти.\nБазова чеська: більше вакансій і кращі умови.\nДобра чеська: ресторани, офіс, робота з людьми.\n\n💡 Чим краще мова — тим вища зарплата і легше життя.',
  },
  {
    id: 6,
    category: 'Права',
    icon: Shield,
    question: 'Які права мають працівники в Чехії?',
    answer:
      'По закону у вас є право на мінімальну зарплату, відпустку і лікарняні.\n\nАле:\n— на HPP це працює нормально\n— через агентство не завжди все ідеально\n\n💡 Якщо щось не платять або є проблеми — краще міняти роботу.',
  },
  {
    id: 7,
    category: 'Права',
    icon: Shield,
    question: 'Скільки триває випробувальний термін?',
    answer:
      'Випробувальний термін в Чехії може тривати максимум 4 місяці для звичайних працівників, для керівних посад — до 8 місяців. Він має бути записаний у договорі. У цей час і ви, і роботодавець можете припинити роботу без пояснень.',
  },
  {
    id: 8,
    category: 'Житло',
    icon: Home,
    question: 'Чи допомагають роботодавці з житлом?',
    answer:
      'Так! Багато роботодавців пропонують допомогу з житлом: надання місця в гуртожитку, допомога в пошуку квартири, компенсація частини оренди. Дивіться фільтр "Житло" — там вказано, чи пропонує роботодавець допомогу.',
  },
  {
    id: 9,
    category: 'Документи',
    icon: FileText,
    question: 'Які документи потрібні для працевлаштування?',
    answer:
      'Основне що потрібно:\n— паспорт\n— віза / тимчасовий захист\n— медична страховка\n\nІнше зазвичай допомагає зробити роботодавець або агентство.',
  },
  {
    id: 10,
    category: 'Зарплата',
    icon: Wallet,
    question: 'Як розраховується зарплата?',
    answer:
      'Зарплата може бути за годину або за місяць.\n\n💡 Важливо: часто вказують "брутто" (до податків).\nРеально на руки виходить менше.\n\nПриблизно:\n185 Kč/год → ~150 Kč чистими\n\n👉 Точна сума залежить від контракту (HPP, DPČ, DPP).',
  },
  {
    id: 11,
    category: 'Роботодавець',
    icon: Building2,
    question: 'Прямий роботодавець чи через агентство — що краще?',
    answer:
      'Прямий роботодавець:\n+ кращі умови і зарплата\n+ більше стабільності\n\nАгентство:\n+ легше і швидше влаштуватись\n+ часто без мови і з житлом\n\n− іноді нижча зарплата\n− можуть бути гірші умови\n\n💡 Багато українців починають з агентства, а потім переходять напряму.',
  },
  {
    id: 12,
    category: 'Житло',
    icon: Heart,
    question: 'Що означає "Надається житло" у фільтрах?',
    answer:
      '"Надається житло" — роботодавець дає готове житло (часто з вирахуванням з зарплати). "Допомога з пошуком" — допоможуть знайти квартиру. "Не надається" — потрібно шукати житло самостійно. Це важливий фільтр для українців, які тільки приїжджають до Чехії!',
  },
  {
    id: 13,
    category: 'Безпека',
    icon: Shield,
    question: 'Як не попасти на обман?',
    answer:
      'Не платіть гроші наперед за роботу.\nПеревіряйте роботодавця.\nЧитайте відгуки.\n\n💡 Якщо обіцяють "золоті гори" — це часто обман.',
  },
  {
    id: 14,
    category: 'Зарплата',
    icon: Wallet,
    question: 'Що таке "чистими" і "брутто"?',
    answer:
      '"Брутто" — це зарплата до податків.\n"Чистими" — це те, що ви реально отримуєте на руки.\n\n💡 Завжди уточнюйте це перед виходом на роботу.',
  },
];

const CATEGORIES = [
  { id: 'all', name: 'Всі', fullName: 'Всі питання', icon: Sparkles },
  {
    id: 'Типи контрактів',
    name: 'Контракти',
    fullName: 'Типи контрактів',
    icon: FileText,
  },
  { id: 'Пошук роботи', name: 'Пошук', fullName: 'Пошук роботи', icon: Search },
  { id: 'Права', name: 'Права', fullName: 'Права', icon: Shield },
  { id: 'Житло', name: 'Житло', fullName: 'Житло', icon: Home },
  { id: 'Документи', name: 'Документи', fullName: 'Документи', icon: FileText },
  { id: 'Зарплата', name: 'Зарплата', fullName: 'Зарплата', icon: Wallet },
  { id: 'Мова', name: 'Мова', fullName: 'Мова', icon: Globe },
  {
    id: 'Роботодавець',
    name: 'Роботодавець',
    fullName: 'Роботодавець',
    icon: Building2,
  },
  { id: 'Безпека', name: 'Безпека', fullName: 'Безпека', icon: Shield },
];

const pageClass =
  'min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.10),transparent_30%),radial-gradient(circle_at_top_right,rgba(59,130,246,0.07),transparent_25%),linear-gradient(135deg,#f8fafc_0%,#f1f5f9_52%,#edf7f4_100%)] px-3 pb-8 pt-[88px] sm:px-5 sm:pt-[104px] lg:px-8';

const glassCardClass =
  'rounded-[28px] border border-white/80 bg-white/90 shadow-[0_20px_60px_rgba(15,23,42,0.07)] ring-1 ring-slate-200/60 backdrop-blur-xl';

function FAQ({ onNavigate }) {
  const [openItem, setOpenItem] = useState(null);
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return FAQ_ITEMS.filter((item) => {
      const matchesCategory =
        activeCategory === 'all' || item.category === activeCategory;

      const matchesSearch =
        !query ||
        item.question.toLowerCase().includes(query) ||
        item.answer.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery]);

  const popularItems = [1, 5, 10]
    .map((id) => FAQ_ITEMS.find((item) => item.id === id))
    .filter(Boolean);

  const toggleItem = (id) => {
    setOpenItem((prev) => (prev === id ? null : id));

    if (openItem !== id) {
      setTimeout(() => {
        const element = document.getElementById(`faq-item-${id}`);

        if (!element) return;

        const headerOffset = 125;
        const rect = element.getBoundingClientRect();
        const scrollTop =
          window.pageYOffset || document.documentElement.scrollTop;
        const targetY = rect.top + scrollTop - headerOffset;

        window.scrollTo({
          top: Math.max(targetY, 0),
          behavior: 'smooth',
        });
      }, 160);
    }
  };

  const openPopular = (item) => {
    setActiveCategory('all');
    setSearchQuery('');
    setOpenItem(item.id);

    setTimeout(() => {
      const element = document.getElementById(`faq-item-${item.id}`);
      if (!element) return;

      const rect = element.getBoundingClientRect();
      const scrollTop =
        window.pageYOffset || document.documentElement.scrollTop;

      window.scrollTo({
        top: Math.max(rect.top + scrollTop - 125, 0),
        behavior: 'smooth',
      });
    }, 120);
  };

  const activeCategoryLabel =
    CATEGORIES.find((category) => category.id === activeCategory)?.fullName ||
    'Всі питання';

  return (
    <div className={pageClass}>
      <div className="mx-auto w-full max-w-[1120px]">
        <section
          className={`${glassCardClass} relative overflow-hidden p-4 sm:p-6 lg:p-7`}
        >
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-emerald-300/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-10 h-56 w-56 rounded-full bg-blue-300/20 blur-3xl" />

          <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_330px] lg:items-center">
            <div className="min-w-0 text-center lg:text-left">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[24px] border border-emerald-100 bg-emerald-50 text-emerald-600 shadow-inner lg:mx-0">
                <Zap size={32} />
              </div>

              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.12em] text-emerald-700">
                <Sparkles size={13} />
                Допомога Robota-CZ
              </div>

              <h1 className="mt-3 text-[32px] font-black leading-tight tracking-[-0.06em] text-slate-950 max-[380px]:text-[27px] sm:text-5xl">
                Часті запитання
              </h1>

              <p className="mx-auto mt-3 max-w-2xl text-sm font-semibold leading-6 text-slate-500 sm:text-[15px] lg:mx-0">
                Простими словами про роботу в Чехії: контракти, зарплату, житло,
                документи, мову та безпеку.
              </p>
            </div>

            <div className="rounded-[26px] border border-slate-200 bg-white/80 p-3 shadow-sm">
              <div className="grid grid-cols-3 gap-2">
                <HeroMetric
                  value={FAQ_ITEMS.length}
                  label="відповідей"
                  Icon={FileText}
                />
                <HeroMetric
                  value={CATEGORIES.length - 1}
                  label="тем"
                  Icon={Briefcase}
                />
                <HeroMetric value="24/7" label="доступ" Icon={CheckCircle2} />
              </div>

              <button
                type="button"
                onClick={() => onNavigate?.('support')}
                className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 text-sm font-black text-white shadow-[0_14px_30px_rgba(16,185,129,0.24)] transition hover:-translate-y-0.5 active:translate-y-0"
              >
                <MessageCircle size={16} />
                Написати в підтримку
              </button>
            </div>
          </div>

          <div className="relative mt-6 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                size={19}
              />

              <input
                type="text"
                className="min-h-13 w-full rounded-[22px] border border-slate-200 bg-white px-12 py-3 text-sm font-bold text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-emerald-200 focus:border-emerald-300 focus:ring-4 focus:ring-emerald-100 max-[380px]:text-[16px]"
                placeholder="Пошук: зарплата, житло, HPP, документи..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />

              {searchQuery && (
                <button
                  type="button"
                  className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  onClick={() => setSearchQuery('')}
                  aria-label="Очистити пошук"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <div className="rounded-[22px] border border-slate-200 bg-slate-50 px-4 py-3 text-center text-xs font-black text-slate-500 lg:min-w-[190px]">
              {filteredItems.length} результатів
            </div>
          </div>
        </section>

        <section className="mt-4">
          <div className="overflow-x-auto pb-1 [-webkit-overflow-scrolling:touch]">
            <div className={`${glassCardClass} flex min-w-max gap-1.5 p-1.5`}>
              {CATEGORIES.map((category) => {
                const Icon = category.icon;
                const isActive = activeCategory === category.id;
                const count =
                  category.id === 'all'
                    ? FAQ_ITEMS.length
                    : FAQ_ITEMS.filter((item) => item.category === category.id)
                        .length;

                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => {
                      setActiveCategory(category.id);
                      setOpenItem(null);
                    }}
                    className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-3.5 text-xs font-black transition sm:px-4 ${
                      isActive
                        ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-[0_10px_24px_rgba(16,185,129,0.24)]'
                        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                    }`}
                  >
                    <Icon size={15} />
                    <span>{category.name}</span>
                    <span
                      className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className={`${glassCardClass} mt-4 p-4 sm:p-5`}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 text-sm font-black text-slate-950">
                <Sparkles size={17} className="text-emerald-600" />
                Популярні питання
              </div>
              <p className="mt-1 text-xs font-semibold text-slate-500">
                Найчастіше відкривають нові користувачі
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {popularItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="inline-flex min-h-10 max-w-full items-center rounded-full border border-slate-200 bg-slate-50 px-3 text-xs font-black text-slate-700 transition hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                  onClick={() => openPopular(item)}
                >
                  <span className="truncate">{item.question}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <main className="mt-4 grid gap-3">
          <div className="flex items-center justify-between gap-3 px-1">
            <div>
              <h2 className="text-xl font-black tracking-[-0.04em] text-slate-950">
                {activeCategoryLabel}
              </h2>
              <p className="mt-1 text-sm font-semibold text-slate-500">
                Натисніть на питання, щоб відкрити відповідь.
              </p>
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <EmptyState />
          ) : (
            filteredItems.map((item, index) => (
              <FAQCard
                key={item.id}
                item={item}
                index={index}
                isOpen={openItem === item.id}
                onToggle={() => toggleItem(item.id)}
              />
            ))
          )}
        </main>

        <section
          className={`${glassCardClass} mt-5 overflow-hidden p-4 text-center sm:p-6`}
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[24px] border border-emerald-100 bg-emerald-50 text-emerald-600 shadow-inner">
            <MessageCircle size={30} />
          </div>

          <h3 className="mt-4 text-xl font-black tracking-[-0.04em] text-slate-950">
            Не знайшли відповідь?
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm font-semibold leading-6 text-slate-500">
            Напишіть у підтримку — допоможемо розібратись з вакансіями,
            відгуками або роботою сайту.
          </p>

          <button
            type="button"
            className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 text-sm font-black text-white shadow-[0_14px_30px_rgba(16,185,129,0.24)] transition hover:-translate-y-0.5 active:translate-y-0"
            onClick={() => onNavigate?.('support')}
          >
            <MessageCircle size={16} />
            Написати в підтримку
          </button>
        </section>
      </div>
    </div>
  );
}

function HeroMetric({ value, label, Icon }) {
  return (
    <div className="rounded-[20px] border border-slate-200 bg-slate-50/70 px-3 py-3 text-center">
      <Icon className="mx-auto text-emerald-600" size={18} />
      <div className="mt-2 text-xl font-black leading-none tracking-[-0.05em] text-slate-950">
        {value}
      </div>
      <div className="mt-1 text-[10px] font-black uppercase tracking-[0.1em] text-slate-400">
        {label}
      </div>
    </div>
  );
}

function FAQCard({ item, index, isOpen, onToggle }) {
  const Icon = item.icon || FileText;

  return (
    <article
      id={`faq-item-${item.id}`}
      className={`group overflow-hidden rounded-[26px] border bg-white/90 shadow-[0_12px_35px_rgba(15,23,42,0.045)] ring-1 ring-white/70 transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_20px_55px_rgba(15,23,42,0.08)] ${
        isOpen
          ? 'border-emerald-200'
          : 'border-slate-200/80 hover:border-emerald-200'
      }`}
      style={{
        animation: `fadeInUp 360ms ease ${Math.min(index * 35, 280)}ms both`,
      }}
    >
      <style>
        {`
          @keyframes fadeInUp {
            from { opacity: 0; transform: translateY(12px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}
      </style>

      <button
        type="button"
        className={`flex w-full items-start gap-3 p-4 text-left transition sm:p-5 ${
          isOpen
            ? 'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.10),transparent_36%),linear-gradient(180deg,#ffffff,#f8fafc)]'
            : 'bg-white hover:bg-slate-50/70'
        }`}
        onClick={onToggle}
        aria-expanded={isOpen}
      >
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1 transition ${
            isOpen
              ? 'bg-emerald-50 text-emerald-600 ring-emerald-100'
              : 'bg-slate-50 text-slate-500 ring-slate-100 group-hover:text-emerald-600'
          }`}
        >
          <Icon size={18} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.09em] text-emerald-700">
            <Icon size={12} />
            {item.category}
          </div>

          <h3 className="mt-2 text-[15px] font-black leading-snug tracking-[-0.02em] text-slate-950 max-[380px]:text-sm sm:text-lg">
            {item.question}
          </h3>
        </div>

        <span
          className={`mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition ${
            isOpen
              ? 'rotate-180 border-emerald-100 bg-emerald-50 text-emerald-600'
              : 'border-slate-200 bg-white text-slate-400 group-hover:text-emerald-600'
          }`}
        >
          <ChevronDown size={18} />
        </span>
      </button>

      <div
        className={`grid transition-all duration-300 ease-out ${
          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-4 sm:px-5 sm:py-5">
            <div className="rounded-[22px] border border-slate-200 bg-white p-4">
              <AnswerText text={item.answer} />
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

function AnswerText({ text }) {
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, index) => {
        const trimmed = line.trim();

        if (!trimmed) {
          return <div key={index} className="h-1" />;
        }

        if (trimmed.startsWith('✅')) {
          return (
            <p
              key={index}
              className="flex items-start gap-2 text-sm font-bold leading-6 text-emerald-700"
            >
              <CheckCircle2 size={16} className="mt-1 shrink-0" />
              <span>{trimmed.replace('✅', '').trim()}</span>
            </p>
          );
        }

        if (trimmed.startsWith('👉')) {
          return (
            <p
              key={index}
              className="rounded-2xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-sm font-black leading-6 text-emerald-800"
            >
              {trimmed}
            </p>
          );
        }

        if (trimmed.startsWith('💡')) {
          return (
            <p
              key={index}
              className="rounded-2xl border border-amber-100 bg-amber-50 px-3 py-2 text-sm font-bold leading-6 text-amber-800"
            >
              {trimmed}
            </p>
          );
        }

        return (
          <p
            key={index}
            className="text-sm font-semibold leading-7 text-slate-600"
          >
            {trimmed}
          </p>
        );
      })}
    </div>
  );
}

function EmptyState() {
  return (
    <section className={`${glassCardClass} px-5 py-14 text-center`}>
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[28px] border border-slate-200 bg-slate-50 text-slate-300">
        <FileSearch size={38} />
      </div>

      <h3 className="mt-5 text-xl font-black tracking-[-0.04em] text-slate-950">
        Нічого не знайдено
      </h3>

      <p className="mx-auto mt-2 max-w-md text-sm font-semibold leading-6 text-slate-500">
        Спробуйте змінити пошуковий запит або обрати іншу категорію.
      </p>
    </section>
  );
}

export default FAQ;
