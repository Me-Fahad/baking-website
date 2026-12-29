import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  User,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  Sparkles,
  Store,
} from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/shop', label: 'Shop Menu' },
  { to: '/shop?category=Cakes', label: 'Cakes' },
  { to: '/shop?category=Custom%20Orders', label: 'Custom Orders' },
];

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { itemCount, openDrawer } = useCart();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleLogout = async () => {
    setDropdownOpen(false);
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40">
      {/* Top promo / store closed banner */}
      {!settings.isStoreOpen ? (
        <div className="bg-brand-choco px-4 py-2 text-center text-xs font-medium text-white">
          <span className="inline-flex items-center gap-1.5">
            <Store className="h-3.5 w-3.5 text-brand-pink-light" />
            {settings.closedMessage}
          </span>
        </div>
      ) : (
        settings.promoBanner?.enabled &&
        settings.promoBanner?.text && (
          <div className="bg-gradient-to-r from-brand-berry via-brand-berry-light to-brand-berry px-3 py-2 text-center text-[11px] font-medium leading-snug text-white sm:px-4 sm:text-xs">
            <span className="inline-flex flex-wrap items-center justify-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-brand-pink-soft" />
              <span>{settings.promoBanner.text}</span>
              {settings.promoBanner.code && (
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold tracking-wider">
                  {settings.promoBanner.code}
                </span>
              )}
            </span>
          </div>
        )
      )}

      {/* Main navigation bar */}
      <nav className="border-b border-brand-pink/15 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <Link
            to="/"
            className="flex min-w-0 items-center gap-2.5 transition-transform hover:scale-[1.01] sm:gap-3"
          >
            <img
              src="/logo.png"
              alt="Nayem's Kitchen Diary"
              className="h-10 w-10 shrink-0 rounded-full border-2 border-brand-pink/35 object-cover shadow-sm sm:h-12 sm:w-12"
            />
            <div className="min-w-0 leading-normal">
              <span className="block truncate font-script text-lg leading-[1.3] text-brand-choco sm:text-xl xl:text-2xl">
                Nayem&apos;s Kitchen Diary
              </span>
              <span className="mt-0.5 hidden whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-berry sm:block xl:tracking-[0.2em]">
                Fresh • Delicious • Sweet • Tasty
              </span>
            </div>
          </Link>

          {/* Desktop Links */}
          <div className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.label}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                    isActive && !link.to.includes('?')
                      ? 'bg-brand-pink-soft text-brand-berry'
                      : 'text-brand-choco-light hover:bg-brand-blush hover:text-brand-berry'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </div>

          {/* Right actions */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {/* Cart button */}
            <button
              type="button"
              onClick={openDrawer}
              aria-label="Open cart"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-brand-pink/25 bg-brand-blush text-brand-berry transition hover:border-brand-pink hover:bg-brand-pink-soft"
            >
              <ShoppingBag className="h-5 w-5" />
              {itemCount > 0 && (
                <motion.span
                  key={itemCount}
                  initial={{ scale: 0.6 }}
                  animate={{ scale: 1 }}
                  className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-berry px-1 text-[11px] font-bold text-white shadow-sm"
                >
                  {itemCount}
                </motion.span>
              )}
            </button>

            {/* Auth controls */}
            {isAuthenticated ? (
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setDropdownOpen((v) => !v)}
                  className="flex items-center gap-2 rounded-full border border-brand-pink/25 bg-brand-blush py-1.5 pl-1.5 pr-3 text-sm font-semibold text-brand-choco transition hover:border-brand-pink"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-berry text-xs font-bold text-white">
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </span>
                  <span className="hidden max-w-[100px] truncate sm:block">
                    {user?.name?.split(' ')[0]}
                  </span>
                </button>

                <AnimatePresence>
                  {dropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.97 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-brand-pink/20 bg-white py-2 shadow-soft"
                    >
                      <div className="border-b border-brand-pink/15 px-4 pb-2.5 pt-1">
                        <p className="truncate text-sm font-bold text-brand-choco">
                          {user?.name}
                        </p>
                        <p className="truncate text-xs text-brand-choco-muted">
                          {user?.email}
                        </p>
                        <span className="mt-1.5 inline-block rounded-full bg-brand-pink-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-berry">
                          {user?.role}
                        </span>
                      </div>
                      <Link
                        to="/dashboard"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-brand-choco hover:bg-brand-blush"
                      >
                        <User className="h-4 w-4 text-brand-berry" />
                        My Account & Orders
                      </Link>
                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-brand-berry hover:bg-brand-blush"
                        >
                          <ShieldCheck className="h-4 w-4" />
                          {user?.role === 'superadmin'
                            ? 'Super Admin Panel'
                            : 'Admin Dashboard'}
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  to="/login"
                  className="rounded-full px-4 py-2 text-sm font-semibold text-brand-berry transition hover:bg-brand-blush"
                >
                  Log In
                </Link>
                <Link to="/register" className="btn-primary !px-5 !py-2">
                  Sign Up
                </Link>
              </div>
            )}

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-brand-pink/25 text-brand-choco lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-brand-pink/15 bg-white lg:hidden"
            >
              <div className="space-y-1 px-4 py-4">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.label}
                    to={link.to}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-xl px-4 py-2.5 text-sm font-semibold text-brand-choco hover:bg-brand-blush hover:text-brand-berry"
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  to="/cart"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-xl px-4 py-2.5 text-sm font-semibold text-brand-choco hover:bg-brand-blush"
                >
                  View Cart ({itemCount})
                </Link>
                {isAuthenticated ? (
                  <>
                    <Link
                      to="/dashboard"
                      onClick={() => setMobileOpen(false)}
                      className="block rounded-xl px-4 py-2.5 text-sm font-semibold text-brand-choco hover:bg-brand-blush"
                    >
                      My Account & Orders
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setMobileOpen(false)}
                        className="block rounded-xl px-4 py-2.5 text-sm font-bold text-brand-berry hover:bg-brand-blush"
                      >
                        Admin Dashboard
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="block w-full rounded-xl px-4 py-2.5 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
                    >
                      Sign Out
                    </button>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="btn-outline !py-2.5"
                    >
                      Log In
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="btn-primary !py-2.5"
                    >
                      Sign Up
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
}
