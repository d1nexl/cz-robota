import { useEffect, useRef } from 'react';
import { useSnow } from '../utils/winter';

const TURN = Math.PI * 2;

// Сніжинка з шістьма променями, намальована один раз для всіх
function crystal(color) {
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d');
  c.translate(size / 2, size / 2);
  c.strokeStyle = color;
  c.lineWidth = 5.5;
  c.lineCap = 'round';
  for (let i = 0; i < 6; i += 1) {
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -41);
    c.moveTo(-12, -37);
    c.lineTo(0, -26);
    c.lineTo(12, -37);
    c.moveTo(-9, -21);
    c.lineTo(0, -13);
    c.lineTo(9, -21);
    c.stroke();
    c.rotate(TURN / 6);
  }
  return canvas;
}

function puff(color) {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const c = canvas.getContext('2d');
  const glow = c.createRadialGradient(16, 16, 2, 16, 16, 16);
  glow.addColorStop(0, color);
  glow.addColorStop(0.45, color);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, 32, 32);
  return canvas;
}

function Flakes({ color, density, className }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const c = canvas.getContext('2d');
    const star = crystal(color);
    const dot = puff(color);
    let width = 0;
    let height = 0;
    let flakes = [];
    let frame = 0;
    let last = 0;
    let visible = true;

    // near: 0 далеко, 1 близько. Ближчі більші, швидші й частіше з візерунком
    const make = (anywhere) => {
      const near = Math.random() ** 1.7;
      const isStar = near > 0.42;
      return {
        near,
        isStar,
        x: Math.random() * width,
        y: anywhere ? Math.random() * height : -24,
        size: isStar ? 9 + near * 14 : 3.5 + near * 8,
        fall: 16 + near * 34,
        sway: 8 + Math.random() * 20,
        phase: Math.random() * TURN,
        spin: (Math.random() - 0.5) * 0.9,
        alpha: 0.45 + near * 0.5,
      };
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const box = canvas.getBoundingClientRect();
      if (!box.width || (Math.abs(box.width - width) < 1 && Math.abs(box.height - height) < 90)) return;
      width = box.width;
      height = box.height;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(110, Math.round((width * height * density) / 10000));
      flakes = Array.from({ length: count }, () => make(true));
    };

    const draw = (now) => {
      frame = requestAnimationFrame(draw);
      const step = Math.min((now - last) / 1000, 0.05);
      last = now;
      const time = now / 1000;
      c.clearRect(0, 0, width, height);
      flakes.forEach((flake, i) => {
        flake.y += flake.fall * step;
        flake.x += Math.sin(time * 0.6 + flake.phase) * flake.sway * step;
        if (flake.y > height + 24) flakes[i] = make(false);
        // Угорі з'являється, внизу м'яко зникає
        const edge = Math.min(1, (flake.y + 24) / 60, (height - flake.y) / 90);
        c.globalAlpha = Math.max(0, edge) * flake.alpha;
        const half = flake.size / 2;
        if (flake.isStar) {
          c.save();
          c.translate(flake.x, flake.y);
          c.rotate(flake.phase + time * flake.spin);
          c.drawImage(star, -half, -half, flake.size, flake.size);
          c.restore();
        } else {
          c.drawImage(dot, flake.x - half, flake.y - half, flake.size, flake.size);
        }
      });
    };

    const start = () => {
      cancelAnimationFrame(frame);
      if (!visible || document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    };

    resize();
    const sizes = new ResizeObserver(resize);
    sizes.observe(canvas);
    const sight = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    sight.observe(canvas);
    document.addEventListener('visibilitychange', start);

    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
      document.removeEventListener('visibilitychange', start);
    };
  }, [color, density]);

  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none h-full w-full ${className}`} />;
}

// Сніг завжди позаду тексту й карток, тож не заважає читати й натискати
function Snow({ color = '#ffffff', density = 0.9, className = 'absolute inset-0' }) {
  const on = useSnow();
  return on ? <Flakes color={color} density={density} className={className} /> : null;
}

export default Snow;
