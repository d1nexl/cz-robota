import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Trash2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { loadAll } from '../../utils/loadAll';
import { Tabs } from '../page/parts';
import { Chip, LongList, Nothing, TabState, dayAndTime, iconButton, mustChange, useAdmin, useTabData, white } from './shared';

// Назви статусів мають збігатися з тими, які дозволяє база
const STATUS = {
  pending: { icon: 'star', label: 'Нова', tone: 'bg-[#FFF0C2] text-[#6B4100]' },
  reviewed: { icon: 'eye', label: 'Переглянуто', tone: 'bg-[#E4F1FD] text-[#0B4A6F]' },
  approved: { icon: 'ok', label: 'Вирішено', tone: 'bg-[#CFF5E4] text-emerald-900' },
  dismissed: { icon: 'no', label: 'Відхилено', tone: 'bg-[#EFF3F1] text-[#48655C]' },
};

const TARGETS = {
  job: { table: 'jobs', name: 'title', label: 'вакансію', path: 'job' },
  gig: { table: 'gigs', name: 'title', label: 'фушку', path: 'gig' },
  resume: { table: 'resumes', name: 'title', label: 'резюме', path: 'resume' },
  user: { table: 'profiles', name: 'name', label: 'людину', path: 'profile' },
  review: { label: 'відгук' },
};

const isNew = ({ status }) => !['approved', 'dismissed'].includes(status);

async function fetchReports() {
  const reports = await loadAll(() =>
    supabase
      .from('reports')
      .select('*, reporter:reporter_id(id, name)')
      .order('created_at', { ascending: false })
      .order('id'),
  );
  const names = {};
  await Promise.all(
    Object.entries(TARGETS).map(async ([type, { table, name }]) => {
      const ids = [...new Set(reports.filter((r) => r.target_type === type).map((r) => r.target_id))];
      if (!table || !ids.length) return;
      const { data, error } = await supabase.from(table).select(`id, ${name}`).in('id', ids);
      if (error) throw error;
      data.forEach((row) => {
        names[`${type}-${row.id}`] = row[name] || 'Без назви';
      });
    }),
  );
  return reports.map((report) => ({ ...report, target: names[`${report.target_type}-${report.target_id}`] }));
}

