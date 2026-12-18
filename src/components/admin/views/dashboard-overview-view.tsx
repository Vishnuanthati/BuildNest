'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Ban,
  Bell,
  Bookmark,
  Box,
  Briefcase,
  Building,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Compass,
  CreditCard,
  Database,
  FileBarChart2,
  HardHat,
  Home,
  KeyRound,
  Layers,
  LifeBuoy,
  MapPin,
  PlusCircle,
  RefreshCw,
  Server,
  ShieldAlert,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react';
import type { AdminAccountDTO, AdminSectionId } from '@/lib/admin-types';
import {
  DualProgressComparisonChart,
  GoldAreaLineChart,
  GoldBarChart,
  GoldDonutChart,
} from '../admin-charts';

type DateRangeKey = 'today' | '7d' | '30d' | '3m' | '6m' | 'year' | 'custom';

export default function DashboardOverviewView({
  admin,
  onNavigate,
  notify,
}: {
  admin: AdminAccountDTO;
  onNavigate: (section: AdminSectionId, filter?: string) => void;
  notify: (msg: string) => void;
}) {
  const [range, setRange] = useState<DateRangeKey>('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ range });
      if (range === 'custom' && customFrom) qs.set('from', customFrom);
      if (range === 'custom' && customTo) qs.set('to', customTo);
      const res = await fetch(`/api/admin/overview?${qs.toString()}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load dashboard overview.');
      setData(json);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load dashboard analytics.');
    } finally {
      setLoading(false);
    }
  }, [customFrom, customTo, notify, range]);

  useEffect(() => {
    void loadOverview();
    const timer = setInterval(() => void loadOverview(), 45000);
    return () => clearInterval(timer);
  }, [loadOverview]);

  const s = data?.summary;
  const c = data?.charts;

  const statCards: Array<{
    key: string;
    label: string;
    metric: { count: number; changePct: number } | undefined;
    icon: React.ComponentType<{ size?: number; className?: string }>;
    targetSection: AdminSectionId;
    filter?: string;
    highlight?: boolean;
  }> = [
    { key: 'totalRegisteredUsers', label: 'Total Registered Users', metric: s?.totalRegisteredUsers, icon: Users, targetSection: 'users', highlight: true },
    { key: 'totalActiveUsers', label: 'Total Active Users', metric: s?.totalActiveUsers, icon: UserCheck, targetSection: 'users', filter: 'Active' },
    { key: 'totalSellers', label: 'Total Sellers', metric: s?.totalSellers, icon: Briefcase, targetSection: 'sellers' },
    { key: 'approvedSellers', label: 'Approved Sellers', metric: s?.approvedSellers, icon: CheckCircle2, targetSection: 'sellers', filter: 'Approved' },
    { key: 'pendingSellerRequests', label: 'Pending Seller Requests', metric: s?.pendingSellerRequests, icon: Clock, targetSection: 'seller-approvals', filter: 'Pending', highlight: true },
    { key: 'rejectedSellerRequests', label: 'Rejected Seller Requests', metric: s?.rejectedSellerRequests, icon: UserX, targetSection: 'seller-approvals', filter: 'Rejected' },
    { key: 'blockedAccounts', label: 'Blocked / Suspended Accounts', metric: s?.blockedAccounts, icon: Ban, targetSection: 'users', filter: 'Blocked' },
    { key: 'totalPropertyListings', label: 'Total Property Listings', metric: s?.totalPropertyListings, icon: Building2, targetSection: 'properties', highlight: true },
    { key: 'totalPlots', label: 'Total Plots', metric: s?.totalPlots, icon: MapPin, targetSection: 'properties', filter: 'plot' },
    { key: 'totalVillas', label: 'Total Villas', metric: s?.totalVillas, icon: Home, targetSection: 'properties', filter: 'villa' },
    { key: 'totalApartments', label: 'Total Apartments', metric: s?.totalApartments, icon: Building, targetSection: 'properties', filter: 'apartment' },
    { key: 'totalCommercial', label: 'Commercial Properties', metric: s?.totalCommercial, icon: Layers, targetSection: 'properties', filter: 'office' },
    { key: 'availableProperties', label: 'Available Properties', metric: s?.availableProperties, icon: CheckCircle2, targetSection: 'properties', filter: 'Available' },
    { key: 'soldProperties', label: 'Sold Properties', metric: s?.soldProperties, icon: KeyRound, targetSection: 'properties', filter: 'Sold' },
    { key: 'rentedProperties', label: 'Rented / Rental Properties', metric: s?.rentedProperties, icon: Bookmark, targetSection: 'properties', filter: 'Rent' },
    { key: 'pendingPropertyApprovals', label: 'Pending Property Approvals', metric: s?.pendingPropertyApprovals, icon: ShieldAlert, targetSection: 'property-approvals', highlight: true },
    { key: 'totalBuildingDesigns', label: 'Total Building Designs', metric: s?.totalBuildingDesigns, icon: Compass, targetSection: 'studio' },
    { key: 'totalSavedProjects', label: 'Total Saved Projects', metric: s?.totalSavedProjects, icon: Box, targetSection: 'projects' },
    { key: 'activeConstructionProjects', label: 'Active Construction Projects', metric: s?.activeConstructionProjects, icon: HardHat, targetSection: 'construction' },
    { key: 'completedConstructionProjects', label: 'Completed Constructions', metric: s?.completedConstructionProjects, icon: CheckCircle2, targetSection: 'projects', filter: 'Completed' },
    { key: 'scheduledPropertyVisits', label: 'Scheduled Property Visits', metric: s?.scheduledPropertyVisits, icon: CalendarCheck, targetSection: 'visits' },
    { key: 'totalBookings', label: 'Total Bookings', metric: s?.totalBookings, icon: TrendingUp, targetSection: 'bookings' },
    { key: 'totalTransactions', label: 'Completed Transactions', metric: s?.totalTransactions, icon: CreditCard, targetSection: 'bookings', filter: 'Completed' },
    { key: 'pendingComplaints', label: 'Pending Complaints', metric: s?.pendingComplaints, icon: LifeBuoy, targetSection: 'support', filter: 'Open' },
  ];

  const quickActions: Array<{
    label: string;
    section: AdminSectionId;
    filter?: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
  }> = [
    { label: 'Review Seller Requests', section: 'seller-approvals', icon: UserPlus },
    { label: 'Review Property Requests', section: 'property-approvals', icon: Building2 },
    { label: 'Add Property', section: 'properties', filter: 'create', icon: PlusCircle },
    { label: 'Manage Users', section: 'users', icon: Users },
    { label: 'Send Notification', section: 'notifications', icon: Bell },
    { label: 'View Reports', section: 'reports', icon: FileBarChart2 },
    { label: 'Review Complaints', section: 'support', icon: LifeBuoy },
    { label: 'Manage Projects', section: 'projects', icon: HardHat },
  ];

  return (
    <div className="space-y-6">
      {/* Top Executive Header & Date Filter Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#926C15]">
            RealHouz Operations · {admin.roleLabel}
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1C1710]">
            Platform Executive Overview
          </h1>
          <p className="mt-0.5 text-xs text-[#4F4535]">
            Live database metrics across real estate discovery, seller verification, 2D/3D Building Studio, and construction tracking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ['today', 'Today'],
              ['7d', 'Last 7 days'],
              ['30d', 'Last 30 days'],
              ['3m', 'Last 3 months'],
              ['6m', 'Last 6 months'],
              ['year', 'This year'],
              ['custom', 'Custom'],
            ] as Array<[DateRangeKey, string]>
          ).map(([key, lbl]) => (
            <button
              key={key}
              type="button"
              onClick={() => setRange(key)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                range === key
                  ? 'bg-[#926C15] text-white shadow-xs'
                  : 'border border-[#E6DEC8] bg-[#FBF8F1] text-[#4F4535] hover:border-[#926C15]'
              }`}
            >
              {lbl}
            </button>
          ))}

          <button
            type="button"
            onClick={() => void loadOverview()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DEC8] bg-white px-3 py-1.5 text-xs font-semibold text-[#926C15] hover:border-[#926C15]"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {range === 'custom' && (
        <div className="flex flex-wrap items-end gap-3 rounded-xl border border-[#E6DEC8] bg-white p-4">
          <label className="text-xs font-semibold text-[#1C1710]">
            Start Date
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="mt-1 block rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-1.5 text-xs"
            />
          </label>
          <label className="text-xs font-semibold text-[#1C1710]">
            End Date
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="mt-1 block rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-1.5 text-xs"
            />
          </label>
          <button
            type="button"
            onClick={() => void loadOverview()}
            className="rounded-lg bg-[#926C15] px-4 py-2 text-xs font-semibold text-white hover:bg-[#76550F]"
          >
            Apply Date Filter
          </button>
        </div>
      )}

      {/* 3.4 Quick Actions Bar */}
      <section aria-label="Quick administrative actions" className="rounded-2xl border border-[#E6DEC8] bg-white p-4 shadow-xs">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#926C15]">
            Quick Actions
          </h2>
          <span className="text-[11px] text-[#6B5E48]">Direct operational shortcuts</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-8">
          {quickActions.map((qa) => {
            const Icon = qa.icon;
            return (
              <button
                key={qa.label}
                type="button"
                onClick={() => onNavigate(qa.section, qa.filter || '')}
                className="group flex flex-col items-start justify-between rounded-xl border border-[#E6DEC8] bg-[#FBF8F1] p-3 text-left transition hover:-translate-y-0.5 hover:border-[#926C15] hover:bg-[#F5EFE0] hover:shadow-sm"
              >
                <span className="rounded-lg bg-white p-2 text-[#926C15] border border-[#E6DEC8] group-hover:bg-[#926C15] group-hover:text-white transition">
                  <Icon size={15} />
                </span>
                <span className="mt-2.5 text-xs font-semibold text-[#1C1710] leading-snug">
                  {qa.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 25.4 Operational Admin Alerts */}
      {data?.alerts?.length > 0 && (
        <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {data.alerts.map((al: any) => (
            <button
              key={al.id}
              type="button"
              onClick={() => onNavigate(al.section)}
              className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition hover:shadow-md ${
                al.severity === 'critical'
                  ? 'border-red-300 bg-red-50/90 text-red-950'
                  : 'border-[#DBB42C] bg-[#F5EFE0] text-[#1C1710]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  size={16}
                  className={`mt-0.5 shrink-0 ${
                    al.severity === 'critical' ? 'text-red-700' : 'text-[#926C15]'
                  }`}
                />
                <div>
                  <div className="text-xs font-bold">{al.title}</div>
                  <div className="mt-0.5 text-[11px] opacity-85">{al.detail}</div>
                </div>
              </div>
              <ArrowRight size={14} className="mt-1 shrink-0 text-[#926C15]" />
            </button>
          ))}
        </section>
      )}

      {/* 3.1 All 24 Interactive Summary Statistics Cards */}
      <section aria-label="Platform summary statistics">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            const count = card.metric?.count ?? 0;
            const delta = card.metric?.changePct ?? 0;
            const isObsidian = card.highlight;

            return (
              <button
                key={card.key}
                type="button"
                onClick={() => onNavigate(card.targetSection, card.filter || '')}
                className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
                  isObsidian
                    ? 'border-[#926C15]/60 bg-[#16120B] text-white'
                    : 'border-[#E6DEC8] bg-white text-[#1C1710] hover:border-[#926C15]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`text-[11px] font-semibold ${
                        isObsidian ? 'text-[#E6DEC8]/80' : 'text-[#6B5E48]'
                      }`}
                    >
                      {card.label}
                    </span>
                    <div
                      className={`mt-1.5 text-2xl font-bold tracking-tight ${
                        isObsidian ? 'text-[#FAD643]' : 'text-[#1C1710]'
                      }`}
                    >
                      {loading && !data ? '—' : count.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <span
                    className={`rounded-xl p-2.5 ${
                      isObsidian
                        ? 'bg-[#926C15]/25 text-[#FAD643] border border-[#926C15]/40'
                        : 'bg-[#F5EFE0] text-[#926C15] border border-[#E6DEC8]'
                    }`}
                  >
                    <Icon size={18} />
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#E6DEC8]/25 pt-2.5 text-[11px]">
                  <span
                    className={`inline-flex items-center gap-0.5 font-semibold ${
                      delta > 0
                        ? 'text-emerald-600'
                        : delta < 0
                          ? 'text-red-600'
                          : isObsidian
                            ? 'text-[#E6DEC8]/65'
                            : 'text-[#6B5E48]'
                    }`}
                  >
                    {delta > 0 ? (
                      <ArrowUpRight size={12} />
                    ) : delta < 0 ? (
                      <ArrowDownRight size={12} />
                    ) : null}
                    {delta > 0 ? `+${delta}%` : `${delta}%`} vs prev period
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      isObsidian
                        ? 'text-[#FAD643] group-hover:underline'
                        : 'text-[#926C15] group-hover:underline'
                    }`}
                  >
                    View Details <ArrowRight size={11} />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3.2 Interactive Real Database Analytics Charts */}
      {c && (
        <section className="grid gap-5 lg:grid-cols-2">
          {/* Chart 1: User, Seller & Property Listing Growth */}
          <div className="rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-[#1C1710]">
              User, Seller &amp; Property Listing Growth
            </h3>
            <p className="mb-3 text-xs text-[#6B5E48]">
              Actual registrations and listings created across the selected date window
            </p>
            <GoldAreaLineChart
              data={c.registrationSeries}
              series={[
                { key: 'users', label: 'Users', color: '#926C15' },
                { key: 'sellers', label: 'Sellers', color: '#DBB42C' },
                { key: 'properties', label: 'Properties', color: '#1C1710' },
              ]}
            />
          </div>

          {/* Chart 2: Building Studio, Visits & Bookings Trends */}
          <div className="rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-[#1C1710]">
              Building Studio, Site Visits &amp; Booking Trends
            </h3>
            <p className="mb-3 text-xs text-[#6B5E48]">
              Saved 3D architectural designs, scheduled property visits, and recorded bookings
            </p>
            <GoldAreaLineChart
              data={c.registrationSeries}
              series={[
                { key: 'designs', label: 'Studio Designs', color: '#926C15' },
                { key: 'visits', label: 'Site Visits', color: '#2E7D5B' },
                { key: 'bookings', label: 'Bookings', color: '#76550F' },
              ]}
            />
          </div>

          {/* Chart 3: Property Distribution by Category */}
          <div className="rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-[#1C1710]">
              Property Distribution by Category
            </h3>
            <p className="mb-4 text-xs text-[#6B5E48]">
              Breakdown across Residential Plots, Villas, Apartments, Commercial &amp; Rentals
            </p>
            <GoldDonutChart data={c.propertyByCategory} centerLabel="Listings" />
          </div>

          {/* Chart 4: Sold vs Available & Seller Decisions */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs">
              <h3 className="text-sm font-bold text-[#1C1710]">
                Availability Breakdown
              </h3>
              <p className="mb-3 text-xs text-[#6B5E48]">Available vs Reserved, Sold &amp; Rented</p>
              <GoldDonutChart data={c.soldVsAvailable} centerLabel="Inventory" />
            </div>

            <div className="rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs">
              <h3 className="text-sm font-bold text-[#1C1710]">
                Seller Approval Decisions
              </h3>
              <p className="mb-3 text-xs text-[#6B5E48]">Verification queue outcomes</p>
              <GoldDonutChart data={c.sellerDecisions} centerLabel="Sellers" />
            </div>
          </div>

          {/* Chart 5: Property Distribution by Location */}
          <div className="rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-[#1C1710]">
              Property Distribution by Telangana Locality
            </h3>
            <p className="mb-2 text-xs text-[#6B5E48]">Top localities by active listing count</p>
            <GoldBarChart data={c.propertyByLocation} />
          </div>

          {/* Chart 6: User Engagement & Visit Statuses */}
          <div className="rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-[#1C1710]">
              Platform Engagement &amp; Studio Usage
            </h3>
            <p className="mb-2 text-xs text-[#6B5E48]">
              Saved properties, comparisons, 3D designs, visits &amp; bookings
            </p>
            <GoldBarChart data={c.engagementBreakdown} />
          </div>

          {/* Chart 7: Construction Project Planned vs Actual Completion */}
          <div className="rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-[#1C1710]">
              Construction Project Completion (Planned vs Verified Actual)
            </h3>
            <p className="mb-3 text-xs text-[#6B5E48]">
              Distinguishes scheduled target progress from verified on-site completion
            </p>
            <DualProgressComparisonChart data={c.constructionCompletion} />
          </div>

          {/* Chart 8: Search Intelligence (Locations, Property Types & Budget Ranges) */}
          <div className="rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#1C1710]">
                Discovery Demand: Locations, Types &amp; Popular Budgets
              </h3>
              <p className="text-xs text-[#6B5E48]">
                Aggregated from live Discover filter queries and catalog distribution
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-xl border border-[#E6DEC8] bg-[#FBF8F1] p-3">
                <div className="font-bold text-[#926C15] mb-2">Most Searched Locations</div>
                {c.topLocations.map((x: any) => (
                  <div key={x.label} className="flex justify-between py-1 border-b border-[#E6DEC8]/60 last:border-0">
                    <span className="truncate pr-2">{x.label}</span>
                    <strong>{x.value}</strong>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-[#E6DEC8] bg-[#FBF8F1] p-3">
                <div className="font-bold text-[#926C15] mb-2">Preferred Property Types</div>
                {c.preferredTypes.slice(0, 6).map((x: any) => (
                  <div key={x.label} className="flex justify-between py-1 border-b border-[#E6DEC8]/60 last:border-0">
                    <span className="truncate pr-2 capitalize">{x.label}</span>
                    <strong>{x.value}</strong>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-[#E6DEC8] bg-[#FBF8F1] p-3">
                <div className="font-bold text-[#926C15] mb-2">Popular Budget Ranges</div>
                {c.popularBudgets.map((x: any) => (
                  <div key={x.label} className="flex justify-between py-1 border-b border-[#E6DEC8]/60 last:border-0">
                    <span className="truncate pr-2">{x.label}</span>
                    <strong>{x.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3.3 Recent Live Activities + 25.5 Platform Health Monitoring */}
      <section className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        {/* Live Activity Feed */}
        <div className="rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#1C1710]">
                Live Platform &amp; Administrative Activity Feed
              </h3>
              <p className="text-xs text-[#6B5E48]">
                Auto-refreshed real events across registrations, listings, designs, visits &amp; audits
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('activity-logs')}
              className="text-xs font-semibold text-[#926C15] hover:underline"
            >
              Full Audit Log →
            </button>
          </div>

          <div className="max-h-[400px] space-y-2 overflow-y-auto pr-1">
            {(data?.recentActivities ?? []).map((act: any) => (
              <button
                key={act.id}
                type="button"
                onClick={() => onNavigate(act.section)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#E6DEC8]/70 bg-[#FBF8F1] px-3.5 py-2.5 text-left transition hover:border-[#926C15] hover:bg-[#F5EFE0]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#926C15]/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#926C15]">
                      {act.category}
                    </span>
                    <span className="truncate text-xs font-semibold text-[#1C1710]">
                      {act.title}
                    </span>
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-[#6B5E48]">
                    {act.subtitle}
                  </div>
                </div>
                <span className="shrink-0 text-[10.5px] text-[#6B5E48]">
                  {new Date(act.timestamp).toLocaleDateString('en-IN', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* 25.5 Platform Health Monitoring */}
        <div className="rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2">
            <Server size={17} className="text-[#926C15]" />
            <div>
              <h3 className="text-sm font-bold text-[#1C1710]">
                Platform Health &amp; Service Diagnostics
              </h3>
              <p className="text-xs text-[#6B5E48]">
                Zero-secret operational status of core subsystems
              </p>
            </div>
          </div>

          {data?.health && (
            <div className="space-y-2.5 text-xs">
              {[
                ['Backend API Status', data.health.backendApi, true],
                ['Database Connectivity', data.health.databaseConnectivity, true],
                ['Authentication & RBAC', data.health.authService, true],
                ['Email Delivery Service', data.health.emailService, true],
                ['AI & Feasibility Engine', data.health.aiService, true],
                ['3D Building Studio WebGL', data.health.threeDStudioEngine, true],
                [
                  'Brand & Property Image Assets',
                  data.health.imageAssetsHealthy ? 'Verified Healthy' : 'Missing Static Assets',
                  data.health.imageAssetsHealthy,
                ],
                [
                  'Local Private Vault Storage',
                  `${(data.health.storageUsageBytes / 1024).toFixed(1)} KB in .data/`,
                  true,
                ],
                [
                  'Recent Failed AI / Mail Events',
                  `${data.health.failedAiRequests} AI failures · ${data.health.failedNotifications} failed notifications`,
                  data.health.failedAiRequests === 0,
                ],
              ].map(([label, val, ok]) => (
                <div
                  key={String(label)}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
                >
                  <span className="font-semibold text-[#1C1710]">{label}</span>
                  <span className="inline-flex items-center gap-1.5 text-right text-[11px] font-medium text-[#4F4535]">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        ok ? 'bg-emerald-600' : 'bg-amber-600'
                      }`}
                    />
                    {val}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
