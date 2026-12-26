import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ShieldOff, Trash2, UserRoundCheck, UserRoundX, UsersRound } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { withContacts } from '../../utils/contacts';
import { loadAll } from '../../utils/loadAll';
import { shortDate } from '../../utils/dateUtils';
import { plural } from '../../utils/plural';
import { Avatar } from '../AccountMenu';
import Modal from '../Modal';
import ContactLinks from '../page/ContactLinks';
import { SearchField, Tabs } from '../page/parts';
import { mainButton, softButton } from '../profile/ProfileText';
import { Chip, LongList, Nothing, TabState, matches, mustChange, useAdmin, useTabData, white } from './shared';

async function fetchPeople() {
  const [people, admins] = await Promise.all([
    loadAll(() =>
      supabase
        .from('profiles')
        .select('id, name, role, avatar_url, location, joined_date, is_verified_employer')
        .order('joined_date', { ascending: false, nullsFirst: false })
        .order('id'),
    ),
    supabase.from('admins').select('user_id'),
  ]);
  if (admins.error) throw admins.error;
  const ids = new Set(admins.data.map(({ user_id: id }) => id));
  return (await withContacts(people)).map((person) => ({
    ...person,
    name: person.name || 'Без імені',
    admin: ids.has(person.id),
    verified: Boolean(person.is_verified_employer),
  }));
}

const ROLE = { employer: 'Роботодавець', worker: 'Шукає роботу' };

function Badges({ person }) {
  return (
    <>
      {person.admin && (
        <Chip icon="crown" tone="bg-[#FFF0C2] text-[#6B4100]">
          Адмін
        </Chip>
      )}
      {person.verified && <Chip icon="shield">Перевірений</Chip>}
    </>
  );
}

function Person({ person, onOpen }) {
  return (
    <li className="min-w-0">
      <button
        type="button"
        onClick={onOpen}
        className={`${white} press flex w-full min-w-0 items-center gap-3.5 !rounded-[24px] p-3.5 text-left transition hover:bg-[#F2FAF7] sm:px-5`}
      >
        <Avatar name={person.name} src={person.avatar_url} className="h-14 w-14 text-lg" />
        <span className="min-w-0 flex-1 leading-snug">
          <span className="block truncate text-[17px] font-bold">{person.name}</span>
          <span className="block truncate text-[15px] text-[#48655C]">
            {[ROLE[person.role], person.email || person.phone].filter(Boolean).join(', ')}
          </span>
          <span className="mt-1.5 flex flex-wrap gap-1.5 empty:hidden sm:hidden">
            <Badges person={person} />
          </span>
        </span>
        <span className="hidden gap-1.5 sm:flex">
          <Badges person={person} />
        </span>
        <span className="shrink-0 text-right text-[15px] text-[#48655C]">{shortDate(person.joined_date)}</span>
      </button>
    </li>
  );
}

