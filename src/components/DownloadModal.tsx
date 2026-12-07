import React, { useState } from 'react';
import { X, ArrowDownToLine, CheckCircle2, ShieldCheck, Copy } from 'lucide-react';
import { Track, AdBanner } from '../types';
import { CoverArt } from './CoverArt';
import { AdSlot } from './AdSlot';

interface DownloadModalProps {
  track: Track | null;
  isOpen: boolean;
  adBanners: AdBanner[];
  onClose: () => void;
  onConfirmDownload: (track: Track) => Promise<void>;
  onShowToast: (msg: string) => void;
  onInternalNavigate?: (path: string) => void;
}

export const DownloadModal: React.FC<DownloadModalProps> = ({
  track,
  isOpen,
  adBanners,
  onClose,
  onConfirmDownload,
  onShowToast,
  onInternalNavigate,
}) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen || !track) return null;

  const handleStartDownload = async () => {
    setIsDownloading(true);
    setIsSuccess(false);
    try {
      await onConfirmDownload(track);
      setIsSuccess(true);
      onShowToast(`Download de "${track.title}" concluído!`);
      setTimeout(() => {
        setIsDownloading(false);
        setIsSuccess(false);
        onClose();
      }, 1000);
    } catch (err: any) {
      setIsDownloading(false);
      onShowToast(err?.message || 'Erro ao descarregar o ficheiro.');
    }
  };

  const handleCopyLink = () => {
    const shareUrl = `${window.location.origin}/musica/${track.slug}`;
    navigator.clipboard?.writeText(shareUrl);
    onShowToast('Link da música copiado!');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 sm:p-6 border-b border-black/10 dark:border-white/10 flex items-start justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-[#EFEFEA] dark:bg-[#202020]">
              <CoverArt src={track.coverUrl} alt={track.title} rounded="rounded-xl" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[#8A6500] dark:text-[#FFD600] font-semibold">Download Oficial · NIL-SON MUSIC</p>
              <h2 className="text-lg font-bold text-[#121212] dark:text-white truncate">{track.title}</h2>
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1] truncate">
                {track.artist} · {track.genre} · {track.durationFormatted}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 rounded-xl text-[#575757] hover:text-[#121212] hover:bg-[#EFEFEA] dark:text-[#A1A1A1] dark:hover:text-white dark:hover:bg-[#202020] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="p-4 rounded-xl bg-[#F5F5F2] dark:bg-[#202020] border border-black/10 dark:border-white/10 flex items-start gap-3 text-xs text-[#575757] dark:text-[#A1A1A1]">
            <ShieldCheck className="w-5 h-5 text-[#8A6500] dark:text-[#FFD600] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-[#121212] dark:text-white">
                {track.signedAudioUrl
                  ? 'Versão final processada com Assinatura Sonora NIL-SON MUSIC'
                  : 'Áudio MP3 preparado para distribuição gratuita'}
              </p>
              <p>
                Taxa de bits: {track.bitrate || '320 kbps'} · Tamanho: {track.filesize || 'MP3'}
              </p>
            </div>
          </div>

          <AdSlot
            placement="download_page"
            banners={adBanners}
            onInternalNavigate={(p) => {
              onClose();
              onInternalNavigate?.(p);
            }}
          />

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleStartDownload}
              disabled={isDownloading}
              className="flex-1 h-11 px-5 rounded-xl bg-[#FFD600] hover:brightness-105 text-[#101010] font-semibold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-60"
            >
              {isSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Concluído</span>
                </>
              ) : isDownloading ? (
                <span>A transferir MP3...</span>
              ) : (
                <>
                  <ArrowDownToLine className="w-4 h-4" />
                  <span>Descarregar MP3</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              aria-label="Copiar link da música"
              className="h-11 w-11 rounded-xl bg-[#EFEFEA] hover:bg-[#E4E4DE] dark:bg-[#202020] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-[#121212] dark:text-white flex items-center justify-center transition-colors"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
