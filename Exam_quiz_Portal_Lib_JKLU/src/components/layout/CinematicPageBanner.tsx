import React from 'react';

export interface CinematicPageBannerProps {
  videoSrc: string;
  posterSrc: string;
  ariaLabel: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  compact?: boolean;
  maxWidthClass?: string;
  /** CSS object-position so desktop widescreen crop preserves the scene's focal subject */
  objectPosition?: string;
}

/**
 * Responsive 2D anime ambient banner: keeps the mobile proportion intact while giving
 * laptop/desktop widescreens enough vertical aperture + scene-specific focal alignment
 * so characters, arches, and desks are never awkwardly cropped.
 */
export const CinematicPageBanner: React.FC<CinematicPageBannerProps> = ({
  videoSrc,
  posterSrc,
  ariaLabel,
  title,
  subtitle,
  actions,
  compact = false,
  maxWidthClass = 'max-w-[1680px]',
  objectPosition = 'center 52%',
}) => {
  return (
    <section
      className={`relative w-full flex items-end bg-[#0E1015] text-[#FAF8F4] overflow-hidden border-b border-[#0F0F10]/20 ${
        compact
          ? 'min-h-[215px] sm:min-h-[250px] md:min-h-[380px] lg:min-h-[46svh] max-h-[500px]'
          : 'min-h-[245px] sm:min-h-[280px] md:min-h-[420px] lg:min-h-[54svh] max-h-[560px]'
      }`}
    >
      <video
        key={videoSrc}
        ref={(el) => {
          if (el) {
            el.defaultMuted = true;
            el.muted = true;
            if (el.paused) el.play().catch(() => {});
          }
        }}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        poster={posterSrc}
        aria-label={ariaLabel}
        style={{ objectPosition }}
        className="pointer-events-none select-none absolute inset-0 h-full w-full object-cover motion-reduce:hidden"
      >
        <source src={videoSrc} type="video/mp4" />
      </video>

      <img
        src={posterSrc}
        alt={ariaLabel}
        style={{ objectPosition }}
        className="pointer-events-none select-none hidden motion-reduce:block absolute inset-0 h-full w-full object-cover"
      />

      {/* Top vignette for transparent zero-blur GlobalNavbar legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'linear-gradient(180deg, rgba(10,11,16,0.62) 0%, rgba(10,11,16,0.24) 36%, transparent 62%)',
        }}
      />

      {/* Left + Bottom directional scrim so white display typography stays >= 10:1 legible while keeping right-side anime scene vivid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2]"
        style={{
          background:
            'linear-gradient(180deg, transparent 24%, rgba(10,11,16,0.46) 66%, rgba(10,11,16,0.88) 100%), linear-gradient(90deg, rgba(10,11,16,0.58) 0%, rgba(10,11,16,0.26) 46%, transparent 80%)',
        }}
      />

      <div
        className={`relative z-10 w-full ${maxWidthClass} mx-auto px-4 sm:px-6 lg:px-10 pt-24 sm:pt-28 pb-6 sm:pb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4`}
      >
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="font-display text-[28px] sm:text-[38px] lg:text-[42px] font-normal tracking-[-0.025em] leading-[1.06] text-[#FAF8F4] drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]">
            {title}
          </h1>
          {subtitle && (
            <p className="text-[13.5px] sm:text-[14.5px] text-[#F2EFE9]/90 leading-[1.5] drop-shadow-[0_1px_8px_rgba(0,0,0,0.45)]">
              {subtitle}
            </p>
          )}
        </div>

        {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
      </div>
    </section>
  );
};

export default CinematicPageBanner;
