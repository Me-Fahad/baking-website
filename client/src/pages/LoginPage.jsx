import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

function resolveRedirectTarget(stateFrom) {
  const candidate =
    typeof stateFrom === 'string'
      ? stateFrom
      : stateFrom?.pathname
      ? `${stateFrom.pathname}${stateFrom.search || ''}`
      : null;
  if (candidate && candidate.startsWith('/') && !candidate.startsWith('//')) {
    return candidate;
  }
  return null;
}

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = resolveRedirectTarget(location.state?.from);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedInUser = await login(email.trim(), password);
      const isStaff =
        loggedInUser.role === 'admin' || loggedInUser.role === 'superadmin';
      if (isStaff && (!redirectTo || redirectTo === '/dashboard')) {
        navigate('/admin', { replace: true });
      } else if (redirectTo) {
        navigate(redirectTo, { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      toast.error(err.friendlyMessage || 'Invalid credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-5xl items-center justify-center px-4 py-12">
      <div className="grid w-full overflow-hidden rounded-[2rem] border border-brand-pink/20 bg-white shadow-soft md:grid-cols-12">
        {/* Decorative Side */}
        <div className="hidden flex-col justify-between bg-gradient-to-br from-brand-berry to-brand-pink p-10 text-white md:col-span-5 md:flex">
          <div>
            <img
              src="/logo.png"
              alt="Nayem's Kitchen Diary"
              className="h-20 w-20 rounded-full border-4 border-white/60 object-cover shadow-lg"
            />
            <h2 className="mt-6 font-script text-3xl">Welcome Back!</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/90">
              Sign in to track your fresh orders, save delivery addresses, and unlock
              exclusive sweet celebration offers.
            </p>
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80">
            Fresh • Delicious • Sweet • Tasty
          </p>
        </div>

        {/* Form Side */}
        <div className="p-7 sm:p-10 md:col-span-7">
          <h1 className="font-display text-3xl font-bold text-brand-choco">
            Sign In
          </h1>
          <p className="mt-1.5 text-sm text-brand-choco-muted">
            New to Nayem&apos;s Kitchen Diary?{' '}
            <Link
              to="/register"
              state={redirectTo ? { from: redirectTo } : undefined}
              className="font-bold text-brand-berry hover:underline"
            >
              Create an account
            </Link>
          </p>

          {redirectTo === '/checkout' && (
            <div className="mt-4 rounded-2xl border border-brand-pink/30 bg-brand-blush px-4 py-3 text-xs font-medium text-brand-berry">
              Please sign in or create an account to complete your order. Your cart items
              are saved!
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-pink" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-bakery pl-11"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-pink" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input-bakery pl-11 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-choco-muted hover:text-brand-berry"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full !py-3.5 !text-base"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" /> Signing In...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          {/* Seeded quick-reference note */}
          <div className="mt-7 rounded-2xl bg-brand-blush p-4 text-xs text-brand-choco-muted">
            <p className="font-bold text-brand-berry">Seeded Test Accounts (after npm run seed):</p>
            <p className="mt-1 font-mono text-[11px]">
              Super Admin: superadmin@nayemskitchendiary.com / SuperAdmin@123
            </p>
            <p className="font-mono text-[11px]">
              Admin: admin@nayemskitchendiary.com / Admin@123
            </p>
            <p className="font-mono text-[11px]">
              Customer: customer@nayemskitchendiary.com / Customer@123
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
