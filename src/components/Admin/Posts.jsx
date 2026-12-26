import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Rocket, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { loadAll } from '../../utils/loadAll';
import { shortDate } from '../../utils/dateUtils';
import { plural } from '../../utils/plural';
import Icon3D from '../Icon3D';
import { SearchField, Tabs } from '../page/parts';
import { softButton } from '../profile/ProfileText';
import { LongList, Nothing, TabState, iconButton, matches, mustChange, useAdmin, useTabData, white } from './shared';

const TOP_TIME = 72 * 60 * 60 * 1000;

const TYPES = {
  job: { table: 'jobs', icon: 'work', label: 'Вакансія', removed: 'Вакансію видалено' },
  gig: { table: 'gigs', icon: 'gig', label: 'Фушка', removed: 'Фушку видалено' },
  resume: { table: 'resumes', icon: 'cv', label: 'Резюме', removed: 'Резюме видалено' },
};

const FIELDS = {
  job: 'id, title, company, city, salary, views, created_at, is_top, top_at',
  gig: 'id, title, company, city, salary, views, created_at, is_top, top_at',
  resume: 'id, title, name, city, salary, views, created_at',
};

// Вакансія в топі 3 дні, фушка доти, доки її не знімуть
const inTop = ({ type, is_top: top, top_at: at }) =>
  Boolean(top) && (type !== 'job' || (at && Date.now() - new Date(at).getTime() < TOP_TIME));

async function fetchPosts() {
  const lists = await Promise.all(
    Object.entries(TYPES).map(async ([type, { table }]) => {
      const rows = await loadAll(() =>
        supabase.from(table).select(FIELDS[type]).order('created_at', { ascending: false }).order('id'),
      );
      return rows.map((row) => ({ ...row, type, key: `${type}-${row.id}` }));
    }),
  );
  return lists.flat().sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

function Post({ post, busy, onTop, onRemove }) {
  const { icon, label } = TYPES[post.type];
  const top = inTop(post);
  return (
    <li className={`${white} flex min-w-0 flex-wrap items-center gap-x-3.5 gap-y-3 !rounded-[24px] p-3.5 sm:px-5`}>
      <Icon3D name={icon} className="h-12 w-12 shrink-0" />
      <div className="min-w-0 flex-[1_1_180px] leading-snug">
        <Link to={`/${post.type}/${post.id}`} className="card-title line-clamp-2 text-[17px] font-bold [overflow-wrap:anywhere]">
          {post.title || label}
        </Link>
        <p className="mt-0.5 line-clamp-2 text-[15px] text-[#48655C] [overflow-wrap:anywhere]">
          {[post.company || post.name, post.city, post.salary].filter(Boolean).join(', ')}
        </p>
        <p className="text-[15px] text-[#48655C]">
          {shortDate(post.created_at)}, {post.views || 0} {plural(post.views || 0, 'перегляд', 'перегляди', 'переглядів')}
        </p>
      </div>
      <div className="ml-auto flex items-center gap-2">
        {post.type !== 'resume' && (
          <button
            type="button"
            disabled={busy}
            aria-pressed={top}
            onClick={onTop}
            className={`${softButton} ${top ? '!bg-[#FFE9A8] !text-[#6B4100]' : ''}`}
          >
            <Rocket size={18} />
            {top ? 'У топі' : 'Підняти в топ'}
          </button>
        )}
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Видалити: ${post.title || label}`}
          className={`${iconButton} hover:!bg-[#FFE1E6] hover:!text-[#B4233B]`}
        >
          <Trash2 size={19} />
        </button>
      </div>
    </li>
  );
}

function Posts() {
  const { ask, say, fail, log } = useAdmin();
  const { data: posts, setData, failed, load } = useTabData('posts', fetchPosts);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('all');
  const [busy, setBusy] = useState(null);

  const found = (posts || []).filter((p) => matches(query, [p.title, p.company, p.name, p.city, p.id]));
  const fits = (id) => (post) => id === 'all' || (id === 'top' ? inTop(post) : post.type === id);
  const shown = found.filter(fits(tab));
  const count = (id) => found.filter(fits(id)).length;
  const refresh = () => window.dispatchEvent(new CustomEvent('refresh-jobs'));

  const toggleTop = async (post) => {
    const on = !inTop(post);
    const change = { is_top: on, top_at: on ? new Date().toISOString() : null };
    setBusy(post.key);
    try {
      mustChange(await supabase.from(TYPES[post.type].table).update(change).eq('id', post.id).select('id'));
      setData((old) => old.map((item) => (item.key === post.key ? { ...item, ...change } : item)));
      log(`${on ? 'Піднято в топ' : 'Прибрано з топу'}: ${post.title}`, post.type, post.id);
      refresh();
      const time = post.type === 'job' ? ' на 3 дні' : '';
      say(on ? `«${post.title}» у топі${time}` : 'Прибрано з топу', 'success', 3000);
    } catch (error) {
      fail(error);
    }
    setBusy(null);
  };

  const remove = (post) =>
    ask({
      title: 'Видалити оголошення?',
      text: `«${post.title || TYPES[post.type].label}» зникне із сайту. Повернути його не вийде.`,
      action: async () => {
        try {
          mustChange(await supabase.from(TYPES[post.type].table).delete().eq('id', post.id).select('id'));
          setData((old) => old.filter(({ key }) => key !== post.key));
          log(`Видалено оголошення: ${post.title}`, post.type, post.id);
          refresh();
          say(TYPES[post.type].removed, 'success', 3000);
        } catch (error) {
          fail(error, 'Не вдалося видалити. Спробуйте ще раз');
        }
      },
    });

  return (
    <TabState data={posts} failed={failed} onRetry={load}>
      <SearchField label="Знайти оголошення" placeholder="Назва, фірма або місто" value={query} onChange={setQuery} className="mt-5" />
      <Tabs
        label="Які оголошення показати"
        value={tab}
        onChange={setTab}
        options={[
          { id: 'all', label: 'Усі', icon: 'doc', count: found.length },
          { id: 'job', label: 'Вакансії', icon: 'work', count: count('job') },
          { id: 'gig', label: 'Фушки', icon: 'gig', count: count('gig') },
          { id: 'resume', label: 'Резюме', icon: 'cv', count: count('resume') },
          { id: 'top', label: 'У топі', icon: 'rocket', count: count('top') },
        ]}
      />
      {shown.length ? (
        <LongList
          key={tab + query}
          items={shown}
          render={(post) => (
            <Post
              key={post.key}
              post={post}
              busy={busy === post.key}
              onTop={() => toggleTop(post)}
              onRemove={() => remove(post)}
            />
          )}
        />
      ) : (
        <Nothing icon="lupa">Оголошень не знайшли</Nothing>
      )}
    </TabState>
  );
}

export default Posts;
