'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  ExternalLink,
  Eye,
  FileText,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  X,
} from 'lucide-react';
import type { AdminSellerRegistrationDTO, SellerDocKey } from '@/lib/seller-store';

const DOC_ORDER: SellerDocKey[] = ['aadhaar', 'pan', 'buildingPermit', 'encumbrance'];

export default function AdminSellerRequests({ tell }: { tell: (msg: string) => void }) {
  const [registrations, setRegistrations] = useState<AdminSellerRegistrationDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    sellerName: string;
    label: string;
    mimeType: string;
    url: string;
  } | null>(null);

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/sellers', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to load seller requests.');
      setRegistrations(data.registrations ?? []);
    } catch (err) {
      tell(err instanceof Error ? err.message : 'Unable to load seller requests.');
    } finally {
      setLoading(false);
    }
  }, [tell]);

  useEffect(() => {
    void loadRegistrations();
  }, [loadRegistrations]);

  async function handleReview(id: string, decision: 'Accepted' | 'Declined') {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/sellers/${encodeURIComponent(id)}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Review action failed.');

      setRegistrations((prev) =>
        prev.map((item) => (item.id === id ? data.registration : item))
      );

      const emailNote =
        data.emailNotification?.status === 'sent'
          ? 'Email sent to seller.'
          : data.emailNotification?.status === 'logged-local-outbox'
          ? 'Notification email generated in local outbox (configure SMTP/Resend for live delivery).'
          : 'Email delivery logged.';

      tell(`Seller request ${decision}. ${emailNote}`);
    } catch (err) {
      tell(err instanceof Error ? err.message : 'Review action failed.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="!mb-1 text-xl font-semibold text-[#152423]">
            Seller Registration Verification Requests
          </h3>
          <p className="muted !m-0">
            Verify seller identity, property location, and all four supporting documents before activating seller accounts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadRegistrations()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#CFE3E0] bg-white px-3.5 py-2 text-xs font-semibold text-[#0E8C84] transition hover:border-[#0E8C84] hover:bg-[#EAF4F2]"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh Requests
        </button>
      </div>

      {loading && registrations.length === 0 ? (
        <div className="management-card mt-4 text-sm text-[#48605E]">
          Loading seller registration requests…
        </div>
      ) : registrations.length === 0 ? (
        <div className="management-card mt-4 text-sm text-[#48605E]">
          No seller registration requests have been submitted yet.
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {registrations.map((reg) => {
            const statusStyle =
              reg.status === 'Accepted'
                ? 'bg-[#0E8C84]/12 text-[#0E8C84] border-[#0E8C84]/35'
                : reg.status === 'Declined'
                ? 'bg-[#E85D4A]/12 text-[#2B010B] border-[#E85D4A]/45'
                : 'bg-[#2B010B]/8 text-[#2B010B] border-[#2B010B]/25';

            return (
              <article
                key={reg.id}
                className="management-card !m-0 border border-[#CFE3E0] bg-white"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#CFE3E0] pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h4 className="!m-0 text-lg font-semibold text-[#152423]">
                        {reg.name}
                      </h4>
                      <span
                        className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold ${statusStyle}`}
                      >
                        {reg.status}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[#48605E]">
                      <span className="inline-flex items-center gap-1.5">
                        <Phone size={13} className="text-[#0E8C84]" />
                        {reg.phone}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Mail size={13} className="text-[#0E8C84]" />
                        {reg.email}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin size={13} className="text-[#0E8C84]" />
                        {reg.location}
                      </span>
                    </div>
                  </div>

                  <span className="text-xs text-[#48605E]">
                    Submitted {new Date(reg.createdAt).toLocaleString()}
                  </span>
                </div>

                {/* 4 Uploaded Verification Documents */}
                <div className="mt-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#48605E]">
                    Uploaded Verification Documents
                  </div>
                  <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    {DOC_ORDER.map((docKey) => {
                      const doc = reg.documents[docKey];
                      return (
                        <div
                          key={docKey}
                          className="flex flex-col justify-between rounded-xl border border-[#CFE3E0] bg-[#EAF4F2]/55 p-3"
                        >
                          <div className="flex items-start gap-2">
                            <FileText size={16} className="mt-0.5 shrink-0 text-[#0E8C84]" />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#152423]">
                                {doc.label}
                              </div>
                              <div className="mt-0.5 truncate text-[11px] text-[#48605E]">
                                {doc.originalName}
                              </div>
                            </div>
                          </div>
                          <div className="mt-2.5 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewDoc({
                                  sellerName: reg.name,
                                  label: doc.label,
                                  mimeType: doc.mimeType,
                                  url: doc.viewUrl,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0E8C84] border border-[#CFE3E0] transition hover:border-[#0E8C84]"
                            >
                              <Eye size={12} />
                              Verify
                            </button>
                            <a
                              href={doc.viewUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2B010B] hover:text-[#E85D4A]"
                            >
                              Open <ExternalLink size={11} />
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Accept / Decline Action Buttons */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#CFE3E0]/70 pt-4">
                  <div className="text-xs text-[#48605E]">
                    {reg.status === 'Pending' ? (
                      <span>Awaiting administrator review &amp; verification.</span>
                    ) : (
                      <span>
                        Reviewed as <strong>{reg.status}</strong>
                        {reg.reviewedAt
                          ? ` on ${new Date(reg.reviewedAt).toLocaleString()}`
                          : ''}
                        {reg.emailNotification
                          ? ` · Email: ${reg.emailNotification.subject} (${reg.emailNotification.status})`
                          : ''}
                      </span>
                    )}
                  </div>

                  {reg.status === 'Pending' && (
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        disabled={busyId === reg.id}
                        onClick={() => void handleReview(reg.id, 'Accepted')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E8C84] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0A6B65] disabled:opacity-50"
                      >
                        <Check size={14} />
                        Accept
                      </button>
                      <button
                        type="button"
                        disabled={busyId === reg.id}
                        onClick={() => void handleReview(reg.id, 'Declined')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#E85D4A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#2B010B] disabled:opacity-50"
                      >
                        <X size={14} />
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Secure Inline Document Viewer Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#152423]/65 p-4 backdrop-blur-sm"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${previewDoc.label} preview`}
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#CFE3E0] bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#CFE3E0] bg-[#EAF4F2] px-5 py-3.5">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#0E8C84]">
                  {previewDoc.sellerName}
                </div>
                <h4 className="!m-0 text-base font-semibold text-[#152423]">
                  {previewDoc.label}
                </h4>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={previewDoc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#CFE3E0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0E8C84]"
                >
                  New Tab <ExternalLink size={12} />
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  aria-label="Close document preview"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#CFE3E0] bg-white text-[#152423] hover:bg-[#E85D4A] hover:text-white"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-[#F7FAFA] p-4">
              {previewDoc.mimeType === 'application/pdf' ? (
                <iframe
                  title={previewDoc.label}
                  src={previewDoc.url}
                  className="h-[70vh] w-full rounded-xl border border-[#CFE3E0] bg-white"
                />
              ) : (
                <img
                  src={previewDoc.url}
                  alt={`${previewDoc.sellerName} - ${previewDoc.label}`}
                  className="mx-auto max-h-[70vh] rounded-xl border border-[#CFE3E0] object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
