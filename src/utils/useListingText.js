import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { applyListingQuery } from '../seo/config';
import { TEXT_FIELDS, listingText } from '../seo/texts';

// Рахуємо за всіма вакансіями сторінки, а не лише за тими, що показані картками
export function useListingText({ profession = null, city = null, filter = null }) {
  const [text, setText] = useState(null);

  useEffect(() => {
    const sel = { profession, city, filter };
    setText(null);
    if (!profession && !city && !filter) return undefined;
    let current = true;
    applyListingQuery(supabase.from('jobs').select(TEXT_FIELDS), sel)
      .limit(1000)
      .then(({ data, error }) => {
        if (current && !error) setText(listingText(sel, data));
      });
    return () => {
      current = false;
    };
  }, [profession, city, filter]);

  return text;
}
