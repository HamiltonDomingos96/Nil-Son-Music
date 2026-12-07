import React from 'react';
import { Play, Pause, ArrowDownToLine, Heart } from 'lucide-react';
import { Track } from '../types';
import { CoverArt } from './CoverArt';

interface TrackRowProps {
  track: Track;
  index: number;
  isPlaying: boolean;
  isCurrentTrack: boolean;
  isLiked: boolean;
  onPlayToggle: (track: Track) => void;
  onOpenTrack?: (track: Track) => void;
  onOpenDownloadModal: (track: Track) => void;
  onToggleLike: (trackId: string) => void;
}

export const TrackRow: React.FC<TrackRowProps> = ({
  track,
  index,
  isPlaying,
  isCurrentTrack,
  isLiked,
  onPlayToggle,
  onOpenTrack,
  onOpenDownloadModal,
  onToggleLike,
}) => {
  const isThisPlaying = isCurrentTrack && isPlaying;

  return (
    <div
      onClick={() => (onOpenTrack ? onOpenTrack(track) : onPlayToggle(track))}
      className={`group flex items-center justify-between gap-3 px-3 sm:px-4 py-2.5 rounded-xl transition-colors cursor-pointer ${
        isCurrentTrack
          ? 'bg-[#EFEFEA] dark:bg-[#202020] border border-[#C79A00]/60 dark:border-[#FFD600]/40'
          : 'hover:bg-[#EFEFEA]/80 dark:hover:bg-[#202020]/70 border border-transparent'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <span className="w-6 text-center font-mono-tabular text-xs font-semibold text-[#575757] dark:text-[#A1A1A1] shrink-0">
          {String(index + 1).padStart(2, '0')}
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPlayToggle(track);
          }}
          aria-label={isThisPlaying ? `Pausar ${track.title}` : `Reproduzir ${track.title}`}
          className="relative w-11 h-11 rounded-xl overflow-hidden shrink-0 bg-[#EFEFEA] dark:bg-[#191919]"
        >
          <CoverArt src={track.coverUrl} alt={track.title} rounded="rounded-xl" />
          <div
            className={`absolute inset-0 bg-black/50 flex items-center justify-center transition-opacity ${
              isThisPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            {isThisPlaying ? (
              <Pause className="w-4 h-4 text-[#FFD600] fill-[#FFD600]" />
            ) : (
              <Play className="w-4 h-4 text-[#FFD600] fill-[#FFD600] ml-0.5" />
            )}
          </div>
        </button>

        <div className="min-w-0 flex-1">
          <p
            className={`text-sm font-semibold truncate ${
              isCurrentTrack ? 'text-[#8A6500] dark:text-[#FFD600]' : 'text-[#121212] dark:text-white'
            }`}
          >
            {track.title}
          </p>
          <p className="text-xs text-[#575757] dark:text-[#A1A1A1] truncate">
            {track.artist} · {track.genre}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <span className="hidden sm:inline text-xs font-mono-tabular text-[#575757] dark:text-[#A1A1A1]">
          {track.downloadsCount > 0 ? `${track.downloadsCount.toLocaleString('pt-PT')} dl` : track.durationFormatted}
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleLike(track.id);
          }}
          aria-label="Favorito"
          className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg transition-colors ${
            isLiked
              ? 'text-[#8A6500] dark:text-[#FFD600]'
              : 'text-[#575757] hover:text-[#121212] dark:text-[#A1A1A1] dark:hover:text-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#8A6500] dark:fill-[#FFD600]' : ''}`} />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenDownloadModal(track);
          }}
          className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#FFD600] text-[#121212] hover:text-[#101010] dark:bg-[#191919] dark:hover:bg-[#FFD600] dark:text-white dark:hover:text-[#101010] border border-black/10 dark:border-white/10 hover:border-[#FFD600] text-xs font-semibold flex items-center gap-1.5 transition-colors"
        >
          <ArrowDownToLine className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Download</span>
        </button>
      </div>
    </div>
  );
};
