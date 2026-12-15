'use client';

export default function BrandWordmark({
  compact = false,
  className = '',
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <span className={`group inline-flex items-center gap-2.5 select-none ${className}`}>
      <img
        src="/images/buildvista-icon.png"
        alt="Buildvista"
        className={
          compact
            ? 'h-9 w-9 shrink-0 object-contain transition-transform duration-300 ease-out group-hover:scale-105'
            : 'h-11 w-11 shrink-0 object-contain transition-transform duration-300 ease-out group-hover:scale-105'
        }
      />
      <span
        className={`buildvista-wordmark inline-flex items-baseline font-bold tracking-[-0.03em] ${
          compact ? 'text-[19px]' : 'text-[22px]'
        }`}
      >
        <span className="text-[#152423] transition-transform duration-300 ease-out group-hover:-translate-y-[0.5px]">
          Build
        </span>
        <span
          className="buildvista-vista relative inline-block transition-all duration-300 ease-out group-hover:translate-x-[1px] group-hover:tracking-[0.01em]"
          style={{ color: '#0E8C84' }}
        >
          vista
          <span
            aria-hidden="true"
            className="buildvista-underline pointer-events-none absolute -bottom-0.5 left-0 right-0 h-[2px] origin-left rounded-full bg-[#0E8C84]"
          />
        </span>
      </span>
    </span>
  );
}
