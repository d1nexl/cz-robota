// vite-plugin-preload.js
// Просить браузер завантажити шрифт і фон головної одразу, разом із кодом,
// а не після нього. Так сторінка швидше набуває готового вигляду.
import { readFileSync } from 'fs';
import { resolve } from 'path';

const FONTS = 'node_modules/@fontsource-variable/wix-madefor-display/files/wix-madefor-display';
const PICTURES = {
  winter: { phone: 'src/img/winter/prague-mobile.avif', mid: 'src/img/winter/prague-1600.avif', wide: 'src/img/winter/prague-2560.avif' },
  summer: { phone: 'src/img/hero/prague-mobile.avif', mid: 'src/img/hero/prague-1600.avif', wide: 'src/img/hero/prague-2560.avif' },
};

// Умови мають збігатися з <picture> у HeroScene.jsx, інакше картинка завантажиться двічі
const heroScript = (pictures, phone, sizes) =>
  `if(location.pathname==='/'){var p=${JSON.stringify(pictures)}[[11,0].includes(new Date().getMonth())?'winter':'summer'],l=document.createElement('link');` +
  `l.rel='preload';l.as='image';l.type='image/avif';l.setAttribute('fetchpriority','high');` +
  `if(matchMedia(${JSON.stringify(phone)}).matches)l.href=p.phone;else{l.setAttribute('imagesrcset',p.mid+' 1600w, '+p.wide+' 2560w');l.setAttribute('imagesizes',${JSON.stringify(sizes)})}` +
  `document.head.appendChild(l)}`;

export default function preloadPlugin() {
  return {
    name: 'vite-plugin-preload',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        const assets = Object.values(bundle || {}).filter((file) => file.type === 'asset');
        // Літні й зимові картинки мають однакові назви, тож шукаємо за вмістом
        const urlOf = (path) => {
          const source = readFileSync(resolve(process.cwd(), path));
          const found = assets.find((file) => Buffer.isBuffer(file.source) && file.source.equals(source));
          if (!found) throw new Error(`Preload: ${path} is not in the build`);
          return `/${found.fileName}`;
        };

        const scene = readFileSync(resolve(process.cwd(), 'src/components/HeroScene.jsx'), 'utf8');
        const constant = (name) => {
          const value = scene.match(new RegExp(`const ${name} =\\s*'([^']+)'`))?.[1];
          if (!value) throw new Error(`Preload: ${name} not found in HeroScene.jsx`);
          return value;
        };
        const pictures = Object.fromEntries(
          Object.entries(PICTURES).map(([season, files]) => [
            season,
            Object.fromEntries(Object.entries(files).map(([size, path]) => [size, urlOf(path)])),
          ]),
        );

        return [
          ...['cyrillic', 'latin'].map((set) => ({
            tag: 'link',
            attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: urlOf(`${FONTS}-${set}-wght-normal.woff2`), crossorigin: true },
            injectTo: 'head',
          })),
          { tag: 'script', children: heroScript(pictures, constant('PHONE'), constant('WIDE_SIZES')), injectTo: 'head' },
        ];
      },
    },
  };
}