function People() {
  const { ask, say, fail, log, userId } = useAdmin();
  const { data: people, setData, failed, load } = useTabData('people', fetchPeople);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('all');
  const [openId, setOpenId] = useState(null);
  const [last, setLast] = useState(null);
  const [busy, setBusy] = useState(false);

  const list = people || [];
  const inTab = {
    all: () => true,
    employer: ({ role }) => role === 'employer',
    worker: ({ role }) => role === 'worker',
    verified: ({ verified }) => verified,
    admin: ({ admin }) => admin,
  };
  const found = list.filter((p) => matches(query, [p.name, p.email, p.phone, p.location, p.id]));
  const shown = found.filter(inTab[tab]);
  const person = list.find(({ id }) => id === openId);
  // Поки вікно закривається, у ньому лишається остання людина
  const view = person || last;

  const patch = (id, change) => setData((old) => old.map((item) => (item.id === id ? { ...item, ...change } : item)));

  const verify = async () => {
    setBusy(true);
    try {
      const verified = !person.verified;
      mustChange(
        await supabase.from('profiles').update({ is_verified_employer: verified }).eq('id', person.id).select('id'),
      );
      patch(person.id, { verified });
      log(`${verified ? 'Перевірено роботодавця' : 'Знято перевірку'}: ${person.name}`, 'user', person.id);
      say(verified ? `${person.name} тепер перевірений роботодавець` : 'Перевірку знято', 'success', 3000);
    } catch (error) {
      fail(error);
    }
    setBusy(false);
  };

  const makeAdmin = (admin) =>
    ask({
      title: admin ? 'Дати права адміна?' : 'Забрати права адміна?',
      text: admin
        ? `${person.name} зможе бачити контакти всіх людей, видаляти оголошення й акаунти.`
        : `${person.name} більше не зможе відкрити адмін-панель.`,
      button: admin ? 'Дати права' : 'Забрати',
      action: async () => {
        try {
          const table = supabase.from('admins');
          const query = admin
            ? table.insert({ user_id: person.id, role: 'admin' })
            : table.delete().eq('user_id', person.id);
          mustChange(await query.select('user_id'));
          patch(person.id, { admin });
          log(`${admin ? 'Дано права адміна' : 'Забрано права адміна'}: ${person.name}`, 'user', person.id);
          say(admin ? `${person.name} тепер адмін` : 'Права адміна забрано', 'success', 3000);
        } catch (error) {
          fail(error);
        }
      },
    });

  const remove = () =>
    ask({
      title: 'Видалити акаунт?',
      text: `${person.name}: зникнуть вхід на сайт, профіль, вакансії, фушки, резюме, відгуки й звернення. Повернути їх не вийде.`,
      button: 'Видалити',
      action: async () => {
        const { error } = await supabase.rpc('admin_delete_user', { target: person.id });
        if (error) {
          fail(error, 'Не вдалося видалити. Нічого не змінилось');
          return;
        }
        log(`Видалено людину: ${person.name}`, 'user', person.id);
        setLast(person);
        setOpenId(null);
        setData((old) => old.filter(({ id }) => id !== person.id));
        window.dispatchEvent(new CustomEvent('refresh-jobs'));
        say('Акаунт видалено', 'success', 3000);
      },
    });

  const close = () => {
    setLast(person);
    setOpenId(null);
  };

  const count = (id) => found.filter(inTab[id]).length;
  const action = `${softButton} !min-h-[54px] !justify-start !rounded-[18px] text-left`;

  return (
    <TabState data={people} failed={failed} onRetry={load}>
      <SearchField label="Знайти людину" placeholder="Ім’я, пошта або телефон" value={query} onChange={setQuery} className="mt-5" />
      <Tabs
        label="Кого показати"
        value={tab}
        onChange={setTab}
        options={[
          { id: 'all', label: 'Усі', icon: 'people', count: found.length },
          { id: 'employer', label: 'Роботодавці', icon: 'work', count: count('employer') },
          { id: 'worker', label: 'Шукають роботу', icon: 'budivn', count: count('worker') },
          { id: 'verified', label: 'Перевірені', icon: 'shield', count: count('verified') },
          { id: 'admin', label: 'Адміни', icon: 'crown', count: count('admin') },
        ]}
      />
      {shown.length ? (
        <LongList
          key={tab + query}
          items={shown}
          render={(item) => <Person key={item.id} person={item} onOpen={() => setOpenId(item.id)} />}
        />
      ) : (
        <Nothing icon="lupa">Нікого не знайшли</Nothing>
      )}

      <Modal
        open={Boolean(person)}
        onClose={close}
        icon={UsersRound}
        title={view?.name}
        text={[ROLE[view?.role], view?.location].filter(Boolean).join(', ')}
        footer={
          <Link to={`/profile/${view?.id}`} className={`${mainButton} w-full`}>
            Відкрити профіль
          </Link>
        }
      >
        {view && (
          <div className="grid gap-5">
            <div className="flex flex-wrap items-center gap-2 empty:hidden">
              <Badges person={view} />
              {view.joined_date && (
                <span className="text-[15px] text-[#48655C]">На сайті з {shortDate(view.joined_date).toLowerCase()}</span>
              )}
            </div>
            {view.email || view.phone ? (
              <ContactLinks
                contacts={[
                  { type: 'phone', value: view.phone },
                  { type: 'email', value: view.email },
                ]}
              />
            ) : (
              <p className="text-base text-[#48655C]">Контактів немає</p>
            )}
            <div className="grid gap-2">
              <button type="button" disabled={busy} onClick={verify} className={action}>
                {view.verified ? <UserRoundX size={20} /> : <UserRoundCheck size={20} />}
                {view.verified ? 'Зняти перевірку роботодавця' : 'Позначити перевіреним роботодавцем'}
              </button>
              {view.id === userId ? (
                <p className="px-1 text-[15px] leading-snug text-[#48655C]">
                  Це ваш акаунт. Забрати у вас права чи видалити вас може лише інший адмін.
                </p>
              ) : (
                <>
                  <button type="button" onClick={() => makeAdmin(!view.admin)} className={action}>
                    {view.admin ? <ShieldOff size={20} /> : <ShieldCheck size={20} />}
                    {view.admin ? 'Забрати права адміна' : 'Зробити адміном'}
                  </button>
                  {view.admin ? (
                    <p className="px-1 text-[15px] leading-snug text-[#48655C]">
                      Щоб видалити цей акаунт, спершу заберіть права адміна.
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={remove}
                      className={`${action} !bg-[#FFF1F3] !text-[#B4233B] hover:!bg-[#FFE1E6]`}
                    >
                      <Trash2 size={20} />
                      Видалити акаунт
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </Modal>
      <p className="sr-only" role="status">
        {shown.length} {plural(shown.length, 'людина', 'людини', 'людей')}
      </p>
    </TabState>
  );
}

export default People;
