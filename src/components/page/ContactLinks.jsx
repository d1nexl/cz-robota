import { contactType } from '../detail/contactTypes';

// Контакти кнопками: натиснув і одразу дзвониш або пишеш
function ContactLinks({ contacts, onOpen }) {
  const list = (contacts || []).filter((contact) => contact?.value);
  if (!list.length) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {list.map(({ type, value }) => {
        const { label, icon: Icon, tone, link } = contactType(type);
        const Tag = link ? 'a' : 'span';
        return (
          <li key={`${type}-${value}`} className="min-w-0 max-w-full">
            <Tag
              {...(link && { href: link(String(value).trim()), target: '_blank', rel: 'noopener noreferrer', onClick: onOpen })}
              title={label}
              className="press group inline-flex min-h-[50px] max-w-full items-center gap-2.5 rounded-[17px] bg-[#F2FAF7] pl-1.5 pr-4 text-[15px] font-semibold transition hover:-translate-y-0.5 hover:bg-[#DDF7EC]"
            >
              <span
                className={`grid h-[38px] w-[38px] shrink-0 place-items-center rounded-[13px] transition-transform duration-500 ease-[cubic-bezier(0.3,1.7,0.5,1)] group-hover:-rotate-6 group-hover:scale-110 ${tone}`}
              >
                <Icon size={18} />
              </span>
              <span className="sr-only">{label}: </span>
              <span className="truncate">{value}</span>
            </Tag>
          </li>
        );
      })}
    </ul>
  );
}

export default ContactLinks;
