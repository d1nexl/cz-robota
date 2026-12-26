// vite-plugin-sitemap.js
// Під час збірки пише public/sitemap.xml — запасну копію.
// Живий /sitemap.xml віддає middleware.js; ця копія потрібна, якщо база недоступна.
import { writeFileSync } from 'fs';
import { resolve } from 'path';
import { fetchSitemapJobs, buildSitemap } from './src/seo/sitemap.js';

export default function sitemapPlugin() {
  return {
    name: 'vite-plugin-sitemap',
    async buildStart() {
      console.log('🔄 Generating sitemap...');
      let jobs;
      try {
        jobs = await fetchSitemapJobs();
      } catch (error) {
        console.error('❌ Sitemap: error fetching jobs, keeping existing sitemap.xml', error);
        return;
      }
      const { xml, count } = buildSitemap(jobs);
      const outputPath = resolve(process.cwd(), 'public', 'sitemap.xml');
      writeFileSync(outputPath, xml);
      console.log(`✅ Sitemap saved: ${jobs.length} jobs, ${count} URLs → ${outputPath}`);
    },
  };
}
