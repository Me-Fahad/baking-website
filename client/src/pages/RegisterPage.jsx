import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { User, Mail, Phone, Lock, MapPin, Loader2 } from 'lucide-react';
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

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = resolveRedirectTarget(location.state?.from);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: 'Chattogram',
    password: '',
    confirmPassword: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      return toast.error('Please enter your full name.');
    }
    if (form.password.length < 6) {
      return toast.error('Password must be at least 6 characters.');
    }
    if (form.password !== form.confirmPassword) {
      return toast.error('Passwords do not match.');
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        password: form.password,
      });
      navigate(redirectTo || '/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[78vh] max-w-5xl items-center justify-center px-4 py-12">
      <div className="grid w-full overflow-hidden rounded-[2rem] border border-brand-pink/20 bg-white shadow-soft md:grid-cols-12">
        <div className="hidden flex-col justify-between bg-gradient-to-br from-brand-berry to-brand-pink p-10 text-white md:col-span-5 md:flex">
          <div>
            <img
              src="/logo.png"
              alt="Nayem's Kitchen Diary"
              className="h-20 w-20 rounded-full border-4 border-white/60 object-cover shadow-lg"
            />
            <h2 className="mt-6 font-script text-3xl">Join the Diary!</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/90">
              Create your sweet account for faster checkout, live oven-to-doorstep
              tracking, and easy reordering of your favorite treats.
            </p>
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80">
            Baked Fresh in Chattogram
          </p>
        </div>

        <div className="p-7 sm:p-10 md:col-span-7">
          <h1 className="font-display text-3xl font-bold text-brand-choco">
            Create Account
          </h1>
          <p className="mt-1.5 text-sm text-brand-choco-muted">
            Already have an account?{' '}
            <Link
              to="/login"
              state={redirectTo ? { from: redirectTo } : undefined}
              className="font-bold text-brand-berry hover:underline"
            >
              Sign In
            </Link>
          </p>

          {redirectTo === '/checkout' && (
            <div className="mt-4 rounded-2xl border border-brand-pink/30 bg-brand-blush px-4 py-3 text-xs font-medium text-brand-berry">
              Create your account to finish checkout — your cart items are safely saved!
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                Full Name *
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-pink" />
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Your full name"
                  className="input-bakery pl-11"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-pink" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className="input-bakery pl-11"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-pink" />
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="017XX-XXXXXX"
                  className="input-bakery pl-11"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                Delivery Address (Optional)
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-pink" />
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="House, Road, Area (Chattogram)"
                  className="input-bakery pl-11"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                Password *
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-pink" />
                <input
                  type="password"
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Min 6 characters"
                  className="input-bakery pl-11"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-brand-choco-light">
                Confirm Password *
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-pink" />
                <input
                  type="password"
                  required
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  placeholder="Repeat password"
                  className="input-bakery pl-11"
                />
              </div>
            </div>

            <div className="pt-2 sm:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full !py-3.5 !text-base"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" /> Creating Account...
                  </>
                ) : (
                  'Create Free Account'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
