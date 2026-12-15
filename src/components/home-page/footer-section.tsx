'use client';

import Link from 'next/link';
import {
  Mail,
  Phone,
  MapPin,
  Linkedin,
  Instagram,
  Youtube,
  Globe,
  ArrowUp,
} from 'lucide-react';

export default function FooterSection({
  onScrollTo,
  onOpenLegal,
  onNavigate,
}: {
  onScrollTo: (id: string) => void;
  onOpenLegal: (topic: 'Privacy Policy' | 'Terms and Conditions') => void;
  onNavigate?: (href: string) => void;
}) {
  function backToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <footer className="bn-footer relative overflow-hidden bg-[#094A46] text-[#EAF4F2]">
      {/* Subtle Architectural Blueprint Grid Pattern */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.09]">
        <svg viewBox="0 0 1440 400" className="h-full w-full" preserveAspectRatio="xMidYMax slice">
          <defs>
            <pattern id="bn-footer-grid" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#CFE3E0" strokeWidth="0.7" />
            </pattern>
          </defs>
          <rect width="1440" height="400" fill="url(#bn-footer-grid)" />
          <path
            d="M0 370 L80 370 L80 300 L160 300 L160 370 L210 370 L210 240 L320 240 L320 370 L380 370 L380 280 L480 280 L480 215 L610 215 L610 370 L680 370 L680 265 L820 265 L820 370 L890 370 L890 200 L1020 200 L1020 315 L1140 315 L1140 260 L1270 260 L1270 370 L1440 370"
            fill="none"
            stroke="#EAF4F2"
            strokeWidth="1.2"
          />
        </svg>
      </div>

      <div className="relative mx-auto max-w-7xl px-6 pb-10 pt-20 lg:px-8">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-12">
          {/* Company Logo, Description & Social Icons */}
          <div className="lg:col-span-4">
            <button
              onClick={backToTop}
              className="flex items-center text-left"
              aria-label="Back to top"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm">
                <img
                  src="/images/buildvista-icon.png"
                  alt="BuildVista"
                  className="h-full w-full object-contain"
                />
              </span>
            </button>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#CFE3E0]">
              An integrated AI-powered real estate, architectural planning and construction management platform built to take you from property discovery to move-in.
            </p>

            <div className="mt-6 flex items-center gap-2.5">
              {[
                { name: 'LinkedIn', icon: Linkedin, href: 'https://linkedin.com' },
                { name: 'Instagram', icon: Instagram, href: 'https://instagram.com' },
                { name: 'YouTube', icon: Youtube, href: 'https://youtube.com' },
                { name: 'Website', icon: Globe, href: '#hero' },
              ].map(({ name, icon: Icon, href }) => (
                <a
                  key={name}
                  href={href}
                  target={href.startsWith('http') ? '_blank' : undefined}
                  rel={href.startsWith('http') ? 'noreferrer' : undefined}
                  aria-label={name}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-[#CFE3E0] transition hover:border-[#E85D4A] hover:bg-[#E85D4A] hover:text-white"
                >
                  <Icon size={15} />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#CFE3E0]">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                { label: 'Home', id: 'hero' },
                { label: 'About Us', id: 'about' },
                { label: "What's New", id: 'whats-new' },
                { label: 'Spaces Gallery', id: 'gallery' },
                { label: 'Our Process', id: 'process' },
              ].map((link) => (
                <li key={link.label}>
                  <button
                    onClick={() => onScrollTo(link.id)}
                    className="text-left text-[#EAF4F2]/85 transition hover:text-[#E85D4A]"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Services */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#CFE3E0]">
              Services
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#EAF4F2]/85">
              <li>
                <Link
                  href="/discover"
                  onClick={(e) => {
                    if (onNavigate) {
                      e.preventDefault();
                      onNavigate('/discover');
                    }
                  }}
                  className="text-[#EAF4F2]/85 transition hover:text-[#E85D4A]"
                >
                  AI Property Discovery
                </Link>
              </li>
              <li>
                <Link
                  href="/studio"
                  onClick={(e) => {
                    if (onNavigate) {
                      e.preventDefault();
                      onNavigate('/studio');
                    }
                  }}
                  className="text-[#EAF4F2]/85 transition hover:text-[#E85D4A]"
                >
                  2D &amp; 3D Architectural Planning
                </Link>
              </li>
              <li>
                <button
                  onClick={() => onScrollTo('whats-new')}
                  className="text-left text-[#EAF4F2]/85 transition hover:text-[#E85D4A]"
                >
                  Builder &amp; Material Recommendations
                </button>
              </li>
              <li>
                <button
                  onClick={() => onScrollTo('whats-new')}
                  className="text-left text-[#EAF4F2]/85 transition hover:text-[#E85D4A]"
                >
                  Labour &amp; Cost Estimation
                </button>
              </li>
              <li>
                <button
                  onClick={() => onScrollTo('process')}
                  className="text-left text-[#EAF4F2]/85 transition hover:text-[#E85D4A]"
                >
                  Live Construction Tracking
                </button>
              </li>
            </ul>
          </div>

          {/* Contact Information */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#CFE3E0]">
              Contact Information
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-[#EAF4F2]/85">
              <li className="flex items-start gap-2.5">
                <MapPin size={16} className="mt-0.5 shrink-0 text-[#E85D4A]" />
                <span>BuildNest Architectural Studio, Hyderabad, Telangana</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail size={16} className="shrink-0 text-[#E85D4A]" />
                <a
                  href="mailto:studio@buildnest.example"
                  className="text-[#EAF4F2]/90 hover:text-[#E85D4A]"
                >
                  studio@buildnest.example
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone size={16} className="shrink-0 text-[#E85D4A]" />
                <span>Mon–Sat · 9:30 AM – 6:30 PM IST</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal & Copyright Bar */}
        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/15 pt-8 text-xs text-[#CFE3E0] sm:flex-row">
          <p className="m-0 text-center sm:text-left">
            © {new Date().getFullYear()} BuildNest Studio. All rights reserved. Preliminary AI concepts and estimates require qualified architect verification.
          </p>

          <div className="flex flex-wrap items-center gap-5">
            <button
              onClick={() => onOpenLegal('Privacy Policy')}
              className="text-[#CFE3E0] transition hover:text-[#E85D4A]"
            >
              Privacy Policy
            </button>
            <button
              onClick={() => onOpenLegal('Terms and Conditions')}
              className="text-[#CFE3E0] transition hover:text-[#E85D4A]"
            >
              Terms and Conditions
            </button>
            <button
              onClick={backToTop}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#2B010B] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:border-[#E85D4A] hover:bg-[#E85D4A]"
            >
              Top <ArrowUp size={13} />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
