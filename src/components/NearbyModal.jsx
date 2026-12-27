import { useEffect, useMemo, useState } from 'react';
import { LoaderCircle, LocateFixed, MapPin, Search, X } from 'lucide-react';
import Modal from './Modal';
import NearbyMap from './NearbyMap';
import { useToast } from './ToastContainer';
import { filterItems } from '../utils/jobFilters';
import { RADII, jobDistance, jobSpots, loadPlaces, placeAt, suggestPlaces } from '../utils/nearby';
import { plural } from '../utils/plural';

const POPULAR = ['Praha', 'Brno', 'Plzeň', 'Ostrava', 'Liberec', 'Pardubice'];
// Стільки вакансій вистачає, щоб не радити більшу відстань
const ENOUGH = 5;

const findMe = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) reject(new Error('unsupported'));
    else {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: false,
        timeout: 12000,
        maximumAge: 600000,
      });
    }
  });

function NearbyBody({ places, items, spots, near, setNear, distances }) {
  const [query, setQuery] = useState(near?.name || '');
  const [locating, setLocating] = useState(false);
  const [problem, setProblem] = useState('');

  const pick = ({ name, lat, lon }) => {
    const spot = { name, lat, lon };
    const away = items.map((job) => jobDistance(job, spot)).filter((distance) => distance !== null);
    const km = RADII.slice(1).find((radius) => away.filter((distance) => distance <= radius).length >= ENOUGH);
    setNear({ ...spot, km: near?.km || km || RADII.at(-1) });
    setQuery(name);
    setProblem('');
  };

  const locate = async () => {
    setLocating(true);
    setProblem('');
    try {
      const { coords } = await findMe();
      const me = { lat: Math.round(coords.latitude * 100) / 100, lon: Math.round(coords.longitude * 100) / 100 };
      const place = placeAt(me);
      if (place) pick({ ...me, name: place.name });
      else setProblem('Здається, ви зараз не в Чехії. Напишіть місто, біля якого шукаєте роботу.');
    } catch (error) {
      setProblem(
        error?.code === 1
          ? 'Браузер не дав доступу до вашого місця. Напишіть місто, це теж швидко.'
          : 'Не вдалося знайти, де ви. Напишіть своє місто.',
      );
    } finally {
      setLocating(false);
    }
  };

  const typing = query.trim() && query !== near?.name;
  const found = useMemo(() => (typing ? suggestPlaces(query) : []), [typing, query]);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.42fr)_minmax(0,1fr)] lg:gap-7">
      <div className="near-panel relative self-start overflow-hidden rounded-[26px] p-4 text-white sm:p-6">
        <NearbyMap places={places} spots={spots} near={near} onPick={pick} />
        <p className="mt-3 flex items-center gap-2 text-[15px] leading-snug text-[#D5F5EA]">
          <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full bg-[#FFD75E]" />
          {near ? 'Міста, де є вакансії' : 'Міста, де є вакансії. Натисніть своє на мапі'}
        </p>
      </div>

      <div className="grid content-start gap-5">
        <div className="grid gap-3">
          <button
            type="button"
            onClick={locate}
            disabled={!places || locating}
            className="brand-gradient inline-flex min-h-[56px] items-center justify-center gap-2.5 rounded-[20px] px-5 text-[17px] font-semibold text-white transition disabled:opacity-70"
          >
            {locating ? <LoaderCircle size={21} className="animate-spin" /> : <LocateFixed size={21} />}
            {locating ? 'Шукаємо вас' : 'Визначити моє місце'}
          </button>
          <p role="status" className="text-[15px] leading-snug text-[#9A3412] empty:hidden">
            {problem}
          </p>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (found[0]) pick(found[0]);
            }}
            className="relative"
          >
            <Search size={20} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-700" />
            <input
              type="text"
              aria-label="Ваше місто"
              placeholder="Або напишіть місто"
              autoComplete="off"
              enterKeyHint="done"
              value={query}
              onFocus={(event) => event.target.select()}
              onChange={(event) => setQuery(event.target.value)}
              className="h-14 w-full rounded-[20px] border-2 border-transparent bg-[#F0F9F5] pl-12 pr-12 text-[17px] outline-none transition placeholder:text-[#5B776D] focus:border-emerald-600 focus:bg-white"
            />
            {query && (
              <button
                type="button"
                aria-label="Стерти місто"
                onClick={() => {
                  setQuery('');
                  setNear(null);
                }}
                className="close-btn absolute right-1.5 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full text-[#48655C]"
              >
                <X size={19} />
              </button>
            )}
          </form>

          {typing ? (
            <ul className="grid gap-1" aria-label="Підказки">
              {found.map((place) => (
                <li key={`${place.name}:${place.rank}`}>
                  <button type="button" onClick={() => pick(place)} className="near-place">
                    <MapPin size={19} className="shrink-0 text-emerald-700" />
                    <span className="min-w-0 flex-1 truncate font-semibold">{place.name}</span>
                    {place.hint && <span className="shrink-0 text-sm text-[#48655C]">{place.hint}</span>}
                  </button>
                </li>
              ))}
              {places && query.trim().length > 1 && !found.length && (
                <li className="px-1 text-[15px] text-[#48655C]">Такого міста не знайшли. Перевірте назву.</li>
              )}
            </ul>
          ) : (
            !near && (
              <div className="flex flex-wrap gap-2">
                {(places || [])
                  .slice(0, 12)
                  .filter(({ name }) => POPULAR.includes(name))
                  .map((place) => (
                    <button key={place.name} type="button" onClick={() => pick(place)} className="choice choice--small">
                      {place.name}
                    </button>
                  ))}
              </div>
            )
          )}
        </div>

        {near && !typing && (
          <section aria-labelledby="near-radius">
            <h3 id="near-radius" className="mb-3 text-[17px] font-bold">
              Як далеко готові їхати
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {RADII.map((km) => {
                const count = distances.filter((distance) => distance <= km).length;
                return (
                  <button
                    key={km}
                    type="button"
                    aria-pressed={near.km === km}
                    onClick={() => setNear({ ...near, km })}
                    className={`choice choice--even ${count || near.km === km ? '' : 'opacity-55'}`}
                  >
                    <span>До {km} км</span>
                    <span className="choice__hint tabular-nums">
                      {count} {plural(count, 'вакансія', 'вакансії', 'вакансій')}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-sm leading-snug text-[#48655C]">
              Рахуємо по прямій, дорогою буде трохи далі. Ваше місце лишається у вашому браузері.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}

// Вікно «Поруч зі мною»: місто або геолокація, відстань і мапа з крапок
function NearbyModal({ open, onClose, jobs, filters, onApply }) {
  const { showToast } = useToast();
  const [places, setPlaces] = useState(null);
  const [near, setNear] = useState(filters.near);

  useEffect(() => {
    if (!open) return;
    setNear(filters.near);
    loadPlaces()
      .then(setPlaces)
      .catch(() => {
        showToast('Не вдалося завантажити мапу. Перевірте інтернет і спробуйте ще раз', 'error', 4000);
        onClose();
      });
    // Потрібно лише в мить відкриття
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const items = useMemo(
    () => (open ? filterItems('vacancy', jobs, { ...filters, near: null }) : []),
    [open, jobs, filters],
  );
  const spots = useMemo(() => (places ? jobSpots(items) : []), [places, items]);
  const distances = useMemo(
    () => (near && places ? items.map((job) => jobDistance(job, near)).filter((distance) => distance !== null) : []),
    // Відстань рахуємо від міста, радіус на неї не впливає
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, places, near?.lat, near?.lon],
  );
  const total = near ? distances.filter((distance) => distance <= near.km).length : 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={MapPin}
      title="Робота поруч"
      width="sm:max-w-[560px] lg:max-w-[1000px]"
      footer={
        <div className="flex gap-2.5">
          {filters.near && (
            <button
              type="button"
              onClick={() => onApply(null)}
              className="press min-h-[56px] shrink-0 rounded-[20px] bg-[#EAF7F1] px-4 text-base font-semibold text-emerald-800 transition hover:bg-[#D5F6E9] sm:px-5"
            >
              Уся Чехія
            </button>
          )}
          <button
            type="button"
            disabled={!total}
            onClick={() => onApply(near)}
            className="brand-gradient min-h-[56px] min-w-0 flex-1 rounded-[20px] px-2 text-base leading-tight font-semibold text-white transition disabled:opacity-55 sm:text-[17px]"
          >
            <span aria-live="polite">
              {!near
                ? 'Виберіть місто'
                : total
                  ? `Показати ${total} ${plural(total, 'вакансію', 'вакансії', 'вакансій')}`
                  : 'Тут поки немає, збільште відстань'}
            </span>
          </button>
        </div>
      }
    >
      <NearbyBody places={places} items={items} spots={spots} near={near} setNear={setNear} distances={distances} />
    </Modal>
  );
}

export default NearbyModal;
