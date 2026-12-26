import { useState } from 'react';
import { Copy, Link2, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { SITE_URL } from '../../seo/config';
import { shortDate } from '../../utils/dateUtils';
import { generateSlug } from '../utils/slugify';
import { SectionTitle } from '../detail/parts';
import { Choices, Group, TextField } from '../post/fields';
import { mainButton, softButton } from '../profile/ProfileText';
import { LongList, Nothing, TabState, iconButton, mustChange, useAdmin, useTabData, white } from './shared';

const CHANNELS = [
  { id: 'telegram', label: 'Telegram' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'viber', label: 'Viber' },
  { id: 'partner', label: 'Партнер' },
  { id: 'other', label: 'Інше' },
];

const EMPTY = { title: '', channel: 'telegram', source: '', path: '' };

const channelName = (id) => CHANNELS.find((channel) => channel.id === id)?.label || id;

const linkOf = ({ campaign_code: code, target_path: path }) => {
  const url = new URL(path || '/', SITE_URL);
  url.searchParams.set('campaign', code);
  return url.href;
};

// Приймає і «/faq», і повне посилання на нашу сторінку
const pathOf = (value) => {
  const text = value.trim();
  if (!text) return '/';
  try {
    const url = new URL(text, SITE_URL);
    return url.pathname + url.search;
  } catch {
    return '/';
  }
};

const codePart = (text) =>
  generateSlug(text.replace(/^https?:\/\//, ''), '', '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);

async function fetchCampaigns() {
  const [links, stats] = await Promise.all([
    supabase.from('campaign_links').select('*').order('created_at', { ascending: false }),
    supabase.rpc('get_campaign_stats'),
  ]);
  if (links.error) throw links.error;
  if (stats.error) throw stats.error;
  const byCode = new Map(stats.data.map((row) => [row.campaign_code, row]));
  return links.data.map((link) => ({ ...link, stats: byCode.get(link.campaign_code) || {} }));
}

function Campaign({ link, onCopy, onRemove }) {
  const { stats } = link;
  const numbers = [
    ['Переходів', stats.total_clicks || 0],
    ['Різних людей', stats.unique_clicks || 0],
    ['Сьогодні', stats.today_clicks || 0],
    ['Реєстрацій', stats.registrations || 0],
    ['Стали користувачами', `${Number(stats.conversion_rate || 0)}%`],
  ];
  return (
    <li className={`${white} grid min-w-0 gap-4 p-5 sm:p-6`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 leading-snug">
          <h3 className="text-[19px] font-bold [overflow-wrap:anywhere]">{link.title}</h3>
          <p className="mt-0.5 text-[15px] text-[#48655C] [overflow-wrap:anywhere]">
            {[channelName(link.channel), link.source_name, shortDate(link.created_at).toLowerCase()].filter(Boolean).join(', ')}
          </p>
        </div>
        <button type="button" onClick={onRemove} aria-label={`Видалити посилання: ${link.title}`} className={`${iconButton} -mt-1`}>
          <Trash2 size={19} />
        </button>
      </div>
      <dl className="flex flex-wrap gap-x-7 gap-y-3">
        {numbers.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-[15px] text-[#48655C]">{label}</dt>
            <dd className="text-[24px] font-bold leading-tight tracking-[-0.02em]">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex min-w-0 flex-wrap items-center gap-2 rounded-[18px] bg-[#F2FAF7] p-2 pl-4">
        <span className="min-w-0 flex-[1_1_160px] truncate text-[15px]">{linkOf(link)}</span>
        <button type="button" onClick={onCopy} className={`${softButton} !bg-white`}>
          <Copy size={17} />
          Скопіювати
        </button>
      </div>
    </li>
  );
}

function Campaigns() {
  const { ask, say, fail, log, userId } = useAdmin();
  const { data: links, setData, failed, load } = useTabData('campaigns', fetchCampaigns);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (key) => (value) => {
    setForm((old) => ({ ...old, [key]: value }));
    setErrors((old) => ({ ...old, [key]: undefined }));
  };

  const copy = async (link, created = false) => {
    try {
      await navigator.clipboard.writeText(linkOf(link));
      say(created ? 'Створено й скопійовано' : 'Посилання скопійовано', 'success', 2500);
    } catch (error) {
      if (created) say('Посилання створено', 'success', 2500);
      else fail(error, 'Не вдалося скопіювати. Виділіть посилання й скопіюйте вручну');
    }
  };

  const create = async (event) => {
    event.preventDefault();
    const title = form.title.trim();
    const source = form.source.trim();
    if (!title || !source) {
      setErrors({ title: !title && 'Напишіть назву', source: !source && 'Напишіть, де буде посилання' });
      return;
    }
    setBusy(true);
    const { data, error } = await supabase
      .from('campaign_links')
      .insert({
        title,
        channel: form.channel,
        source_name: source,
        target_path: pathOf(form.path),
        campaign_code: [form.channel, codePart(source), String(Date.now()).slice(-6)].filter(Boolean).join('_'),
        created_by: userId,
      })
      .select()
      .single();
    setBusy(false);
    if (error) {
      fail(error, 'Не вдалося створити. Спробуйте ще раз');
      return;
    }
    setData((old) => [{ ...data, stats: {} }, ...old]);
    setForm(EMPTY);
    log(`Створено рекламне посилання: ${title}`, 'campaign', data.id);
    copy(data, true);
  };

  const remove = (link) =>
    ask({
      title: 'Видалити посилання?',
      text: `«${link.title}» зникне з панелі. Саме посилання відкриватиме сайт і далі, але переходи тут не буде видно.`,
      action: async () => {
        try {
          mustChange(await supabase.from('campaign_links').delete().eq('id', link.id).select('id'));
          setData((old) => old.filter(({ id }) => id !== link.id));
          log(`Видалено рекламне посилання: ${link.title}`, 'campaign', link.id);
          say('Посилання видалено', 'success', 2500);
        } catch (error) {
          fail(error, 'Не вдалося видалити. Спробуйте ще раз');
        }
      },
    });

  return (
    <TabState data={links} failed={failed} onRetry={load}>
      <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <form onSubmit={create} className={`${white} grid gap-4 p-5 sm:p-7 lg:sticky lg:top-28`} noValidate>
          <div className="-mb-4">
            <SectionTitle>Нове посилання</SectionTitle>
          </div>
          <TextField
            label="Назва для себе"
            placeholder="Пост про склад у Празі"
            value={form.title}
            error={errors.title}
            onChange={(event) => set('title')(event.target.value)}
          />
          <Group label="Де публікуєте">
            <Choices options={CHANNELS} value={form.channel} onChange={set('channel')} />
          </Group>
          <TextField
            label="Канал або група"
            placeholder="@work_cz"
            value={form.source}
            error={errors.source}
            onChange={(event) => set('source')(event.target.value)}
          />
          <TextField
            label="Сторінка сайту"
            hint="порожньо: головна"
            placeholder="/insights"
            value={form.path}
            onChange={(event) => set('path')(event.target.value)}
          />
          <button type="submit" disabled={busy} className={mainButton}>
            {busy ? <Link2 size={19} /> : <Plus size={19} />}
            {busy ? 'Створюємо' : 'Створити й скопіювати'}
          </button>
        </form>
        {links?.length ? (
          <div className="-mt-4 min-w-0">
            <LongList
              items={links}
              render={(link) => (
                <Campaign key={link.id} link={link} onCopy={() => copy(link)} onRemove={() => remove(link)} />
              )}
            />
          </div>
        ) : (
          <Nothing icon="rocket">Створіть посилання, і тут буде видно переходи з реклами</Nothing>
        )}
      </div>
    </TabState>
  );
}

export default Campaigns;
