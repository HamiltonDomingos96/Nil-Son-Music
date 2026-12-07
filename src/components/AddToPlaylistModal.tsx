import React, { useState } from 'react';
import { X, Plus, Check, FolderPlus, ListMusic } from 'lucide-react';
import { Track, Playlist } from '../types';
import { CoverArt } from './CoverArt';

interface AddToPlaylistModalProps {
  isOpen: boolean;
  track: Track | null;
  playlists: Playlist[];
  onClose: () => void;
  onToggleTrackInPlaylist: (playlistId: string, trackId: string) => void;
  onCreateAndAdd: (title: string, trackId: string) => void;
}

export const AddToPlaylistModal: React.FC<AddToPlaylistModalProps> = ({
  isOpen,
  track,
  playlists,
  onClose,
  onToggleTrackInPlaylist,
  onCreateAndAdd,
}) => {
  const [newPlaylistTitle, setNewPlaylistTitle] = useState('');
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  if (!isOpen || !track) return null;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPlaylistTitle.trim();
    if (!trimmed) return;
    onCreateAndAdd(trimmed, track.id);
    setNewPlaylistTitle('');
    setIsCreatingNew(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] flex items-center justify-center text-[#8A6500] dark:text-[#FFD600] shrink-0">
              <ListMusic className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#121212] dark:text-white">Adicionar à Playlist</h3>
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1] truncate">
                {track.title} · {track.artist}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 rounded-xl text-[#575757] hover:text-[#121212] hover:bg-[#EFEFEA] dark:text-[#A1A1A1] dark:hover:text-white dark:hover:bg-[#202020]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[360px] overflow-y-auto">
          {isCreatingNew ? (
            <form onSubmit={handleCreateSubmit} className="space-y-2.5 p-3 rounded-xl bg-[#F5F5F2] dark:bg-[#202020] border border-black/10 dark:border-white/10">
              <label className="block text-xs font-semibold text-[#121212] dark:text-white">Nome da Nova Playlist</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newPlaylistTitle}
                  onChange={(e) => setNewPlaylistTitle(e.target.value)}
                  placeholder="Ex: Favoritas da Semana"
                  autoFocus
                  className="flex-1 h-10 px-3 rounded-xl bg-white dark:bg-[#101010] border border-black/10 dark:border-white/10 text-[#121212] dark:text-white text-xs focus:outline-none focus:border-[#C79A00] dark:focus:border-[#FFD600]"
                />
                <button
                  type="submit"
                  disabled={!newPlaylistTitle.trim()}
                  className="px-4 h-10 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs disabled:opacity-50"
                >
                  Criar
                </button>
              </div>
              <button
                type="button"
                onClick={() => setIsCreatingNew(false)}
                className="text-xs text-[#575757] hover:text-[#121212] dark:text-[#A1A1A1] dark:hover:text-white"
              >
                Cancelar
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setIsCreatingNew(true)}
              className="w-full h-11 px-4 rounded-xl border border-dashed border-black/20 dark:border-white/20 hover:border-[#C79A00] dark:hover:border-[#FFD600] bg-[#EFEFEA] dark:bg-[#202020] text-[#8A6500] dark:text-[#FFD600] font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <FolderPlus className="w-4 h-4" />
              <span>Criar Nova Playlist com esta Música</span>
            </button>
          )}

          <div className="space-y-1.5">
            {playlists.map((pl) => {
              const isIn = pl.trackIds.includes(track.id);
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => onToggleTrackInPlaylist(pl.id, track.id)}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left transition-colors ${
                    isIn
                      ? 'bg-[#EFEFEA] dark:bg-[#202020] border-[#C79A00] dark:border-[#FFD600]/50 text-[#121212] dark:text-white'
                      : 'bg-[#F5F5F2] dark:bg-[#101010] border-black/10 dark:border-white/10 hover:bg-[#EFEFEA] dark:hover:bg-[#202020] text-[#121212] dark:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0">
                      <CoverArt src={pl.coverUrl} alt={pl.title} rounded="rounded-lg" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{pl.title}</p>
                      <p className="text-[11px] text-[#575757] dark:text-[#A1A1A1]">{pl.trackIds.length} faixas</p>
                    </div>
                  </div>
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                      isIn ? 'bg-[#FFD600] text-[#101010]' : 'bg-white dark:bg-[#202020] text-[#575757] dark:text-[#A1A1A1]'
                    }`}
                  >
                    {isIn ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="px-5 py-3 border-t border-black/10 dark:border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs"
          >
            Concluído
          </button>
        </div>
      </div>
    </div>
  );
};
