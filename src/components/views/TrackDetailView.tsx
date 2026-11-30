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
  likedTrackIds: Set<string>;
  onPlayToggle: (track: Track) => void;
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
  likedTrackIds,
  onPlayToggle,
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
  const isThisPlaying = isPlaying && currentTrack?.id === track.id;
  const isLiked = likedTrackIds.has(track.id);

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
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#A1A1A1] hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Voltar</span>
      </button>

      {/* Main Track Showcase */}
      <section className="rounded-3xl bg-[#191919] border border-white/10 p-5 sm:p-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-10 items-center">
          <div className="md:col-span-5 lg:col-span-4">
            <div className="aspect-square w-full max-w-[340px] mx-auto rounded-2xl overflow-hidden bg-[#202020] border border-white/10">
              <CoverArt src={track.coverUrl} alt={track.title} rounded="rounded-2xl" />
            </div>
          </div>

          <div className="md:col-span-7 lg:col-span-8 space-y-4">
            <p className="text-xs font-semibold text-[#FFD600]">
              {track.genre} · {track.releaseDate} · {track.durationFormatted}
            </p>

            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              {track.title}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-sm">
              <button
                type="button"
                onClick={() => track.artistId && onSelectArtist(track.artistId)}
                className="font-semibold text-white hover:text-[#FFD600] transition-colors"
              >
                {track.artist}
              </button>
              {track.producer && (
                <span className="text-xs text-[#A1A1A1]">· Prod. {track.producer}</span>
              )}
              {track.composer && (
                <span className="text-xs text-[#A1A1A1]">· Comp. {track.composer}</span>
              )}
            </div>

            {track.description && (
              <p className="text-sm text-[#A1A1A1] leading-relaxed max-w-2xl">
                {track.description}
              </p>
            )}

            {/* Signature Verification Info */}
            <div className="p-3.5 rounded-xl bg-[#202020] border border-white/10 inline-flex items-center gap-2.5 text-xs text-[#A1A1A1]">
              <ShieldCheck className="w-4 h-4 text-[#FFD600] shrink-0" />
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
                className="h-11 px-5 rounded-xl bg-[#202020] hover:bg-[#2a2a2a] border border-white/10 text-white font-semibold text-sm flex items-center gap-2 transition-colors"
              >
                <ArrowDownToLine className="w-4 h-4 text-[#FFD600]" />
                <span>Download MP3</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleLike(track.id)}
                aria-label="Favorito"
                className={`h-11 w-11 rounded-xl bg-[#202020] border border-white/10 flex items-center justify-center transition-colors ${
                  isLiked ? 'text-[#FFD600]' : 'text-[#A1A1A1] hover:text-white'
                }`}
              >
                <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#FFD600]' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => onAddToPlaylist(track)}
                aria-label="Adicionar à playlist"
                className="h-11 px-4 rounded-xl bg-[#202020] hover:bg-[#2a2a2a] border border-white/10 text-xs font-semibold text-white"
              >
                + Playlist
              </button>

              <button
                type="button"
                onClick={() => onAddToQueue(track)}
                aria-label="Adicionar à fila"
                className="h-11 w-11 rounded-xl bg-[#202020] hover:bg-[#2a2a2a] border border-white/10 text-[#A1A1A1] hover:text-white flex items-center justify-center"
              >
                <ListPlus className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onShareTrack(track)}
                aria-label="Partilhar"
                className="h-11 px-4 rounded-xl bg-[#202020] hover:bg-[#2a2a2a] border border-white/10 text-xs font-semibold text-white flex items-center gap-1.5"
              >
                <Share2 className="w-4 h-4 text-[#FFD600]" />
                <span>Partilhar</span>
              </button>
            </div>

            {/* Social Share Links */}
            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-[#A1A1A1]">
              <span>Partilhar em:</span>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Ouve "${track.title}" de ${track.artist} na NIL-SON MUSIC: ${shareUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#FFD600]"
              >
                WhatsApp
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#FFD600]"
              >
                Facebook
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`${track.title} — ${track.artist} na NIL-SON MUSIC`)}&url=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#FFD600]"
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
          <h2 className="font-display text-xl font-bold text-white">Músicas Relacionadas</h2>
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
