// vite-plugin-sitemap.js
import { createClient } from '@supabase/supabase-js';
import { writeFileSync } from 'fs';
import { resolve } from 'path';

const BASE_URL = 'https://robota-cz.cz';

// ========== ДАНІ ДЛЯ SEO СТОРІНОК (дублюємо тут, щоб не залежати від src) ==========
const PROFESSIONS = {
  sklad: 'Склад',
  zavod: 'Завод',
  budivnytstvo: 'Будівництво',
  logistika: 'Логістика',
  virobnictvo: 'Виробництво',
  prybylnyky: 'Прибиральники',
  kuhnia: 'Кухня',
  vodiy: 'Водії',
  office: 'Офіс',
};

const CITIES = {
  praha: 'Прага',
  brno: 'Брно',
  plzen: 'Плзень',
  ostrava: 'Острава',
  liberec: 'Ліберець',
  hradec: 'Градець-Кралове',
  olomouc: 'Оломоуц',
  ceske: 'Чеське Будейовіце',
  mlada: 'Млада Болеслав',
  pardubice: 'Пардубиці',
  usti: 'Усті-над-Лабем',
};

const FILTERS = {
  ubytovani: 'з житлом',
  'bez-znalosti-ceskogo': 'без чеської',
  'bazova-ceska': 'базова чеська',
  'dlya-par': 'для пар',
  'dlya-cholovikiv': 'для чоловіків',
  'dlya-zhinok': 'для жінок',
  'oficiyne-pracevlashtuvannya': 'офіційне працевлаштування',
  'bez-dosvidu': 'без досвіду',
  'ye-avansy': 'є аванси',
  medstrahovka: 'медстраховка',
  'vip-vakansiyi': 'VIP вакансії',
};

function generateSlug(title, city, id) {
  if (!title) return id;

  const translitMap = {
    а: 'a',
    б: 'b',
    в: 'v',
    г: 'h',
    ґ: 'g',
    д: 'd',
    е: 'e',
    є: 'ie',
    ж: 'zh',
    з: 'z',
    и: 'y',
    і: 'i',
    ї: 'i',
    й: 'i',
    к: 'k',
    л: 'l',
    м: 'm',
    н: 'n',
    о: 'o',
    п: 'p',
    р: 'r',
    с: 's',
    т: 't',
    у: 'u',
    ф: 'f',
    х: 'kh',
    ц: 'ts',
    ч: 'ch',
    ш: 'sh',
    щ: 'shch',
    ь: '',
    ю: 'iu',
    я: 'ia',
    ' ': '-',
    ',': '',
    '?': '',
    '!': '',
    ';': '',
    ':': '',
    '\\': '',
    '/': '',
    '&': 'and',
    '"': '',
    "'": '',
    '`': '',
    '(': '',
    ')': '',
    '[': '',
    ']': '',
    '{': '',
    '}': '',
  };

  let slug = title.toLowerCase();
  for (let [uk, lat] of Object.entries(translitMap)) {
    slug = slug.split(uk).join(lat);
  }

  slug = slug.replace(/[^a-z0-9-]/g, '-');
  slug = slug.replace(/-+/g, '-');
  slug = slug.replace(/^-|-$/g, '');

  if (city) {
    let citySlug = city.toLowerCase();
    for (let [uk, lat] of Object.entries(translitMap)) {
      citySlug = citySlug.split(uk).join(lat);
    }
    citySlug = citySlug.replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
    slug = `${slug}-${citySlug}`;
  }

  if (slug.length > 60) slug = slug.slice(0, 60);
  const shortId = id?.slice(0, 8) || id;
  return `${slug}-${shortId}`;
}

// Генерація всіх SEO-комбінацій
function generateSEOCombinations() {
  const combinations = [];

  // 1. Фільтри
  for (const slug of Object.keys(FILTERS)) {
    combinations.push({
      loc: `/jobs/${slug}`,
      priority: 0.85,
      changefreq: 'daily',
    });
  }

  // 2. Професії
  for (const slug of Object.keys(PROFESSIONS)) {
    combinations.push({
      loc: `/jobs/${slug}`,
      priority: 0.85,
      changefreq: 'daily',
    });
  }

  // 3. Професія + Місто
  for (const profSlug of Object.keys(PROFESSIONS)) {
    for (const citySlug of Object.keys(CITIES)) {
      combinations.push({
        loc: `/jobs/${profSlug}/${citySlug}`,
        priority: 0.8,
        changefreq: 'daily',
      });
    }
  }

  // 4. Професія + Місто + Фільтр
  for (const profSlug of Object.keys(PROFESSIONS)) {
    for (const citySlug of Object.keys(CITIES)) {
      for (const filterSlug of Object.keys(FILTERS)) {
        combinations.push({
          loc: `/jobs/${profSlug}/${citySlug}/${filterSlug}`,
          priority: 0.7,
          changefreq: 'daily',
        });
      }
    }
  }

  console.log(`📊 Generated ${combinations.length} SEO combinations`);
  return combinations;
}

