'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Archive,
  CheckCircle2,
  Database,
  Download,
  Eye,
  FileBarChart2,
  Globe,
  History,
  KeyRound,
  Lock,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { ADMIN_ROLE_LABELS, hasAdminPermission } from '@/lib/admin-rbac';
import type {
  AdminAccountDTO,
  AdminActivityLogRecord,
  AdminRoleType,
  BackupRecord,
  FraudAlertRecord,
  WebsiteCmsSectionRecord,
} from '@/lib/admin-types';

const REPORT_TYPES = [
  ['user_registrations', 'User Registration Report'],
  ['active_users', 'Active User Report'],
  ['seller_registrations', 'Seller Registration Report'],
  ['seller_approvals', 'Seller Approval Report'],
  ['seller_performance', 'Seller Performance Report'],
  ['property_listings', 'Property Listing Report'],
  ['property_approvals', 'Property Approval Report'],
  ['location_properties', 'Location-Wise Property Report'],
  ['category_properties', 'Property Category Report'],
  ['property_visits', 'Property Visit Report'],
  ['bookings', 'Booking Report'],
  ['transactions', 'Transaction Report'],
  ['construction_projects', 'Construction Project Report'],
  ['construction_costs', 'Construction Cost Report'],
  ['construction_timelines', 'Construction Timeline Report'],
  ['builder_performance', 'Builder Performance Report'],
  ['material_pricing', 'Material Pricing Report'],
  ['ai_usage', 'AI Usage Report'],
  ['complaint_resolution', 'Complaint Resolution Report'],
  ['admin_activity', 'Admin Activity Report'],
] as const;

