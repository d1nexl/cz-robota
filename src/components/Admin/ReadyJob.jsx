import { useEffect, useRef, useState } from 'react';
import { Copy, ExternalLink, Trash2 } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import Icon3D from '../Icon3D';
import AdText from '../post/AdText';
import { blank, jobGaps } from '../post/model';
import { mainButton, softButton } from '../profile/ProfileText';
import { supabase } from '../../lib/supabase';
import { shortDate } from '../../utils/dateUtils';
import { OFFER_PATH, offerLink } from '../../utils/jobOffer';
import { Chip, LongList, TabState, iconButton, mustChange, useAdmin, useTabData, white } from './shared';

const messageOf = ({ code, form }) =>
  `Ваша вакансія${form.title ? ` «${form.title}»` : ''} вже готова. Відкрийте, перевірте й натисніть «Опублікувати», це безкоштовно:
${offerLink(code)}

Далі сайт попросить увійти, і вакансія буде у вашому акаунті. Там ви побачите, хто відгукнувся, і зможете все змінити.`;

const whatsapp = (text) => `https://wa.me/?text=${encodeURIComponent(text)}`;

async function fetchOffers() {
  const { data, error } = await supabase
    .from('job_offers')
    .select('code, form, created_at, opened_at, published_at, job_id')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

function State({ offer }) {
  if (offer.published_at) return <Chip icon="ok">На сайті</Chip>;
  if (offer.opened_at) return <Chip icon="eye">Відкрили</Chip>;
  return <Chip icon="clock" tone="bg-[#F1F4F3] text-[#48655C]">Ще не відкрили</Chip>;
}

function Offer({ offer, fresh, onCopy, onRemove }) {
  const { form } = offer;
  const title = form.title || 'Вакансія без назви';
  const gaps = offer.published_at ? [] : jobGaps({ ...blank('job'), ...form });
  return (
    <li className={`${white} grid min-w-0 content-start gap-4 p-5 sm:p-6`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 leading-snug">
          <h3 className="text-[19px] font-bold [overflow-wrap:anywhere]">{title}</h3>
          <p className="mt-0.5 text-[15px] text-[#48655C] [overflow-wrap:anywhere]">
            {[form.city, shortDate(offer.created_at).toLowerCase()].filter(Boolean).join(', ')}
          </p>
        </div>
        <button type="button" onClick={onRemove} aria-label={`Видалити посилання: ${title}`} className={`${iconButton} -mt-1`}>
          <Trash2 size={19} />
        </button>
      </div>
      <State offer={offer} />
      {gaps.length > 0 && (
        <p className="text-[15px] leading-snug text-[#48655C]">
          У тексті не було, людина допише сама: <span className="font-semibold text-ink">{gaps.join(', ').toLowerCase()}</span>
        </p>
      )}
      {fresh && (
        <p className="select-text whitespace-pre-line rounded-[20px] bg-[#F2FAF7] px-4 py-3.5 text-[17px] leading-relaxed text-[#1E4A3E] [overflow-wrap:anywhere]">
          {messageOf(offer)}
        </p>
      )}
      <div className="flex flex-wrap gap-2.5">
        {!offer.published_at && (
          <>
            <button type="button" onClick={onCopy} className={`${fresh ? mainButton : softButton} max-sm:w-full`}>
              <Copy size={18} />
              Скопіювати повідомлення
            </button>
            <a
              href={whatsapp(messageOf(offer))}
              target="_blank"
              rel="noopener noreferrer"
              className={`${softButton} max-sm:w-full`}
            >
              <FaWhatsapp size={20} aria-hidden="true" />
              WhatsApp
            </a>
          </>
        )}
        {(!offer.published_at || offer.job_id) && (
          <a
            href={offer.published_at ? `/job/${offer.job_id}` : `${OFFER_PATH}/${offer.code}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`${softButton} max-sm:w-full`}
          >
            <ExternalLink size={18} />
            Відкрити
          </a>
        )}
      </div>
    </li>
  );
}

// Роботодавець прислав текст у чат: робимо з нього вакансію, яку йому лишається опублікувати
function ReadyJob() {
  const { ask, say, fail } = useAdmin();
  const { data: offers, setData, failed, load } = useTabData('offers', fetchOffers);
  const [fresh, setFresh] = useState(null);
  const [round, setRound] = useState(0);
  const listRef = useRef(null);

  // На телефоні нова вакансія з'являється нижче екрана
  useEffect(() => {
    if (fresh) listRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [fresh]);

  const create = async (form) => {
    const { data, error } = await supabase
      .from('job_offers')
      .insert({ form })
      .select('code, form, created_at, opened_at, published_at, job_id')
      .single();
    if (error) {
      console.error('Create offer error:', error);
      throw new Error('Не вдалося створити посилання. Спробуйте ще раз');
    }
    setData((old) => [data, ...(old || [])]);
    setFresh(data.code);
    setRound((n) => n + 1);
    say('Вакансія готова. Надішліть повідомлення', 'success', 3000);
  };

  const copy = async (offer) => {
    try {
      await navigator.clipboard.writeText(messageOf(offer));
      say('Повідомлення скопійовано', 'success', 2500);
    } catch (error) {
      fail(error, 'Не вдалося скопіювати. Відкрийте WhatsApp, текст уже буде там');
    }
  };

  const remove = (offer) =>
    ask({
      title: 'Видалити посилання?',
      text: offer.published_at
        ? 'Воно зникне з цього списку. Сама вакансія лишиться на сайті.'
        : 'Людина вже не зможе відкрити цю вакансію.',
      action: async () => {
        try {
          mustChange(await supabase.from('job_offers').delete().eq('code', offer.code).select('code'));
          setData((old) => old.filter(({ code }) => code !== offer.code));
          say('Посилання видалено', 'success', 2500);
        } catch (error) {
          fail(error, 'Не вдалося видалити. Спробуйте ще раз');
        }
      },
    });

  return (
    <>
      <section className="grid gap-5 rounded-[28px] bg-[#DDF7EC] p-5 sm:p-7">
        <div className="flex items-center gap-4">
          <Icon3D name="work" className="h-14 w-14 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-[21px] font-bold leading-tight tracking-[-0.02em] sm:text-2xl">Вам прислали вакансію в чат?</h2>
            <p className="mt-1 text-[17px] leading-snug text-[#1E4A3E]">
              Вставте її сюди. Ви отримаєте посилання, а людина опублікує вакансію у своєму акаунті.
            </p>
          </div>
        </div>
        <AdText key={round} onFill={create} rows={6} hint="по одній вакансії, разом із телефоном" action="Підготувати вакансію" />
      </section>
      <div ref={listRef} className="min-w-0 scroll-mt-28 lg:col-start-1 lg:row-start-2 [&>:first-child]:mt-0">
        <TabState data={offers} failed={failed} onRetry={load}>
          {offers?.length > 0 && (
            <LongList
              items={offers}
              render={(offer) => (
                <Offer
                  key={offer.code}
                  offer={offer}
                  fresh={offer.code === fresh}
                  onCopy={() => copy(offer)}
                  onRemove={() => remove(offer)}
                />
              )}
            />
          )}
        </TabState>
      </div>
    </>
  );
}

export default ReadyJob;
