'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChevronDown, Menu, X } from 'lucide-react';

const HOME_DROPDOWN_ITEMS = [
  { label: 'About', target: 'about' },
  { label: 'Features', target: 'whats-new' },
  { label: 'Gallery', target: 'gallery' },
  { label: 'Compare', target: 'comparison' },
  { label: 'Process', target: 'process' },
];

const ROUTE_LINKS = [
  { label: 'Discover', href: '/discover' },
  { label: 'Buy Plots', href: '/plots' },
  { label: 'Buy Villas', href: '/villas' },
  { label: 'Sell a Property', href: '/sell' },
  { label: 'Building Studio', href: '/studio' },
  { label: 'My Projects', href: '/projects' },
];

export default function HomeNavbar({
  onScrollTo,
}: {
  onScrollTo: (id: string) => void;
  onOpenConnect?: () => void;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [homeDropdownOpen, setHomeDropdownOpen] = useState(false);
  const [mobileHomeOpen, setMobileHomeOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('hero');

  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dropdownWrapperRef = useRef<HTMLDivElement>(null);
  const homeButtonRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Track currently visible Home section so the dropdown highlights it
  useEffect(() => {
    const ids = ['hero', ...HOME_DROPDOWN_ITEMS.map((item) => item.target)];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      {
        rootMargin: '-20% 0px -45% 0px',
        threshold: [0.05, 0.25, 0.5],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Close dropdown on outside click/touch or Escape key
  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      if (
        dropdownWrapperRef.current &&
        !dropdownWrapperRef.current.contains(e.target as Node)
      ) {
        setHomeDropdownOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && homeDropdownOpen) {
        setHomeDropdownOpen(false);
        homeButtonRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [homeDropdownOpen]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  function openDropdown() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setHomeDropdownOpen(true);
  }

  function scheduleCloseDropdown() {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setHomeDropdownOpen(false);
    }, 120);
  }

  function goSection(id: string) {
    setMobileOpen(false);
    setHomeDropdownOpen(false);
    setActiveSection(id);
    onScrollTo(id);
  }

  function handleTriggerKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHomeDropdownOpen(true);
      requestAnimationFrame(() => itemRefs.current[0]?.focus());
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (!homeDropdownOpen) {
        e.preventDefault();
        setHomeDropdownOpen(true);
      }
    } else if (e.key === 'Escape') {
      setHomeDropdownOpen(false);
    }
  }

  function handleMenuItemKeyDown(
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (idx + 1) % HOME_DROPDOWN_ITEMS.length;
      itemRefs.current[next]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (idx === 0) {
        setHomeDropdownOpen(false);
        homeButtonRef.current?.focus();
      } else {
        itemRefs.current[idx - 1]?.focus();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setHomeDropdownOpen(false);
      homeButtonRef.current?.focus();
    }
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#CFE3E0] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-[76px] max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Company Icon Only */}
        <button
          onClick={() => goSection('hero')}
          className="flex shrink-0 items-center text-left transition hover:opacity-85"
          aria-label="BuildVista Home"
        >
          <img
            src="/images/buildvista-icon.png"
            alt="BuildVista"
            className="h-11 w-11 object-contain"
          />
        </button>

        {/* Center: Clean Horizontal Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden h-full items-center gap-5 xl:gap-7 lg:flex"
        >
          {/* Home Dropdown Wrapper (keeps dropdown open while moving cursor) */}
          <div
            ref={dropdownWrapperRef}
            className="relative flex h-full items-center"
            onMouseEnter={openDropdown}
            onMouseLeave={scheduleCloseDropdown}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                setHomeDropdownOpen(false);
              }
            }}
          >
            <button
              ref={homeButtonRef}
              type="button"
              onClick={() => {
                if (homeDropdownOpen) {
                  goSection('hero');
                } else {
                  setHomeDropdownOpen(true);
                }
              }}
              onKeyDown={handleTriggerKeyDown}
              aria-expanded={homeDropdownOpen}
              aria-haspopup="menu"
              className="group relative flex h-full items-center gap-1.5 text-[14px] font-semibold text-[#0E8C84] transition-colors hover:text-[#0E8C84]"
            >
              <span>Home</span>
              <ChevronDown
                size={14}
                strokeWidth={2.2}
                className={`transition-transform duration-200 ${
                  homeDropdownOpen ? 'rotate-180 text-[#E85D4A]' : 'text-[#0E8C84]'
                }`}
              />
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 right-0 h-[3px] origin-left scale-x-100 rounded-t-full bg-[#0E8C84] transition-transform duration-200"
              />
            </button>

            {/* Animated Dropdown Menu (with hover bridge padding) */}
            <div
              role="menu"
              aria-label="Home page sections"
              className={`absolute left-0 top-full w-52 pt-2 transition-all duration-200 ease-out ${
                homeDropdownOpen
                  ? 'pointer-events-auto translate-y-0 opacity-100'
                  : 'pointer-events-none -translate-y-2 opacity-0'
              }`}
            >
              <div className="overflow-hidden rounded-2xl border border-[#CFE3E0] bg-white p-1.5 shadow-[0_18px_40px_rgba(14,140,132,0.14)]">
                {HOME_DROPDOWN_ITEMS.map((item, idx) => {
                  const isActive = activeSection === item.target;
                  return (
                    <button
                      key={item.target}
                      ref={(el) => {
                        itemRefs.current[idx] = el;
                      }}
                      role="menuitem"
                      tabIndex={homeDropdownOpen ? 0 : -1}
                      onClick={() => goSection(item.target)}
                      onKeyDown={(e) => handleMenuItemKeyDown(e, idx)}
                      className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-[13px] font-medium transition ${
                        isActive
                          ? 'bg-[#EAF4F2] font-semibold text-[#0E8C84]'
                          : 'text-[#152423] hover:bg-[#EAF4F2]/80 hover:text-[#E85D4A]'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span
                        className={`h-1.5 w-1.5 rounded-full transition-opacity ${
                          isActive ? 'bg-[#0E8C84] opacity-100' : 'bg-[#E85D4A] opacity-0'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Standard Horizontal Route Links with Animated Underline */}
          {ROUTE_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group relative flex h-full items-center whitespace-nowrap text-[14px] font-medium text-[#48605E] transition-colors hover:text-[#152423]"
            >
              <span>{item.label}</span>
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 right-0 h-[3px] origin-left scale-x-0 rounded-t-full bg-[#0E8C84] transition-transform duration-200 group-hover:scale-x-100 group-hover:bg-[#E85D4A]"
              />
            </Link>
          ))}
        </nav>

        {/* Right: Sign In Button + Mobile Menu Toggle */}
        <div className="flex shrink-0 items-center gap-2.5">
          <Link
            href="/auth"
            className="inline-flex items-center gap-2 rounded-xl border border-[#CFE3E0] bg-white px-4 py-2 text-[13px] font-semibold text-[#152423] shadow-xs transition hover:border-[#E85D4A] hover:bg-[#EAF4F2] hover:text-[#2B010B]"
          >
            <span>Sign In</span>
            <ArrowUpRight size={15} className="text-[#0E8C84]" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#CFE3E0] text-[#152423] transition hover:bg-[#EAF4F2] lg:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#CFE3E0] bg-white px-4 py-4 shadow-lg lg:hidden">
          <div className="flex flex-col gap-1">
            {/* Mobile Home Accordion */}
            <button
              type="button"
              onClick={() => setMobileHomeOpen((prev) => !prev)}
              aria-expanded={mobileHomeOpen}
              className="flex items-center justify-between rounded-xl bg-[#EAF4F2] px-4 py-2.5 text-left text-sm font-semibold text-[#0E8C84]"
            >
              <span>Home</span>
              <ChevronDown
                size={16}
                className={`transition-transform duration-200 ${
                  mobileHomeOpen ? 'rotate-180 text-[#E85D4A]' : ''
                }`}
              />
            </button>

            {mobileHomeOpen && (
              <div className="ml-3 flex flex-col gap-0.5 border-l-2 border-[#CFE3E0] pl-3 py-1">
                <button
                  type="button"
                  onClick={() => goSection('hero')}
                  className={`rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
                    activeSection === 'hero'
                      ? 'bg-[#EAF4F2] font-semibold text-[#0E8C84]'
                      : 'text-[#48605E] hover:bg-[#EAF4F2]/60 hover:text-[#152423]'
                  }`}
                >
                  Overview
                </button>
                {HOME_DROPDOWN_ITEMS.map((item) => {
                  const isActive = activeSection === item.target;
                  return (
                    <button
                      key={item.target}
                      type="button"
                      onClick={() => goSection(item.target)}
                      className={`rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
                        isActive
                          ? 'bg-[#EAF4F2] font-semibold text-[#0E8C84]'
                          : 'text-[#48605E] hover:bg-[#EAF4F2]/60 hover:text-[#152423]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}

            {ROUTE_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#152423] transition hover:bg-[#EAF4F2] hover:text-[#0E8C84]"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
