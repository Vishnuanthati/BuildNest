'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChevronDown, LogOut, Menu, X } from 'lucide-react';
import BrandWordmark from '@/components/brand-wordmark';
import type { Identity } from '@/components/auth-panel';

const HOME_DROPDOWN_ITEMS = [
  { label: 'About', target: 'about' },
  { label: 'Features', target: 'whats-new' },
  { label: 'Gallery', target: 'gallery' },
  { label: 'Compare', target: 'comparison' },
  { label: 'Process', target: 'process' },
];

const BUY_DROPDOWN_ITEMS = [
  { label: 'Buy plots', href: '/plots', note: 'Telangana residential & corner plots' },
  { label: 'Buy villas', href: '/villas', note: 'Ready & under-construction villas' },
];

const POST_BUY_LINKS = [
  { label: 'Sell a Property', href: '/sell' },
  { label: 'Building Studio', href: '/studio' },
  { label: 'Compare', href: '/compare' },
];

const PROJECTS_DROPDOWN_ITEMS = [
  {
    label: 'Create Your Project',
    href: '/create-project',
    note: 'AI 2D/3D Building Design Studio',
  },
];

export default function HomeNavbar({
  onScrollTo,
  user = null,
  onOpenAuth,
  onSignOut,
}: {
  onScrollTo: (id: string) => void;
  onOpenConnect?: () => void;
  user?: Identity | null;
  onOpenAuth?: (targetHref?: string) => void;
  onSignOut?: () => void;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [homeDropdownOpen, setHomeDropdownOpen] = useState(false);
  const [buyDropdownOpen, setBuyDropdownOpen] = useState(false);
  const [projectsDropdownOpen, setProjectsDropdownOpen] = useState(false);
  const [mobileHomeOpen, setMobileHomeOpen] = useState(false);
  const [mobileBuyOpen, setMobileBuyOpen] = useState(false);
  const [mobileProjectsOpen, setMobileProjectsOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('hero');

  const homeCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const buyCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const projectsCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const homeWrapperRef = useRef<HTMLDivElement>(null);
  const buyWrapperRef = useRef<HTMLDivElement>(null);
  const projectsWrapperRef = useRef<HTMLDivElement>(null);
  const homeButtonRef = useRef<HTMLButtonElement>(null);
  const buyButtonRef = useRef<HTMLButtonElement>(null);
  const projectsLinkRef = useRef<HTMLAnchorElement>(null);
  const homeItemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const buyItemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const projectsItemRef = useRef<HTMLAnchorElement>(null);
  const buyHoverOpenedRef = useRef(false);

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

  // Close dropdowns on outside click/touch or Escape key
  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (homeWrapperRef.current && !homeWrapperRef.current.contains(target)) {
        setHomeDropdownOpen(false);
      }
      if (buyWrapperRef.current && !buyWrapperRef.current.contains(target)) {
        setBuyDropdownOpen(false);
      }
      if (projectsWrapperRef.current && !projectsWrapperRef.current.contains(target)) {
        setProjectsDropdownOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (homeDropdownOpen) {
          setHomeDropdownOpen(false);
          homeButtonRef.current?.focus();
        }
        if (buyDropdownOpen) {
          setBuyDropdownOpen(false);
          buyButtonRef.current?.focus();
        }
        if (projectsDropdownOpen) {
          setProjectsDropdownOpen(false);
          projectsLinkRef.current?.focus();
        }
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [homeDropdownOpen, buyDropdownOpen, projectsDropdownOpen]);

  useEffect(() => {
    return () => {
      if (homeCloseTimerRef.current) clearTimeout(homeCloseTimerRef.current);
      if (buyCloseTimerRef.current) clearTimeout(buyCloseTimerRef.current);
      if (projectsCloseTimerRef.current) clearTimeout(projectsCloseTimerRef.current);
    };
  }, []);

  function openHomeDropdown() {
    if (homeCloseTimerRef.current) {
      clearTimeout(homeCloseTimerRef.current);
      homeCloseTimerRef.current = null;
    }
    setBuyDropdownOpen(false);
    setHomeDropdownOpen(true);
  }

  function scheduleCloseHomeDropdown() {
    if (homeCloseTimerRef.current) clearTimeout(homeCloseTimerRef.current);
    homeCloseTimerRef.current = setTimeout(() => {
      setHomeDropdownOpen(false);
    }, 120);
  }

  function openBuyDropdown() {
    if (buyCloseTimerRef.current) {
      clearTimeout(buyCloseTimerRef.current);
      buyCloseTimerRef.current = null;
    }
    setHomeDropdownOpen(false);
    if (!buyDropdownOpen) {
      buyHoverOpenedRef.current = true;
    }
    setBuyDropdownOpen(true);
  }

  function scheduleCloseBuyDropdown() {
    if (buyCloseTimerRef.current) clearTimeout(buyCloseTimerRef.current);
    buyCloseTimerRef.current = setTimeout(() => {
      buyHoverOpenedRef.current = false;
      setBuyDropdownOpen(false);
    }, 120);
  }

  function openProjectsDropdown() {
    if (projectsCloseTimerRef.current) {
      clearTimeout(projectsCloseTimerRef.current);
      projectsCloseTimerRef.current = null;
    }
    setHomeDropdownOpen(false);
    setBuyDropdownOpen(false);
    setProjectsDropdownOpen(true);
  }

  function scheduleCloseProjectsDropdown() {
    if (projectsCloseTimerRef.current) clearTimeout(projectsCloseTimerRef.current);
    projectsCloseTimerRef.current = setTimeout(() => {
      setProjectsDropdownOpen(false);
    }, 120);
  }

  function goSection(id: string) {
    setMobileOpen(false);
    setHomeDropdownOpen(false);
    setBuyDropdownOpen(false);
    setProjectsDropdownOpen(false);
    setActiveSection(id);
    onScrollTo(id);
  }

  function handleProtectedRouteClick(e: React.MouseEvent, href: string) {
    setMobileOpen(false);
    setBuyDropdownOpen(false);
    setHomeDropdownOpen(false);
    setProjectsDropdownOpen(false);
    if (!user && onOpenAuth) {
      e.preventDefault();
      onOpenAuth(href);
    }
  }

  function handleHomeTriggerKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHomeDropdownOpen(true);
      requestAnimationFrame(() => homeItemRefs.current[0]?.focus());
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (!homeDropdownOpen) {
        e.preventDefault();
        setHomeDropdownOpen(true);
      }
    } else if (e.key === 'Escape') {
      setHomeDropdownOpen(false);
    }
  }

  function handleBuyTriggerKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setBuyDropdownOpen(true);
      requestAnimationFrame(() => buyItemRefs.current[0]?.focus());
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (!buyDropdownOpen) {
        e.preventDefault();
        setBuyDropdownOpen(true);
      }
    } else if (e.key === 'Escape') {
      setBuyDropdownOpen(false);
    }
  }

  function handleHomeItemKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, idx: number) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      homeItemRefs.current[(idx + 1) % HOME_DROPDOWN_ITEMS.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (idx === 0) {
        setHomeDropdownOpen(false);
        homeButtonRef.current?.focus();
      } else {
        homeItemRefs.current[idx - 1]?.focus();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setHomeDropdownOpen(false);
      homeButtonRef.current?.focus();
    }
  }

  function handleBuyItemKeyDown(e: React.KeyboardEvent<HTMLAnchorElement>, idx: number) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      buyItemRefs.current[(idx + 1) % BUY_DROPDOWN_ITEMS.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (idx === 0) {
        setBuyDropdownOpen(false);
        buyButtonRef.current?.focus();
      } else {
        buyItemRefs.current[idx - 1]?.focus();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setBuyDropdownOpen(false);
      buyButtonRef.current?.focus();
    }
  }

  const workspaceHref =
    user?.role === 'admin' ? '/admin' : user?.role === 'seller' ? '/sell' : '/projects';

  return (
    <>
      <header className="fixed left-0 right-0 top-0 z-50 w-full border-b border-[#CFE3E0] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-[76px] max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 xl:grid xl:grid-cols-[1fr_auto_1fr]">
          {/* Left: Logo + Animated RealHouz Wordmark */}
          <div className="flex shrink-0 items-center justify-self-start">
            <button
              type="button"
              onClick={() => goSection('hero')}
              className="flex shrink-0 items-center text-left transition hover:opacity-95"
              aria-label="RealHouz Home"
            >
              <BrandWordmark />
            </button>
          </div>

          {/* Center: Clean Horizontal Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden h-full items-center justify-self-center gap-4 lg:flex lg:gap-5 xl:gap-7"
          >
          {/* Home Dropdown Wrapper */}
          <div
            ref={homeWrapperRef}
            className="relative flex h-full items-center"
            onMouseEnter={openHomeDropdown}
            onMouseLeave={scheduleCloseHomeDropdown}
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
              onKeyDown={handleHomeTriggerKeyDown}
              aria-expanded={homeDropdownOpen}
              aria-haspopup="menu"
              className="group relative flex h-full items-center gap-1.5 text-[14px] font-medium text-[#0E8C84] transition-colors hover:text-[#0E8C84]"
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
                        homeItemRefs.current[idx] = el;
                      }}
                      role="menuitem"
                      tabIndex={homeDropdownOpen ? 0 : -1}
                      onClick={() => goSection(item.target)}
                      onKeyDown={(e) => handleHomeItemKeyDown(e, idx)}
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

          {/* Discover Route Link */}
          <Link
            href="/discover"
            onClick={(e) => handleProtectedRouteClick(e, '/discover')}
            className="group relative flex h-full items-center whitespace-nowrap text-[14px] font-medium text-[#48605E] transition-colors hover:text-[#152423]"
          >
            <span>Discover</span>
            <span
              aria-hidden="true"
              className="absolute bottom-0 left-0 right-0 h-[3px] origin-left scale-x-0 rounded-t-full bg-[#0E8C84] transition-transform duration-200 group-hover:scale-x-100 group-hover:bg-[#E85D4A]"
            />
          </Link>

          {/* Buy Dropdown Wrapper (Buy plots / Buy villas) */}
          <div
            ref={buyWrapperRef}
            className="relative flex h-full items-center"
            onMouseEnter={openBuyDropdown}
            onMouseLeave={scheduleCloseBuyDropdown}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                setBuyDropdownOpen(false);
              }
            }}
          >
            <button
              ref={buyButtonRef}
              type="button"
              onClick={() => {
                if (buyHoverOpenedRef.current) {
                  buyHoverOpenedRef.current = false;
                  setBuyDropdownOpen(true);
                  return;
                }
                setBuyDropdownOpen((prev) => !prev);
              }}
              onKeyDown={handleBuyTriggerKeyDown}
              aria-expanded={buyDropdownOpen}
              aria-haspopup="menu"
              className="group relative flex h-full items-center gap-1.5 whitespace-nowrap text-[14px] font-medium text-[#48605E] transition-colors hover:text-[#152423]"
            >
              <span>Buy</span>
              <ChevronDown
                size={14}
                strokeWidth={2.2}
                className={`transition-transform duration-200 ${
                  buyDropdownOpen ? 'rotate-180 text-[#E85D4A]' : 'text-[#48605E]'
                }`}
              />
              <span
                aria-hidden="true"
                className={`absolute bottom-0 left-0 right-0 h-[3px] origin-left rounded-t-full transition-transform duration-200 ${
                  buyDropdownOpen
                    ? 'scale-x-100 bg-[#E85D4A]'
                    : 'scale-x-0 bg-[#0E8C84] group-hover:scale-x-100 group-hover:bg-[#E85D4A]'
                }`}
              />
            </button>

            <div
              role="menu"
              aria-label="Buy property categories"
              className={`absolute left-0 top-full w-60 pt-2 transition-all duration-200 ease-out ${
                buyDropdownOpen
                  ? 'pointer-events-auto translate-y-0 opacity-100'
                  : 'pointer-events-none -translate-y-2 opacity-0'
              }`}
            >
              <div className="overflow-hidden rounded-2xl border border-[#CFE3E0] bg-white p-1.5 shadow-[0_18px_40px_rgba(14,140,132,0.14)]">
                {BUY_DROPDOWN_ITEMS.map((item, idx) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    ref={(el) => {
                      buyItemRefs.current[idx] = el;
                    }}
                    role="menuitem"
                    tabIndex={buyDropdownOpen ? 0 : -1}
                    onClick={(e) => handleProtectedRouteClick(e, item.href)}
                    onKeyDown={(e) => handleBuyItemKeyDown(e, idx)}
                    className="group/item flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition hover:bg-[#EAF4F2]/80"
                  >
                    <span>
                      <span className="block text-[13px] font-semibold text-[#152423] group-hover/item:text-[#0E8C84]">
                        {item.label}
                      </span>
                      <span className="block text-[11px] text-[#48605E]">{item.note}</span>
                    </span>
                    <ArrowUpRight
                      size={14}
                      className="shrink-0 text-[#0E8C84] transition-transform group-hover/item:translate-x-0.5 group-hover/item:-translate-y-0.5 group-hover/item:text-[#E85D4A]"
                    />
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Remaining Route Links + Compare */}
          {POST_BUY_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={(e) => handleProtectedRouteClick(e, item.href)}
              className="group relative flex h-full items-center whitespace-nowrap text-[14px] font-medium text-[#48605E] transition-colors hover:text-[#152423]"
            >
              <span>{item.label}</span>
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 right-0 h-[3px] origin-left scale-x-0 rounded-t-full bg-[#0E8C84] transition-transform duration-200 group-hover:scale-x-100 group-hover:bg-[#E85D4A]"
              />
            </Link>
          ))}

          {/* Projects Tab (Direct Click -> /projects, Hover/Keyboard -> Create Your Project) */}
          <div
            ref={projectsWrapperRef}
            className="relative flex h-full items-center"
            onMouseEnter={openProjectsDropdown}
            onMouseLeave={scheduleCloseProjectsDropdown}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                setProjectsDropdownOpen(false);
              }
            }}
          >
            <div className="group relative flex h-full items-center gap-1 whitespace-nowrap">
              <Link
                ref={projectsLinkRef}
                href="/projects"
                onClick={(e) => handleProtectedRouteClick(e, '/projects')}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setProjectsDropdownOpen(true);
                    requestAnimationFrame(() => projectsItemRef.current?.focus());
                  } else if (e.key === 'Escape') {
                    setProjectsDropdownOpen(false);
                  }
                }}
                className="flex h-full items-center text-[14px] font-medium text-[#48605E] transition-colors hover:text-[#152423]"
              >
                Projects
              </Link>
              <button
                type="button"
                aria-label="Open Projects menu"
                aria-expanded={projectsDropdownOpen}
                aria-haspopup="menu"
                onClick={() => setProjectsDropdownOpen((prev) => !prev)}
                className="flex items-center text-[#48605E] transition-colors hover:text-[#E85D4A]"
              >
                <ChevronDown
                  size={14}
                  strokeWidth={2.2}
                  className={`transition-transform duration-200 ${
                    projectsDropdownOpen ? 'rotate-180 text-[#E85D4A]' : ''
                  }`}
                />
              </button>
              <span
                aria-hidden="true"
                className={`absolute bottom-0 left-0 right-0 h-[3px] origin-left rounded-t-full transition-transform duration-200 ${
                  projectsDropdownOpen
                    ? 'scale-x-100 bg-[#E85D4A]'
                    : 'scale-x-0 bg-[#0E8C84] group-hover:scale-x-100 group-hover:bg-[#E85D4A]'
                }`}
              />
            </div>

            <div
              role="menu"
              aria-label="Projects actions"
              className={`absolute right-0 top-full w-64 pt-2 transition-all duration-200 ease-out ${
                projectsDropdownOpen
                  ? 'pointer-events-auto translate-y-0 opacity-100'
                  : 'pointer-events-none -translate-y-2 opacity-0'
              }`}
            >
              <div className="overflow-hidden rounded-2xl border border-[#CFE3E0] bg-white p-1.5 shadow-[0_18px_40px_rgba(14,140,132,0.14)]">
                {PROJECTS_DROPDOWN_ITEMS.map((item) => (
                  <Link
                    key={item.href}
                    ref={projectsItemRef}
                    href={item.href}
                    role="menuitem"
                    tabIndex={projectsDropdownOpen ? 0 : -1}
                    onClick={(e) => handleProtectedRouteClick(e, item.href)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape' || e.key === 'ArrowUp') {
                        e.preventDefault();
                        setProjectsDropdownOpen(false);
                        projectsLinkRef.current?.focus();
                      }
                    }}
                    className="group/item flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition hover:bg-[#EAF4F2]/85"
                  >
                    <span>
                      <span className="block text-[13px] font-semibold text-[#152423] group-hover/item:text-[#0E8C84]">
                        {item.label}
                      </span>
                      <span className="block text-[11px] text-[#48605E]">{item.note}</span>
                    </span>
                    <ArrowUpRight
                      size={14}
                      className="shrink-0 text-[#0E8C84] transition-transform group-hover/item:translate-x-0.5 group-hover/item:-translate-y-0.5 group-hover/item:text-[#E85D4A]"
                    />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </nav>

        {/* Right: Sign In Button (opens inline modal) or Active Account + Mobile Menu Toggle */}
        <div className="flex shrink-0 items-center justify-end justify-self-end gap-2 sm:gap-2.5">
          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href={workspaceHref}
                className="inline-flex items-center gap-2 rounded-xl border border-[#CFE3E0] bg-[#EAF4F2] px-2 py-1 sm:px-3 sm:py-1.5 text-[12px] font-semibold text-[#152423] transition hover:border-[#0E8C84]"
                title={`${user.name} workspace`}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0E8C84] text-[11px] font-bold text-white">
                  {user.name[0]?.toUpperCase() || 'M'}
                </span>
                <span className="hidden sm:inline">{user.name}</span>
                {user.role !== 'buyer' && (
                  <span className="hidden sm:inline rounded-full bg-white px-2 py-0.5 text-[10px] uppercase tracking-wider text-[#0E8C84]">
                    {user.role}
                  </span>
                )}
              </Link>
              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  aria-label="Sign out"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#CFE3E0] bg-white text-[#48605E] transition hover:border-[#E85D4A] hover:text-[#E85D4A]"
                >
                  <LogOut size={15} />
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth?.()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CFE3E0] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#152423] shadow-xs transition hover:border-[#E85D4A] hover:bg-[#EAF4F2] hover:text-[#2B010B] sm:gap-2 sm:px-4 sm:py-2 sm:text-[13px]"
            >
              <span>Sign In</span>
              <ArrowUpRight size={15} className="text-[#0E8C84]" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#CFE3E0] text-[#152423] transition hover:bg-[#EAF4F2] sm:h-10 sm:w-10 lg:hidden"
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
              <div className="ml-3 flex flex-col gap-0.5 border-l-2 border-[#CFE3E0] py-1 pl-3">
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

            <Link
              href="/discover"
              onClick={(e) => handleProtectedRouteClick(e, '/discover')}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#152423] transition hover:bg-[#EAF4F2] hover:text-[#0E8C84]"
            >
              Discover
            </Link>

            {/* Mobile Buy Accordion */}
            <button
              type="button"
              onClick={() => setMobileBuyOpen((prev) => !prev)}
              aria-expanded={mobileBuyOpen}
              className="flex items-center justify-between rounded-xl px-4 py-2.5 text-left text-sm font-medium text-[#152423] transition hover:bg-[#EAF4F2] hover:text-[#0E8C84]"
            >
              <span>Buy</span>
              <ChevronDown
                size={16}
                className={`transition-transform duration-200 ${
                  mobileBuyOpen ? 'rotate-180 text-[#E85D4A]' : ''
                }`}
              />
            </button>

            {mobileBuyOpen && (
              <div className="ml-3 flex flex-col gap-0.5 border-l-2 border-[#CFE3E0] py-1 pl-3">
                {BUY_DROPDOWN_ITEMS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={(e) => handleProtectedRouteClick(e, item.href)}
                    className="rounded-lg px-3 py-2 text-left text-xs font-medium text-[#152423] transition hover:bg-[#EAF4F2] hover:text-[#0E8C84]"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}

            {POST_BUY_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={(e) => handleProtectedRouteClick(e, item.href)}
                className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#152423] transition hover:bg-[#EAF4F2] hover:text-[#0E8C84]"
              >
                {item.label}
              </Link>
            ))}

            {/* Mobile Projects Accordion */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between rounded-xl px-4 py-2.5 hover:bg-[#EAF4F2]">
                <Link
                  href="/projects"
                  onClick={(e) => handleProtectedRouteClick(e, '/projects')}
                  className="flex-1 text-sm font-medium text-[#152423] hover:text-[#0E8C84]"
                >
                  Projects
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileProjectsOpen((prev) => !prev)}
                  aria-label="Toggle Projects submenu"
                  aria-expanded={mobileProjectsOpen}
                  className="p-1 text-[#48605E]"
                >
                  <ChevronDown
                    size={16}
                    className={`transition-transform duration-200 ${
                      mobileProjectsOpen ? 'rotate-180 text-[#E85D4A]' : ''
                    }`}
                  />
                </button>
              </div>
              {mobileProjectsOpen && (
                <div className="ml-3 flex flex-col gap-0.5 border-l-2 border-[#CFE3E0] py-1 pl-3">
                  {PROJECTS_DROPDOWN_ITEMS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={(e) => handleProtectedRouteClick(e, item.href)}
                      className="rounded-lg px-3 py-2 text-left text-xs font-medium text-[#152423] transition hover:bg-[#EAF4F2] hover:text-[#0E8C84]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
    <div className="h-[76px] w-full shrink-0" aria-hidden="true" />
    </>
  );
}
