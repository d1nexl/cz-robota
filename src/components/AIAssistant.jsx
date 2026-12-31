import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUp, Check, ChevronDown, ChevronRight, RotateCcw, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useJobs } from './contexts/JobsContext';
import Icon3D from './Icon3D';
import RichText, { Links } from './RichText';
import Robot from './Robot';
import { ASK_ROBIK, takeEarlyQuestion } from '../utils/askRobik';
import { reply, searchReply } from '../utils/assistant';
import { startQuery } from '../utils/jobSearch';
import { QUESTIONS } from '../utils/jobAdvice';
import { industryLook } from '../utils/industryLook';
import { salaryParts } from '../utils/salary';
import { lockScroll } from '../utils/scrollLock';
import { useDetailLink } from '../utils/useDetailLink';
import { getVisitorId } from '../utils/visitorId';
import { PHONE, useMediaQuery } from '../utils/useMediaQuery';

const STEP = 3;

const IDEAS = [
  { icon: 'sklad', tone: 'bg-[#DDF3FE]', label: 'Склад у Празі' },
  { icon: 'home', tone: 'bg-[#DDF7EC]', label: 'Робота з житлом' },
  { icon: 'heart', tone: 'bg-[#FDE8EF]', label: 'Для пари' },
  { icon: 'coin', tone: 'bg-[#FFF1CC]', label: 'Від 200 Kč на годину' },
];

const HOUSING = { provide: 'Є житло', help: 'Допоможуть з житлом' };

function MiniJob({ job }) {
  const path = `/job/${job.id}`;
  const { state } = useDetailLink(path);
  const { icon, tone } = industryLook(job.industry);
  const { amount, period } = salaryParts(job.salary);
  const housing =
    job.housing === 'provide' && job.housing_payment_type === 'free' ? 'Житло безкоштовно' : HOUSING[job.housing];

  return (
    <Link
      to={path}
      state={state}
      className="press group flex min-w-0 items-center gap-3 rounded-[22px] bg-white p-2.5 pr-3 text-ink no-underline shadow-[0_10px_24px_-18px_rgba(4,70,58,0.7)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_30px_-18px_rgba(4,70,58,0.8)]"
    >
      <span className={`grid h-[58px] w-[58px] shrink-0 place-items-center self-start rounded-[17px] ${tone}`}>
        <Icon3D name={icon} className="h-[50px] w-[50px]" />
      </span>
      <span className="min-w-0 flex-1 leading-snug">
        <span className="line-clamp-2 break-words text-[15px] font-semibold">{job.title.trim()}</span>
        {amount && (
          <span className="mt-0.5 block text-[15px]">
            <span className="font-bold text-emerald-700">{amount}</span>{' '}
            <span className="text-sm text-[#48655C]">{period}</span>
          </span>
        )}
        <span className="mt-0.5 block truncate text-sm text-[#48655C]">
          {[job.city?.replace(/[\s.,]+$/, '') || 'Чехія', housing].filter(Boolean).join(', ')}
        </span>
      </span>
      <ChevronRight
        size={19}
        className="shrink-0 text-emerald-700 transition-transform duration-300 group-hover:translate-x-1"
      />
    </Link>
  );
}

const chip =
  'press inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-3.5 text-[15px] font-semibold text-ink shadow-[0_8px_18px_-14px_rgba(4,70,58,0.8)] transition hover:bg-[#D5F6E9]';

