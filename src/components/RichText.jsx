import { Check } from 'lucide-react';

const LINK = /([\w.+-]+@[\w-]+(?:\.[\w-]+)+|(?:[a-z-]+\.)+(?:gov\.cz|cz))/g;

export function Links({ text }) {
  return text.split(LINK).map((part, i) =>
    i % 2 ? (
      <a
        key={i}
        href={part.includes('@') ? `mailto:${part}` : `https://${part}`}
        {...(!part.includes('@') && { target: '_blank', rel: 'noopener noreferrer' })}
        className="font-semibold text-emerald-700 underline decoration-emerald-700/30 underline-offset-4 hover:decoration-emerald-700"
      >
        {part}
      </a>
    ) : (
      part
    ),
  );
}

// Текст поради: абзаци, рядки з «•» стають списком, адреси сайтів посиланнями
function RichText({ text, className = '' }) {
  const blocks = [];
  text.split('\n').forEach((line) => {
    if (!line.trim()) return;
    const point = line.match(/^(•|\d+\.)\s*(.+)/);
    if (!point) blocks.push(line);
    else if (Array.isArray(blocks.at(-1))) blocks.at(-1).push(point);
    else blocks.push([point]);
  });
  return (
    <div className={`grid gap-2.5 [overflow-wrap:anywhere] ${className}`}>
      {blocks.map((block, i) =>
        Array.isArray(block) ? (
          <ul key={i} className="grid gap-1.5">
            {block.map(([, mark, item]) => (
              <li key={item} className="flex gap-2.5">
                {mark === '•' ? (
                  <Check size={18} strokeWidth={2.4} aria-hidden="true" className="mt-[0.2em] shrink-0 text-emerald-700" />
                ) : (
                  <span className="shrink-0 font-semibold text-emerald-700">{mark}</span>
                )}
                <span>
                  <Links text={item} />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p key={i}>
            <Links text={block} />
          </p>
        ),
      )}
    </div>
  );
}

export default RichText;
