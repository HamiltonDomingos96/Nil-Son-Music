import React from 'react';
import { Play, Pause, ArrowDownToLine, Heart } from 'lucide-react';
import { Track } from '../types';
import { CoverArt } from './CoverArt';

interface TrackCardProps {
  track: Track;
  isPlaying: boolean;
  isCurrentTrack: boolean;
  isLiked: boolean;
  onPlayToggle: (track: Track) => void;
  onOpenTrack: (track: Track) => void;
  onOpenDownload: (track: Track) => void;
  onToggleLike: (trackId: string) => void;
  onSelectArtist?: (artistId: string) => void;
}

export const TrackCard: React.FC<TrackCardProps> = ({
  track,
  isPlaying,
  isCurrentTrack,
  isLiked,
  onPlayToggle,
  onOpenTrack,
  onOpenDownload,
  onToggleLike,
  onSelectArtist,
}) => {
  const isThisPlaying = isCurrentTrack && isPlaying;

  return (
    <article
      onClick={() => onOpenTrack(track)}
      className={`group bg-[#202020] hover:bg-[#262626] rounded-2xl p-3.5 transition-colors cursor-pointer flex flex-col justify-between border ${
        isCurrentTrack ? 'border-[#FFD600]/60' : 'border-white/5 hover:border-white/15'
      }`}
    >
      <div>
        {/* Square Cover + Floating Play Trigger */}
        <div className="relative aspect-square w-full rounded-xl overflow-hidden mb-3 bg-[#191919]">
          <CoverArt src={track.coverUrl} alt={`${track.title} — ${track.artist}`} rounded="rounded-xl" />

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPlayToggle(track);
            }}
            aria-label={isThisPlaying ? `Pausar ${track.title}` : `Reproduzir ${track.title}`}
            className={`absolute bottom-2.5 right-2.5 w-11 h-11 rounded-full bg-[#FFD600] text-[#101010] flex items-center justify-center shadow-lg transition-transform duration-200 hover:scale-105 active:scale-95 ${
              isThisPlaying ? 'opacity-100' : 'opacity-95 sm:opacity-0 sm:group-hover:opacity-100'
            }`}
          >
            {isThisPlaying ? (
              <Pause className="w-5 h-5 fill-[#101010]" />
            ) : (
              <Play className="w-5 h-5 fill-[#101010] ml-0.5" />
            )}
          </button>
        </div>

        {/* Title & Artist */}
        <h3 className={`font-semibold text-sm truncate ${isCurrentTrack ? 'text-[#FFD600]' : 'text-white'}`}>
          {track.title}
        </h3>
        <button
          type="button"
          onClick={(e) => {
            if (track.artistId && onSelectArtist) {
              e.stopPropagation();
              onSelectArtist(track.artistId);
            }
          }}
          className="text-xs text-[#A1A1A1] hover:text-white truncate block mt-0.5 text-left w-full transition-colors"
        >
          {track.artist}
        </button>

        {/* Clean Unboxed Metadata */}
        <p className="text-[11px] text-[#A1A1A1] mt-1.5 truncate">
          {track.genre} · {track.releaseDate}
        </p>
      </div>

      {/* Bottom Action Strip */}
      <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleLike(track.id);
          }}
          aria-label={isLiked ? 'Remover dos favoritos' : 'Guardar nos favoritos'}
          className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg transition-colors ${
            isLiked ? 'text-[#FFD600]' : 'text-[#A1A1A1] hover:text-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#FFD600]' : ''}`} />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenDownload(track);
          }}
          className="px-3 py-1.5 rounded-lg bg-[#191919] hover:bg-[#FFD600] text-white hover:text-[#101010] text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <ArrowDownToLine className="w-3.5 h-3.5" />
          <span>Download</span>
        </button>
      </div>
    </article>
  );
};