// Договори показуємо картками, щоб їх було легко порівняти
function Contract({ name, full, tone, lines }) {
  return (
    <section className="grid gap-2.5 rounded-[22px] bg-white p-3.5">
      <h3 className="flex items-center gap-2.5 leading-tight">
        <span className={`shrink-0 rounded-[13px] px-3 py-2 text-lg font-bold ${tone}`}>{name}</span>
        <span className="min-w-0 text-sm text-[#48655C]">{full}</span>
      </h3>
      <ul className="grid gap-1.5 text-[15px] leading-snug">
        {lines.map((line) => (
          <li key={line} className="flex gap-2">
            <Check size={17} strokeWidth={2.4} className="mt-0.5 shrink-0 text-emerald-700" />
            {line}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Answer({ message, last, onMore, onRefine, onAction, onShowAll, onAsk }) {
  const { text, jobs = [], shown = STEP, action, refine = [], filters, cards = [], asks = [], find, note } = message;
  const left = jobs.length - shown;

  return (
    <div className="grid gap-2">
      <RichText
        text={text}
        className="max-w-[88%] justify-self-start rounded-[22px] rounded-bl-md bg-white px-4 py-3 text-[15px] leading-relaxed"
      />
      {note && (
        <p className="max-w-[88%] px-4 text-[13px] leading-snug text-[#48655C]">
          <Links text={note} />
        </p>
      )}
      {cards.map((card) => (
        <Contract key={card.name} {...card} />
      ))}
      {jobs.slice(0, shown).map((job) => (
        <MiniJob key={job.id} job={job} />
      ))}
      {(left > 0 || filters || action || (last && (refine.length > 0 || asks.length > 0 || find))) && (
        <div className="flex flex-wrap gap-2 pt-0.5">
          {left > 0 && (
            <button type="button" onClick={onMore} className={chip}>
              <ChevronDown size={18} className="text-emerald-700" />
              Показати ще
            </button>
          )}
          {last &&
            refine.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onRefine(item)}
                className={`${chip} group !pl-2`}
              >
                <Icon3D name={item.icon} className="h-8 w-8" />
                {item.label}
              </button>
            ))}
          {filters && (
            <button
              type="button"
              onClick={() => onShowAll(filters)}
              className="link-line min-h-11 px-1 text-[15px] font-semibold text-emerald-700"
            >
              Відкрити всі на сайті
            </button>
          )}
          {action && (
            <button
              type="button"
              onClick={() => onAction(action.page)}
              className="brand-gradient min-h-11 rounded-full px-5 text-[15px] font-semibold text-white"
            >
              {action.label}
            </button>
          )}
          {last && find && (
            <button type="button" onClick={() => onRefine({ label: find.label, find })} className={`${chip} group !pl-2`}>
              <Icon3D name="lupa" className="h-8 w-8" />
              {find.label}
            </button>
          )}
          {last &&
            asks.map((question) => (
              <button key={question} type="button" onClick={() => onAsk(question)} className={`${chip} py-2 text-left leading-tight`}>
                {question}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

function Typing() {
  return (
    <div className="flex w-fit gap-1.5 rounded-[22px] rounded-bl-md bg-white px-4 py-4" role="status">
      <span className="sr-only">Робік шукає</span>
      {[0, 1, 2].map((n) => (
        <span key={n} className="typing-dot" style={{ animationDelay: `${n * 0.16}s` }} />
      ))}
    </div>
  );
}

// Видима висота екрана: на телефоні клавіатура закриває частину вікна
function useScreen(active) {
  const [box, setBox] = useState(null);
  useEffect(() => {
    const view = window.visualViewport;
    if (!active || !view) return undefined;
    const update = () =>
      setBox({ height: view.height, bottom: Math.max(0, window.innerHeight - view.height - view.offsetTop) });
    update();
    view.addEventListener('resize', update);
    view.addEventListener('scroll', update);
    return () => {
      view.removeEventListener('resize', update);
      view.removeEventListener('scroll', update);
    };
  }, [active]);
  return active ? box : null;
}

function Chat({ messages, busy, onSend, onMore, onRefine, onAction, onShowAll, onReset, onClose }) {
  const [draft, setDraft] = useState('');
  const [greet, setGreet] = useState(1);
  const calm = useReducedMotion();
  const phone = useMediaQuery(PHONE);
  const screen = useScreen(phone);
  const panelRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const count = messages.length;

  useEffect(() => {
    // На телефоні клавіатура закрила б підказки, тому її відкриває сама людина
    (phone ? panelRef : inputRef).current?.focus({ preventScroll: true });
    return phone ? lockScroll() : undefined;
  }, [phone]);

  // Показуємо початок нової відповіді, а не її кінець
  useEffect(() => {
    const list = listRef.current;
    const items = list?.querySelectorAll('[data-message]');
    if (!items?.length) return;
    const target = busy ? list.scrollHeight : items[items.length - 1].offsetTop - 76;
    list.scrollTo({ top: target, behavior: calm ? 'auto' : 'smooth' });
  }, [count, busy, calm]);

  const send = (text) => {
    const said = text.trim();
    if (!said || busy) return;
    setDraft('');
    onSend(said);
  };

  const hidden = calm ? { opacity: 0 } : phone ? { y: '100%' } : { opacity: 0, y: 30, scale: 0.9 };

  return (
    <div className="fixed inset-0 z-[1000] sm:pointer-events-none">
      <motion.div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-[#04332A]/55 backdrop-blur-[6px] sm:hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />
      <motion.section
        ref={panelRef}
        role="dialog"
        aria-modal={phone || undefined}
        aria-label="Помічник Робік"
        tabIndex={-1}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            onClose();
          }
        }}
        style={screen ? { bottom: screen.bottom, height: Math.min(screen.height - 12, 760) } : undefined}
        className="pointer-events-auto absolute inset-x-0 bottom-0 flex h-[90dvh] origin-bottom-right flex-col rounded-t-[32px] bg-[#EAF7F1] text-ink shadow-[0_40px_90px_-24px_rgba(2,44,36,0.65)] outline-none sm:bottom-6 sm:left-auto sm:right-6 sm:h-[min(700px,calc(100dvh-124px))] sm:w-[430px] sm:rounded-[32px]"
        initial={hidden}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ ...hidden, transition: { duration: 0.18, ease: 'easeIn' } }}
        transition={calm ? { duration: 0.12 } : { type: 'spring', stiffness: 380, damping: 32 }}
      >
        <header className="account-head relative flex h-[92px] shrink-0 items-center gap-1 rounded-t-[32px] pl-[118px] pr-3">
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => setGreet((n) => n + 1)}
            onPointerEnter={(event) => event.pointerType === 'mouse' && setGreet((n) => n + 1)}
            className="absolute bottom-0 left-1 h-[126px] w-[122px] overflow-hidden"
          >
            <Robot greet={greet} className="absolute -bottom-[22px] -left-1 h-[138px] w-[138px]" />
          </button>
          <div className="min-w-0 flex-1 leading-tight">
            <h2 className="text-xl font-bold tracking-[-0.02em]">Робік</h2>
            <p className="mt-0.5 text-[15px] text-[#28503F]">Робота, договори, поради</p>
          </div>
          {count > 0 && (
            <button
              type="button"
              onClick={onReset}
              aria-label="Почати спочатку"
              title="Почати спочатку"
              className="press grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/70 transition-colors hover:bg-white"
            >
              <RotateCcw size={18} />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити"
            className="close-btn ml-1 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/70 transition-colors hover:bg-white"
          >
            <X size={20} />
          </button>
        </header>

        <div
          ref={listRef}
          className="detail-scroll relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-4 py-4"
        >
          <div className="grid gap-3" aria-live="polite">
            <p className="max-w-[88%] justify-self-start rounded-[22px] rounded-bl-md bg-white px-4 py-3 text-[15px] leading-relaxed">
              Привіт! Напишіть своїми словами, яку роботу шукаєте, або спитайте про договір, зарплату чи права.
            </p>
            {count === 0 && (
              <div className="grid grid-cols-2 gap-2.5">
                {IDEAS.map(({ icon, tone, label }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => send(label)}
                    className={`press group flex min-h-[116px] flex-col justify-between gap-2 rounded-[24px] p-3.5 text-left text-[15px] font-semibold leading-tight transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_28px_-18px_rgba(4,70,58,0.75)] ${tone}`}
                  >
                    <Icon3D name={icon} className="h-[50px] w-[50px]" />
                    {label}
                  </button>
                ))}
                <div className="col-span-2 flex flex-wrap gap-2">
                  {QUESTIONS.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => send(question)}
                      className={`${chip} py-2 text-left leading-tight`}
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((message, index) => (
              <motion.div
                key={message.id}
                data-message=""
                className="grid min-w-0"
                initial={calm ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
              >
                {message.role === 'user' ? (
                  <p className="max-w-[85%] justify-self-end break-words rounded-[22px] rounded-br-md bg-[#065F4F] px-4 py-3 text-[15px] leading-relaxed text-white">
                    {message.text}
                  </p>
                ) : (
                  <Answer
                    message={message}
                    last={index === count - 1 && !busy}
                    onMore={() => onMore(message.id)}
                    onRefine={onRefine}
                    onAction={onAction}
                    onShowAll={onShowAll}
                    onAsk={send}
                  />
                )}
              </motion.div>
            ))}
            {busy && <Typing />}
          </div>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            send(draft);
          }}
          className="shrink-0 bg-white px-3 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 sm:rounded-b-[32px] sm:pb-3"
        >
          <div className="flex items-end gap-2 rounded-[24px] bg-[#EEF6F3] p-1.5 transition-shadow focus-within:shadow-[0_0_0_2px_#0b9a76]">
            <textarea
              ref={inputRef}
              rows={1}
              value={draft}
              maxLength={300}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  send(draft);
                }
              }}
              aria-label="Ваше повідомлення"
              placeholder="Склад у Брно з житлом"
              enterKeyHint="send"
              className="chat-input min-h-11 min-w-0 flex-1 resize-none bg-transparent px-3 py-2.5 text-base leading-6 outline-none placeholder:text-[#5B756C]"
            />
            <button
              type="submit"
              disabled={!draft.trim() || busy}
              aria-label="Надіслати"
              className="brand-gradient grid h-11 w-11 shrink-0 place-items-center rounded-[18px] text-white transition disabled:opacity-40"
            >
              <ArrowUp size={21} strokeWidth={2.4} />
            </button>
          </div>
        </form>
      </motion.section>
    </div>
  );
}

let nextId = 0;
const withId = (message) => {
  nextId += 1;
  return { id: nextId, ...message };
};

const HELLO = 'robik-hello';

// Для адмін-панелі рахуємо лише сам факт запитання, текст нікуди не записуємо
async function countQuestion() {
  try {
    const { error } = await supabase.from('robik_questions').insert({ visitor_id: getVisitorId() });
    if (error) throw error;
  } catch (error) {
    console.error('Question count error:', error);
  }
}

function AIAssistant({ onAddPost, onNavigate, onShowAll }) {
  const { jobs, isLoading, error, refreshJobs } = useJobs();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [waiting, setWaiting] = useState(null);
  const [greet, setGreet] = useState(0);
  const [hello, setHello] = useState(false);
  const buttonRef = useRef(null);
  const phone = useMediaQuery(PHONE);

  // Один раз за візит робот махає і питає, чи допомогти
  useEffect(() => {
    try {
      if (sessionStorage.getItem(HELLO)) return undefined;
      sessionStorage.setItem(HELLO, '1');
    } catch {
      return undefined;
    }
    const start = setTimeout(() => {
      setGreet((n) => n + 1);
      setHello(true);
    }, 6000);
    const stop = setTimeout(() => setHello(false), 13000);
    return () => {
      clearTimeout(start);
      clearTimeout(stop);
    };
  }, []);

  // На телефоні робот ховається за край, поки гортають униз, щоб не закривати текст
  const spotRef = useRef(null);
  useEffect(() => {
    if (!phone) return undefined;
    const spot = spotRef.current;
    let before = window.scrollY;
    const onScroll = () => {
      const now = window.scrollY;
      if (Math.abs(now - before) < 12) return;
      spot.toggleAttribute('data-away', now > before && now > 160);
      before = now;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      spot.removeAttribute('data-away');
    };
  }, [phone]);

  // Запитання з інших сторінок: askRobik('текст')
  const askRef = useRef(null);
  useEffect(() => {
    const onAsk = ({ detail }) => askRef.current(detail);
    window.addEventListener(ASK_ROBIK, onAsk);
    const early = takeEarlyQuestion();
    if (early !== null) askRef.current(early);
    return () => window.removeEventListener(ASK_ROBIK, onAsk);
  }, []);

  // Відповідаємо, щойно є список вакансій
  useEffect(() => {
    if (!waiting || isLoading) return undefined;
    let live = true;
    const started = Date.now();
    const answers = messages.filter((message) => message.role === 'bot');
    const last = [...answers].reverse().find((message) => message.query);

    (async () => {
      let answer;
      if (error && !jobs.length) {
        refreshJobs();
        answer = { text: 'Не вдалося завантажити вакансії. Перевірте інтернет і напишіть ще раз.' };
      } else if (waiting.query) {
        answer = searchReply(jobs, waiting.query);
      } else {
        answer = await reply(waiting.text, { jobs, last }).catch((problem) => {
          console.error('Assistant error:', problem);
          return { text: 'Щось пішло не так. Спробуйте написати інакше.' };
        });
      }
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, 500 - (Date.now() - started))));
      if (!live) return;
      if (answer.more) {
        const rest = last.jobs.slice(last.shown || STEP);
        answer = rest.length
          ? { ...last, id: undefined, text: 'Ось ще варіанти.', jobs: rest, shown: STEP }
          : { text: 'Це все, що є за цим запитом. Спробуйте інше місто або професію.' };
        delete answer.id;
      }
      setMessages((list) => [...list, withId({ role: 'bot', said: waiting.text, ...answer })]);
      setWaiting(null);
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting, isLoading]);

  const say = (text, query) => {
    setMessages((list) => [...list, withId({ role: 'user', text })]);
    setWaiting({ text, query });
    // Кнопки-уточнення під відповіддю запитанням не вважаємо
    if (!query) countQuestion();
  };

  askRef.current = (text) => {
    setHello(false);
    setOpen(true);
    if (text && !waiting) say(text);
  };

  const close = () => {
    setOpen(false);
    // Кнопка ще мить невидима, а невидима не приймає фокус
    setTimeout(() => buttonRef.current?.focus({ preventScroll: true }), 80);
  };

  const leave = (run) => {
    if (phone) setOpen(false);
    run();
  };

  return (
    <>
      <div ref={spotRef} className="robot-spot" data-open={open || undefined}>
        <AnimatePresence>
          {hello && !open && (
            <motion.span
              aria-hidden="true"
              className="robot-hello"
              initial={{ opacity: 0, x: 12, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
            >
              Підказати роботу?
            </motion.span>
          )}
        </AnimatePresence>
        <button
          ref={buttonRef}
          type="button"
          aria-label="Помічник Робік: знайти роботу"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => {
            setHello(false);
            setOpen(true);
          }}
          onPointerEnter={(event) => {
            if (event.pointerType !== 'mouse') return;
            setGreet((n) => n + 1);
            setHello(true);
          }}
          onPointerLeave={() => setHello(false)}
          onFocus={() => setGreet((n) => n + 1)}
          className="robot-btn"
        >
          <span className="robot-btn__circle" />
          <span className="robot-btn__clip">
            <Robot greet={greet} />
          </span>
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <Chat
            messages={messages}
            busy={Boolean(waiting)}
            onClose={close}
            onSend={(text) => say(text)}
            onRefine={({ label, patch, find }) => {
              if (find) {
                const wanted = { ...find };
                delete wanted.label;
                say(label, startQuery(wanted));
                return;
              }
              const last = [...messages].reverse().find((message) => message.query);
              say(label, { ...last.query, ...patch });
            }}
            onMore={(id) =>
              setMessages((list) =>
                list.map((message) =>
                  message.id === id ? { ...message, shown: (message.shown || STEP) + STEP } : message,
                ),
              )
            }
            onAction={(page) => leave(() => (page === 'post' ? onAddPost() : onNavigate(page, page)))}
            onShowAll={(filters) => leave(() => onShowAll(filters))}
            onReset={() => {
              setMessages([]);
              setWaiting(null);
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}

export default AIAssistant;
