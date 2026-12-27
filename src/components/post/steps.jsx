import { HandCoins, Heart, HeartPulse, Laptop } from 'lucide-react';
import Icon3D from '../Icon3D';
import { industryLook } from '../../utils/industryLook';
import { formatKc } from '../../utils/salary';
import DateRangePicker from './DateRangePicker';
import {
  Choices,
  CityField,
  ContactsField,
  Description,
  Group,
  MoneyInput,
  PhotoField,
  SalaryRange,
  Segmented,
  Switch,
  TagsField,
  TextField,
  YesNo,
} from './fields';
import { salaryProblem } from './model';
import * as options from './options';

// На HPP медстраховку платить роботодавець, тому ставимо «Так» самі.
// Передумали щодо HPP: прибираємо, бо на інших договорах буває по-різному
const insuranceFor = (contractType, form) => {
  if (contractType === 'hpp') return { medicalInsurance: true };
  return form.contractType === 'hpp' ? { medicalInsurance: null } : {};
};

const text = (set, key) => (event) => set({ [key]: event.target.value });

function Industries({ value, onChange, error }) {
  return (
    <Group label="Галузь" error={error}>
      <div className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-3 sm:grid-cols-5">
        {options.INDUSTRIES.map(({ id, label }) => {
          const { icon, tone } = industryLook(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={value === id}
              onClick={() => onChange(id)}
              className="choice choice--tile group"
            >
              <span className={`choice__tile ${tone}`}>
                <Icon3D name={icon} className="h-12 w-12" />
              </span>
              {label}
            </button>
          );
        })}
      </div>
    </Group>
  );
}

