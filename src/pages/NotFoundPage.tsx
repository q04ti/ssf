import { Link } from 'react-router-dom';
import { NotFound } from '../components/Illustrations';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { ui } from '../lib/ui';

export function NotFoundPage() {
  useDocumentTitle('Page not found | SSF Unit Hub');
  return (
    <main className="mx-auto max-w-xl px-4 py-16 text-center">
      <NotFound className="mx-auto mb-6 h-auto w-56" />
      <h1 className="text-2xl font-bold text-ssf-ink">Page not found</h1>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ssf-muted">
        The page you are looking for does not exist or has moved.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/" className={ui.btnPrimary}>
          Go home
        </Link>
        <Link to="/units" className={ui.btnSecondary}>
          Find a unit
        </Link>
      </div>
    </main>
  );
}
