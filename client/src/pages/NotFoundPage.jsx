import { Link } from 'react-router-dom';
import { CakeSlice, ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-brand-pink-soft text-brand-berry">
        <CakeSlice className="h-10 w-10" />
      </div>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-pink">
        404 Page Not Found
      </p>
      <h1 className="mt-2 font-display text-4xl font-bold text-brand-choco">
        Someone ate this slice!
      </h1>
      <p className="mt-3 text-sm text-brand-choco-muted">
        The page you&apos;re looking for doesn&apos;t exist. Head back to our fresh bakery menu.
      </p>
      <Link to="/" className="btn-primary mt-7">
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </Link>
    </div>
  );
}
