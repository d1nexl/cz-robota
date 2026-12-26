import { useEffect, useRef, useState } from 'react';
import { isWinter } from '../utils/winter';
import plainStill from '../img/robot/plain.webp';
import plainWave from '../img/robot/plain-wave.webp';
import hatStill from '../img/robot/hat.webp';
import hatWave from '../img/robot/hat-wave.webp';

// Взимку робот у червоній шапці, як і логотип
const still = isWinter ? hatStill : plainStill;
const wave = isWinter ? hatWave : plainWave;

let ready = null;
const loadWave = () => {
  ready ??= new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = resolve;
    image.onerror = reject;
    image.src = wave;
  }).catch(() => {
    ready = null;
    throw new Error('Robot frames failed to load');
  });
  return ready;
};

// 3D-робот з Blender (design/robot_3d.py). Махає рукою щоразу, як змінюється greet
function Robot({ greet = 0, className = '' }) {
  const [waving, setWaving] = useState(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (!greet || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    loadWave()
      .then(() => alive.current && setWaving(true))
      .catch(() => {});
  }, [greet]);

  return (
    <span aria-hidden="true" className={`robot ${className}`} data-waving={waving || undefined}>
      <img src={still} alt="" width="240" height="240" draggable="false" className="robot__still" />
      {waving && (
        <span
          className="robot__wave"
          style={{ backgroundImage: `url(${wave})` }}
          onAnimationEnd={() => setWaving(false)}
        />
      )}
    </span>
  );
}

export default Robot;
