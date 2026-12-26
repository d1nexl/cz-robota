import { Fragment } from 'react';

const BULLET = /^\s*(?:[•●▪◦‣*·–—-]|✓|✔️?)\s+/u;
const EMOJI = /^((?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:[\uFE0F\u200D\u{1F3FB}-\u{1F3FF}]|\p{Extended_Pictographic}|\p{Regional_Indicator})*)\s*/u;

// **жирний** у тексті оголошень люди вставляють із Telegram
const inline = (text) =>
  text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
    i % 2 ? (
      <strong key={i} className="font-semibold text-ink">
        {part}
      </strong>
    ) : (
      <Fragment key={i}>{part.replace(/\*\*/g, '')}</Fragment>
    ),
  );

const plain = (text) => text.replace(/\*\*/g, '').trim();

function parse(source) {
  const blocks = [];
  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim();
    if (!plain(line)) continue;

    const bullet = line.match(BULLET);
    const unbold = line.replace(/^\*\*/, '');
    const emoji = bullet ? null : unbold.match(EMOJI);

    if (bullet) {
      const last = blocks[blocks.length - 1];
      const text = line.slice(bullet[0].length);
      if (last?.type === 'list') last.items.push(text);
      else blocks.push({ type: 'list', items: [text] });
      continue;
    }

    const rest = emoji ? unbold.slice(emoji[0].length) : line;
    const text = emoji && line.startsWith('**') ? `**${rest}` : rest;
    const short = plain(text);
    if (short && short.length <= 60 && short.endsWith(':')) {
      blocks.push({ type: 'heading', emoji: emoji?.[1], text: short.slice(0, -1) });
    } else if (emoji && short) {
      blocks.push({ type: 'emoji', emoji: emoji[1], text });
    } else {
      blocks.push({ type: 'text', text: line });
    }
  }
  return blocks;
}

// Опис оголошення: розкладає суцільний текст на підзаголовки, списки й рядки
function RichText({ text }) {
  const blocks = parse(text || '');
  if (!blocks.length) {
    return <p className="text-base text-[#48655C]">Автор не додав опису.</p>;
  }

  return (
    <div className="grid max-w-[68ch] gap-3 text-[17px] leading-[1.65] text-[#23463B] [overflow-wrap:anywhere]">
      {blocks.map((block, i) => {
        if (block.type === 'heading') {
          return (
            <h3 key={i} className="mt-3 text-lg font-semibold leading-snug text-ink first:mt-0">
              {block.emoji && <span className="mr-2.5">{block.emoji}</span>}
              {block.text}
            </h3>
          );
        }
        if (block.type === 'list') {
          return (
            <ul key={i} className="grid gap-2">
              {block.items.map((item, j) => (
                <li key={j} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-[0.62em] h-2 w-2 shrink-0 rounded-full bg-[#34D399]"
                  />
                  <span className="min-w-0">{inline(item)}</span>
                </li>
              ))}
            </ul>
          );
        }
        if (block.type === 'emoji') {
          return (
            <p key={i} className="flex gap-3">
              <span className="w-7 shrink-0 text-center text-xl leading-[1.4]">{block.emoji}</span>
              <span className="min-w-0">{inline(block.text)}</span>
            </p>
          );
        }
        return <p key={i}>{inline(block.text)}</p>;
      })}
    </div>
  );
}

export default RichText;
