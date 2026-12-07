import React from 'react';
import { X, Trash2, ListMusic, Shuffle, Repeat, Repeat1 } from 'lucide-react';
import { Track, PlaybackMode } from '../types';
import { CoverArt } from './CoverArt';

interface QueueDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentTrack: Track | null;
  queue: Track[];
  playbackMode: PlaybackMode;
  onToggleRepeat: () => void;
  onToggleShuffle: () => void;
  onPlayTrack: (track: Track) => void;
  onRemoveFromQueue: (index: number) => void;
  onClearQueue: () => void;
}

export const QueueDrawer: React.FC<QueueDrawerProps> = ({
  isOpen,
  onClose,
  currentTrack,
  queue,
  playbackMode,
  onToggleRepeat,
  onToggleShuffle,
  onPlayTrack,
  onRemoveFromQueue,
  onClearQueue,
}) => {
  if (!isOpen) return null;

  const isShuffle = playbackMode === 'shuffle';
  const isRepeatOne = playbackMode === 'one';

  return (
    <aside
      aria-label="Fila de Reprodução"
      className="fixed bottom-32 md:bottom-20 right-0 top-14 md:top-16 w-full sm:w-80 md:w-96 bg-white/98 dark:bg-[#191919]/98 backdrop-blur-xl border-l border-t border-black/10 dark:border-white/10 z-40 flex flex-col p-4 shadow-2xl"
    >
      <div className="flex items-center justify-between pb-3 border-b border-black/10 dark:border-white/10">
        <div className="flex items-center gap-2">
          <ListMusic className="w-5 h-5 text-[#8A6500] dark:text-[#FFD600]" />
          <h3 className="font-semibold text-base text-[#121212] dark:text-white">Fila / Playlist Actual</h3>
        </div>
        <div className="flex items-center gap-1">
          {queue.length > 0 && (
            <button
              type="button"
              onClick={onClearQueue}
              aria-label="Limpar fila"
              className="p-2 text-[#575757] hover:text-[#121212] dark:text-[#A1A1A1] dark:hover:text-white transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar fila"
            className="p-2 rounded-xl text-[#575757] hover:text-[#121212] hover:bg-[#EFEFEA] dark:text-[#A1A1A1] dark:hover:text-white dark:hover:bg-[#202020] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Mode Bar inside Queue / Playlist Drawer */}
      <div className="grid grid-cols-2 gap-2 pt-3">
        <button
          type="button"
          onClick={onToggleShuffle}
          aria-pressed={isShuffle}
          className={`h-9 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
            isShuffle
              ? 'bg-[#FFD600] text-[#101010] border-[#FFD600]'
              : 'bg-[#EFEFEA] text-[#121212] border-black/10 hover:bg-[#E4E4DE] dark:bg-[#202020] dark:text-white dark:border-white/10 dark:hover:bg-[#262626]'
          }`}
        >
          <Shuffle className="w-3.5 h-3.5" />
          <span>Aleatória</span>
        </button>

        <button
          type="button"
          onClick={onToggleRepeat}
          aria-pressed={isRepeatOne}
          className={`h-9 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
            isRepeatOne
              ? 'bg-[#FFD600] text-[#101010] border-[#FFD600]'
              : 'bg-[#EFEFEA] text-[#121212] border-black/10 hover:bg-[#E4E4DE] dark:bg-[#202020] dark:text-white dark:border-white/10 dark:hover:bg-[#262626]'
          }`}
        >
          {isRepeatOne ? <Repeat1 className="w-3.5 h-3.5" /> : <Repeat className="w-3.5 h-3.5" />}
          <span>Repetir Música</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto py-4 space-y-5">
        {currentTrack && (
          <div>
            <p className="text-xs font-semibold text-[#575757] dark:text-[#A1A1A1] mb-2">A tocar agora</p>
            <div className="p-2.5 rounded-xl bg-[#F5F5F2] dark:bg-[#202020] border border-[#C79A00]/60 dark:border-[#FFD600]/40 flex items-center gap-3">
              <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0">
                <CoverArt src={currentTrack.coverUrl} alt={currentTrack.title} rounded="rounded-lg" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#8A6500] dark:text-[#FFD600] truncate">{currentTrack.title}</p>
                <p className="text-xs text-[#575757] dark:text-[#A1A1A1] truncate">{currentTrack.artist}</p>
              </div>
            </div>
          </div>
        )}

        <div>
          <p className="text-xs font-semibold text-[#575757] dark:text-[#A1A1A1] mb-2">A seguir ({queue.length})</p>
          {queue.length === 0 ? (
            <p className="p-6 text-center text-xs text-[#575757] dark:text-[#A1A1A1] bg-[#F5F5F2] dark:bg-[#202020] rounded-xl">
              A fila está vazia. Adicione músicas a partir de qualquer página ou cartão.
            </p>
          ) : (
            <div className="space-y-1.5">
              {queue.map((track, idx) => (
                <div
                  key={`${track.id}-${idx}`}
                  onClick={() => onPlayTrack(track)}
                  className="group flex items-center justify-between p-2 rounded-xl hover:bg-[#EFEFEA] dark:hover:bg-[#202020] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0">
                      <CoverArt src={track.coverUrl} alt={track.title} rounded="rounded-lg" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#121212] dark:text-white truncate">{track.title}</p>
                      <p className="text-[11px] text-[#575757] dark:text-[#A1A1A1] truncate">{track.artist}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[11px] font-mono-tabular text-[#575757] dark:text-[#A1A1A1]">{track.durationFormatted}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveFromQueue(idx);
                      }}
                      aria-label="Remover da fila"
                      className="p-1 text-[#575757] hover:text-[#121212] dark:text-[#A1A1A1] dark:hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