function Salary({ form, set, error, label }) {
  const problem = form.salaryFrom ? salaryProblem(form) : null;
  const sum = Number(form.salaryTo || form.salaryFrom);
  return (
    <Group label={label} error={problem ? '' : error}>
      <Segmented
        label="За який час"
        options={options.SALARY_PERIODS}
        value={form.salaryPeriod}
        onChange={(salaryPeriod) => set({ salaryPeriod }, 'salary')}
      />
      <SalaryRange
        form={form}
        set={(patch) => set(patch, 'salary')}
        invalid={Boolean(error)}
        example={form.salaryPeriod === 'hour' ? ['150', '180'] : ['35 000', '42 000']}
      />
      {/* Поки сума ще набирається, підказуємо спокійно, а не помилкою */}
      {problem?.switchTo ? (
        <p
          data-error={error ? 'true' : undefined}
          className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[18px] bg-[#FFF1D6] py-2 pl-4 pr-2 text-[15px]"
        >
          <span className="min-w-0 flex-1">{problem.text}</span>
          <button
            type="button"
            onClick={() => set({ salaryPeriod: problem.switchTo }, 'salary')}
            className="press min-h-11 rounded-[14px] bg-white px-4 font-semibold text-emerald-800"
          >
            {problem.action}
          </button>
        </p>
      ) : problem && error ? (
        <p data-error="true" className="text-[15px] font-medium text-[#B4233B]">
          {problem.text}
        </p>
      ) : form.salaryPeriod === 'hour' && !problem && sum > 0 ? (
        <p className="text-[15px] text-[#48655C]">
          Приблизно {formatKc(sum * 168)} за місяць, якщо працювати повний день
        </p>
      ) : null}
    </Group>
  );
}

function Housing({ form, set, errors }) {
  return (
    <div className="grid gap-4">
      <Group label="Житло" error={errors.housing}>
        <Choices options={options.HOUSING} value={form.housing} onChange={(housing) => set({ housing })} />
      </Group>
      {form.housing === 'provide' && (
        <Group label="Скільки коштує житло" error={errors.housingPaymentType}>
          <div className="flex flex-wrap items-center gap-2.5">
            <Segmented
              label="Скільки коштує житло"
              options={options.HOUSING_PAYMENT}
              value={form.housingPaymentType}
              onChange={(housingPaymentType) => set({ housingPaymentType })}
            />
            {form.housingPaymentType === 'paid' && (
              <Segmented
                label="Оплата житла"
                options={options.HOUSING_PERIODS}
                value={form.housingPricePeriod}
                onChange={(housingPricePeriod) => set({ housingPricePeriod })}
              />
            )}
          </div>
          {form.housingPaymentType === 'paid' && (
            <Group error={errors.housingPrice}>
              <MoneyInput
                value={form.housingPrice}
                onChange={(housingPrice) => set({ housingPrice })}
                invalid={Boolean(errors.housingPrice)}
                aria-label="Ціна житла"
                placeholder={form.housingPricePeriod === 'day' ? '200' : '4 500'}
              />
            </Group>
          )}
        </Group>
      )}
      {form.housing === 'help' && (
        <TextField
          label="Як допоможете"
          hint="коротко"
          maxLength={40}
          value={form.housingNote}
          onChange={text(set, 'housingNote')}
          placeholder="Підкажемо гуртожиток поруч"
        />
      )}
    </div>
  );
}

const JOB_TEMPLATE = `Що робити:
• 

Умови:
• 

Що потрібно:
• `;

const RESUME_TEMPLATE = `Що вмію:
• 

Мій досвід:
• 

Коли можу почати:
• `;

const GIG_TEMPLATE = `Що зробити:
• 

Що взяти з собою:
• `;

function JobAbout({ form, set, errors }) {
  return (
    <>
      <TextField
        label="Кого шукаєте"
        value={form.title}
        error={errors.title}
        maxLength={120}
        onChange={text(set, 'title')}
        placeholder="Складський працівник"
      />
      <Industries value={form.industry} error={errors.industry} onChange={(industry) => set({ industry })} />
      <CityField value={form.city} error={errors.city} onChange={(city) => set({ city })} />
      <TextField
        label="Назва компанії"
        value={form.company}
        error={errors.company}
        onChange={text(set, 'company')}
        placeholder="Як вона підписана в договорі"
      />
      <Group label="Хто ви" error={errors.workType}>
        <Choices options={options.WORK_TYPES} value={form.workType} onChange={(workType) => set({ workType })} />
      </Group>
      <Switch
        icon={Laptop}
        label="Віддалена робота"
        hint="Працювати можна з дому"
        checked={form.remote}
        onChange={(remote) => set({ remote })}
      />
    </>
  );
}

function JobTerms({ form, set, errors }) {
  return (
    <>
      <Salary label="Зарплата" form={form} set={set} error={errors.salary} />
      <Group label="Графік" error={errors.schedule}>
        <Choices options={options.SCHEDULES} value={form.schedule} onChange={(schedule) => set({ schedule })} />
      </Group>
      <Housing form={form} set={set} errors={errors} />
      <Group label="Договір" hint="якщо знаєте">
        <Choices
          optional
          options={options.CONTRACTS}
          value={form.contractType}
          onChange={(contractType) => set({ contractType, ...insuranceFor(contractType, form) })}
        />
      </Group>
      <Group label="Що ще пропонуєте" hint="за бажанням">
        <div className="divide-y divide-[#DCEEE7] rounded-[22px] bg-[#F2FAF7] px-4 py-1">
          <YesNo
            icon={HeartPulse}
            label="Медстраховка"
            value={form.medicalInsurance}
            onChange={(medicalInsurance) => set({ medicalInsurance })}
          />
          <YesNo icon={HandCoins} label="Аванси" value={form.advances} onChange={(advances) => set({ advances })} />
          <YesNo icon={Heart} label="Беремо пари" value={form.couples} onChange={(couples) => set({ couples })} />
        </div>
      </Group>
    </>
  );
}

function JobPeople({ form, set, errors }) {
  return (
    <>
      <Description
        value={form.description}
        error={errors.description}
        onChange={(description) => set({ description })}
        placeholder="Що робити, які умови, коли можна почати"
        template={JOB_TEMPLATE}
      />
      <Group label="Досвід" hint="за бажанням">
        <Choices optional options={options.EXPERIENCE} value={form.experience} onChange={(experience) => set({ experience })} />
      </Group>
      <Group label="Чеська мова" hint="за бажанням">
        <Choices optional options={options.LANGUAGES} value={form.language} onChange={(language) => set({ language })} />
      </Group>
      <Group label="Для кого" hint="за бажанням">
        <Choices
          optional
          options={options.AUDIENCE}
          value={form.genderAudience}
          onChange={(genderAudience) => set({ genderAudience })}
        />
      </Group>
      <PhotoField preview={form.imagePreview} onChange={set} />
      <TagsField
        label="Мітки"
        hint="видно на картці"
        value={form.tags}
        onChange={(tags) => set({ tags })}
        placeholder="Своя мітка"
        ideas={['Терміново', 'Довозимо на роботу', 'Обіди', 'Нічні зміни']}
      />
    </>
  );
}

function ResumeAbout({ form, set, errors }) {
  return (
    <>
      <TextField
        label="Яку роботу шукаєте"
        value={form.title}
        error={errors.title}
        maxLength={120}
        onChange={text(set, 'title')}
        placeholder="Водій, кухар, оператор"
      />
      <TextField
        label="Ваше ім'я"
        value={form.company}
        error={errors.company}
        autoComplete="name"
        onChange={text(set, 'company')}
        placeholder="Як до вас звертатись"
      />
      <CityField value={form.city} error={errors.city} onChange={(city) => set({ city })} />
    </>
  );
}

function ResumeSkills({ form, set, errors }) {
  return (
    <>
      <Salary label="Скільки хочете заробляти" form={form} set={set} error={errors.salary} />
      <Group label="Графік" error={errors.schedule}>
        <Choices options={options.SCHEDULES} value={form.schedule} onChange={(schedule) => set({ schedule })} />
      </Group>
      <Group label="Досвід" error={errors.experience}>
        <Choices options={options.EXPERIENCE} value={form.experience} onChange={(experience) => set({ experience })} />
      </Group>
      <Group label="Чеська мова" error={errors.language}>
        <Choices options={options.LANGUAGES} value={form.language} onChange={(language) => set({ language })} />
      </Group>
      <Group label="Освіта" error={errors.education}>
        <Choices options={options.EDUCATION} value={form.education} onChange={(education) => set({ education })} />
      </Group>
    </>
  );
}

function ResumeStory({ form, set, errors }) {
  return (
    <>
      <Description
        value={form.description}
        error={errors.description}
        onChange={(description) => set({ description })}
        placeholder="Де працювали, що вмієте, коли можете почати"
        template={RESUME_TEMPLATE}
      />
      <TagsField
        label="Навички"
        hint="видно на картці"
        value={form.tags}
        onChange={(tags) => set({ tags })}
        placeholder="Своя навичка"
        ideas={['Права категорії B', 'Навантажувач', 'Зварювання', 'Своє авто', 'Англійська']}
      />
    </>
  );
}

function GigAbout({ form, set, errors }) {
  return (
    <>
      <TextField
        label="Що треба зробити"
        value={form.title}
        error={errors.title}
        maxLength={120}
        onChange={text(set, 'title')}
        placeholder="Допомогти з переїздом"
      />
      <CityField value={form.city} error={errors.city} onChange={(city) => set({ city })} />
      <Group label="Коли" error={errors.startDate}>
        <DateRangePicker
          start={form.startDate}
          end={form.endDate}
          onChange={(startDate, endDate) => set({ startDate, endDate })}
        />
      </Group>
      <TextField
        label="Ваше ім'я або назва"
        value={form.company}
        onChange={text(set, 'company')}
        placeholder="Як до вас звертатись"
      />
      <Switch
        icon={Laptop}
        label="Можна зробити онлайн"
        hint="Приїжджати не потрібно"
        checked={form.remote}
        onChange={(remote) => set({ remote })}
      />
    </>
  );
}

function GigPay({ form, set, errors }) {
  return (
    <>
      <Group label="Оплата" error={errors.salary}>
        <Segmented
          label="За що платите"
          options={options.GIG_PAY}
          value={form.salaryType}
          onChange={(salaryType) => set({ salaryType })}
        />
        <SalaryRange
          form={form}
          set={(patch) => set(patch, 'salary')}
          invalid={Boolean(errors.salary)}
          example={form.salaryType === 'hour' ? ['200', '250'] : ['1 500', '2 000']}
        />
      </Group>
      <Group label="Коли заплатите">
        <Choices
          options={options.PAYMENT_TIMING}
          value={form.paymentTiming}
          onChange={(paymentTiming) => set({ paymentTiming })}
        />
      </Group>
      <Group label="Дорога">
        <Choices options={options.TRANSPORT} value={form.transport} onChange={(transport) => set({ transport })} />
      </Group>
    </>
  );
}

function GigStory({ form, set, errors }) {
  return (
    <>
      <Description
        value={form.description}
        error={errors.description}
        onChange={(description) => set({ description })}
        placeholder="Що саме зробити, скільки людей треба, що взяти з собою"
        template={GIG_TEMPLATE}
      />
      <TagsField
        label="Мітки"
        hint="видно на картці"
        value={form.tags}
        onChange={(tags) => set({ tags })}
        placeholder="Своя мітка"
        ideas={['Терміново', 'Без досвіду', 'Потрібне авто', 'Обід']}
      />
    </>
  );
}

function Contacts({ form, set, errors }) {
  return (
    <ContactsField
      contacts={form.contacts}
      error={errors.contacts}
      rowErrors={errors.contactRows}
      onChange={(contacts) => set({ contacts }, 'contactRows')}
    />
  );
}

export const STEPS = {
  job: [
    ['Робота', JobAbout],
    ['Оплата й житло', JobTerms],
    ['Опис', JobPeople],
    ['Контакти', Contacts],
  ],
  resume: [
    ['Про вас', ResumeAbout],
    ['Оплата й досвід', ResumeSkills],
    ['Опис', ResumeStory],
    ['Контакти', Contacts],
  ],
  gig: [
    ['Що й коли', GigAbout],
    ['Оплата', GigPay],
    ['Опис', GigStory],
    ['Контакти', Contacts],
  ],
};
