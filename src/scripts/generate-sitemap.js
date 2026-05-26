// scripts/generate-sitemap.js
import { createClient } from '@supabase/supabase-js';
import { writeFileSync } from 'fs';
import { generateSlug } from '../src/utils/slugify.js';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY,
);

const BASE_URL = 'https://robota-cz.cz';

async function generateSitemap() {
  // Отримуємо всі активні вакансії
  const { data: jobs } = await supabase
    .from('jobs')
    .select('id, title, city, updated_at, created_at')
    .eq('is_active', true);

  // Генеруємо URL для кожної вакансії
  const jobUrls = jobs.map((job) => {
    const slug = generateSlug(job.title, job.city, job.id);
    const lastmod = job.updated_at || job.created_at;
    return `  <url>
    <loc>${BASE_URL}/job/${job.id}/${slug}</loc>
    <lastmod>${new Date(lastmod).toISOString()}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>`;
  });

  // Міські сторінки
  const cityUrls = ['praha', 'brno', 'plzen', 'ostrava', 'liberec'].map(
    (city) => `  <url>
    <loc>${BASE_URL}/city/${city}</loc>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>`,
  );

  // Категорії
  const categoryUrls = [
    'sklady',
    'zavody',
    'budivnytstvo',
    'dlya_par',
    'z_zhytlom',
  ].map(
    (cat) => `  <url>
    <loc>${BASE_URL}/category/${cat}</loc>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>`,
  );

  // Статичні сторінки
  const staticUrls = [
    { loc: '/', priority: 1.0 },
    { loc: '/faq', priority: 0.5 },
    { loc: '/support', priority: 0.5 },
  ].map(
    (page) => `  <url>
    <loc>${BASE_URL}${page.loc}</loc>
    <changefreq>daily</changefreq>
    <priority>${page.priority}</priority>
  </url>`,
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticUrls.join('\n')}
${cityUrls.join('\n')}
${categoryUrls.join('\n')}
${jobUrls.join('\n')}
</urlset>`;

  writeFileSync('./public/sitemap.xml', xml);
  console.log('✅ Sitemap generated successfully!');
}

generateSitemap();
