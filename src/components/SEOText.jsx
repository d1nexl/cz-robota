import { useMemo } from 'react';
import SEO from './SEO';
import SEOLinks from './SEOLinks';
import PageText from './PageText';
import { useJobs } from './contexts/JobsContext';
import { STATIC_PAGES } from '../seo/config';
import { homeText } from '../seo/texts';

function SEOText() {
  const { jobs } = useJobs();
  const text = useMemo(
    () => homeText(jobs.map((job) => ({ ...job, work_type: job.workType, contract_type: job.contractType }))),
    [jobs],
  );
  const { title, description } = STATIC_PAGES['/'];

  return (
    <>
      <SEO title={title} description={description} path="/" />
      <PageText text={text} className="mx-auto w-full max-w-[1232px] px-4 pt-14 sm:px-6" />
      <SEOLinks />
    </>
  );
}

export default SEOText;
