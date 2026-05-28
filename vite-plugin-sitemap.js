// vite-plugin-sitemap.js
import { createClient } from '@supabase/supabase-js';
import { writeFileSync } from 'fs';
import { resolve } from 'path';

import { generateSEOCombinations } from './src/components/utils/seoFilters';

const BASE_URL = 'https://robota-cz.cz';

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
    '"': '"',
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

export default function sitemapPlugin() {
  return {
    name: 'vite-plugin-sitemap',
    async buildStart() {
      console.log('🔄 Generating sitemap...');

      const supabase = createClient(
        'https://grvsddlatmilvljurfsa.supabase.co',
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdydnNkZGxhdG1pbHZsanVyZnNhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU0NjY1NjksImV4cCI6MjA5MTA0MjU2OX0.AK3dwbtGM7Mn1DZqeF6Cr6397DbV6hwhC-AGjOWyTOc',
      );

      // Отримуємо всі активні вакансії
      const { data: jobs, error } = await supabase
        .from('jobs')
        .select('id, title, city, updated_at, created_at')
        .eq('is_active', true);

      if (error) {
        console.error('❌ Error fetching jobs:', error);
        return;
      }

      console.log(`📝 Found ${jobs?.length || 0} jobs`);

      // Міста
      const cities = ['praha', 'brno', 'plzen', 'ostrava', 'liberec'];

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

      const seoCombinations = generateSEOCombinations();

      for (const comb of seoCombinations) {
        urls.push({
          loc: `/${comb.slug}`,
          priority: 0.8,
          changefreq: 'daily',
          lastmod: new Date().toISOString(),
        });
      }

      console.log(`📊 SEO combinations added: ${seoCombinations.length}`);

      let urls = [];

      // Додаємо статичні сторінки
      for (const page of staticPages) {
        urls.push(page);
      }

      // Додаємо міста
      for (const city of cities) {
        urls.push({ loc: `/city/${city}`, priority: 0.8, changefreq: 'daily' });
      }

      // Додаємо категорії
      for (const cat of categories) {
        urls.push({
          loc: `/category/${cat}`,
          priority: 0.8,
          changefreq: 'daily',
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
