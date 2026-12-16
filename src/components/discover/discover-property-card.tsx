'use client';

import {
  BadgeCheck,
  Box,
  CalendarCheck,
  Heart,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  TrainFront,
  Eye,
} from 'lucide-react';
import { useState } from 'react';
import type { DiscoverProperty } from '@/lib/discover-types';

const formatPrice = (p: DiscoverProperty) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(p.price) + (p.purpose === 'Rent' ? ' / month' : '');

export default function DiscoverPropertyCard({
  item,
  saved,
  compared,
  showCompareCheckbox = true,
  onSave,
  onToggleCompare,
  onAddToCompareButton,
  onViewDetails,
  onTitleClick,
  onOpenStudio,
  onScheduleVisit,
  onOpenTour,
  onContactSeller,
}: {
  item: DiscoverProperty;
  saved: boolean;
  compared?: boolean;
  showCompareCheckbox?: boolean;
  onSave: () => void;
  onToggleCompare?: (checked: boolean) => void;
  onAddToCompareButton?: () => void;
  onViewDetails: () => void;
  onTitleClick?: () => void;
  onOpenStudio?: () => void;
  onScheduleVisit?: () => void;
  onOpenTour?: () => void;
  onContactSeller?: () => void;
}) {
  const [heartPulse, setHeartPulse] = useState(false);

  const handleSave = () => {
    setHeartPulse(true);
    onSave();
    setTimeout(() => setHeartPulse(false), 450);
  };

  const isPlot = item.kind === 'plot';
  const isVilla = item.kind === 'villa';
  const sqYd = Math.max(1, Math.round(item.area / 9));
  const pricePerSqYd = Math.round(item.pricePerSqFt * 9);
  const villaPlotSqFt = item.width && item.depth ? item.width * item.depth : item.area;
  const villaPlotSqYd = Math.max(1, Math.round(villaPlotSqFt / 9));

  return (
    <article className="property-card flex h-full flex-col justify-between transition-all duration-300">
      {/* SECTION 1: PROPERTY IMAGE */}
      <div>
        <div className="property-image !h-52 sm:!h-56">
          <button
            type="button"
            className="image-open"
            onClick={onViewDetails}
            aria-label={`Inspect ${item.name}`}
          >
            <img
              src={item.image}
              alt={`${item.name} in ${item.locality}, ${item.district}`}
              loading="lazy"
            />
          </button>

          <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#152423] shadow-xs">
              {item.kind.toUpperCase()} · {item.purpose.toUpperCase()}
            </span>
            {item.approvalAuthority && item.approvalAuthority !== 'Unknown' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#0E8C84]/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs">
                <ShieldCheck size={10} />
                {item.approvalAuthority}
              </span>
            )}
          </div>

          <button
            type="button"
            className={`${saved ? 'save-button saved' : 'save-button'} ${heartPulse ? 'heart-pop' : ''}`}
            onClick={handleSave}
            aria-label={`${saved ? 'Remove from shortlist' : 'Shortlist'} ${item.name}`}
            title={saved ? 'Remove from Favourites' : 'Save to Favourites'}
          >
            <Heart size={17} fill={saved ? 'currentColor' : 'none'} />
          </button>

          <div className="pointer-events-none absolute bottom-2.5 left-3 flex flex-wrap items-center gap-1.5">
            <span
              className={`availability rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-semibold shadow-xs ${item.status.toLowerCase()}`}
            >
              <i />
              {item.status}
            </span>
            {item.negotiable && (
              <span className="rounded-full bg-[#2B010B]/90 px-2.5 py-0.5 text-[10px] font-semibold text-white shadow-xs">
                Negotiable
              </span>
            )}
          </div>

          <span className="sample-label">
            {item.sample ? item.sampleLabel ?? 'Fictional Sample' : 'Verified Listing'}
          </span>
        </div>

        {/* SECTION 2: BASIC INFORMATION */}
        <div className="space-y-3 p-4">
          <div>
            <div className="mb-1 flex items-center justify-between gap-2 text-[11px] text-[#48605E]">
              <span className="inline-flex items-center gap-1 font-medium">
                <MapPin size={12} className="shrink-0 text-[#0E8C84]" />
                {item.locality}, {item.district}
              </span>
              {item.aiMatchScore !== undefined && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EAF4F2] px-2 py-0.5 text-[10px] font-bold text-[#0E8C84]">
                  <Sparkles size={10} />
                  {item.aiMatchScore}% Match
                </span>
              )}
            </div>

            {onTitleClick ? (
              <button
                type="button"
                className="property-title !mb-1 text-left transition-colors hover:text-[#0E8C84]"
                onClick={onTitleClick}
              >
                {item.name}
              </button>
            ) : (
              <h3 className="property-title !mb-1">{item.name}</h3>
            )}

            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#48605E]">
              <span>{item.facing} facing</span>
              {item.roadWidthFt ? <span>· {item.roadWidthFt} ft road</span> : null}
              {item.verifiedSeller && (
                <span className="inline-flex items-center gap-1 font-semibold text-[#0E8C84]">
                  · <BadgeCheck size={12} />
                  {item.verifiedSellerSource === 'sample-demo'
                    ? 'Verified Seller (Sample)'
                    : 'Verified Seller'}
                </span>
              )}
            </div>
          </div>

          <div className="border-t border-[#CFE3E0]/75" />

          {/* SECTION 3: PROPERTY SPECIFICATIONS */}
          <div className="grid grid-cols-3 gap-x-2.5 gap-y-2 rounded-xl bg-[#EAF4F2]/55 p-2.5">
            {isPlot ? (
              <>
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#48605E]">
                    Plot Area
                  </span>
                  <strong className="text-xs font-bold text-[#152423]">{sqYd} sq yd</strong>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#48605E]">
                    Price / sq yd
                  </span>
                  <strong className="text-xs font-bold text-[#152423]">
                    ₹{pricePerSqYd.toLocaleString('en-IN')}
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#48605E]">
                    Dimensions
                  </span>
                  <strong className="text-xs font-bold text-[#152423]">
                    {item.width && item.depth ? `${item.width} × ${item.depth} ft` : `${item.area} sf`}
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#48605E]">
                    Facing
                  </span>
                  <strong className="text-xs font-bold text-[#152423]">{item.facing}</strong>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#48605E]">
                    Road Width
                  </span>
                  <strong className="text-xs font-bold text-[#152423]">
                    {item.roadWidthFt ? `${item.roadWidthFt} ft` : '—'}
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#48605E]">
                    Approval
                  </span>
                  <strong className="text-xs font-bold text-[#152423]">
                    {item.approvalAuthority}
                  </strong>
                </div>
              </>
            ) : isVilla ? (
              <>
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#48605E]">
                    Built-up Area
                  </span>
                  <strong className="text-xs font-bold text-[#152423]">
                    {(item.builtUpArea || item.area).toLocaleString('en-IN')} sf
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#48605E]">
                    Plot Area
                  </span>
                  <strong className="text-xs font-bold text-[#152423]">{villaPlotSqYd} sq yd</strong>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#48605E]">
                    Rooms
                  </span>
                  <strong className="text-xs font-bold text-[#152423]">
                    {item.bedrooms ?? '—'}B · {item.bathrooms ?? '—'}Ba
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#48605E]">
                    Floors
                  </span>
                  <strong className="text-xs font-bold text-[#152423]">
                    {item.floors ?? 2} Floor(s)
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#48605E]">
                    Furnishing
                  </span>
                  <strong className="truncate block text-xs font-bold text-[#152423]">
                    {(item.furnishing ?? 'Semi-furnished').replace('-furnished', '')}
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#48605E]">
                    Price / sq ft
                  </span>
                  <strong className="text-xs font-bold text-[#152423]">
                    ₹{item.pricePerSqFt.toLocaleString('en-IN')}
                  </strong>
                </div>
              </>
            ) : (
              <>
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#48605E]">
                    Area
                  </span>
                  <strong className="text-xs font-bold text-[#152423]">
                    {item.area.toLocaleString('en-IN')} sf
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#48605E]">
                    {item.bedrooms ? 'Bedrooms' : 'Seating'}
                  </span>
                  <strong className="text-xs font-bold text-[#152423]">
                    {item.bedrooms ? `${item.bedrooms} BHK` : `${item.seatingCapacity ?? 12}+ seats`}
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#48605E]">
                    Price / sq ft
                  </span>
                  <strong className="text-xs font-bold text-[#152423]">
                    ₹{item.pricePerSqFt.toLocaleString('en-IN')}
                  </strong>
                </div>
              </>
            )}
          </div>

          <div className="border-t border-[#CFE3E0]/75" />

          {/* SECTION 4: PRICING */}
          <div className="flex items-end justify-between gap-2">
            <div>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#48605E]">
                {item.purpose === 'Rent' ? 'Monthly Rent' : 'Total Price'}
              </span>
              <b className="text-lg font-bold tracking-tight text-[#152423]">
                {formatPrice(item)}
              </b>
            </div>
            <div className="text-right text-[11px] text-[#48605E]">
              <span className="block font-medium text-[#152423]">
                {isPlot
                  ? `₹${pricePerSqYd.toLocaleString('en-IN')} / sq yd`
                  : `₹${item.pricePerSqFt.toLocaleString('en-IN')} / sq ft`}
              </span>
              {item.distanceMetroKm !== undefined && (
                <span className="inline-flex items-center gap-1">
                  <TrainFront size={11} className="text-[#0E8C84]" />
                  Metro {item.distanceMetroKm} km
                </span>
              )}
            </div>
          </div>

          <div className="border-t border-[#CFE3E0]/75" />

          {/* SECTION 5: ACTION BUTTONS */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={onViewDetails}
                className="inline-flex items-center gap-1 rounded-lg border border-[#0E8C84] bg-[#EAF4F2] px-2.5 py-1.5 text-xs font-semibold text-[#0E8C84] transition hover:bg-[#0E8C84] hover:text-white"
              >
                <span>View Details</span>
                <span className="sr-only"> — View cost and locality details</span>
              </button>

              {isPlot && onOpenStudio && (
                <button
                  type="button"
                  onClick={onOpenStudio}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0E8C84] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#E85D4A]"
                >
                  <Box size={13} />
                  Open in Building Studio
                </button>
              )}

              {showCompareCheckbox && onToggleCompare ? (
                <label className="check-label !mb-0 text-xs font-medium text-[#152423]">
                  <input
                    type="checkbox"
                    checked={Boolean(compared)}
                    onChange={(e) => onToggleCompare(e.target.checked)}
                  />
                  Compare
                </label>
              ) : (
                onAddToCompareButton && (
                  <button
                    type="button"
                    onClick={onAddToCompareButton}
                    className="rounded-lg border border-[#CFE3E0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#152423] transition hover:border-[#0E8C84] hover:text-[#0E8C84]"
                  >
                    {compared ? 'Added to Compare' : 'Add to Compare'}
                  </button>
                )
              )}
            </div>

            {(onOpenTour || onScheduleVisit || onContactSeller) && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {item.virtualTourUrl && onOpenTour && (
                  <button
                    type="button"
                    onClick={onOpenTour}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#CFE3E0] bg-white px-2 py-1 text-[11px] font-semibold text-[#0E8C84] transition hover:border-[#0E8C84] hover:bg-[#EAF4F2]"
                  >
                    <Eye size={12} />
                    360° Virtual Tour
                  </button>
                )}

                {onScheduleVisit && (
                  <button
                    type="button"
                    onClick={onScheduleVisit}
                    disabled={item.status === 'Sold'}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#CFE3E0] bg-white px-2 py-1 text-[11px] font-semibold text-[#152423] transition hover:border-[#0E8C84] hover:text-[#0E8C84] disabled:opacity-45"
                  >
                    <CalendarCheck size={12} />
                    Schedule a Visit
                  </button>
                )}

                {onContactSeller && (
                  <button
                    type="button"
                    onClick={onContactSeller}
                    className="ml-auto inline-flex items-center gap-1 rounded-lg bg-[#2B010B] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#E85D4A]"
                  >
                    <MessageSquare size={12} />
                    Contact Seller
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
