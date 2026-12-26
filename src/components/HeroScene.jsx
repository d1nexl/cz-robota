import { useEffect, useRef } from 'react';
import wideAvif from '../img/hero/prague-2560.avif';
import wideWebp from '../img/hero/prague-2560.webp';
import midAvif from '../img/hero/prague-1600.avif';
import midWebp from '../img/hero/prague-1600.webp';
import phoneAvif from '../img/hero/prague-mobile.avif';
import phoneWebp from '../img/hero/prague-mobile.webp';
import balloonBlue from '../img/hero/balloon-blue.webp';
import balloonTeal from '../img/hero/balloon-teal.webp';
import cloud from '../img/hero/cloud.webp';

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
      <picture>
        <source media={PHONE} type="image/avif" srcSet={phoneAvif} />
        <source media={PHONE} type="image/webp" srcSet={phoneWebp} />
        <source
          type="image/avif"
          srcSet={`${midAvif} 1600w, ${wideAvif} 2560w`}
          sizes={WIDE_SIZES}
        />
        <img
          src={midWebp}
          srcSet={`${midWebp} 1600w, ${wideWebp} 2560w`}
          sizes={WIDE_SIZES}
          alt=""
          fetchpriority="high"
          className="hero-city"
        />
      </picture>
    </div>
  );
}

export default HeroScene;
