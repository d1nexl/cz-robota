import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Cookie,
  Database,
  Eye,
  FileText,
  Gavel,
  Info,
  Lock,
  Mail,
  ScrollText,
  Shield,
  Sparkles,
  Users,
} from 'lucide-react';

const pageClass =
  'min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.10),transparent_30%),radial-gradient(circle_at_top_right,rgba(59,130,246,0.07),transparent_25%),linear-gradient(135deg,#f8fafc_0%,#f1f5f9_52%,#edf7f4_100%)] px-3 pb-8 pt-[88px] sm:px-5 sm:pt-[104px] lg:px-8';

const glassCardClass =
  'rounded-[28px] border border-white/80 bg-white/90 shadow-[0_20px_60px_rgba(15,23,42,0.07)] ring-1 ring-slate-200/60 backdrop-blur-xl';

const content = {
  terms: {
    title: 'Умови використання',
    subtitle:
      'Правила користування платформою Robota-CZ для пошуку роботи та розміщення оголошень.',
    icon: FileText,
    badge: 'Legal',
    updated: '06 квітня 2026',
    summary: [
      'Користувач сам відповідає за правдивість своїх даних.',
      'Адміністрація може видаляти оголошення, що порушують правила.',
      'Сайт не гарантує працевлаштування або найм працівників.',
    ],
    sections: [
      {
    title: 'Статус платформи (важливо)',
    icon: AlertCircle,
    items: [
      'Robota-CZ є виключно інформаційною дошкою оголошень та не виступає посередником між роботодавцями та шукачами роботи.',
      'Всі трудові відносини, включаючи оформлення, оплату, податки, страхування, виникають безпосередньо між роботодавцем і працівником.',
      'Адміністрація сайту не несе відповідальності за умови праці, затримки зарплати, невиплати, травми на роботі або будь-які інші трудові спори.',
      'Ми не є агентством з працевлаштування, не беремо комісію за працевлаштування та не контролюємо реальні умови роботи в компаніях-роботодавцях.',
      'Користувачі самостійно перевіряють надійність роботодавців та законність пропонованої роботи перед початком співпраці.',
      'Рекомендуємо укладати письмовий договір (HPP, DPČ, DPP) з роботодавцем перед початком роботи.',
    ],
  },
      {
        title: 'Загальні положення',
        icon: Info,
        items: [
          'Ці Умови використання регулюють відносини між адміністрацією сайту Robota-CZ та користувачем сайту.',
          'Використовуючи сайт, ви підтверджуєте, що ознайомилися з Умовами та погоджуєтеся з ними.',
          'Адміністрація залишає за собою право змінювати Умови без попередження.',
        ],
      },
      {
        title: 'Реєстрація та обліковий запис',
        icon: Users,
        items: [
          'Для використання деяких функцій сайту необхідна реєстрація.',
          'Ви несете відповідальність за збереження своїх облікових даних.',
          'Уся інформація, надана при реєстрації, повинна бути достовірною.',
        ],
      },
      {
        title: 'Розміщення оголошень',
        icon: ScrollText,
        items: [
          'Користувачі можуть розміщувати вакансії та резюме відповідно до правил сайту.',
          'Забороняється розміщувати неправдиву або оманливу інформацію.',
          'Адміністрація має право видаляти оголошення, що порушують правила.',
        ],
      },
      {
        title: 'Відповідальність',
        icon: AlertCircle,
        items: [
          'Адміністрація не несе відповідальності за достовірність інформації в оголошеннях.',
          'Користувачі самостійно перевіряють інформацію про роботодавців та кандидатів.',
          'Адміністрація не гарантує працевлаштування або найм працівників.',
        ],
      },
      {
        title: 'Інтелектуальна власність',
        icon: Lock,
        items: [
          'Весь контент сайту є власністю Адміністрації.',
          'Забороняється копіювання та використання матеріалів без дозволу.',
        ],
      },
      {
        title: 'Припинення дії',
        icon: Shield,
        items: [
          'Адміністрація має право блокувати обліковий запис за порушення правил.',
          'Користувач може видалити свій акаунт у будь-який час.',
        ],
      },
      {
        title: 'Контакти',
        icon: Mail,
        items: ['З усіх питань звертайтеся: support@robota-cz.cz'],
      },
    ],
  },
  privacy: {
    title: 'Політика конфіденційності',
    subtitle:
      'Як ми обробляємо, зберігаємо та захищаємо ваші дані на Robota-CZ.',
    icon: Shield,
    badge: 'Privacy',
    updated: '06 квітня 2026',
    summary: [
      'Ми використовуємо дані для роботи сайту та зв’язку з користувачами.',
      'Ви можете редагувати або видаляти свої дані в профілі.',
      'Доступ до даних мають лише уповноважені особи.',
    ],
    sections: [
      {
        title: 'Які дані ми збираємо',
        icon: Database,
        items: [
          "Ім'я, email, номер телефону, місто проживання.",
          'Інформація про досвід роботи, навички, освіту.',
          'IP-адреса, тип браузера, дані про відвідування сайту.',
        ],
      },
      {
        title: 'Як ми використовуємо ваші дані',
        icon: Eye,
        items: [
          'Для надання послуг сайту: розміщення оголошень, пошук роботи, відгуки.',
          "Для зв'язку з вами щодо ваших оголошень.",
          'Для покращення роботи сайту.',
        ],
      },
      {
        title: 'Передача даних третім особам',
        icon: Users,
        items: [
          'Ми не передаємо ваші персональні дані третім особам без вашої згоди.',
          'Виняток: на вимогу правоохоронних органів.',
        ],
      },
      {
        title: 'Захист даних',
        icon: Lock,
        items: [
          'Ми використовуємо сучасні методи захисту ваших даних.',
          'Доступ до ваших даних мають лише уповноважені співробітники.',
        ],
      },
      {
        title: 'Ваші права',
        icon: CheckCircle2,
        items: [
          'Ви можете переглядати, редагувати або видалити свої дані в профілі.',
          'Ви можете видалити акаунт у будь-який час.',
        ],
      },
      {
        title: 'Зміни в політиці',
        icon: AlertCircle,
        items: [
          'Ми повідомимо вас про суттєві зміни в політиці конфіденційності.',
        ],
      },
      {
        title: 'Контакти',
        icon: Mail,
        items: ['З питань конфіденційності: support@robota-cz.cz'],
      },
    ],
  },
  cookies: {
    title: 'Політика використання cookies',
    subtitle:
      'Для чого сайту потрібні cookies і як вони допомагають роботі платформи.',
    icon: Cookie,
    badge: 'Cookies',
    updated: '06 квітня 2026',
    summary: [
      'Cookies потрібні для авторизації та стабільної роботи сайту.',
      'Аналітичні cookies допомагають покращувати сервіс.',
      'Cookies можна обмежити в налаштуваннях браузера.',
    ],
    sections: [
      {
        title: 'Що таке cookies?',
        icon: Cookie,
        items: [
          'Cookies — це невеликі текстові файли, які зберігаються на вашому пристрої під час відвідування сайту.',
        ],
      },
      {
        title: 'Які cookies ми використовуємо',
        icon: Database,
        items: [
          'Необхідні cookies — для роботи сайту: авторизація, збереження налаштувань.',
          'Аналітичні cookies — для збору статистики відвідувань.',
          'Функціональні cookies — для покращення роботи сайту.',
        ],
      },
      {
        title: 'Як керувати cookies',
        icon: SettingsIcon,
        items: [
          'Ви можете налаштувати свій браузер на блокування cookies. Однак це може вплинути на роботу сайту.',
        ],
      },
      {
        title: 'Згода на використання cookies',
        icon: CheckCircle2,
        items: [
          'Продовжуючи використовувати сайт, ви погоджуєтесь на використання cookies.',
        ],
      },
    ],
  },
  rules: {
    title: 'Правила розміщення оголошень',
    subtitle:
      'Вимоги до вакансій і резюме, щоб Robota-CZ залишався чистим та корисним.',
    icon: Users,
    badge: 'Rules',
    updated: '06 квітня 2026',
    summary: [
      'Оголошення мають бути про роботу в Чехії.',
      'Заборонені фейки, спам і дублювання.',
      'Контакти, зарплата та умови мають бути реальними.',
    ],
    sections: [
      {
        title: 'Загальні правила',
        icon: Gavel,
        items: [
          'Оголошення повинні відповідати тематиці сайту: робота в Чехії.',
          'Забороняється розміщувати неправдиву або оманливу інформацію.',
          'Забороняється спам та дублювання оголошень.',
        ],
      },
       {
    title: 'Особливості для фушок (підробітків)',
    icon: AlertCircle,
    items: [
      'Фушки (gigs) — це разові завдання, які розміщуються безпосередньо між фізичними особами або компаніями.',
      'Адміністрація сайту не перевіряє реальність завдань, не гарантує оплату та не несе відповідальності за виконання робіт.',
      'Ми не є посередником — всі домовленості про оплату, терміни, якість роботи відбуваються безпосередньо між замовником та виконавцем.',
      'Рекомендуємо замовникам та виконавцям обговорювати всі деталі (оплату, терміни, обʼєм роботи) ДО початку виконання завдання.',
      'У разі виникнення спорів, адміністрація сайту не бере участі у вирішенні конфліктів між замовниками та виконавцями.',
      'Рекомендуємо виконавцям фіксувати виконану роботу (фото, відео, підписання акту) для уникнення непорозумінь.',
    ],
  },
      {
        title: 'Вимоги до вакансій',
        icon: ScrollText,
        items: [
          "Обов'язково вказати назву компанії, місто, зарплату, тип зайнятості.",
          "Опис повинен містити реальні обов'язки та вимоги.",
          'Контакти мають бути актуальними.',
        ],
      },
      {
        title: 'Вимоги до резюме',
        icon: Users,
        items: [
          "Обов'язково вказати бажану посаду, досвід, контакти.",
          'Інформація про навички та освіту має бути достовірною.',
        ],
      },
      {
        title: 'Тарифи та оплата',
        icon: Sparkles,
        items: [
          'Подальші оголошення оплачуються згідно з тарифами.',
          'VIP-оголошення отримують пріоритетне розміщення.',
        ],
      },
      {
        title: 'Порушення правил',
        icon: AlertCircle,
        items: [
          'Адміністрація має право видалити оголошення без попередження.',
          'При систематичних порушеннях акаунт блокується.',
        ],
      },
    ],
  },
};

