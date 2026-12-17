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
      {/* Golden Architectural Icon */}
      <span
        className={`realhouz-icon-wrap relative z-10 inline-flex shrink-0 items-center justify-center bg-transparent ${
          compact ? 'h-9 w-9' : 'h-9 w-9 sm:h-11 sm:w-11'
        }`}
      >
        <img
          src="/images/realhouz-icon.svg"
          alt="RealHouz"
          className="h-full w-full object-contain transition-transform duration-300 ease-out group-hover:scale-105"
        />
      </span>

      {/* Sliding Name Reveal Mask (matches Sliding Name reference video) */}
      <span className="realhouz-slide-mask inline-flex overflow-hidden py-0.5">
        <span className="realhouz-slide-track inline-flex flex-col items-start justify-center leading-none">
          <span
            className={`realhouz-wordmark inline-flex items-baseline font-bold tracking-[-0.03em] leading-[1.05] ${
              compact ? 'text-[17px] sm:text-[18px]' : 'text-[18px] sm:text-[21px]'
            }`}
          >
            <span className="text-[#1C1710]">Real</span>
            <span
              className="realhouz-houz relative inline-block"
              style={{ color: '#926C15' }}
            >
              Houz
              <span
                aria-hidden="true"
                className="realhouz-underline pointer-events-none absolute -bottom-0.5 left-0 right-0 h-[2px] origin-left rounded-full bg-gradient-to-r from-[#926C15] via-[#FAD643] to-[#DBB42C]"
              />
            </span>
          </span>
          <span
            className={`mt-[3px] block whitespace-nowrap font-medium tracking-[0.01em] text-[#5C4A26] ${
              compact ? 'text-[8.5px] sm:text-[9.5px]' : 'text-[8.5px] sm:text-[10.5px]'
            }`}
          >
            From finding land to building dreams
          </span>
        </span>
      </span>
    </span>
  );
}
