import drift from '../img/winter/drift.webp';
import hat from '../img/winter/hat.webp';
import { isWinter } from '../utils/winter';

const GOLD = '#ffdf8a';
const RED = '#ff7b66';
const BLUE = '#7fdcff';

// Вогники на ялинці: місце в точках картинки з Blender, далі у відсотках
const LIGHTS = [
  [256, 45, GOLD, 2.4],
  [245, 200, RED],
  [285, 200, GOLD],
  [193, 301, GOLD],
  [279, 301, GOLD],
  [320, 302, GOLD],
  [212, 404, RED],
  [273, 404, GOLD],
  [338, 404, BLUE],
  [159, 508, RED],
  [264, 508, BLUE],
  [367, 506, GOLD],
  [143, 610, RED],
  [258, 612, BLUE],
  [326, 611, GOLD],
  [184, 718, BLUE],
  [319, 716, RED],
  [376, 712, GOLD],
];

export function TreeLights() {
  if (!isWinter) return null;
  return LIGHTS.map(([x, y, color, scale = 1], i) => (
    <i
      key={`${x}-${y}`}
      className="tree-light"
      style={{
        '--x': `${((340 + x / 4) / 1600) * 100}%`,
        '--y': `${((225 + y / 4) / 548) * 100}%`,
        '--phone-x': `${((110 + (x - 11) / 3.333) / 1080) * 100}%`,
        '--phone-y': `${((140 + (y + 271) / 3.333) / 696) * 100}%`,
        '--light': color,
        '--scale': scale,
        animationDelay: `${-((i * 7) % 10) * 0.42}s`,
      }}
    />
  ));
}

// Сніг на верхніх краях літер. Накладається на будь-який текст, як би він не переносився
export function SnowFilters() {
  if (!isWinter) return null;
  return (
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      {[
        ['snow-text', 9, 3.5, 1.9, '11 17', 17],
        ['snow-text-small', 3.8, 1.8, 0.9, '5 8', 8],
      ].map(([id, depth, lift, blur, radius, reach]) => (
        <filter key={id} id={id} x="-4%" y="-12%" width="108%" height="124%" colorInterpolationFilters="sRGB">
          {/* Усе, що під літерою, закрите від снігу, тож усередині літер чисто */}
          <feMorphology in="SourceAlpha" operator="dilate" radius={radius} />
          <feOffset dy={reach + depth} result="low" />
          <feComposite in="SourceAlpha" in2="low" operator="out" result="edge" />
          <feTurbulence type="fractalNoise" baseFrequency="0.045 0.02" numOctaves="2" seed="4" result="noise" />
          <feDisplacementMap in="edge" in2="noise" scale={depth * 1.5} xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation={blur} />
          <feComponentTransfer>
            <feFuncA type="linear" slope="7" intercept="-2.7" />
          </feComponentTransfer>
          <feOffset dy={-lift} result="cap" />
          <feFlood floodColor="#8cc4dc" />
          <feComposite in2="cap" operator="in" />
          <feOffset dy={blur * 0.9} result="shade" />
          <feFlood floodColor="#ffffff" />
          <feComposite in2="cap" operator="in" result="snow" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="shade" />
            <feMergeNode in="snow" />
          </feMerge>
        </filter>
      ))}
    </svg>
  );
}

// Кучугури на верхньому краї шапки
export function HeaderSnow() {
  if (!isWinter) return null;
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0">
      <img src={drift} alt="" className="header-drift header-drift--1" />
      <img src={drift} alt="" className="header-drift header-drift--2" />
      <img src={drift} alt="" className="header-drift header-drift--3" />
    </span>
  );
}

export function LogoHat() {
  if (!isWinter) return null;
  return <img src={hat} alt="" className="logo-hat" />;
}