function SettingsIcon(props) {
  return <Shield {...props} />;
}

function LegalPages({ page }) {
  const navigate = useNavigate();

  const currentPage = content[page] || content.terms;
  const PageIcon = currentPage.icon;

  const navItems = useMemo(
    () => [
      { id: 'terms', label: 'Умови', path: '/terms', Icon: FileText },
      {
        id: 'privacy',
        label: 'Конфіденційність',
        path: '/privacy',
        Icon: Shield,
      },
      { id: 'cookies', label: 'Cookies', path: '/cookies', Icon: Cookie },
      { id: 'rules', label: 'Правила', path: '/rules', Icon: Users },
    ],
    [],
  );

  return (
    <div className={pageClass}>
      <div className="mx-auto w-full max-w-[1120px]">
        <button
          type="button"
          className="mb-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white/85 px-4 text-sm font-black text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-white hover:text-emerald-700 active:translate-y-0"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={16} />
          Назад
        </button>

        <section
          className={`${glassCardClass} relative overflow-hidden p-4 sm:p-6 lg:p-7`}
        >
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-emerald-300/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-10 h-56 w-56 rounded-full bg-blue-300/20 blur-3xl" />

          <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-center">
            <div className="min-w-0 text-center lg:text-left">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[24px] border border-emerald-100 bg-emerald-50 text-emerald-600 shadow-inner lg:mx-0">
                <PageIcon size={32} />
              </div>

              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.12em] text-emerald-700">
                <Sparkles size={13} />
                {currentPage.badge}
              </div>

              <h1 className="mt-3 text-[30px] font-black leading-tight tracking-[-0.06em] text-slate-950 max-[380px]:text-[25px] sm:text-5xl">
                {currentPage.title}
              </h1>

              <p className="mx-auto mt-3 max-w-2xl text-sm font-semibold leading-6 text-slate-500 sm:text-[15px] lg:mx-0">
                {currentPage.subtitle}
              </p>

              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-4 py-2 text-xs font-black text-slate-500">
                <CheckCircle2 size={14} className="text-emerald-600" />
                Останнє оновлення: {currentPage.updated}
              </div>
            </div>

            <div className="rounded-[26px] border border-slate-200 bg-white/80 p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2 text-sm font-black text-slate-950">
                <Info size={17} className="text-emerald-600" />
                Коротко
              </div>

              <div className="grid gap-2">
                {currentPage.summary.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 px-3 py-2"
                  >
                    <CheckCircle2
                      size={15}
                      className="mt-0.5 shrink-0 text-emerald-600"
                    />
                    <span className="text-xs font-bold leading-5 text-slate-600">
                      {item}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="mt-4 overflow-x-auto pb-1 [-webkit-overflow-scrolling:touch]">
          <nav className={`${glassCardClass} flex min-w-max gap-1.5 p-1.5`}>
            {navItems.map(({ id, label, path, Icon }) => {
              const isActive = (page || 'terms') === id;

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => navigate(path)}
                  className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-3.5 text-xs font-black transition sm:px-4 ${
                    isActive
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-[0_10px_24px_rgba(16,185,129,0.24)]'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                  }`}
                >
                  <Icon size={15} />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </section>

        <main className="mt-4 grid gap-3">
          {currentPage.sections.map((section, index) => (
            <LegalSection key={section.title} section={section} index={index} />
          ))}
        </main>

        <footer
          className={`${glassCardClass} mt-5 overflow-hidden p-4 text-center sm:p-6`}
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[24px] border border-emerald-100 bg-emerald-50 text-emerald-600 shadow-inner">
            <Mail size={30} />
          </div>

          <h3 className="mt-4 text-xl font-black tracking-[-0.04em] text-slate-950">
            Є питання щодо правил?
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm font-semibold leading-6 text-slate-500">
            Напишіть нам на{' '}
            <a
              href="mailto:support@robota-cz.cz"
              className="font-black text-emerald-700 hover:underline"
            >
              support@robota-cz.cz
            </a>
            , якщо потрібно щось уточнити.
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {navItems.map(({ id, label, path }) => (
              <button
                key={id}
                type="button"
                onClick={() => navigate(path)}
                className={`inline-flex min-h-10 items-center rounded-full border px-4 text-xs font-black transition ${
                  (page || 'terms') === id
                    ? 'border-emerald-100 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-white text-slate-500 hover:border-emerald-200 hover:text-emerald-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <p className="mt-5 text-xs font-bold text-slate-400">
            © 2026 Robota-CZ. Всі права захищено.
          </p>
        </footer>
      </div>
    </div>
  );
}

function LegalSection({ section, index }) {
  const Icon = section.icon || FileText;

  return (
    <section
      className={`${glassCardClass} overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_70px_rgba(15,23,42,0.10)]`}
      style={{
        animation: `fadeInUp 360ms ease ${Math.min(index * 45, 320)}ms both`,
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

      <div className="border-b border-slate-100 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.08),transparent_36%),linear-gradient(180deg,#ffffff,#f8fafc)] p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
            <Icon size={19} />
          </div>

          <div className="min-w-0">
            <h2 className="text-lg font-black tracking-[-0.04em] text-slate-950 sm:text-xl">
              {section.title}
            </h2>
            <p className="mt-1 text-xs font-semibold text-slate-500">
              {section.items.length} пунктів
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-2 p-4 sm:p-5">
        {section.items.map((item, itemIndex) => (
          <div
            key={itemIndex}
            className="flex items-start gap-3 rounded-[22px] border border-slate-200 bg-slate-50/70 px-3 py-3 sm:px-4"
          >
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-black text-emerald-700 ring-1 ring-emerald-100">
              {itemIndex + 1}
            </div>

            <p className="text-sm font-semibold leading-6 text-slate-600">
              {renderItemText(item)}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function renderItemText(text) {
  if (!String(text).includes('support@robota-cz.cz')) return text;

  const parts = String(text).split('support@robota-cz.cz');

  return (
    <>
      {parts[0]}
      <a
        href="mailto:support@robota-cz.cz"
        className="font-black text-emerald-700 hover:underline"
      >
        support@robota-cz.cz
      </a>
      {parts[1]}
    </>
  );
}

export default LegalPages;
