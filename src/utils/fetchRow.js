import { supabase } from '../lib/supabase';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const SHORT = /^[0-9a-f]{6,8}$/i;

// Одне оголошення за номером. null: такого немає. Збій зв'язку це помилка, а не «не знайдено».
// У старих посиланнях є лише початок номера, тому шукаємо найближчий, що так починається
export async function fetchRow(table, fields, id) {
  let query = supabase.from(table).select(fields);
  if (UUID.test(id)) query = query.eq('id', id);
  else if (SHORT.test(id)) {
    query = query
      .gte('id', `${id.padEnd(8, '0')}-0000-0000-0000-000000000000`)
      .lte('id', `${id.padEnd(8, 'f')}-ffff-ffff-ffff-ffffffffffff`)
      .limit(1);
  } else return null;

  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  return data;
}
