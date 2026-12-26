import { Eye } from 'lucide-react';
import { shortDate } from '../utils/dateUtils';

// Дата й перегляди внизу картки. У вузькій картці рядок не стискається,
// а кнопка «Контакти» переходить нижче, тож написи не налазять одне на одного
function CardMeta({ date, views }) {
  return (
    <span className="flex shrink-0 items-center gap-3 whitespace-nowrap text-sm text-[#48655C]">
      <time>{shortDate(date)}</time>
      {views !== undefined && (
        <span className="flex items-center gap-1.5" title="Перегляди">
          <Eye size={15} aria-hidden="true" />
          <span className="sr-only">Перегляди:</span>
          {views}
        </span>
      )}
    </span>
  );
}

export default CardMeta;
