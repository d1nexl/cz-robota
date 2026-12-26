const bar = 'skeleton rounded-full';

function DetailSkeleton() {
  return (
    <div
      role="status"
      aria-label="Завантажуємо оголошення"
      className="mx-auto grid w-full max-w-[1200px] gap-4 px-3 pb-10 pt-4 sm:px-6 lg:grid-cols-[1fr_360px] xl:gap-6"
    >
      <div className="grid gap-5 rounded-[28px] bg-white p-5 sm:p-7">
        <div className={`${bar} h-9 w-4/5`} />
        <div className={`${bar} h-5 w-2/5`} />
        <div className="flex gap-2">
          <div className={`${bar} h-9 w-24`} />
          <div className={`${bar} h-9 w-32`} />
          <div className={`${bar} h-9 w-20`} />
        </div>
        <div className={`${bar} h-11 w-3/5`} />
        <div className="skeleton h-44 rounded-[24px]" />
        <div className="skeleton h-64 rounded-[24px]" />
      </div>
      <div className="hidden content-start gap-4 lg:grid">
        <div className="skeleton h-56 rounded-[28px]" />
        <div className="skeleton h-36 rounded-[28px]" />
      </div>
    </div>
  );
}

export default DetailSkeleton;
