import SEO from './SEO';
import { PageError } from './page/parts';

// База чи інтернет не відповіли. Оголошення на місці, тож не кажемо «не знайдено»
// і не просимо Google прибрати сторінку з пошуку (noindex)
function LoadFailed({ path, onRetry }) {
  return (
    <>
      {path && <SEO path={path} />}
      <main className="mx-auto grid min-h-[70vh] w-full max-w-[1232px] place-items-center px-4 pt-24 text-ink">
        <PageError onRetry={onRetry} />
      </main>
    </>
  );
}

export default LoadFailed;
