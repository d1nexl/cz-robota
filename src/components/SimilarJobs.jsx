import JobCard from './JobCard';

function SimilarJobs({ jobs = [], currentJobId }) {
  const similar = jobs.filter((job) => job.id !== currentJobId).slice(0, 4);
  if (!similar.length) return null;

  return (
    <section className="mt-12">
      <h2 className="mb-5 font-display text-2xl font-bold tracking-[-0.03em] text-ink sm:text-[28px]">
        Схожі вакансії
      </h2>
      <div
        className={`grid grid-cols-1 gap-[18px] md:grid-cols-2 ${
          similar.length > 3 ? 'xl:grid-cols-4' : 'lg:grid-cols-3'
        }`}
      >
        {similar.map((job) => (
          <JobCard key={job.id} job={job} />
        ))}
      </div>
    </section>
  );
}

export default SimilarJobs;
