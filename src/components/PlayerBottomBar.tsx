import React, { useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Volume1,
  ArrowDownToLine,
  Heart,
  ListMusic,
  Mic2,
  Shuffle,
  Repeat,
  Repeat1,
} from 'lucide-react';
import { Track, PlaybackMode } from '../types';
import { CoverArt } from './CoverArt';

interface PlayerBottomBarProps {
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isLiked: boolean;
  isLyricsOpen: boolean;
  isQueueOpen: boolean;
  playbackMode: PlaybackMode;
  onToggleRepeat: () => void;
  onToggleShuffle: () => void;
  onPlayPause: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (seconds: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onToggleLike: (trackId: string) => void;
  onToggleLyrics: () => void;
  onToggleQueue: () => void;
  onOpenDownloadModal: (track: Track) => void;
  onOpenTrackDetail?: (track: Track) => void;
}

export const PlayerBottomBar: React.FC<PlayerBottomBarProps> = ({
  currentTrack,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  isLiked,
  isLyricsOpen,
  isQueueOpen,
  playbackMode,
  onToggleRepeat,
  onToggleShuffle,
  onPlayPause,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleLike,
  onToggleLyrics,
  onToggleQueue,
  onOpenDownloadModal,
  onOpenTrackDetail,
}) => {
  const [isHoveringProgress, setIsHoveringProgress] = useState(false);

  const formatSeconds = (sec: number) => {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const safeDuration = duration > 0 ? duration : currentTrack?.duration || 1;
  const progressPercent = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));

  if (!currentTrack) return null;

  const isShuffle = playbackMode === 'shuffle';
  const isRepeatOne = playbackMode === 'one';

