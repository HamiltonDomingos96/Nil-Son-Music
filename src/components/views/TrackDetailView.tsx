import React from 'react';
import {
  Play,
  Pause,
  ArrowDownToLine,
  Heart,
  Share2,
  ArrowLeft,
  ListPlus,
  ShieldCheck,
} from 'lucide-react';
import { Track, AdBanner } from '../../types';
import { CoverArt } from '../CoverArt';
import { TrackCard } from '../TrackCard';
import { AdSlot } from '../AdSlot';

interface TrackDetailViewProps {
  track: Track;
  allTracks: Track[];
  adBanners: AdBanner[];
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  likedTrackIds: Set<string>;
  onPlayToggle: (track: Track) => void;
  onSeek: (sec: number) => void;
  onOpenDownloadModal: (track: Track) => void;
  onToggleLike: (trackId: string) => void;
  onAddToQueue: (track: Track) => void;
  onAddToPlaylist: (track: Track) => void;
  onSelectArtist: (artistId: string) => void;
  onOpenTrack: (track: Track) => void;
  onShareTrack: (track: Track) => void;
  onBack: () => void;
  onInternalNavigate: (path: string) => void;
}

export const TrackDetailView: React.FC<TrackDetailViewProps> = ({
  track,
  allTracks,
  adBanners,
  currentTrack,
  isPlaying,
  currentTime,
  duration,
  likedTrackIds,
  onPlayToggle,
  onSeek,
  onOpenDownloadModal,
  onToggleLike,
  onAddToQueue,
  onAddToPlaylist,
  onSelectArtist,
  onOpenTrack,
  onShareTrack,
  onBack,
  onInternalNavigate,
}) => {
  const isCurrent = currentTrack?.id === track.id;
  const isThisPlaying = isPlaying && isCurrent;
  const isLiked = likedTrackIds.has(track.id);
  const safeDuration = isCurrent && duration > 0 ? duration : track.duration || 1;
  const progressPct = isCurrent ? Math.min(100, Math.max(0, (currentTime / safeDuration) * 100)) : 0;

  const formatSec = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const relatedTracks = allTracks
    .filter((t) => t.id !== track.id)
    .sort((a, b) => (a.genre === track.genre ? -1 : 1))
    .slice(0, 4);

  const shareUrl = `${window.location.origin}/musica/${track.slug}`;

  return (
    <div className="space-y-10 pb-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#575757] hover:text-[#121212] dark:text-[#A1A1A1] dark:hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Voltar</span>
      </button>

      {/* Main Track Showcase */}
      <section className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none p-5 sm:p-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-10 items-center">
          <div className="md:col-span-5 lg:col-span-4">
            <div className="aspect-square w-full max-w-[340px] mx-auto rounded-2xl overflow-hidden bg-[#EFEFEA] dark:bg-[#202020] border border-black/10 dark:border-white/10">
              <CoverArt src={track.coverUrl} alt={track.title} rounded="rounded-2xl" />
            </div>
          </div>

          <div className="md:col-span-7 lg:col-span-8 space-y-4">
            <p className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">
              {track.genre} · {track.releaseDate} · {track.durationFormatted}
            </p>

            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#121212] dark:text-white tracking-tight">
              {track.title}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-sm">
              <button
                type="button"
                onClick={() => track.artistId && onSelectArtist(track.artistId)}
                className="font-semibold text-[#121212] dark:text-white hover:text-[#8A6500] dark:hover:text-[#FFD600] transition-colors"
              >
                {track.artist}
              </button>
              {track.producer && (
                <span className="text-xs text-[#575757] dark:text-[#A1A1A1]">· Prod. {track.producer}</span>
              )}
              {track.composer && (
                <span className="text-xs text-[#575757] dark:text-[#A1A1A1]">· Comp. {track.composer}</span>
              )}
            </div>

            {track.description && (
              <p className="text-sm text-[#575757] dark:text-[#A1A1A1] leading-relaxed max-w-2xl">
                {track.description}
              </p>
            )}

            {/* Track Stats */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#575757] dark:text-[#A1A1A1]">
              <span>
                <strong className="font-mono-tabular text-[#121212] dark:text-white">
                  {track.playsCount.toLocaleString('pt-PT')}
                </strong>{' '}
                reproduções
              </span>
              <span>
                <strong className="font-mono-tabular text-[#121212] dark:text-white">
                  {track.downloadsCount.toLocaleString('pt-PT')}
                </strong>{' '}
                downloads
              </span>
              <span>
                {track.bitrate} · {track.filesize}
              </span>
            </div>

            {/* Inline Player Bar */}
            <div className="p-3.5 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 space-y-2 max-w-xl">
              <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#575757] dark:text-[#A1A1A1]">
                <span>{isCurrent ? formatSec(currentTime) : '0:00'}</span>
                <span className="text-[#121212]/80 dark:text-white/80 font-sans">
                  {isThisPlaying ? 'A reproduzir agora' : isCurrent ? 'Em pausa' : 'Pronto a reproduzir'}
                </span>
                <span>{track.durationFormatted}</span>
              </div>
              <div
                onClick={(e) => {
                  if (!isCurrent) {
                    onPlayToggle(track);
                    return;
                  }
                  const rect = e.currentTarget.getBoundingClientRect();
                  const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  onSeek(pct * safeDuration);
                }}
                className="h-2 rounded-full bg-black/15 dark:bg-white/15 overflow-hidden cursor-pointer"
              >
                <div
                  className="h-full bg-[#B38600] dark:bg-[#FFD600] transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Signature Verification Info */}
            <div className="p-3.5 rounded-xl bg-[#F5F5F2] dark:bg-[#202020] border border-black/10 dark:border-white/10 inline-flex items-center gap-2.5 text-xs text-[#575757] dark:text-[#A1A1A1]">
              <ShieldCheck className="w-4 h-4 text-[#8A6500] dark:text-[#FFD600] shrink-0" />
              <span>
                {track.signedAudioUrl
                  ? 'Áudio validado e protegido com Assinatura Sonora Oficial NIL-SON MUSIC'
                  : 'Disponível para audição e download gratuito na NIL-SON MUSIC'}
              </span>
            </div>

            {/* Action Controls */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => onPlayToggle(track)}
                className="h-11 px-6 rounded-xl bg-[#FFD600] hover:brightness-105 text-[#101010] font-semibold text-sm flex items-center gap-2 transition-all"
              >
                {isThisPlaying ? (
                  <>
                    <Pause className="w-4 h-4 fill-[#101010]" />
                    <span>Pausar</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-[#101010]" />
                    <span>Reproduzir</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onOpenDownloadModal(track)}
                className="h-11 px-5 rounded-xl bg-[#EFEFEA] hover:bg-[#E4E4DE] dark:bg-[#202020] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-[#121212] dark:text-white font-semibold text-sm flex items-center gap-2 transition-colors"
              >
                <ArrowDownToLine className="w-4 h-4 text-[#8A6500] dark:text-[#FFD600]" />
                <span>Download MP3</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleLike(track.id)}
                aria-label="Favorito"
                className={`h-11 w-11 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] border border-black/10 dark:border-white/10 flex items-center justify-center transition-colors ${
                  isLiked
                    ? 'text-[#8A6500] dark:text-[#FFD600]'
                    : 'text-[#575757] hover:text-[#121212] dark:text-[#A1A1A1] dark:hover:text-white'
                }`}
              >
                <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#8A6500] dark:fill-[#FFD600]' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => onAddToPlaylist(track)}
                aria-label="Adicionar à playlist"
                className="h-11 px-4 rounded-xl bg-[#EFEFEA] hover:bg-[#E4E4DE] dark:bg-[#202020] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#121212] dark:text-white"
              >
                + Playlist
              </button>

              <button
                type="button"
                onClick={() => onAddToQueue(track)}
                aria-label="Adicionar à fila"
                className="h-11 w-11 rounded-xl bg-[#EFEFEA] hover:bg-[#E4E4DE] dark:bg-[#202020] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-[#575757] hover:text-[#121212] dark:text-[#A1A1A1] dark:hover:text-white flex items-center justify-center"
              >
                <ListPlus className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onShareTrack(track)}
                aria-label="Partilhar"
                className="h-11 px-4 rounded-xl bg-[#EFEFEA] hover:bg-[#E4E4DE] dark:bg-[#202020] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#121212] dark:text-white flex items-center gap-1.5"
              >
                <Share2 className="w-4 h-4 text-[#8A6500] dark:text-[#FFD600]" />
                <span>Partilhar</span>
              </button>
            </div>

            {/* Social Share Links */}
            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-[#575757] dark:text-[#A1A1A1]">
              <span>Partilhar em:</span>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Ouve "${track.title}" de ${track.artist} na NIL-SON MUSIC: ${shareUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#8A6500] dark:hover:text-[#FFD600]"
              >
                WhatsApp
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#8A6500] dark:hover:text-[#FFD600]"
              >
                Facebook
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`${track.title} — ${track.artist} na NIL-SON MUSIC`)}&url=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#8A6500] dark:hover:text-[#FFD600]"
              >
                X / Twitter
              </a>
            </div>
          </div>
        </div>
      </section>

      <AdSlot
        placement="download_page"
        banners={adBanners}
        onInternalNavigate={onInternalNavigate}
      />

      {/* Related Tracks */}
      {relatedTracks.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-[#121212] dark:text-white">Músicas Relacionadas</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {relatedTracks.map((rel) => (
              <TrackCard
                key={rel.id}
                track={rel}
                isPlaying={isPlaying}
                isCurrentTrack={currentTrack?.id === rel.id}
                isLiked={likedTrackIds.has(rel.id)}
                onPlayToggle={onPlayToggle}
                onOpenTrack={onOpenTrack}
                onOpenDownload={onOpenDownloadModal}
                onToggleLike={onToggleLike}
                onSelectArtist={onSelectArtist}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
