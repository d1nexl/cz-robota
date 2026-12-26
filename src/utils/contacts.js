import { supabase } from '../lib/supabase';

// Пошта й телефон лежать окремо від profiles, у закритій таблиці.
// Змінюють їх як і раніше через profiles: база сама перенесе значення.
const EMPTY = { email: '', phone: '' };

const pick = ({ data, error }) => {
  if (error) console.error('Contacts error:', error);
  return { email: data?.email || '', phone: data?.phone || '' };
};

// Свої контакти
export async function loadOwnContacts(id) {
  if (!id) return EMPTY;
  return pick(
    await supabase.from('profile_contacts').select('email, phone').eq('id', id).maybeSingle(),
  );
}

// Контакти іншої людини: лише після входу і лише ті, які вона дозволила показувати
export async function loadPublicContacts(id) {
  const { data } = await supabase.auth.getSession();
  if (!id || !data.session) return EMPTY;
  return pick(await supabase.rpc('get_profile_contacts', { profile_id: id }).maybeSingle());
}

// Для адмін-панелі: додає пошту й телефон до списку людей
export async function withContacts(people) {
  const list = people.filter(Boolean);
  if (!list.length) return people;
  const { data, error } = await supabase.from('profile_contacts').select('id, email, phone');
  if (error) console.error('Contacts error:', error);
  const byId = new Map((data || []).map((item) => [item.id, item]));
  return people.map((person) => {
    const found = person && byId.get(person.id);
    return found ? { ...person, email: found.email, phone: found.phone } : person;
  });
}
