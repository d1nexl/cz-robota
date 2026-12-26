import { useEffect, useRef } from 'react';
import balloonBlue from '../img/hero/balloon-blue.webp';
import balloonTeal from '../img/hero/balloon-teal.webp';
import cloud from '../img/hero/cloud.webp';
import Snow from './Snow';
import { TreeLights } from './Winter';
import city from '../utils/cityImages';

const PHONE = '(max-width: 639px)';
const WIDE_SIZES = 'max(100vw, 1380px)';

// Прага, змодельована й відрендерена в Blender. Кулі й хмари окремими шарами,
// щоб вони пливли, а місто ледь зсувалось за курсором.
function HeroScene() {
  const ref = useRef(null);

  useEffect(() => {
    const scene = ref.current;
    const hero = scene?.parentElement;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!hero || calm || !window.matchMedia('(hover: hover)').matches) return undefined;

    let frame = 0;
    const onMove = (event) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        scene.style.setProperty('--px', (event.clientX / window.innerWidth - 0.5).toFixed(3));
        scene.style.setProperty('--py', (event.clientY / window.innerHeight - 0.5).toFixed(3));
      });
    };
    hero.addEventListener('pointermove', onMove);
    return () => {
      cancelAnimationFrame(frame);
      hero.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className="hero-scene absolute inset-0 -z-10 overflow-hidden">
      <img src={cloud} alt="" className="hero-cloud hero-cloud--1" />
      <img src={cloud} alt="" className="hero-cloud hero-cloud--2" />
      <img src={cloud} alt="" className="hero-cloud hero-cloud--3" />
      <div className="hero-balloon hero-balloon--blue">
        <img src={balloonBlue} alt="" />
      </div>
      <div className="hero-balloon hero-balloon--teal">
        <img src={balloonTeal} alt="" />
      </div>
      <div className="hero-city">
        <picture>
          <source media={PHONE} type="image/avif" srcSet={city.phoneAvif} />
          <source media={PHONE} type="image/webp" srcSet={city.phoneWebp} />
          <source
            type="image/avif"
            srcSet={`${city.midAvif} 1600w, ${city.wideAvif} 2560w`}
            sizes={WIDE_SIZES}
          />
          <img
            src={city.midWebp}
            srcSet={`${city.midWebp} 1600w, ${city.wideWebp} 2560w`}
            sizes={WIDE_SIZES}
            alt=""
            fetchpriority="high"
            className="block h-auto w-full"
          />
        </picture>
        <TreeLights />
      </div>
      <Snow density={1.1} />
    </div>
  );
}

export default HeroScene;