export default function sitemapPlugin() {
  return {
    name: 'vite-plugin-sitemap',
    async buildStart() {
      console.log('🔄 Generating sitemap...');

      const supabase = createClient(
        'https://grvsddlatmilvljurfsa.supabase.co',
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdydnNkZGxhdG1pbHZsanVyZnNhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU0NjY1NjksImV4cCI6MjA5MTA0MjU2OX0.AK3dwbtGM7Mn1DZqeF6Cr6397DbV6hwhC-AGjOWyTOc',
      );

      // Отримуємо всі вакансії (БЕЗ is_active, бо такої колонки немає)
      const { data: jobs, error } = await supabase
        .from('jobs')
        .select('id, title, city, updated_at, created_at');

      if (error) {
        console.error('❌ Error fetching jobs:', error);
        return;
      }

      console.log(`📝 Found ${jobs?.length || 0} jobs`);

      // Міста для старих маршрутів
      const cities = [
        'praha',
        'brno',
        'plzen',
        'ostrava',
        'liberec',
        'hradec',
        'olomouc',
        'ceske',
        'mlada',
      ];

      // Категорії
      const categories = [
        'sklady',
        'zavody',
        'budivnytstvo',
        'dlya_par',
        'z_zhytlom',
      ];

      // Статичні сторінки
      const staticPages = [
        { loc: '/', priority: 1.0, changefreq: 'daily' },
        { loc: '/faq', priority: 0.5, changefreq: 'weekly' },
        { loc: '/support', priority: 0.5, changefreq: 'weekly' },
        { loc: '/terms', priority: 0.3, changefreq: 'monthly' },
        { loc: '/privacy', priority: 0.3, changefreq: 'monthly' },
        { loc: '/cookies', priority: 0.3, changefreq: 'monthly' },
        { loc: '/rules', priority: 0.3, changefreq: 'monthly' },
        { loc: '/insights', priority: 0.6, changefreq: 'weekly' },
      ];

      let urls = [];

      // Додаємо статичні сторінки
      for (const page of staticPages) {
        urls.push(page);
      }

      // Додаємо міста (старі маршрути)
      for (const city of cities) {
        urls.push({ loc: `/city/${city}`, priority: 0.8, changefreq: 'daily' });
      }

      // Додаємо категорії (старі маршрути)
      for (const cat of categories) {
        urls.push({
          loc: `/category/${cat}`,
          priority: 0.8,
          changefreq: 'daily',
        });
      }

      // Додаємо SEO комбінації (НОВІ СТОРІНКИ!)
      const seoCombinations = generateSEOCombinations();
      for (const comb of seoCombinations) {
        urls.push({
          loc: comb.loc,
          priority: comb.priority,
          changefreq: comb.changefreq,
          lastmod: new Date().toISOString(),
        });
      }

      // Додаємо вакансії
      for (const job of jobs || []) {
        const slug = generateSlug(job.title, job.city, job.id);
        urls.push({
          loc: `/job/${job.id}/${slug}`,
          priority: 0.9,
          changefreq: 'daily',
          lastmod: job.updated_at || job.created_at || new Date().toISOString(),
        });
      }

      // Генеруємо XML
      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${urls
  .map(
    (url) => `  <url>
    <loc>${BASE_URL}${url.loc}</loc>${url.lastmod ? `\n    <lastmod>${new Date(url.lastmod).toISOString()}</lastmod>` : ''}
    <changefreq>${url.changefreq}</changefreq>
    <priority>${url.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>`;

      // Зберігаємо в public папку
      const outputPath = resolve(process.cwd(), 'public', 'sitemap.xml');
      writeFileSync(outputPath, xml);
      console.log(`✅ Sitemap saved to ${outputPath}`);
      console.log(`📊 Total URLs: ${urls.length}`);
    },
  };
}
