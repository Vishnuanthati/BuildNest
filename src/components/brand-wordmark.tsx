'use client';

export default function BrandWordmark({
  compact = false,
  className = '',
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <span className={`group inline-flex items-center gap-2 sm:gap-2.5 select-none ${className}`}>
      <img
        src="/images/buildvista-icon.png"
        alt="RealHouz"
        className={
          compact
            ? 'h-9 w-9 shrink-0 object-contain transition-transform duration-300 ease-out group-hover:scale-105'
            : 'h-9 w-9 sm:h-11 sm:w-11 shrink-0 object-contain transition-transform duration-300 ease-out group-hover:scale-105'
        }
      />
      <span className="inline-flex flex-col items-start justify-center leading-none">
        <span
          className={`realhouz-wordmark inline-flex items-baseline font-bold tracking-[-0.03em] leading-[1.05] ${
            compact ? 'text-[17px] sm:text-[18px]' : 'text-[18px] sm:text-[21px]'
          }`}
        >
          <span className="text-[#152423] transition-transform duration-300 ease-out group-hover:-translate-y-[0.5px]">
            Real
          </span>
          <span
            className="realhouz-houz relative inline-block transition-all duration-300 ease-out group-hover:translate-x-[1px] group-hover:tracking-[0.01em]"
            style={{ color: '#0E8C84' }}
          >
            Houz
            <span
              aria-hidden="true"
              className="realhouz-underline pointer-events-none absolute -bottom-0.5 left-0 right-0 h-[2px] origin-left rounded-full bg-[#0E8C84]"
            />
          </span>
        </span>
        <span
          className={`mt-[3px] block whitespace-nowrap font-medium tracking-[0.01em] text-[#2B010B] ${
            compact ? 'text-[8.5px] sm:text-[9.5px]' : 'text-[8.5px] sm:text-[10.5px]'
          }`}
        >
          From finding land to building dreams
        </span>
      </span>
    </span>
  );
}
