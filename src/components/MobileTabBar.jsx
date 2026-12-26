import { Link } from 'react-router-dom';
import { BriefcaseBusiness, Heart, Plus, User, Zap } from 'lucide-react';

function Tab({ icon: Icon, label, active, ...props }) {
  const className = `flex min-h-[54px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl text-[12px] leading-none max-[359px]:text-[11px] max-[359px]:tracking-[-0.03em] ${
    active ? 'font-semibold text-emerald-700' : 'font-medium text-[#48655C]'
  }`;
  const content = (
    <>
      <Icon size={22} strokeWidth={1.9} />
      <span className="max-w-full truncate">{label}</span>
    </>
  );
  return props.to ? (
    <Link className={className} aria-current={active ? 'page' : undefined} {...props}>
      {content}
    </Link>
  ) : (
    <button type="button" className={className} {...props}>
      {content}
    </button>
  );
}

// Нижнє меню для телефону й планшета
function MobileTabBar({ pathname, listingType, user, onNavigate, onAddPostClick, onLoginClick }) {
  if (pathname.startsWith('/admin')) return null;
  const isHome = pathname === '/';

  const go = (page, link) => (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(page, link);
  };

  return (
    <nav
      aria-label="Нижнє меню"
      className="fixed inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom))] z-[950] mx-auto flex max-w-[480px] items-center rounded-[28px] bg-white/95 p-1.5 shadow-[0_16px_40px_-14px_rgba(4,60,50,0.55)] backdrop-blur-xl lg:hidden"
    >
      <Tab
        icon={BriefcaseBusiness}
        label="Вакансії"
        to="/"
        active={isHome && listingType !== 'gigs'}
        onClick={go('home', 'top')}
      />
      <Tab
        icon={Zap}
        label="Фушки"
        to="/"
        active={isHome && listingType === 'gigs'}
        onClick={go('gigs', 'gigs')}
      />
      <button
        type="button"
        onClick={onAddPostClick}
        aria-label="Дати оголошення"
        className="brand-gradient mx-1.5 grid h-14 w-14 shrink-0 place-items-center rounded-[20px] text-white"
      >
        <Plus size={26} strokeWidth={2.2} />
      </button>
      <Tab icon={Heart} label="Збережені" to="/saved" active={pathname === '/saved'} />
      {user ? (
        <Tab
          icon={User}
          label="Профіль"
          to={`/profile/${user.id}`}
          active={pathname.startsWith('/profile')}
        />
      ) : (
        <Tab icon={User} label="Увійти" onClick={onLoginClick} />
      )}
    </nav>
  );
}

export default MobileTabBar;