export default function ReportsCmsGovernanceView({
  mode,
  admin,
  initialFilter = '',
  onAdminUpdated,
  notify,
}: {
  mode: 'reports' | 'cms' | 'activity-logs' | 'settings';
  admin: AdminAccountDTO;
  initialFilter?: string;
  onAdminUpdated: (next: AdminAccountDTO) => void;
  notify: (msg: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // Reports
  const [reportType, setReportType] = useState<string>('user_registrations');
  const [reportFrom, setReportFrom] = useState('');
  const [reportTo, setReportTo] = useState('');
  const [reportData, setReportData] = useState<{ title: string; columns: string[]; rows: any[][] } | null>(null);
  const [recurringSchedule, setRecurringSchedule] = useState<'Off' | 'Daily' | 'Weekly' | 'Monthly'>('Weekly');

  // CMS
  const [cmsSections, setCmsSections] = useState<WebsiteCmsSectionRecord[]>([]);
  const [activeCms, setActiveCms] = useState<WebsiteCmsSectionRecord | null>(null);
  const [cmsJsonDraft, setCmsJsonDraft] = useState('');

  // Activity & Audit Logs
  const [auditLogs, setAuditLogs] = useState<AdminActivityLogRecord[]>([]);
  const [loginHistory, setLoginHistory] = useState<any[]>([]);
  const [auditSearch, setAuditSearch] = useState('');
  const [auditTab, setAuditTab] = useState<'actions' | 'logins'>('actions');
  const [selectedAuditDiff, setSelectedAuditDiff] = useState<AdminActivityLogRecord | null>(null);

  // Settings, RBAC, 2FA, Fraud & Backups
  const [settingsTab, setSettingsTab] = useState<
    'my-security' | 'general' | 'roles' | 'fraud' | 'backups'
  >(() =>
    initialFilter === 'security'
      ? 'my-security'
      : admin.adminRole === 'super_admin'
        ? 'general'
        : 'my-security'
  );
  const [settingsState, setSettingsState] = useState<any>(null);
  const [subAdmins, setSubAdmins] = useState<AdminAccountDTO[]>([]);
  const [backups, setBackups] = useState<BackupRecord[]>([]);
  const [fraudAlerts, setFraudAlerts] = useState<FraudAlertRecord[]>([]);

  // Password Change & 2FA State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [twoFaSetup, setTwoFaSetup] = useState<{ secret: string; backupCodes: string[] } | null>(null);
  const [twoFaVerifyCode, setTwoFaVerifyCode] = useState('');

  // Create Sub-Admin Modal
  const [newAdminModal, setNewAdminModal] = useState<{
    username: string;
    email: string;
    fullName: string;
    password: string;
    adminRole: AdminRoleType;
  } | null>(null);

  // Restore Backup Confirmation Modal
  const [restoreModal, setRestoreModal] = useState<{
    backupId: string;
    confirmPhrase: string;
    reason: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (mode === 'reports') {
        const qs = new URLSearchParams({ domain: 'reports', reportType });
        if (reportFrom) qs.set('from', reportFrom);
        if (reportTo) qs.set('to', reportTo);
        const res = await fetch(`/api/admin/governance?${qs.toString()}`, { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load report.');
        setReportData(data);
      } else if (mode === 'cms') {
        const res = await fetch('/api/admin/governance?domain=cms', { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load CMS.');
        setCmsSections(data.sections ?? []);
      } else if (mode === 'activity-logs') {
        const qs = new URLSearchParams({ domain: 'audit' });
        if (auditSearch.trim()) qs.set('q', auditSearch.trim());
        const res = await fetch(`/api/admin/governance?${qs.toString()}`, { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load audit history.');
        setAuditLogs(data.logs ?? []);
        setLoginHistory(data.loginHistory ?? []);
      } else if (mode === 'settings') {
        const res = await fetch('/api/admin/governance?domain=settings', { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load settings.');
        if (!data.selfOnly) {
          setSettingsState(data.settings);
          setSubAdmins(data.admins ?? []);
          setBackups(data.backups ?? []);
          setFraudAlerts(data.fraudAlerts ?? []);
        }
        setLoginHistory(data.loginHistory ?? []);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load governance view.');
    } finally {
      setLoading(false);
    }
  }, [auditSearch, mode, notify, reportFrom, reportTo, reportType]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function postGovernance(domain: string, action: string, payload: any, msg: string, reason?: string) {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/governance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain, action, payload, reason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Governance action failed.');
      notify(msg);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Governance action failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* =====================================================================
          SECTION 23: REPORTS AND ANALYTICS (20 REPORTS + CSV / EXCEL / PDF-PRINT)
      ===================================================================== */}
      {mode === 'reports' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#926C15]">
                20 Enterprise Reports · CSV, Excel &amp; Print/PDF
              </span>
              <h1 className="mt-1 text-2xl font-bold text-[#1C1710]">
                Reports &amp; Operational Intelligence
              </h1>
              <p className="text-xs text-[#6B5E48]">
                Generate live database reports with custom date windows. Sensitive credentials and tokens are automatically stripped from all exports.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {hasAdminPermission(admin, 'reports:export') && (
                <>
                  <a
                    href={`/api/admin/governance?domain=reports&reportType=${encodeURIComponent(reportType)}&from=${reportFrom}&to=${reportTo}&format=csv`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DEC8] bg-[#FBF8F1] px-3.5 py-2 text-xs font-semibold text-[#1C1710] hover:border-[#926C15]"
                  >
                    <Download size={14} className="text-[#926C15]" /> Export CSV
                  </a>
                  <a
                    href={`/api/admin/governance?domain=reports&reportType=${encodeURIComponent(reportType)}&from=${reportFrom}&to=${reportTo}&format=excel`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DEC8] bg-[#FBF8F1] px-3.5 py-2 text-xs font-semibold text-[#1C1710] hover:border-[#926C15]"
                  >
                    <Download size={14} className="text-[#926C15]" /> Export Excel (.xls)
                  </a>
                </>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#926C15] px-4 py-2 text-xs font-semibold text-white hover:bg-[#76550F]"
              >
                <Printer size={14} /> Print / Save as PDF
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-[#E6DEC8] bg-white p-4 text-xs">
            <label className="font-semibold flex-1 min-w-[230px]">
              Select Report (20 Available)
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
              >
                {REPORT_TYPES.map(([val, lbl]) => (
                  <option key={val} value={val}>
                    {lbl}
                  </option>
                ))}
              </select>
            </label>
            <label className="font-semibold">
              Start Date
              <input
                type="date"
                value={reportFrom}
                onChange={(e) => setReportFrom(e.target.value)}
                className="mt-1 block rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-1.5"
              />
            </label>
            <label className="font-semibold">
              End Date
              <input
                type="date"
                value={reportTo}
                onChange={(e) => setReportTo(e.target.value)}
                className="mt-1 block rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-1.5"
              />
            </label>
            <label className="font-semibold">
              Recurring Schedule
              <select
                value={recurringSchedule}
                onChange={(e) => {
                  const next = e.target.value as any;
                  setRecurringSchedule(next);
                  notify(`Recurring report schedule set to ${next}.`);
                }}
                className="mt-1 block rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-1.5"
              >
                {['Off', 'Daily', 'Weekly', 'Monthly'].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {reportData && (
            <div className="overflow-x-auto rounded-2xl border border-[#E6DEC8] bg-white shadow-xs">
              <div className="flex items-center justify-between border-b border-[#E6DEC8] px-5 py-3.5">
                <h2 className="text-sm font-bold text-[#1C1710]">{reportData.title}</h2>
                <span className="text-xs font-semibold text-[#926C15]">
                  {reportData.rows.length} Total Record(s)
                </span>
              </div>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E6DEC8] bg-[#F5EFE0] text-[11px] font-bold uppercase text-[#5C4A26]">
                  <tr>
                    {reportData.columns.map((col) => (
                      <th key={col} className="p-3">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DEC8]/70">
                  {reportData.rows.length === 0 ? (
                    <tr>
                      <td colSpan={reportData.columns.length} className="p-8 text-center text-[#6B5E48]">
                        No records match the selected date range.
                      </td>
                    </tr>
                  ) : (
                    reportData.rows.slice(0, 100).map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-[#FBF8F1]">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="p-3 text-[#1C1710]">
                            {String(cell ?? '—')}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* =====================================================================
          SECTION 24: WEBSITE CONTENT MANAGEMENT (CMS + VERSION RESTORE)
      ===================================================================== */}
      {mode === 'cms' && (
        <>
          <div className="rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#926C15]">
              Zero-Code Content Publishing · Version History Protected
            </span>
            <h1 className="mt-1 text-2xl font-bold text-[#1C1710]">
              Website Content Management ({cmsSections.length} Managed Sections)
            </h1>
            <p className="text-xs text-[#6B5E48]">
              Edit headings, promotional banners, FAQs, contact details, footer links, Privacy Policy &amp; Terms without modifying source code. Existing 3D hero buildings, construction animations, and virtual walkthroughs remain strictly preserved.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {cmsSections.map((sec) => (
              <article
                key={sec.key}
                className="rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded bg-[#F5EFE0] px-2 py-0.5 text-[10px] font-bold uppercase text-[#926C15]">
                      {sec.category}
                    </span>
                    <h3 className="mt-1 text-sm font-bold text-[#1C1710]">{sec.title}</h3>
                    <div className="text-[11px] text-[#6B5E48]">
                      Status: <strong>{sec.status}</strong> · Versions: {sec.versions.length} · Updated by {sec.updatedBy}
                    </div>
                  </div>
                  {hasAdminPermission(admin, 'cms:manage') && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCms(sec);
                        setCmsJsonDraft(JSON.stringify(sec.fields, null, 2));
                      }}
                      className="rounded-lg bg-[#926C15] px-3 py-1.5 font-semibold text-white"
                    >
                      Edit / Versions
                    </button>
                  )}
                </div>

                <pre className="max-h-28 overflow-y-auto rounded-xl border border-[#E6DEC8] bg-[#FBF8F1] p-2.5 font-mono text-[11px] text-[#4F4535]">
                  {JSON.stringify(sec.fields, null, 2)}
                </pre>
              </article>
            ))}
          </div>
        </>
      )}

      {/* =====================================================================
          SECTION 27: ADMIN ACTIVITY LOGS AND IMMUTABLE AUDIT HISTORY
      ===================================================================== */}
      {mode === 'activity-logs' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#926C15]">
                Immutable Tamper-Protected Audit Trail
              </span>
              <h1 className="mt-1 text-2xl font-bold text-[#1C1710]">
                Admin Activity Logs &amp; Security Login History
              </h1>
              <p className="text-xs text-[#6B5E48]">
                Every administrative approval, suspension, modification, document preview, and permission update is permanently recorded and protected against deletion.
              </p>
            </div>
            <div className="flex gap-2">
              <div className="inline-flex rounded-xl border border-[#E6DEC8] bg-[#FBF8F1] p-1">
                <button
                  type="button"
                  onClick={() => setAuditTab('actions')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    auditTab === 'actions' ? 'bg-[#926C15] text-white' : 'text-[#4F4535]'
                  }`}
                >
                  Action Audit Logs ({auditLogs.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAuditTab('logins')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    auditTab === 'logins' ? 'bg-[#926C15] text-white' : 'text-[#4F4535]'
                  }`}
                >
                  Admin Login History ({loginHistory.length})
                </button>
              </div>
              <a
                href="/api/admin/governance?domain=audit&export=csv"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DEC8] bg-[#FBF8F1] px-3.5 py-2 text-xs font-semibold text-[#1C1710]"
              >
                <Download size={14} className="text-[#926C15]" /> Export CSV
              </a>
            </div>
          </div>

          {auditTab === 'actions' ? (
            <>
              <div className="rounded-2xl border border-[#E6DEC8] bg-white p-4">
                <input
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Filter by Activity ID, administrator, module, target record or reason…"
                  className="w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3.5 py-2 text-xs"
                />
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#E6DEC8] bg-white shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E6DEC8] bg-[#F5EFE0] text-[11px] font-bold uppercase text-[#5C4A26]">
                    <tr>
                      <th className="p-3">Activity &amp; Request ID</th>
                      <th className="p-3">Administrator &amp; Role</th>
                      <th className="p-3">Module &amp; Action</th>
                      <th className="p-3">Affected Record</th>
                      <th className="p-3">Reason &amp; Status</th>
                      <th className="p-3">Date &amp; Time</th>
                      <th className="p-3 text-right">Diff</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6DEC8]/70">
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-[#FBF8F1]">
                        <td className="p-3 font-mono text-[11px]">
                          <div className="font-bold text-[#1C1710]">{log.id}</div>
                          <div className="text-[#6B5E48]">{log.requestId}</div>
                        </td>
                        <td className="p-3">
                          <div className="font-bold">{log.adminName}</div>
                          <div className="text-[11px] text-[#926C15]">{log.adminRole}</div>
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-[#1C1710]">{log.action}</div>
                          <div className="text-[11px] text-[#6B5E48]">{log.module}</div>
                        </td>
                        <td className="p-3">{log.targetLabel}</td>
                        <td className="p-3">
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                              log.status === 'Success'
                                ? 'bg-emerald-100 text-emerald-900'
                                : 'bg-red-100 text-red-900'
                            }`}
                          >
                            {log.status}
                          </span>
                          {log.reason && <div className="mt-0.5 text-[11px] text-[#4F4535]">{log.reason}</div>}
                        </td>
                        <td className="p-3 text-[11px] text-[#6B5E48]">
                          {new Date(log.createdAt).toLocaleString('en-IN')}
                        </td>
                        <td className="p-3 text-right">
                          {Boolean(log.previousValue || log.updatedValue) && (
                            <button
                              type="button"
                              onClick={() => setSelectedAuditDiff(log)}
                              className="rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-2.5 py-1 text-[11px] font-semibold"
                            >
                              Inspect
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-[#E6DEC8] bg-white shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E6DEC8] bg-[#F5EFE0] text-[11px] font-bold uppercase text-[#5C4A26]">
                  <tr>
                    <th className="p-3">Event ID</th>
                    <th className="p-3">Identifier / Admin</th>
                    <th className="p-3">Outcome</th>
                    <th className="p-3">IP &amp; User Agent</th>
                    <th className="p-3">Detail</th>
                    <th className="p-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DEC8]/70">
                  {loginHistory.map((lh) => (
                    <tr key={lh.id} className="hover:bg-[#FBF8F1]">
                      <td className="p-3 font-mono text-[11px]">{lh.id}</td>
                      <td className="p-3 font-bold">{lh.adminName || lh.emailOrUsername}</td>
                      <td className="p-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            lh.status === 'Success'
                              ? 'bg-emerald-100 text-emerald-900'
                              : lh.status === 'Failed' || lh.status === 'Locked'
                                ? 'bg-red-100 text-red-900'
                                : 'bg-[#F5EFE0] text-[#926C15]'
                          }`}
                        >
                          {lh.status}
                        </span>
                      </td>
                      <td className="p-3 text-[11px] text-[#6B5E48]">
                        {lh.ipAddress} · {String(lh.userAgent).slice(0, 42)}
                      </td>
                      <td className="p-3 text-[11px]">{lh.reason || '—'}</td>
                      <td className="p-3 text-[11px] text-[#6B5E48]">
                        {new Date(lh.createdAt).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* =====================================================================
          SECTION 25.1, 26, 28 & 29: SETTINGS, RBAC ROLES, 2FA, FRAUD & BACKUPS
      ===================================================================== */}
      {mode === 'settings' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#926C15]">
                Governance, Security, RBAC &amp; Data Recovery
              </span>
              <h1 className="mt-1 text-2xl font-bold text-[#1C1710]">
                Platform Settings &amp; Administrative Control
              </h1>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSettingsTab('my-security')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  settingsTab === 'my-security' ? 'bg-[#926C15] text-white' : 'bg-[#FBF8F1] text-[#4F4535]'
                }`}
              >
                My Password &amp; 2FA
              </button>
              {admin.adminRole === 'super_admin' && (
                <>
                  <button
                    type="button"
                    onClick={() => setSettingsTab('general')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      settingsTab === 'general' ? 'bg-[#926C15] text-white' : 'bg-[#FBF8F1] text-[#4F4535]'
                    }`}
                  >
                    Platform &amp; Security Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettingsTab('roles')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      settingsTab === 'roles' ? 'bg-[#926C15] text-white' : 'bg-[#FBF8F1] text-[#4F4535]'
                    }`}
                  >
                    7 Admin Roles &amp; Team ({subAdmins.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettingsTab('fraud')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      settingsTab === 'fraud' ? 'bg-[#926C15] text-white' : 'bg-[#FBF8F1] text-[#4F4535]'
                    }`}
                  >
                    Fraud Detection Queue ({fraudAlerts.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettingsTab('backups')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      settingsTab === 'backups' ? 'bg-[#926C15] text-white' : 'bg-[#FBF8F1] text-[#4F4535]'
                    }`}
                  >
                    Backups &amp; Recovery ({backups.length})
                  </button>
                </>
              )}
            </div>
          </div>

          {/* TAB 1: CHANGE ADMIN PASSWORD & TOTP TWO-FACTOR AUTHENTICATION */}
          {settingsTab === 'my-security' && (
            <div className="grid gap-5 lg:grid-cols-2">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  try {
                    const res = await fetch('/api/admin/auth/session', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        action: 'change_password',
                        currentPassword,
                        newPassword,
                      }),
                    });
                    const data = await res.json();
                    if (!res.ok) throw new Error(data.error || 'Password update failed.');
                    notify(data.message || 'Administrator password updated!');
                    setCurrentPassword('');
                    setNewPassword('');
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Password update failed.');
                  } finally {
                    setBusy(false);
                  }
                }}
                className="rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs space-y-3.5 text-xs"
              >
                <h2 className="text-sm font-bold text-[#1C1710]">Change Administrator Password</h2>
                <p className="text-[#6B5E48]">
                  Updating your password automatically bumps your session revocation counter to invalidate older sessions on other devices.
                </p>
                <label className="block font-semibold">
                  Current Password
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
                  />
                </label>
                <label className="block font-semibold">
                  New Strong Password (min 8 chars, upper + lower + number/symbol)
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
                  />
                </label>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#926C15] px-4 py-2.5 font-semibold text-white hover:bg-[#76550F]"
                >
                  Update Administrator Password
                </button>
              </form>

              <div className="rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs space-y-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-[#1C1710]">
                    Two-Factor Authentication (RFC 6238 TOTP)
                  </h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                      admin.twoFactorEnabled
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-[#F5EFE0] text-[#926C15]'
                    }`}
                  >
                    {admin.twoFactorEnabled ? '2FA Active' : 'Not Enabled'}
                  </span>
                </div>
                <p className="text-[#6B5E48]">
                  Protect your administrator account with a 6-digit Google Authenticator / Authy TOTP code and single-use backup recovery codes.
                </p>

                {admin.twoFactorEnabled ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      const res = await fetch('/api/admin/auth/session', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: '2fa_disable' }),
                      });
                      if (res.ok) {
                        onAdminUpdated({ ...admin, twoFactorEnabled: false });
                        setTwoFaSetup(null);
                        notify('Two-Factor Authentication disabled.');
                      }
                    }}
                    className="rounded-xl border border-red-300 bg-red-50 px-4 py-2 font-semibold text-red-800"
                  >
                    Disable 2FA
                  </button>
                ) : !twoFaSetup ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      const res = await fetch('/api/admin/auth/session', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: '2fa_setup' }),
                      });
                      const data = await res.json();
                      if (res.ok && data.secret) {
                        setTwoFaSetup({ secret: data.secret, backupCodes: data.backupCodes ?? [] });
                      }
                    }}
                    className="rounded-xl bg-[#16120B] px-4 py-2.5 font-semibold text-[#FAD643]"
                  >
                    Generate 2FA Secret &amp; Backup Codes
                  </button>
                ) : (
                  <div className="space-y-3 rounded-xl border border-[#E6DEC8] bg-[#FBF8F1] p-3.5">
                    <div>
                      <div className="font-bold text-[#1C1710]">Authenticator Base32 Key:</div>
                      <code className="mt-1 block rounded bg-white border border-[#E6DEC8] p-2 font-mono text-xs text-[#926C15] break-all">
                        {twoFaSetup.secret}
                      </code>
                    </div>
                    <div>
                      <div className="font-bold text-[#1C1710]">Recovery Backup Codes:</div>
                      <div className="mt-1 grid grid-cols-4 gap-1 font-mono text-[11px]">
                        {twoFaSetup.backupCodes.map((bc) => (
                          <span key={bc} className="rounded bg-white border border-[#E6DEC8] px-2 py-1 text-center">
                            {bc}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <input
                        value={twoFaVerifyCode}
                        onChange={(e) => setTwoFaVerifyCode(e.target.value)}
                        placeholder="Enter 6-digit code to activate"
                        className="flex-1 rounded-lg border border-[#E6DEC8] bg-white px-3 py-1.5 font-mono"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch('/api/admin/auth/session', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ action: '2fa_enable', code: twoFaVerifyCode }),
                          });
                          const data = await res.json();
                          if (!res.ok) {
                            notify(data.error || 'Invalid 6-digit code.');
                            return;
                          }
                          onAdminUpdated({ ...admin, twoFactorEnabled: true });
                          notify('Two-Factor Authentication enabled!');
                        }}
                        className="rounded-lg bg-[#926C15] px-4 py-1.5 font-semibold text-white"
                      >
                        Verify &amp; Enable
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: GENERAL, PROPERTY, SECURITY & RETENTION SETTINGS */}
          {settingsTab === 'general' && settingsState && (
            <div className="grid gap-5 lg:grid-cols-2 text-xs">
              <div className="rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs space-y-3">
                <h2 className="text-sm font-bold text-[#1C1710]">General Brand &amp; Regional Settings</h2>
                <label className="block font-semibold">
                  Application Name
                  <input
                    value={settingsState.general.appName}
                    onChange={(e) =>
                      setSettingsState({
                        ...settingsState,
                        general: { ...settingsState.general, appName: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
                  />
                </label>
                <label className="block font-semibold">
                  Brand Tagline
                  <input
                    value={settingsState.general.tagline}
                    onChange={(e) =>
                      setSettingsState({
                        ...settingsState,
                        general: { ...settingsState.general, tagline: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
                  />
                </label>
                <label className="block font-semibold">
                  Contact Email
                  <input
                    value={settingsState.general.contactEmail}
                    onChange={(e) =>
                      setSettingsState({
                        ...settingsState,
                        general: { ...settingsState.general, contactEmail: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
                  />
                </label>
                <label className="block font-semibold">
                  Office Address
                  <input
                    value={settingsState.general.officeAddress}
                    onChange={(e) =>
                      setSettingsState({
                        ...settingsState,
                        general: { ...settingsState.general, officeAddress: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
                  />
                </label>
              </div>

              <div className="rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs space-y-3">
                <h2 className="text-sm font-bold text-[#1C1710]">
                  Security, Session Timeout &amp; Compliance Policies
                </h2>
                <label className="block font-semibold">
                  Session Inactivity Auto-Expiry (Minutes)
                  <input
                    type="number"
                    min={5}
                    max={480}
                    value={settingsState.security.sessionInactivityTimeoutMinutes}
                    onChange={(e) =>
                      setSettingsState({
                        ...settingsState,
                        security: {
                          ...settingsState.security,
                          sessionInactivityTimeoutMinutes: Number(e.target.value),
                        },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
                  />
                </label>
                <label className="block font-semibold">
                  Max Failed Login Attempts Before Lockout
                  <input
                    type="number"
                    min={3}
                    max={15}
                    value={settingsState.security.maxFailedLoginAttempts}
                    onChange={(e) =>
                      setSettingsState({
                        ...settingsState,
                        security: {
                          ...settingsState.security,
                          maxFailedLoginAttempts: Number(e.target.value),
                        },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
                  />
                </label>
                <label className="block font-semibold">
                  Account Lockout Duration (Minutes)
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={settingsState.security.accountLockoutMinutes}
                    onChange={(e) =>
                      setSettingsState({
                        ...settingsState,
                        security: {
                          ...settingsState.security,
                          accountLockoutMinutes: Number(e.target.value),
                        },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
                  />
                </label>
                <label className="flex items-center gap-2 pt-1 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    checked={settingsState.property.requireAdminApprovalBeforePublish}
                    onChange={(e) =>
                      setSettingsState({
                        ...settingsState,
                        property: {
                          ...settingsState.property,
                          requireAdminApprovalBeforePublish: e.target.checked,
                        },
                      })
                    }
                    className="accent-[#926C15]"
                  />
                  <span>Require Admin review before publishing seller property submissions</span>
                </label>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void postGovernance(
                      'settings',
                      'save_settings',
                      settingsState,
                      'Saved platform, security, and property settings.'
                    )
                  }
                  className="w-full rounded-xl bg-[#926C15] py-2.5 font-semibold text-white hover:bg-[#76550F]"
                >
                  Save All Platform Settings
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: 7 ADMIN ROLES & SUB-ADMINISTRATORS */}
          {settingsTab === 'roles' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-2xl border border-[#E6DEC8] bg-white p-4">
                <div className="text-xs text-[#4F4535]">
                  Supported RBAC Tiers: Super Admin, Verification Admin, Property Admin, Construction Admin, Support Admin, Content Admin &amp; Finance Admin.
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setNewAdminModal({
                      username: '',
                      email: '',
                      fullName: '',
                      password: '',
                      adminRole: 'verification_admin',
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#926C15] px-4 py-2 text-xs font-semibold text-white"
                >
                  <UserPlus size={14} /> Add Role-Scoped Administrator
                </button>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {subAdmins.map((sa) => (
                  <article
                    key={sa.id}
                    className="rounded-2xl border border-[#E6DEC8] bg-white p-4 shadow-xs text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-bold text-[#1C1710]">{sa.fullName}</div>
                        <div className="text-[#6B5E48]">@{sa.username} · {sa.email}</div>
                      </div>
                      <span className="rounded-md bg-[#16120B] px-2.5 py-1 text-[10.5px] font-bold text-[#FAD643]">
                        {sa.roleLabel}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#6B5E48]">
                      Status: <strong>{sa.status}</strong> · 2FA: {sa.twoFactorEnabled ? 'Enabled' : 'Off'} · Active Permissions:{' '}
                      <strong>{sa.permissions.length}</strong>
                    </div>
                    {sa.id !== 'admin-realhouz' && (
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            void postGovernance(
                              'settings',
                              'upsert_admin',
                              {
                                ...sa,
                                status: sa.status === 'Active' ? 'Suspended' : 'Active',
                              },
                              `Updated administrator status for ${sa.fullName}.`
                            )
                          }
                          className="rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-1 font-semibold"
                        >
                          {sa.status === 'Active' ? 'Suspend Admin' : 'Reactivate Admin'}
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: FRAUD AND SUSPICIOUS ACTIVITY REVIEW QUEUE */}
          {settingsTab === 'fraud' && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-[#E6DEC8] bg-white p-4 text-xs text-[#4F4535]">
                <strong>Human-in-the-Loop Governance:</strong> Automated anomaly indicators never declare a user or seller fraudulent automatically. Every item below requires explicit administrative review.
              </div>
              {fraudAlerts.length === 0 ? (
                <div className="rounded-2xl border border-[#E6DEC8] bg-white p-8 text-center text-xs text-[#6B5E48]">
                  No suspicious activity alerts pending review.
                </div>
              ) : (
                fraudAlerts.map((fa) => (
                  <article
                    key={fa.id}
                    className="rounded-2xl border border-[#E6DEC8] bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-900">
                          {fa.severity} · {fa.category}
                        </span>
                        <span className="font-bold text-[#1C1710]">{fa.entityLabel}</span>
                        <span className="rounded-full bg-[#F5EFE0] px-2 py-0.5 text-[10px] font-bold text-[#926C15]">
                          {fa.status}
                        </span>
                      </div>
                      <p className="mt-1 text-[#4F4535]">{fa.summary}</p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          void postGovernance(
                            'fraud',
                            'review',
                            { alertId: fa.id, status: 'Investigating', notes: 'Under verification' },
                            'Marked alert as Investigating.'
                          )
                        }
                        className="rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-1.5 font-semibold"
                      >
                        Investigate
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void postGovernance(
                            'fraud',
                            'review',
                            { alertId: fa.id, status: 'Dismissed', notes: 'Verified false positive' },
                            'Dismissed anomaly alert.'
                          )
                        }
                        className="rounded-lg bg-emerald-700 px-3 py-1.5 font-semibold text-white"
                      >
                        Dismiss
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          )}

          {/* TAB 5: BACKUP, RECOVERY & DATA MANAGEMENT */}
          {settingsTab === 'backups' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6DEC8] bg-white p-5">
                <div className="text-xs">
                  <h2 className="text-sm font-bold text-[#1C1710]">
                    Operational Vault Snapshots &amp; Elevated Recovery
                  </h2>
                  <p className="text-[#6B5E48]">
                    Create point-in-time JSON snapshots of all platform collections. Snapshot restoration automatically captures a Pre-Restore safety backup and never overwrites immutable audit logs.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void postGovernance(
                      'settings',
                      'create_backup',
                      { notes: 'Manual Super Admin operational snapshot' },
                      'Database backup snapshot created!'
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#926C15] px-4 py-2 text-xs font-semibold text-white"
                >
                  <Database size={14} /> Create Backup Snapshot Now
                </button>
              </div>

              {backups.length === 0 ? (
                <div className="rounded-2xl border border-[#E6DEC8] bg-white p-8 text-center text-xs text-[#6B5E48]">
                  No backup snapshots recorded yet. Click “Create Backup Snapshot Now” to capture your first recovery point.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {backups.map((bkp) => (
                    <div
                      key={bkp.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6DEC8] bg-white p-4 text-xs"
                    >
                      <div>
                        <div className="font-bold text-[#1C1710]">
                          {bkp.id} ({bkp.backupType})
                        </div>
                        <div className="text-[11px] text-[#6B5E48]">
                          {(bkp.sizeBytes / 1024).toFixed(1)} KB · {bkp.collectionsIncluded.length} collections · Triggered by {bkp.triggeredBy} on{' '}
                          {new Date(bkp.createdAt).toLocaleString('en-IN')}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setRestoreModal({ backupId: bkp.id, confirmPhrase: '', reason: '' })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 font-semibold text-red-900"
                      >
                        <RotateCcw size={13} /> Restore Snapshot
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* CMS EDITOR & VERSION RESTORE MODAL */}
      {activeCms && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E6DEC8] bg-white p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[#E6DEC8] pb-3">
              <h3 className="text-base font-bold text-[#1C1710]">{activeCms.title}</h3>
              <button type="button" onClick={() => setActiveCms(null)}>
                <X size={18} />
              </button>
            </div>
            <label className="block font-semibold">
              Publication Status
              <select
                value={activeCms.status}
                onChange={(e) => setActiveCms({ ...activeCms, status: e.target.value as any })}
                className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
              >
                {['Published', 'Draft', 'Unpublished'].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="block font-semibold">
              Structured Content Fields (JSON)
              <textarea
                rows={10}
                value={cmsJsonDraft}
                onChange={(e) => setCmsJsonDraft(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] p-3 font-mono text-[11.5px]"
              />
            </label>

            {activeCms.versions.length > 0 && (
              <div className="space-y-1.5">
                <div className="font-bold">Previous Saved Versions (Click to Restore)</div>
                {activeCms.versions.slice(0, 5).map((v) => (
                  <div
                    key={v.versionId}
                    className="flex items-center justify-between rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-1.5"
                  >
                    <span>
                      {v.versionId} — {new Date(v.savedAt).toLocaleString('en-IN')} by {v.savedBy}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await postGovernance(
                          'cms',
                          'restore',
                          { key: activeCms.key, restoreVersionId: v.versionId },
                          `Restored CMS version ${v.versionId}.`
                        );
                        setActiveCms(null);
                      }}
                      className="text-[#926C15] font-bold hover:underline"
                    >
                      Restore
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveCms(null)}
                className="rounded-lg border border-[#E6DEC8] px-4 py-2 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const parsed = JSON.parse(cmsJsonDraft);
                    await postGovernance(
                      'cms',
                      'update',
                      { key: activeCms.key, status: activeCms.status, fields: parsed },
                      `Saved & ${activeCms.status.toLowerCase()} "${activeCms.title}"!`
                    );
                    setActiveCms(null);
                  } catch {
                    notify('Check JSON syntax before saving.');
                  }
                }}
                className="rounded-lg bg-[#926C15] px-4 py-2 font-semibold text-white"
              >
                Save &amp; Apply Content
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AUDIT DIFF INSPECTOR MODAL */}
      {selectedAuditDiff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E6DEC8] bg-white p-6 shadow-2xl space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[#E6DEC8] pb-2">
              <h3 className="font-bold text-sm">{selectedAuditDiff.id} · Audit Value Diff</h3>
              <button type="button" onClick={() => setSelectedAuditDiff(null)}>
                <X size={16} />
              </button>
            </div>
            <div>
              <div className="font-bold text-[#6B5E48]">Previous Value:</div>
              <pre className="mt-1 rounded-lg bg-[#FBF8F1] border border-[#E6DEC8] p-2.5 font-mono text-[11px] overflow-x-auto">
                {JSON.stringify(selectedAuditDiff.previousValue ?? null, null, 2)}
              </pre>
            </div>
            <div>
              <div className="font-bold text-[#926C15]">Updated Value:</div>
              <pre className="mt-1 rounded-lg bg-[#FBF8F1] border border-[#E6DEC8] p-2.5 font-mono text-[11px] overflow-x-auto">
                {JSON.stringify(selectedAuditDiff.updatedValue ?? null, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* ADD ROLE-SCOPED SUB-ADMIN MODAL */}
      {newAdminModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E6DEC8] bg-white p-6 shadow-2xl space-y-3.5 text-xs">
            <h3 className="text-base font-bold text-[#1C1710]">Create Role-Scoped Administrator</h3>
            <label className="block font-semibold">
              Full Name
              <input
                value={newAdminModal.fullName}
                onChange={(e) => setNewAdminModal({ ...newAdminModal, fullName: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
              />
            </label>
            <label className="block font-semibold">
              Username
              <input
                value={newAdminModal.username}
                onChange={(e) => setNewAdminModal({ ...newAdminModal, username: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
              />
            </label>
            <label className="block font-semibold">
              Official Email
              <input
                type="email"
                value={newAdminModal.email}
                onChange={(e) => setNewAdminModal({ ...newAdminModal, email: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
              />
            </label>
            <label className="block font-semibold">
              Administrative Role (7 RBAC Tiers)
              <select
                value={newAdminModal.adminRole}
                onChange={(e) =>
                  setNewAdminModal({ ...newAdminModal, adminRole: e.target.value as AdminRoleType })
                }
                className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
              >
                {(Object.entries(ADMIN_ROLE_LABELS) as Array<[AdminRoleType, string]>).map(
                  ([roleKey, label]) => (
                    <option key={roleKey} value={roleKey}>
                      {label}
                    </option>
                  )
                )}
              </select>
            </label>
            <label className="block font-semibold">
              Initial Strong Password
              <input
                type="password"
                value={newAdminModal.password}
                onChange={(e) => setNewAdminModal({ ...newAdminModal, password: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewAdminModal(null)}
                className="rounded-lg border border-[#E6DEC8] px-4 py-2 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await postGovernance(
                    'settings',
                    'upsert_admin',
                    newAdminModal,
                    `Created ${ADMIN_ROLE_LABELS[newAdminModal.adminRole]} account for ${newAdminModal.fullName}.`
                  );
                  setNewAdminModal(null);
                }}
                className="rounded-lg bg-[#926C15] px-4 py-2 font-semibold text-white"
              >
                Create Administrator
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ELEVATED SUPER ADMIN BACKUP RESTORE CONFIRMATION MODAL */}
      {restoreModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-red-300 bg-white p-6 shadow-2xl space-y-3.5 text-xs">
            <h3 className="text-base font-bold text-red-900">
              Elevated Confirmation: Restore Snapshot {restoreModal.backupId}
            </h3>
            <p className="text-[#4F4535]">
              A Pre-Restore safety snapshot will be created automatically. Type <strong>RESTORE</strong> and enter a reason to proceed.
            </p>
            <label className="block font-semibold">
              Type RESTORE
              <input
                value={restoreModal.confirmPhrase}
                onChange={(e) => setRestoreModal({ ...restoreModal, confirmPhrase: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2 font-mono"
              />
            </label>
            <label className="block font-semibold">
              Administrative Reason
              <input
                value={restoreModal.reason}
                onChange={(e) => setRestoreModal({ ...restoreModal, reason: e.target.value })}
                placeholder="Reason for snapshot rollback…"
                className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRestoreModal(null)}
                className="rounded-lg border border-[#E6DEC8] px-4 py-2 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={restoreModal.confirmPhrase !== 'RESTORE' || !restoreModal.reason.trim()}
                onClick={async () => {
                  await postGovernance(
                    'settings',
                    'restore_backup',
                    {
                      backupId: restoreModal.backupId,
                      confirmPhrase: restoreModal.confirmPhrase,
                    },
                    `Restored database snapshot ${restoreModal.backupId}.`,
                    restoreModal.reason
                  );
                  setRestoreModal(null);
                }}
                className="rounded-lg bg-red-700 px-4 py-2 font-semibold text-white disabled:opacity-50"
              >
                Confirm Restore
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
