import { sound } from './spelling.js';

// «Поруч зі мною»: де стоїть вакансія і скільки до неї по прямій.
// Координати міст важать більше за решту коду, тому їх завантажуємо лише тоді, коли людина відкрила мапу

export const RADII = [10, 25, 50, 100];

const KM_PER_DEGREE = 111.2;
const LONGEST_NAME = 5;
// Після цих слів ідуть місто, від якого рахують, або околиця, а не місце роботи
const BESIDE = new Set(['u', 'bila', 'vid', 'ot', 'od', 'kolo', 'poruc', 'nedaleko', 'blizko', 'okolici', 'okoli']);
const PRAGUE_PARTS =
  /^(radotin|zlicin|florenc|roztili|opatov|haie|holesovice|smihov|vinohradi|zizkov|letnani|cakovice|hostivar|stodulki|horni pocernice|dolni pocernice|uhrineves)$/;
// «Різні локації по Чехії»: це вся країна, а не село Čechy
const COUNTRY = /^(ceh|cesko$|cr$)/;
// Далі від свого орієнтира село бути не може, отже це інше село з такою ж назвою
const MARK_REACH = 40;

let places = null;
let index = null;
let loading = null;
const known = new Map();

export function distanceKm(a, b) {
  const y = (a.lat - b.lat) * KM_PER_DEGREE;
  const x = (a.lon - b.lon) * KM_PER_DEGREE * Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180));
  return Math.hypot(x, y);
}

const closest = (list, point) =>
  list.reduce((best, place) => (distanceKm(place, point) < distanceKm(best, point) ? place : best));

const add = (key, place) => {
  if (!index.has(key)) index.set(key, []);
  index.get(key).push(place);
};

export function loadPlaces() {
  loading ||= import('../data/places.js')
    .then(({ default: text }) => {
      index = new Map();
      const list = text.split('|').map((row, rank) => {
        const [name, lat, lon] = row.split(',');
        return { name, key: sound(name), lat: 48 + lat / 100, lon: 12 + lon / 100, rank };
      });
      list.forEach((place) => add(place.key.replace(/-/g, ' '), place));
      // «Frenštát» замість «Frenštát pod Radhoštěm», якщо такого окремого міста немає
      const short = new Map();
      list.forEach((place) => {
        const [first, ...rest] = place.key.split(/ (?:nad|pod|u|na|v|ve) /);
        if (rest.length && first.length > 3 && !index.has(first) && !short.has(first)) short.set(first, place);
      });
      short.forEach((place, key) => add(key, place));
      places = list;
      return list;
    })
    .catch((error) => {
      loading = null;
      throw error;
    });
  return loading;
}

const oneTypo = (a, b) => {
  if (Math.abs(a.length - b.length) > 1) return false;
  let at = 0;
  while (at < a.length && a[at] === b[at]) at += 1;
  const left = a.slice(at);
  const right = b.slice(at);
  return left.slice(1) === right.slice(1) || left.slice(1) === right || left === right.slice(1);
};

function find(name) {
  if (PRAGUE_PARTS.test(name)) return index.get('praha');
  if (index.has(name)) return index.get(name);
  if (name.length < 7) return null;
  for (const [key, list] of index) if (key.length > 6 && key[0] === name[0] && oneTypo(key, name)) return list;
  return null;
}

