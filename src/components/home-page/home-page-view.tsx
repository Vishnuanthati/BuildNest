'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Info, PhoneCall, Ruler, X } from 'lucide-react';
import HomeNavbar from './home-navbar';
import HeroSection from './hero-section';
import AboutSection from './about-section';
import WhatsNewSection from './whats-new-section';
import GallerySection from './gallery-section';
import ComparisonSection from './comparison-section';
import ProcessSection from './process-section';
import FooterSection from './footer-section';
import AuthPanel, { type Identity } from '@/components/auth-panel';
import { browserDb, configured } from '@/lib/supabase-browser';

type NonAuthModal =
  | { kind: 'connect' }
  | { kind: 'requirements' }
  | { kind: 'expert' }
  | { kind: 'legal'; topic: 'Privacy Policy' | 'Terms and Conditions' };

type ActiveModal =
  | null
  | {
      kind: 'auth';
      promptNote?: string;
      errorMessage?: string;
      noticeMessage?: string;
      initialRole?: 'buyer' | 'seller' | 'admin';
    }
  | NonAuthModal;

type PendingAction =
  | null
  | { type: 'route'; href: string }
  | { type: 'modal'; modal: NonAuthModal };

const DEMO_IDENTITY_KEY = 'buildvista-demo-identity';

