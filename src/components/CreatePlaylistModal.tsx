import React, { useState } from 'react';
import { X, PlusSquare } from 'lucide-react';
import { Playlist } from '../types';
import defaultPlaylistCover from '../assets/images/cover_nilo_vibe_1796017081553.jpg';

interface CreatePlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (playlist: Playlist) => void;
}

export const CreatePlaylistModal: React.FC<CreatePlaylistModalProps> = ({
  isOpen,
  onClose,
  onCreate,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const newPlaylist: Playlist = {
      id: `custom-pl-${Date.now()}`,
      title: title.trim(),
      description: description.trim() || 'Playlist pessoal na NIL-SON MUSIC',
      coverUrl: defaultPlaylistCover,
      trackIds: [],
      isCustom: true,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    onCreate(newPlaylist);
    setTitle('');
    setDescription('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl p-6 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute top-4 right-4 p-2 rounded-xl text-[#575757] hover:text-[#121212] dark:text-[#A1A1A1] dark:hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-lg font-bold text-[#121212] dark:text-white mb-4 flex items-center gap-2">
          <PlusSquare className="w-5 h-5 text-[#8A6500] dark:text-[#FFD600]" />
          <span>Criar Nova Playlist</span>
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">Nome da Playlist</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Afro House Luanda"
              className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white placeholder-[#575757] dark:placeholder-[#A1A1A1] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">Descrição (opcional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva o estilo das faixas..."
              rows={3}
              className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl p-3 text-sm text-[#121212] dark:text-white placeholder-[#575757] dark:placeholder-[#A1A1A1] outline-none resize-none"
            />
          </div>

          <button
            type="submit"
            className="w-full h-11 bg-[#FFD600] hover:brightness-105 font-semibold text-sm text-[#101010] rounded-xl transition-all"
          >
            Criar Playlist
          </button>
        </form>
      </div>
    </div>
  );
};
