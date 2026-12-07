import React from 'react';
import { ExternalLink } from 'lucide-react';
import { AdBanner, AdPlacement } from '../types';

interface AdSlotProps {
  placement: AdPlacement;
  banners: AdBanner[];
  onInternalNavigate?: (path: string) => void;
}

export const AdSlot: React.FC<AdSlotProps> = ({ placement, banners, onInternalNavigate }) => {
  const adClient = (import.meta as any).env?.VITE_ADSENSE_CLIENT_ID;
  const now = new Date().toISOString().slice(0, 10);

  const activeBanner = banners.find(
    (b) =>
      b.placement === placement &&
      b.active &&
      (!b.startDate || b.startDate <= now) &&
      (!b.endDate || b.endDate >= now)
  );

  if (!activeBanner && !adClient) return null;

  if (!activeBanner && adClient) {
    return (
      <div className="my-4 p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none text-center">
        <span className="block text-[11px] text-[#575757] dark:text-[#A1A1A1] mb-1">Espaço Publicitário</span>
        <ins
          className="adsbygoogle block"
          data-ad-client={adClient}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    );
  }

  if (!activeBanner) return null;

  const isInternal = activeBanner.targetUrl.startsWith('/');
  const isSafeExternal =
    activeBanner.targetUrl.startsWith('https://') || activeBanner.targetUrl.startsWith('http://');

  const handleClick = () => {
    if (isInternal && onInternalNavigate) {
      onInternalNavigate(activeBanner.targetUrl);
    } else if (isSafeExternal) {
      window.open(activeBanner.targetUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <aside
      aria-label={`Publicidade: ${activeBanner.advertiserName}`}
      className="rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
    >
      <div className="flex items-center gap-4 min-w-0">
        {activeBanner.imageUrl && (
          <img
            src={activeBanner.imageUrl}
            alt={activeBanner.advertiserName}
            referrerPolicy="no-referrer"
            className="w-14 h-14 rounded-xl object-cover shrink-0 bg-[#EFEFEA] dark:bg-[#202020]"
          />
        )}
        <div className="min-w-0">
          <p className="text-xs text-[#575757] dark:text-[#A1A1A1] truncate">
            Patrocinado · {activeBanner.advertiserName}
          </p>
          <p className="text-sm sm:text-base font-semibold text-[#121212] dark:text-white mt-0.5 line-clamp-2">
            {activeBanner.headline}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={handleClick}
        className="shrink-0 px-4 py-2 rounded-xl bg-[#EFEFEA] hover:bg-[#FFD600] text-[#121212] hover:text-[#101010] dark:bg-[#202020] dark:hover:bg-[#FFD600] dark:text-white dark:hover:text-[#101010] border border-black/10 dark:border-white/10 hover:border-[#FFD600] text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap"
      >
        <span>{activeBanner.ctaText || 'Saber Mais'}</span>
        {!isInternal && <ExternalLink className="w-3.5 h-3.5" />}
      </button>
    </aside>
  );
};