// «Bor u Tachova», «Mohelnice (Olomouc)», «Praha, Brno»: спершу місця роботи, окремо орієнтири поруч
function readPlaces(text) {
  const [main, ...aside] = String(text || '').split(/\(|\d+\s*(?:км|km)/i);
  const wordsOf = (part) => sound(part).split(/[^a-z]+/).filter((word) => word && !COUNTRY.test(word));
  const read = (words) => {
    const found = [];
    let beside = false;
    const marks = [];
    for (let at = 0; at < words.length; at += 1) {
      if (BESIDE.has(words[at])) {
        beside = true;
        continue;
      }
      for (let size = Math.min(LONGEST_NAME, words.length - at); size > 0; size -= 1) {
        const list = find(words.slice(at, at + size).join(' '));
        if (!list) continue;
        (beside ? marks : found).push(list);
        at += size - 1;
        break;
      }
    }
    return [found, marks];
  };

  const parts = main.split(/[,/;+]/).map((part) => read(wordsOf(part)));
  const asides = read(wordsOf(aside.join(' ')));
  const work = parts.flatMap(([found]) => found);
  const marks = [...parts.flatMap(([, near]) => near), ...asides.flat()];
  const mark = marks[0]?.[0];
  const beside = parts.some(([, near]) => near.length);
  if (!work.length) return mark ? [mark] : [];
  // Однойменних сіл багато: беремо те, що біля орієнтира, а без нього найбільше
  const spots = work.map((list) => {
    const place = mark ? closest(list, mark) : list[0];
    return beside && distanceKm(place, mark) > MARK_REACH ? mark : place;
  });
  return [...new Set(spots)];
}

export function jobPlaces(job) {
  if (!places) return [];
  const text = job?.city || job?.normalized_city || '';
  if (!known.has(text)) known.set(text, readPlaces(text));
  return known.get(text);
}

// Відстань до найближчого з міст вакансії, null якщо місце невідоме
export function jobDistance(job, near) {
  const spots = jobPlaces(job);
  return spots.length ? Math.min(...spots.map((spot) => distanceKm(spot, near))) : null;
}

export const isNearby = (job, near) => {
  const distance = jobDistance(job, near);
  return distance !== null && distance <= near.km;
};

export const distanceLabel = (distance) => (distance < 3 ? 'поруч' : `${Math.round(distance)} км`);

// Підказки для поля «Ваше місто»: працює і «Кладно», і «Kladno»
export function suggestPlaces(text, limit = 5) {
  const key = sound(text.trim()).replace(/[^a-z]+/g, ' ');
  if (!places || key.length < 2) return [];
  const starts = places.filter((place) => place.key.startsWith(key));
  const exact = starts.filter((place) => place.key === key && place.rank < 2000);
  return [...new Set([...exact, ...starts])].slice(0, limit).map((place) => ({
    ...place,
    // Малі й однойменні міста пояснюємо більшим сусідом
    hint: place.rank > 250 ? `біля ${closest(places.slice(0, 60), place).name}` : '',
  }));
}

// Назва місця за координатами. Велике місто тягнеться далеко від свого центру
export function placeAt(point) {
  const inside = places.slice(0, 6).find((city, at) => distanceKm(city, point) < (at ? 6 : 12));
  const place = inside || closest(places, point);
  return distanceKm(place, point) > 25 ? null : place;
}

// ----- Мапа з крапок -----
export const MAP = { width: 1000, height: 582 };
const EDGE = { west: 12.0, north: 51.12 };
const SCALE = 2.0;
const DOT_STEP = 22;

export const toMap = ({ lat, lon }) => ({
  x: (lon - EDGE.west) * KM_PER_DEGREE * 0.6455 * SCALE,
  y: (EDGE.north - lat) * KM_PER_DEGREE * SCALE,
});
export const fromMap = ({ x, y }) => ({
  lat: EDGE.north - y / (KM_PER_DEGREE * SCALE),
  lon: EDGE.west + x / (KM_PER_DEGREE * 0.6455 * SCALE),
});
export const kmOnMap = (km) => km * SCALE;

let dots = null;
// Крапка стоїть там, де поруч є хоч одне село, тому мапа сама повторює обриси країни
export function mapDots() {
  if (dots || !places) return dots || [];
  const found = new Map();
  const rowStep = DOT_STEP * 0.866;
  places.forEach((place) => {
    const { x, y } = toMap(place);
    const row = Math.round(y / rowStep);
    for (let r = row - 1; r <= row + 1; r += 1) {
      const shift = r % 2 ? DOT_STEP / 2 : 0;
      const col = Math.round((x - shift) / DOT_STEP);
      const dot = { x: col * DOT_STEP + shift, y: r * rowStep };
      if (Math.hypot(dot.x - x, dot.y - y) < DOT_STEP * 0.62) found.set(`${r}:${col}`, dot);
    }
  });
  dots = [...found.values()];
  return dots;
}

// Міста, де є вакансії, з кількістю
export function jobSpots(jobs) {
  const spots = new Map();
  jobs.forEach((job) =>
    new Set(jobPlaces(job)).forEach((place) => {
      const spot = spots.get(place) || { ...place, ...toMap(place), count: 0 };
      spot.count += 1;
      spots.set(place, spot);
    }),
  );
  return [...spots.values()].sort((a, b) => b.count - a.count);
}
