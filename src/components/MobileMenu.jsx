import { BarChart3, CircleHelp, Headset, LogIn, Menu, ScrollText } from 'lucide-react';
import { Link } from 'react-router-dom';
import Icon3D from './Icon3D';
import Modal from './Modal';
import { AccountPanel } from './AccountMenu';
import { SnowRow } from './SnowSwitch';

// Меню на телефоні й планшеті: акаунт і сторінки сайту
function MobileMenu({ open, onClose, account, onLogin, onRegister, onNavigate }) {
  const close = (run) => () => {
    onClose();
    run();
  };
  const go = Object.fromEntries(
    Object.entries(account.go).map(([key, run]) => [key, close(run)]),
  );
  const links = [
    { page: 'insights', label: 'Аналітика', icon: BarChart3 },
    { page: 'faq', label: 'Питання', icon: CircleHelp },
    { page: 'rules', label: 'Правила', icon: ScrollText },
    ...(account.user ? [] : [{ page: 'support', label: 'Підтримка', icon: Headset }]),
  ];

  return (
    <Modal open={open} onClose={onClose} icon={Menu} title="Меню">
      <div className="grid gap-4">
        {account.user ? (
          <AccountPanel {...account} go={go} />
        ) : (
          <div className="account-head grid gap-3 rounded-[24px] p-4">
            <div className="flex items-center gap-3.5">
              <Icon3D name="heart" className="h-14 w-14 shrink-0" />
              <p className="text-base leading-snug">
                Увійдіть, щоб відгукуватись і давати оголошення
              </p>
            </div>
            <button
              type="button"
              onClick={close(onLogin)}
              className="brand-gradient flex min-h-[54px] items-center justify-center gap-2.5 rounded-[20px] px-5 text-[17px] font-semibold text-white"
            >
              <LogIn size={19} />
              Увійти
            </button>
            <button
              type="button"
              onClick={close(onRegister)}
              className="press min-h-[54px] rounded-[20px] bg-white px-5 text-[17px] font-semibold transition hover:bg-[#F2FAF7]"
            >
              Створити акаунт
            </button>
          </div>
        )}
        <nav
          aria-label="Сторінки сайту"
          className={`grid gap-2 ${links.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}
        >
          {links.map(({ page, label, icon: Icon }) => (
            <Link
              key={page}
              to={`/${page}`}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                close(() => onNavigate(page, page))();
              }}
              className="press flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-[20px] bg-[#F2FAF7] text-[15px] font-semibold transition hover:bg-[#DDF7EC]"
            >
              <Icon size={21} strokeWidth={1.9} className="text-emerald-700" />
              {label}
            </Link>
          ))}
        </nav>
        <SnowRow />
      </div>
    </Modal>
  );
}

export default MobileMenu;
