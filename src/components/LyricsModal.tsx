import React from 'react';
import { X, Mic2 } from 'lucide-react';
import { Track } from '../types';
import { CoverArt } from './CoverArt';

interface LyricsModalProps {
  track: Track | null;
  isOpen: boolean;
  onClose: () => void;
  currentTime: number;
}

export const LyricsModal: React.FC<LyricsModalProps> = ({
  track,
  isOpen,
  onClose,
  currentTime,
}) => {
  if (!isOpen || !track) return null;

  const lyrics = track.lyrics || [
    'Faixa instrumental ou letra em sincronização.',
    'NIL-SON MUSIC — A tua música, o teu espaço.',
  ];

  return (
    <div className="fixed inset-0 z-50 bg-[#F6F6F4]/95 dark:bg-[#101010]/95 backdrop-blur-xl flex flex-col p-6 md:p-12 overflow-hidden">
      <div className="flex items-center justify-between pb-6 border-b border-black/10 dark:border-white/10 max-w-4xl mx-auto w-full">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0">
            <CoverArt src={track.coverUrl} alt={track.title} rounded="rounded-xl" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600] flex items-center gap-1.5">
              <Mic2 className="w-3.5 h-3.5" />
              <span>Letra</span>
            </p>
            <h2 className="text-xl font-bold text-[#121212] dark:text-white truncate">{track.title}</h2>
            <p className="text-xs text-[#575757] dark:text-[#A1A1A1] truncate">{track.artist}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar letra"
          className="p-2.5 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] text-[#575757] hover:text-[#121212] dark:text-[#A1A1A1] dark:hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto max-w-3xl mx-auto w-full py-10 space-y-5">
        {lyrics.map((line, idx) => {
          const activeIndex = Math.floor((currentTime / (track.duration || 30)) * lyrics.length);
          const isCurrent = idx === activeIndex;
          return (
            <p
              key={idx}
              className={`text-xl md:text-3xl font-bold transition-colors ${
                isCurrent ? 'text-[#8A6500] dark:text-[#FFD600]' : 'text-[#575757] dark:text-[#A1A1A1]'
              }`}
            >
              {line}
            </p>
          );
        })}
      </div>
    </div>
  );
};