export default function HomePageView() {
  const router = useRouter();
  const [reducedMotion, setReducedMotion] = useState(false);
  const [user, setUser] = useState<Identity | null>(null);
  const [modal, setModal] = useState<ActiveModal>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [toast, setToast] = useState('');

  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [plotSize, setPlotSize] = useState('40 × 50 ft');
  const [buildingType, setBuildingType] = useState('Independent Residence');
  const [timeline, setTimeline] = useState('9–12 Months');

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const authType = sp.get('type') || hashParams.get('type');
    const codeParam = sp.get('code');
    const authErr =
      sp.get('auth_error') ||
      sp.get('error_description') ||
      hashParams.get('error_description') ||
      sp.get('error') ||
      hashParams.get('error');

    if (authType === 'recovery' || hashParams.get('type') === 'recovery') {
      router.replace(`/reset-password${window.location.search}${window.location.hash}`);
      return;
    }

    if (codeParam) {
      window.location.replace(`/auth/callback${window.location.search}`);
      return;
    }

    const signinParam = sp.get('signin');
    const roleParam = sp.get('role');
    const resetParam = sp.get('reset');

    if (authErr) {
      window.history.replaceState({}, '', window.location.pathname);
      setToast(authErr);
      setModal({ kind: 'auth', errorMessage: authErr });
    } else if (signinParam === '1') {
      window.history.replaceState({}, '', window.location.pathname);
      const validRole =
        roleParam === 'seller' || roleParam === 'admin' || roleParam === 'buyer'
          ? roleParam
          : 'buyer';
      const noticeMessage =
        resetParam === '1'
          ? 'Your password has been reset successfully. You can now sign in using your new password.'
          : undefined;
      if (noticeMessage) setToast(noticeMessage);
      setModal({ kind: 'auth', initialRole: validRole, noticeMessage });
    }

    try {
      const raw = sessionStorage.getItem(DEMO_IDENTITY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Identity;
        if (parsed?.id) setUser(parsed);
      }
    } catch { }

    void fetch('/api/auth/session', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) {
          setUser({
            id: d.user.id,
            name: d.user.name,
            role: d.user.role,
            demo: false,
            email: d.user.email,
          });
        }
      })
      .catch(() => { });

    if (!configured) return;

    const search = new URLSearchParams(window.location.search);
    if (search.get('code') || (search.get('token_hash') && search.get('type'))) {
      window.location.replace(`/auth/callback${window.location.search}`);
      return;
    }

    const db = browserDb();
    async function syncSupabaseUser() {
      const {
        data: { user: u },
      } = await db.auth.getUser();
      if (!u) return;
      const { data: profile } = await db.from('profiles').select('*').eq('id', u.id).maybeSingle();
      const { data: assignments } = await db
        .from('assignments')
        .select('*')
        .eq('seller_id', u.id)
        .eq('active', true);
      setUser({
        id: u.id,
        name:
          profile?.display_name ||
          String(u.user_metadata?.full_name || u.user_metadata?.name || '').trim() ||
          u.email?.split('@')[0] ||
          'Member',
        role: profile?.is_admin ? 'admin' : assignments?.length ? 'seller' : 'buyer',
        demo: false,
        email: u.email ?? undefined,
      });
    }

    void syncSupabaseUser();

    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setUser(null);
      } else if (event === 'PASSWORD_RECOVERY') {
        void syncSupabaseUser();
        router.push('/reset-password');
      } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        void syncSupabaseUser();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, '');
    if (!hash) return;
    const timer = setTimeout(() => {
      const target = document.getElementById(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 120);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModal(null);
        setPendingAction(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal]);

  function scrollTo(id: string) {
    const target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  }

  function openAuth(targetHref?: string, promptNote?: string) {
    setPendingAction(targetHref ? { type: 'route', href: targetHref } : null);
    setModal({
      kind: 'auth',
      promptNote:
        promptNote ??
        (targetHref
          ? 'Sign in as a User, Seller, or Admin before continuing.'
          : undefined),
    });
  }

  function guardRoute(href: string) {
    if (!user) {
      openAuth(href, 'Please sign in first as a User, Seller, or Admin to open this section.');
      return;
    }
    router.push(href);
  }

  function guardModal(nextModal: NonAuthModal) {
    if (!user) {
      setPendingAction({ type: 'modal', modal: nextModal });
      setModal({
        kind: 'auth',
        promptNote: 'Please sign in first as a User, Seller, or Admin to continue.',
      });
      return;
    }
    setModal(nextModal);
  }

  async function handleSignOut() {
    await fetch('/api/auth/session', { method: 'DELETE' }).catch(() => { });
    try {
      sessionStorage.removeItem(DEMO_IDENTITY_KEY);
    } catch { }
    if (user && !user.demo && configured) {
      await browserDb().auth.signOut().catch(() => { });
    }
    setUser(null);
    setToast('Signed out.');
  }

  async function handleAuthDone(u?: Identity, redirectTo?: string) {
    let resolvedUser = u;
    if (!resolvedUser && configured) {
      const db = browserDb();
      const {
        data: { user: sbUser },
      } = await db.auth.getUser();
      if (sbUser) {
        const { data: profile } = await db
          .from('profiles')
          .select('*')
          .eq('id', sbUser.id)
          .maybeSingle();
        const { data: assignments } = await db
          .from('assignments')
          .select('*')
          .eq('seller_id', sbUser.id)
          .eq('active', true);
        resolvedUser = {
          id: sbUser.id,
          name: profile?.display_name || sbUser.email?.split('@')[0] || 'Member',
          role: profile?.is_admin ? 'admin' : assignments?.length ? 'seller' : 'buyer',
          demo: false,
          email: sbUser.email ?? undefined,
        };
      }
    }

    if (resolvedUser) {
      setUser(resolvedUser);
      if (resolvedUser.demo) {
        try {
          sessionStorage.setItem(DEMO_IDENTITY_KEY, JSON.stringify(resolvedUser));
        } catch { }
      } else {
        try {
          sessionStorage.removeItem(DEMO_IDENTITY_KEY);
        } catch { }
      }
    }

    const next = pendingAction;
    setPendingAction(null);
    setModal(null);

    if (next?.type === 'route') {
      router.push(next.href);
      return;
    }
    if (next?.type === 'modal') {
      setModal(next.modal);
      return;
    }
    if (redirectTo) {
      router.push(`/${redirectTo}`);
      return;
    }
    if (resolvedUser) {
      setToast(
        resolvedUser.role === 'buyer'
          ? `Signed in as ${resolvedUser.name}.`
          : `Signed in as ${resolvedUser.name} (${resolvedUser.role}).`
      );
    }
  }

  function handleFormSubmit(e: React.FormEvent, message: string) {
    e.preventDefault();
    setModal(null);
    setToast(message);
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[#EAF4F2] text-[#152423] selection:bg-[#E85D4A] selection:text-white">
      {/* Sticky Horizontal Navigation Bar with Home & Buy Dropdowns */}
      <HomeNavbar
        onScrollTo={scrollTo}
        user={user}
        onOpenAuth={(targetHref) => openAuth(targetHref)}
        onSignOut={() => void handleSignOut()}
        onOpenConnect={() => guardModal({ kind: 'connect' })}
      />

      <main>
        {/* 1. First Screen – Hero Section */}
        <HeroSection
          onExploreGallery={() => scrollTo('gallery')}
          onOpenConnect={() => guardModal({ kind: 'connect' })}
          onGoStudio={() => guardRoute('/studio')}
          reducedMotion={reducedMotion}
        />

        {/* 2. About the Application */}
        <AboutSection reducedMotion={reducedMotion} onNavigate={guardRoute} />

        {/* 3. What's New in Our Application? */}
        <WhatsNewSection onNavigate={guardRoute} />

        {/* 4. Image Cards Section */}
        <GallerySection onNavigate={guardRoute} />

        {/* 5. Comparison with Other Applications ("What Makes Us Different?") */}
        <ComparisonSection
          reducedMotion={reducedMotion}
          onStartProject={() => guardModal({ kind: 'requirements' })}
        />

        {/* 6. Working Process */}
        <ProcessSection
          onOpenConnect={() => guardModal({ kind: 'connect' })}
          onOpenRequirements={() => guardModal({ kind: 'requirements' })}
          onOpenExpert={() => guardModal({ kind: 'expert' })}
          onGoStudio={() => guardRoute('/studio')}
          reducedMotion={reducedMotion}
        />
      </main>

      {/* 7. Footer Section */}
      <FooterSection
        onScrollTo={scrollTo}
        onOpenLegal={(topic) => setModal({ kind: 'legal', topic })}
        onNavigate={guardRoute}
      />

      {/* Status Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl border border-[#CFE3E0]/35 bg-[#2B010B] px-4 py-3 text-sm text-[#EAF4F2] shadow-2xl"
        >
          <Info size={16} className="shrink-0 text-[#E85D4A]" />
          <span>{toast}</span>
          <button
            onClick={() => setToast('')}
            aria-label="Dismiss notification"
            className="rounded-full p-1 text-[#CFE3E0] hover:bg-white/10 hover:text-white"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Interactive Modals (Inline Sign In, Working Process & Legal Info) */}
      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#152423]/55 p-4 backdrop-blur-sm"
          onClick={() => {
            setModal(null);
            setPendingAction(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={modal.kind === 'auth' ? 'Sign in' : 'Dialog'}
            onClick={(e) => e.stopPropagation()}
            className={`relative my-auto w-full rounded-3xl border border-[#CFE3E0] bg-[#EAF4F2] text-[#152423] shadow-2xl ${modal.kind === 'auth' ? 'max-w-[500px] overflow-hidden bg-white p-0' : 'max-w-lg p-7'
              }`}
          >
            <button
              onClick={() => {
                setModal(null);
                setPendingAction(null);
              }}
              aria-label="Close modal"
              className="absolute right-5 top-5 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-[#CFE3E0] bg-white text-[#0E8C84] hover:border-[#E85D4A] hover:bg-[#E85D4A] hover:text-white"
            >
              <X size={16} />
            </button>

            {modal.kind === 'auth' && (
              <div className="max-h-[88vh] overflow-y-auto">
                <AuthPanel
                  promptNote={modal.promptNote}
                  initialError={modal.errorMessage}
                  initialNotice={modal.noticeMessage}
                  initialRole={modal.initialRole}
                  tell={(msg) => setToast(msg)}
                  onGoRegister={() => {
                    setModal(null);
                    setPendingAction(null);
                    router.push('/sell');
                  }}
                  onDone={(u, redirectTo) => void handleAuthDone(u, redirectTo)}
                />
              </div>
            )}

            {modal.kind === 'connect' && (
              <form
                onSubmit={(e) =>
                  handleFormSubmit(
                    e,
                    'Project enquiry saved locally. Choose Define Requirements or open 3D Studio to continue.'
                  )
                }
              >
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E85D4A]">
                  Connect with Us
                </span>
                <h3 className="mt-2 text-2xl font-semibold text-[#152423]">
                  Share Your Project Details
                </h3>
                <p className="mt-1.5 text-sm text-[#384F4D]">
                  Tell us your location and construction goals to start planning.
                </p>
                <div className="mt-5 space-y-3.5">
                  <label className="block text-xs font-semibold text-[#152423]">
                    Full Name
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Karthik Rao"
                      className="mt-1 w-full rounded-xl border border-[#CFE3E0] bg-white px-3.5 py-2.5 text-sm text-[#152423] focus:border-[#0E8C84] focus:outline-none"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-[#152423]">
                    City / Location
                    <input
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. Hyderabad, Telangana"
                      className="mt-1 w-full rounded-xl border border-[#CFE3E0] bg-white px-3.5 py-2.5 text-sm text-[#152423] focus:border-[#0E8C84] focus:outline-none"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-[#152423]">
                    Construction Requirement
                    <select className="mt-1 w-full rounded-xl border border-[#CFE3E0] bg-white px-3.5 py-2.5 text-sm text-[#152423] focus:border-[#0E8C84] focus:outline-none">
                      <option>Property Discovery + New Construction</option>
                      <option>Custom Home on Existing Plot</option>
                      <option>Architectural &amp; Cost Estimation</option>
                    </select>
                  </label>
                </div>
                <button
                  type="submit"
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0E8C84] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#E85D4A]"
                >
                  <CheckCircle2 size={16} />
                  Submit Details
                </button>
              </form>
            )}

            {modal.kind === 'requirements' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setModal(null);
                  setToast(`Requirements configured (${plotSize}, ${buildingType}).`);
                  router.push('/studio');
                }}
              >
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E85D4A]">
                  <Ruler size={13} />
                  Define Your Requirements
                </span>
                <h3 className="mt-2 text-2xl font-semibold text-[#152423]">
                  Plot, Building &amp; Timeline Brief
                </h3>
                <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-[#152423]">
                    Plot Size
                    <select
                      value={plotSize}
                      onChange={(e) => setPlotSize(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#CFE3E0] bg-white px-3 py-2.5 text-sm"
                    >
                      <option>30 × 40 ft</option>
                      <option>40 × 50 ft</option>
                      <option>40 × 60 ft</option>
                      <option>50 × 80 ft</option>
                    </select>
                  </label>
                  <label className="block text-xs font-semibold text-[#152423]">
                    Building Type
                    <select
                      value={buildingType}
                      onChange={(e) => setBuildingType(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#CFE3E0] bg-white px-3 py-2.5 text-sm"
                    >
                      <option>Independent Residence</option>
                      <option>Luxury Villa</option>
                      <option>Multi-Unit Apartment</option>
                      <option>Commercial Building</option>
                    </select>
                  </label>
                  <label className="block text-xs font-semibold text-[#152423] sm:col-span-2">
                    Preferred Timeline
                    <select
                      value={timeline}
                      onChange={(e) => setTimeline(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#CFE3E0] bg-white px-3 py-2.5 text-sm"
                    >
                      <option>6–9 Months</option>
                      <option>9–12 Months</option>
                      <option>12–18 Months</option>
                    </select>
                  </label>
                </div>
                <button
                  type="submit"
                  className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-[#E85D4A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#2B010B]"
                >
                  Generate Concept in 3D Studio
                </button>
              </form>
            )}

            {modal.kind === 'expert' && (
              <form
                onSubmit={(e) =>
                  handleFormSubmit(
                    e,
                    'Advisor consultation request noted. A construction specialist will review your brief.'
                  )
                }
              >
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E85D4A]">
                  <PhoneCall size={13} />
                  Construction Advisory
                </span>
                <h3 className="mt-2 text-2xl font-semibold text-[#152423]">
                  Talk to Our Construction Advisor
                </h3>
                <p className="mt-1.5 text-sm text-[#384F4D]">
                  Discuss your plot dimensions, preliminary budget estimates and architect approval path.
                </p>
                <div className="mt-5 space-y-3.5">
                  <input
                    required
                    placeholder="Full Name"
                    className="w-full rounded-xl border border-[#CFE3E0] bg-white px-3.5 py-2.5 text-sm"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Email Address"
                    className="w-full rounded-xl border border-[#CFE3E0] bg-white px-3.5 py-2.5 text-sm"
                  />
                  <textarea
                    rows={3}
                    placeholder="Tell us about your plot location, target built-up area or questions..."
                    className="w-full rounded-xl border border-[#CFE3E0] bg-white px-3.5 py-2.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-[#E85D4A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#2B010B]"
                >
                  Request Expert Call
                </button>
              </form>
            )}

            {modal.kind === 'legal' && (
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E85D4A]">
                  Buildvista Studio
                </span>
                <h3 className="mt-2 text-2xl font-semibold text-[#152423]">
                  {modal.topic}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#384F4D]">
                  {modal.topic === 'Privacy Policy'
                    ? 'Form entries and sample configurations submitted in this preview stay local to your browser session unless you sign in to save private projects.'
                    : 'All AI architectural concepts, 2D floor plans, material recommendations, labour projections and cost estimates on the homepage are indicative planning aids and must be reviewed and certified by licensed architects and engineers prior to construction.'}
                </p>
                <div className="mt-6 flex justify-end">
                  <button
                    onClick={() => setModal(null)}
                    className="rounded-full bg-[#0E8C84] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#E85D4A]"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
