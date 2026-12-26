import { useEffect, useMemo, useState } from 'react';
import { ArrowUp, Rocket } from 'lucide-react';

function ScrollToTop() {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isPressed, setIsPressed] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const scrollHeight =
        document.documentElement.scrollHeight - window.innerHeight;

      setVisible(scrollTop > 420);
      setProgress(scrollHeight > 0 ? Math.min(scrollTop / scrollHeight, 1) : 0);
    };

    handleScroll();

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  const progressStyle = useMemo(
    () => ({
      background: `conic-gradient(#10b981 ${progress * 360}deg, rgba(226,232,240,0.9) 0deg)`,
    }),
    [progress],
  );

  const scrollToTop = () => {
    setIsPressed(true);

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });

    setTimeout(() => setIsPressed(false), 420);
  };

  return (
    <button
      type="button"
      aria-label="Повернутись нагору"
      title="Повернутись нагору"
      onClick={scrollToTop}
      className={`group max-lg:hidden fixed bottom-[calc(18px+env(safe-area-inset-bottom))] right-4 z-[900] flex h-[56px] w-[56px] items-center justify-center rounded-full transition-all duration-300 sm:bottom-6 sm:right-6 sm:h-[60px] sm:w-[60px] ${
        visible
          ? 'translate-y-0 scale-100 opacity-100'
          : 'pointer-events-none translate-y-5 scale-90 opacity-0'
      } ${isPressed ? 'scale-95' : ''}`}
    >
      <span
        className="absolute inset-0 rounded-full p-[2px] shadow-[0_18px_45px_rgba(15,23,42,0.18)]"
        style={progressStyle}
      />

      <span className="absolute inset-[2px] rounded-full border border-white/80 bg-white/90 backdrop-blur-xl" />

      <span className="absolute inset-[7px] rounded-full bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.16),transparent_58%),linear-gradient(180deg,#ffffff,#f8fafc)] shadow-inner" />

      <span className="relative flex h-10 w-10 items-center justify-center rounded-full text-emerald-600 transition duration-300 group-hover:-translate-y-0.5 group-hover:bg-emerald-50 group-hover:text-emerald-700 sm:h-11 sm:w-11">
        {isPressed ? (
          <Rocket size={20} strokeWidth={2.4} className="-rotate-45" />
        ) : (
          <ArrowUp size={21} strokeWidth={2.7} />
        )}
      </span>

      <span className="pointer-events-none absolute right-[calc(100%+10px)] hidden whitespace-nowrap rounded-full border border-slate-200 bg-white/95 px-3 py-2 text-xs font-black text-slate-600 opacity-0 shadow-[0_12px_30px_rgba(15,23,42,0.12)] backdrop-blur-xl transition group-hover:-translate-y-0.5 group-hover:opacity-100 md:block">
        Вгору
      </span>
    </button>
  );
}

export default ScrollToTop;