function Report({ report, busy, onStatus, onRemovePost, onRemove }) {
  const { icon, label, tone } = STATUS[report.status] || STATUS.pending;
  const target = TARGETS[report.target_type] || { label: 'оголошення' };
  const isPost = ['job', 'gig', 'resume'].includes(report.target_type);
  return (
    <li className={`${white} flex min-w-0 flex-col gap-4 p-5 sm:p-6`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <Chip icon={icon} tone={tone}>
            {label}
          </Chip>
          <span className="text-[15px] text-[#48655C]">{dayAndTime(report.created_at)}</span>
        </div>
        <button type="button" onClick={onRemove} aria-label="Видалити скаргу" className={`${iconButton} -mt-1.5`}>
          <Trash2 size={19} />
        </button>
      </div>

      <div className="min-w-0">
        <h2 className="text-[20px] font-bold leading-tight">{report.reason}</h2>
        {report.description && (
          <p className="mt-2 whitespace-pre-wrap text-[17px] leading-relaxed text-[#28503F] [overflow-wrap:anywhere]">
            {report.description}
          </p>
        )}
        <p className="mt-2 text-[15px] leading-snug text-[#48655C]">
          {report.reporter?.name ? (
            <Link to={`/profile/${report.reporter.id}`} className="font-semibold text-emerald-700 hover:underline">
              {report.reporter.name}
            </Link>
          ) : (
            'Людина'
          )}{' '}
          скаржиться на {target.label}
        </p>
      </div>

      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 rounded-[20px] bg-[#F2FAF7] py-3 pl-4 pr-3">
        {report.target ? (
          <>
            <Link
              to={`/${target.path}/${report.target_id}`}
              className="card-title min-w-0 flex-[1_1_200px] text-base font-semibold leading-snug [overflow-wrap:anywhere]"
            >
              {report.target}
            </Link>
            {isPost && (
              <button
                type="button"
                onClick={onRemovePost}
                className="press inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-[15px] font-semibold text-[#B4233B] transition hover:bg-[#FFE1E6]"
              >
                <Trash2 size={17} />
                Видалити оголошення
              </button>
            )}
          </>
        ) : (
          <p className="py-1.5 text-base text-[#48655C]">
            {report.target_type === 'review' ? 'Відгук у профілі людини' : 'Цього на сайті вже немає'}
          </p>
        )}
      </div>

      <div role="group" aria-label="Рішення" className="mt-auto grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={busy}
          aria-pressed={report.status === 'approved'}
          onClick={() => onStatus('approved')}
          className="choice choice--decide justify-center"
        >
          <Check size={19} strokeWidth={2.6} className="choice__icon" />
          Вирішено
        </button>
        <button
          type="button"
          disabled={busy}
          aria-pressed={report.status === 'dismissed'}
          onClick={() => onStatus('dismissed')}
          className="choice choice--decide choice--no justify-center"
        >
          <X size={19} strokeWidth={2.6} className="choice__icon" />
          Відхилити
        </button>
      </div>
    </li>
  );
}

function Reports() {
  const { ask, say, fail, log, userId, refreshCounts } = useAdmin();
  const { data: reports, setData, failed, load } = useTabData('reports', fetchReports);
  const [tab, setTab] = useState('new');
  const [busy, setBusy] = useState(null);

  const list = reports || [];
  const fits = (id) => (report) => id === 'all' || (id === 'new' ? isNew(report) : report.status === id);
  const shown = list.filter(fits(tab));
  const count = (id) => list.filter(fits(id)).length;

  const setStatus = async (report, next) => {
    // Повторне натискання повертає скаргу до нових
    const status = report.status === next ? 'pending' : next;
    const done = status !== 'pending';
    const change = {
      status,
      reviewed_by: done ? userId : null,
      reviewed_at: done ? new Date().toISOString() : null,
    };
    setBusy(report.id);
    try {
      mustChange(await supabase.from('reports').update(change).eq('id', report.id).select('id'));
      setData((old) => old.map((item) => (item.id === report.id ? { ...item, ...change } : item)));
      refreshCounts();
      log(`Скарга «${report.reason}»: ${STATUS[status].label.toLowerCase()}`, 'report', report.id);
      const text = { approved: 'Скаргу вирішено', dismissed: 'Скаргу відхилено', pending: 'Скарга знову серед нових' };
      say(text[status], 'success', 3000);
    } catch (error) {
      fail(error);
    }
    setBusy(null);
  };

  const removePost = (report) =>
    ask({
      title: 'Видалити оголошення?',
      text: `«${report.target}» зникне із сайту, а скаргу буде вирішено. Повернути оголошення не вийде.`,
      action: async () => {
        try {
          mustChange(
            await supabase.from(TARGETS[report.target_type].table).delete().eq('id', report.target_id).select('id'),
          );
          log(`Видалено оголошення за скаргою: ${report.target}`, report.target_type, report.target_id);
          setData((old) =>
            old.map((item) => (item.target_id === report.target_id ? { ...item, target: undefined } : item)),
          );
          window.dispatchEvent(new CustomEvent('refresh-jobs'));
          if (report.status === 'approved') say('Оголошення видалено', 'success', 3000);
          else await setStatus(report, 'approved');
        } catch (error) {
          fail(error, 'Не вдалося видалити. Спробуйте ще раз');
        }
      },
    });

  const remove = (report) =>
    ask({
      title: 'Видалити скаргу?',
      text: 'Вона зникне з панелі назавжди. Саме оголошення залишиться на сайті.',
      action: async () => {
        try {
          mustChange(await supabase.from('reports').delete().eq('id', report.id).select('id'));
          setData((old) => old.filter(({ id }) => id !== report.id));
          refreshCounts();
          log(`Видалено скаргу «${report.reason}»`, 'report', report.id);
          say('Скаргу видалено', 'success', 3000);
        } catch (error) {
          fail(error, 'Не вдалося видалити. Спробуйте ще раз');
        }
      },
    });

  return (
    <TabState data={reports} failed={failed} onRetry={load}>
      <Tabs
        label="Які скарги показати"
        value={tab}
        onChange={setTab}
        options={[
          { id: 'new', label: 'Нові', icon: 'star', count: count('new') },
          { id: 'approved', label: 'Вирішені', icon: 'ok', count: count('approved') },
          { id: 'dismissed', label: 'Відхилені', icon: 'no', count: count('dismissed') },
          { id: 'all', label: 'Усі', icon: 'warn', count: list.length },
        ]}
      />
      {shown.length ? (
        <LongList
          key={tab}
          items={shown}
          className="lg:grid-cols-2"
          render={(report) => (
            <Report
              key={report.id}
              report={report}
              busy={busy === report.id}
              onStatus={(status) => setStatus(report, status)}
              onRemovePost={() => removePost(report)}
              onRemove={() => remove(report)}
            />
          )}
        />
      ) : (
        <Nothing>{tab === 'new' ? 'Нових скарг немає' : 'Таких скарг немає'}</Nothing>
      )}
    </TabState>
  );
}

export default Reports;
