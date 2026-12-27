import Icon3D from './Icon3D';
import { Page } from './page/parts';
import AdText from './post/AdText';
import { ADD_JOB } from '../data/addJob';

// Сюди веде запрошення роботодавцям: вставив текст, перевірив, опублікував
function AddJobPage({ onFill, onStart }) {
  return (
    <Page title={ADD_JOB.title} text={ADD_JOB.subtitle} image="work-big">
      <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section aria-label="Ваше оголошення" className="grid gap-5 rounded-[28px] bg-[#DDF7EC] p-5 sm:p-7">
          <AdText onFill={onFill} rows={7} />
          <p className="border-t border-[#BFE9D8] pt-4 text-[17px] text-[#1E4A3E]">
            Немає готового тексту?{' '}
            <button
              type="button"
              onClick={onStart}
              className="min-h-11 font-semibold text-emerald-800 underline underline-offset-4 hover:text-emerald-950"
            >
              Заповнити самому
            </button>
          </p>
        </section>

        <ol className="grid gap-5 rounded-[28px] bg-white p-5 shadow-[0_10px_30px_-18px_rgba(4,90,72,0.35)] sm:p-7">
          {ADD_JOB.steps.map(({ icon, title, text }) => (
            <li key={title} className="flex items-start gap-4">
              <Icon3D name={icon} className="h-14 w-14 shrink-0" />
              <div className="min-w-0">
                <h2 className="text-[21px] font-bold leading-tight tracking-[-0.02em]">{title}</h2>
                <p className="mt-1 text-[17px] leading-snug text-[#48655C]">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <dl className="mt-9 grid gap-x-8 gap-y-6 md:grid-cols-3">
        {ADD_JOB.questions.map(({ title, text }) => (
          <div key={title}>
            <dt className="text-[19px] font-bold leading-tight tracking-[-0.015em]">{title}</dt>
            <dd className="mt-1.5 text-[17px] leading-relaxed text-[#48655C]">{text}</dd>
          </div>
        ))}
      </dl>
    </Page>
  );
}

export default AddJobPage;
