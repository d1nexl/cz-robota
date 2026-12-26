import { useState } from 'react';
import { Maximize2 } from 'lucide-react';
import Modal from '../Modal';

// Фото часто є листівкою з текстом, тому показуємо його цілим, без обрізання
function DetailPhoto({ src, alt }) {
  const [open, setOpen] = useState(false);
  const [broken, setBroken] = useState(false);
  if (!src || broken) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Відкрити фото на весь екран"
        className="group relative block w-full overflow-hidden rounded-[28px] bg-[#0A4A3E] shadow-[0_10px_30px_-18px_rgba(4,90,72,0.35)]"
      >
        <img
          src={src}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-2xl"
        />
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setBroken(true)}
          className="relative mx-auto max-h-[460px] w-auto max-w-full object-contain transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <span className="absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-white/90 text-ink transition-transform duration-300 group-hover:scale-110">
          <Maximize2 size={19} />
        </span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Фото" width="sm:max-w-[960px]">
        <img src={src} alt={alt} className="mx-auto max-h-[72dvh] w-auto max-w-full rounded-[20px]" />
      </Modal>
    </>
  );
}

export default DetailPhoto;
