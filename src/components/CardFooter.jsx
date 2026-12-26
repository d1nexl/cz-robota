import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import CardContacts from './CardContacts';
import CardMeta from './CardMeta';
import { useAuth } from './contexts/AuthContext';
import { useToast } from './ToastContainer';

// Низ картки фушки й резюме: дата, перегляди, контакти, перехід
function CardFooter({ date, views, contacts, to, linkState, title, whose }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [showContacts, setShowContacts] = useState(false);

  const toggleContacts = (e) => {
    e.stopPropagation();
    if (!user) {
      showToast(`🔒 Увійдіть в акаунт, щоб побачити контакти ${whose}`, 'warning', 4000);
      return;
    }
    setShowContacts((shown) => !shown);
  };

  return (
    <>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 text-[15px]">
        <CardMeta date={date} views={views} />
        <span className="ml-auto flex shrink-0 items-center gap-3 font-semibold text-emerald-700">
          <button
            type="button"
            data-card-action="true"
            onClick={toggleContacts}
            aria-expanded={showContacts}
            className="link-line min-h-11 font-semibold hover:text-emerald-900"
          >
            {showContacts ? 'Сховати' : 'Контакти'}
          </button>
          <Link
            to={to}
            state={linkState}
            tabIndex={-1}
            aria-label={`Детальніше: ${title}`}
            className="arrow-btn grid h-11 w-11 place-items-center rounded-full bg-[#DDF7EC] text-emerald-800"
          >
            <ChevronRight size={20} strokeWidth={2.2} />
          </Link>
        </span>
      </div>

      {showContacts && user && (
        <div data-card-action="true" className="grid gap-2 border-t border-emerald-900/10 pt-3.5">
          <CardContacts contacts={contacts} />
        </div>
      )}
    </>
  );
}

export default CardFooter;