  return (
    <div
      id="player-bottom-bar"
      className="fixed bottom-14 md:bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-[#191919]/95 backdrop-blur-md border-t border-black/10 dark:border-white/10 h-16 md:h-20 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-3 select-none shadow-lg dark:shadow-none transition-colors"
    >
      {/* Mobile Progress Line */}
      <div
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          onSeek(pct * safeDuration);
        }}
        className="md:hidden absolute top-0 left-0 right-0 h-1 bg-black/10 dark:bg-white/10 cursor-pointer"
      >
        <div className="h-full bg-[#C79A00] dark:bg-[#FFD600]" style={{ width: `${progressPercent}%` }} />
      </div>

      {/* Left: Cover + Track & Artist */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 md:flex-initial md:w-[28%]">
        <button
          type="button"
          onClick={() => onOpenTrackDetail && onOpenTrackDetail(currentTrack)}
          className="w-11 h-11 md:w-12 md:h-12 rounded-xl overflow-hidden shrink-0 bg-[#EFEFEA] dark:bg-[#202020]"
          aria-label={`Ver página de ${currentTrack.title}`}
        >
          <CoverArt src={currentTrack.coverUrl} alt={currentTrack.title} rounded="rounded-xl" />
        </button>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onOpenTrackDetail && onOpenTrackDetail(currentTrack)}
            className="text-xs sm:text-sm font-semibold text-[#121212] dark:text-white truncate hover:text-[#8A6500] dark:hover:text-[#FFD600] block text-left w-full transition-colors"
          >
            {currentTrack.title}
          </button>
          <p className="text-[11px] text-[#575757] dark:text-[#A1A1A1] truncate">{currentTrack.artist}</p>
        </div>

        <button
          type="button"
          onClick={() => onToggleLike(currentTrack.id)}
          aria-label={isLiked ? 'Remover favorito' : 'Guardar nos favoritos'}
          className={`hidden sm:flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg transition-colors ${
            isLiked
              ? 'text-[#8A6500] dark:text-[#FFD600]'
              : 'text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#C79A00] dark:fill-[#FFD600]' : ''}`} />
        </button>
      </div>

      {/* Center: Playback Controls (Shuffle + Prev + Play + Next + Repeat) & Progress Bar (Desktop) */}
      <div className="hidden md:flex flex-col items-center justify-center w-[44%] max-w-xl">
        <div className="flex items-center gap-4 mb-1.5">
          <button
            type="button"
            onClick={onToggleShuffle}
            title={isShuffle ? 'Aleatória activa' : 'Activar aleatória'}
            aria-label="Reprodução aleatória"
            aria-pressed={isShuffle}
            className={`p-1.5 rounded-lg transition-colors ${
              isShuffle
                ? 'text-[#8A6500] dark:text-[#FFD600]'
                : 'text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-white'
            }`}
          >
            <Shuffle className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onPrev}
            aria-label="Música anterior"
            className="p-1.5 text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-white transition-colors"
          >
            <SkipBack className="w-4 h-4 fill-current" />
          </button>

          <button
            type="button"
            onClick={onPlayPause}
            aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}
            className="w-9 h-9 rounded-full bg-[#FFD600] text-[#101010] flex items-center justify-center hover:scale-105 active:scale-95 transition-transform shadow-sm"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-[#101010]" />
            ) : (
              <Play className="w-4 h-4 fill-[#101010] ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="Música seguinte"
            className="p-1.5 text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-white transition-colors"
          >
            <SkipForward className="w-4 h-4 fill-current" />
          </button>

          <button
            type="button"
            onClick={onToggleRepeat}
            title={isRepeatOne ? 'Repetir música activa' : 'Repetir música'}
            aria-label="Repetir música"
            aria-pressed={isRepeatOne}
            className={`p-1.5 rounded-lg transition-colors ${
              isRepeatOne
                ? 'text-[#8A6500] dark:text-[#FFD600]'
                : 'text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-white'
            }`}
          >
            {isRepeatOne ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
          </button>
        </div>

        <div className="w-full flex items-center gap-2.5 text-[11px] font-mono-tabular text-[#575757] dark:text-[#A1A1A1]">
          <span className="w-9 text-right">{formatSeconds(currentTime)}</span>
          <div
            onMouseEnter={() => setIsHoveringProgress(true)}
            onMouseLeave={() => setIsHoveringProgress(false)}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              onSeek(pct * safeDuration);
            }}
            className="relative flex-1 h-3 flex items-center cursor-pointer"
          >
            <div className="w-full h-1 bg-black/15 dark:bg-white/15 rounded-full overflow-hidden">
              <div
                className={`h-full transition-colors ${
                  isHoveringProgress
                    ? 'bg-[#C79A00] dark:bg-[#FFD600]'
                    : 'bg-[#121212] dark:bg-white'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
          <span className="w-9 text-left">{formatSeconds(safeDuration)}</span>
        </div>
      </div>

      {/* Right: Mobile Controls + Queue + Volume + Download */}
      <div className="flex items-center justify-end gap-1 sm:gap-2 shrink-0">
        {/* Mobile Playback Controls including Shuffle & Repeat */}
        <div className="flex md:hidden items-center gap-0.5">
          <button
            type="button"
            onClick={onToggleShuffle}
            aria-label="Reprodução aleatória"
            aria-pressed={isShuffle}
            className={`min-h-[40px] min-w-[32px] flex items-center justify-center ${
              isShuffle ? 'text-[#8A6500] dark:text-[#FFD600]' : 'text-[#575757] dark:text-[#A1A1A1]'
            }`}
          >
            <Shuffle className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onPrev}
            aria-label="Música anterior"
            className="min-h-[40px] min-w-[32px] flex items-center justify-center text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-white"
          >
            <SkipBack className="w-4 h-4 fill-current" />
          </button>

          <button
            type="button"
            onClick={onPlayPause}
            aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}
            className="w-10 h-10 rounded-full bg-[#FFD600] text-[#101010] flex items-center justify-center active:scale-95 transition-transform shadow-sm"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-[#101010]" />
            ) : (
              <Play className="w-4 h-4 fill-[#101010] ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="Música seguinte"
            className="min-h-[40px] min-w-[32px] flex items-center justify-center text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-white"
          >
            <SkipForward className="w-4 h-4 fill-current" />
          </button>

          <button
            type="button"
            onClick={onToggleRepeat}
            aria-label="Repetir música"
            aria-pressed={isRepeatOne}
            className={`min-h-[40px] min-w-[32px] flex items-center justify-center ${
              isRepeatOne ? 'text-[#8A6500] dark:text-[#FFD600]' : 'text-[#575757] dark:text-[#A1A1A1]'
            }`}
          >
            {isRepeatOne ? <Repeat1 className="w-3.5 h-3.5" /> : <Repeat className="w-3.5 h-3.5" />}
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleLyrics}
          aria-label="Letra"
          className={`hidden sm:flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg transition-colors ${
            isLyricsOpen
              ? 'text-[#8A6500] dark:text-[#FFD600]'
              : 'text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-white'
          }`}
        >
          <Mic2 className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleQueue}
          aria-label="Fila de reprodução"
          className={`min-h-[40px] min-w-[34px] flex items-center justify-center rounded-lg transition-colors ${
            isQueueOpen
              ? 'text-[#8A6500] dark:text-[#FFD600]'
              : 'text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-white'
          }`}
        >
          <ListMusic className="w-4 h-4" />
        </button>

        {/* Desktop Volume */}
        <div className="hidden lg:flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Activar som' : 'Silenciar'}
            className="p-1.5 text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-white transition-colors"
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="w-4 h-4" />
            ) : volume < 0.5 ? (
              <Volume1 className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={isMuted ? 0 : volume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            aria-label="Volume"
            className="w-20 h-1 bg-black/15 dark:bg-white/15 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        <button
          type="button"
          onClick={() => onOpenDownloadModal(currentTrack)}
          className="h-9 px-3 rounded-xl bg-[#FFD600] text-[#101010] text-xs font-semibold flex items-center gap-1.5 hover:brightness-95 dark:hover:brightness-105 active:scale-95 transition-all whitespace-nowrap"
          aria-label="Download"
        >
          <ArrowDownToLine className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Download</span>
        </button>
      </div>
    </div>
  );
};
