import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Clock, Heart, Instagram, Facebook } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

export default function Footer() {
  const { settings } = useSettings();

  return (
    <footer className="mt-20 border-t border-brand-pink/20 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-3">
              <img
                src="/logo.png"
                alt="Nayem's Kitchen Diary"
                className="h-14 w-14 rounded-full border-2 border-brand-pink/35 object-cover"
              />
              <div>
                <p className="font-script text-xl text-brand-choco">
                  {settings.storeName}
                </p>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-brand-berry">
                  {settings.tagline}
                </p>
              </div>
            </Link>
            <p className="text-sm leading-relaxed text-brand-choco-muted">
              Handcrafted small-batch cakes, cupcakes, chewy cookies, and flaky French
              pastries baked fresh with pure butter, love, and premium ingredients.
            </p>
            <div className="flex items-center gap-2.5">
              <a
                href="#facebook"
                aria-label="Facebook"
                onClick={(e) => e.preventDefault()}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-blush text-brand-berry transition hover:bg-brand-pink hover:text-white"
              >
                <Facebook className="h-4 w-4" />
              </a>
              <a
                href="#instagram"
                aria-label="Instagram"
                onClick={(e) => e.preventDefault()}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-blush text-brand-berry transition hover:bg-brand-pink hover:text-white"
              >
                <Instagram className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="mb-4 text-base font-bold text-brand-choco">Explore Menu</h4>
            <ul className="space-y-2.5 text-sm text-brand-choco-muted">
              {['Cakes', 'Cupcakes', 'Cookies', 'Pastries', 'Custom Orders'].map(
                (cat) => (
                  <li key={cat}>
                    <Link
                      to={`/shop?category=${encodeURIComponent(cat)}`}
                      className="transition hover:text-brand-berry"
                    >
                      {cat}
                    </Link>
                  </li>
                )
              )}
            </ul>
          </div>

          {/* Customer Care */}
          <div>
            <h4 className="mb-4 text-base font-bold text-brand-choco">Customer Care</h4>
            <ul className="space-y-2.5 text-sm text-brand-choco-muted">
              <li>
                <Link to="/shop" className="transition hover:text-brand-berry">
                  Full Bakery Menu
                </Link>
              </li>
              <li>
                <Link to="/cart" className="transition hover:text-brand-berry">
                  My Order Box
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="transition hover:text-brand-berry">
                  Track My Order
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition hover:text-brand-berry">
                  Member Sign In
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="mb-4 text-base font-bold text-brand-choco">Visit Our Kitchen</h4>
            <ul className="space-y-3 text-sm text-brand-choco-muted">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-pink" />
                <span>{settings.storeAddress}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-brand-pink" />
                <span>{settings.contactPhone}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-brand-pink" />
                <span className="break-all">{settings.contactEmail}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-brand-pink" />
                <span>{settings.openingHours}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-brand-pink/15 pt-6 text-center text-xs text-brand-choco-muted sm:flex-row sm:text-left">
          <div className="space-y-1">
            <p>
              © {new Date().getFullYear()} {settings.storeName}. Made with{' '}
              <Heart className="inline h-3.5 w-3.5 fill-brand-pink text-brand-pink" /> in
              Chattogram.
            </p>
            <p className="text-[11px] text-brand-choco-muted/85">
              Developed by{' '}
              <span className="font-semibold text-brand-berry">
                Foisal Islam Fahad
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
            <span className="rounded-full bg-brand-blush px-3 py-1 font-semibold text-brand-berry">
              bKash
            </span>
            <span className="rounded-full bg-brand-blush px-3 py-1 font-semibold text-brand-berry">
              Nagad
            </span>
            <span className="rounded-full bg-brand-blush px-3 py-1 font-semibold text-brand-berry">
              Rocket
            </span>
            <span className="rounded-full bg-brand-blush px-3 py-1 font-semibold text-brand-berry">
              SSLCommerz
            </span>
            <span className="rounded-full bg-brand-blush px-3 py-1 font-semibold text-brand-choco">
              Cash on Delivery
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
