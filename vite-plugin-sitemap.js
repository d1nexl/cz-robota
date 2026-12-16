// vite-plugin-sitemap.js
// Генерує public/sitemap.xml під час збірки.
// Принципи:
//  - лише канонічні адреси на https://robota-cz.cz (без www, без slug);
//  - лише ті комбіновані сторінки, де реально є вакансії;
//  - вакансії — тільки актуальні (JOB_FRESH_DAYS), з реальним lastmod.
import { createClient } from '@supabase/supabase-js';
import { writeFileSync } from 'fs';
import { resolve } from 'path';
import {
  SITE_URL,
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  PROFESSIONS,
  CITIES,
  FILTERS,
  STATIC_PAGES,
  jobMatches,
  listingPath,
  shouldIndexListing,
  isJobFresh,
  jobPath,
} from './src/seo/config.js';

const JOB_FIELDS =
  'id, title, city, normalized_city, industry, housing, language, couples, gender_audience, contract_type, experience, advances, medical_insurance, created_at, updated_at';

async function fetchAllJobs(supabase) {
  const all = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from('jobs')
      .select(JOB_FIELDS)
      .order('created_at', { ascending: false })
      .range(from, from + pageSize - 1);
    if (error) throw error;
    all.push(...(data || []));
    if (!data || data.length < pageSize) break;
  }
  return all;
}

const latest = (jobs) =>
  jobs.reduce((max, j) => {
    const t = j.created_at || '';
    return t > max ? t : max;
  }, '');

function listingEntries(jobs) {
  const entries = [];
  const add = (sel, priority) => {
    const matched = jobs.filter((j) => jobMatches(j, sel));
    if (!shouldIndexListing(sel, matched.length)) return;
    entries.push({
      loc: listingPath(sel),
      lastmod: latest(matched),
      changefreq: 'daily',
      priority,
    });
  };

  for (const city of Object.keys(CITIES)) add({ city }, 0.9);
  for (const profession of Object.keys(PROFESSIONS)) add({ profession }, 0.8);
  for (const filter of Object.keys(FILTERS)) add({ filter }, 0.8);
  for (const profession of Object.keys(PROFESSIONS))
    for (const city of Object.keys(CITIES)) add({ profession, city }, 0.7);
  for (const filter of Object.keys(FILTERS))
    for (const city of Object.keys(CITIES)) add({ filter, city }, 0.7);
  for (const profession of Object.keys(PROFESSIONS))
    for (const city of Object.keys(CITIES))
      for (const filter of Object.keys(FILTERS)) add({ profession, city, filter }, 0.5);

  return entries;
}

const xmlEscape = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function toXml(urls) {
  const body = urls
    .map((u) => {
      const lines = [`    <loc>${xmlEscape(`${SITE_URL}${u.loc}`)}</loc>`];
      if (u.lastmod) lines.push(`    <lastmod>${new Date(u.lastmod).toISOString()}</lastmod>`);
      if (u.changefreq) lines.push(`    <changefreq>${u.changefreq}</changefreq>`);
      if (u.priority !== undefined) lines.push(`    <priority>${u.priority.toFixed(1)}</priority>`);
      return `  <url>\n${lines.join('\n')}\n  </url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}

export default function sitemapPlugin() {
  return {
    name: 'vite-plugin-sitemap',
    async buildStart() {
      console.log('🔄 Generating sitemap...');
      const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

      let jobs;
      try {
        jobs = await fetchAllJobs(supabase);
      } catch (error) {
        console.error('❌ Sitemap: error fetching jobs, keeping existing sitemap.xml', error);
        return;
      }
      console.log(`📝 Sitemap: ${jobs.length} jobs`);

      const newest = latest(jobs);
      const urls = Object.entries(STATIC_PAGES).map(([loc, p]) => ({
        loc,
        changefreq: p.changefreq,
        priority: p.priority,
        lastmod: loc === '/' ? newest : undefined,
      }));

      urls.push(...listingEntries(jobs));

      for (const job of jobs) {
        if (!isJobFresh(job)) continue;
        urls.push({
          loc: jobPath(job),
          lastmod: job.updated_at || job.created_at,
          changefreq: 'weekly',
          priority: 0.6,
        });
      }

      const outputPath = resolve(process.cwd(), 'public', 'sitemap.xml');
      writeFileSync(outputPath, toXml(urls));
      console.log(`✅ Sitemap saved: ${urls.length} URLs → ${outputPath}`);
    },
  };
}
