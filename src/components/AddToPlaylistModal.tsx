import React, { useState } from 'react';
import { 
  X, 
  Plus, 
  Check, 
  Music, 
  FolderPlus, 
  ListMusic, 
  Sparkles,
  Lock
} from 'lucide-react';
import { Track, Playlist, UserSession } from '../types';

interface AddToPlaylistModalProps {
  isOpen: boolean;
  track: Track | null;
  playlists: Playlist[];
  userSession: UserSession | null;
  onClose: () => void;
  onToggleTrackInPlaylist: (playlistId: string, trackId: string) => void;
  onCreateAndAdd: (title: string, trackId: string) => void;
  onOpenAuthModal: () => void;
}

export const AddToPlaylistModal: React.FC<AddToPlaylistModalProps> = ({
  isOpen,
  track,
  playlists,
  userSession,
  onClose,
  onToggleTrackInPlaylist,
  onCreateAndAdd,
  onOpenAuthModal,
}) => {
  const [newPlaylistTitle, setNewPlaylistTitle] = useState('');
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  if (!isOpen || !track) return null;

  // Se o usuário não for inscrito / autenticado
  if (!userSession) {
    return (
      <div 
        id="modal-add-to-playlist-locked"
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
        onClick={onClose}
      >
        <div 
          className="bg-[#1a110a] border border-[#e59a38]/40 rounded-2xl w-full max-w-md p-6 shadow-2xl text-center space-y-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-14 h-14 rounded-2xl bg-[#e59a38]/15 border border-[#e59a38]/30 text-[#e59a38] flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-white">
            Exclusivo para Membros Inscritos
          </h3>
          <p className="text-xs text-[#ded0c5] leading-relaxed">
            Apenas utilizadores inscritos podem criar e adicionar músicas a playlists no Nil-Son Music. Cadastre-se ou inicie sessão gratuitamente para salvar suas faixas favoritas!
          </p>
          <div className="pt-2 flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-xl border border-[#3d2719] hover:bg-white/5 text-[#ded0c5] text-xs font-semibold"
            >
              Cancelar
            </button>
            <button
              onClick={() => {
                onClose();
                onOpenAuthModal();
              }}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#e59a38] hover:bg-[#f5a746] text-[#120d09] text-xs font-black shadow-lg shadow-[#e59a38]/20"
            >
              Entrar / Cadastrar
            </button>
          </div>
        </div>
      </div>
    );
  }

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
      id="modal-add-to-playlist-overlay"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        id="modal-add-to-playlist-container"
        className="bg-[#18110b] border border-[#3d2719] rounded-2xl w-full max-w-md overflow-hidden shadow-2xl relative text-left my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#241710] to-[#1a110a] px-6 py-4 border-b border-[#3d2719] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#e59a38]/20 border border-[#e59a38]/30 flex items-center justify-center text-[#e59a38]">
              <ListMusic className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <span>Adicionar à Playlist</span>
                <span className="text-[10px] bg-[#e59a38]/20 text-[#e59a38] border border-[#e59a38]/30 px-1.5 py-0.2 rounded font-bold">
                  +
                </span>
              </h3>
              <p className="text-[11px] text-[#9c8777] truncate max-w-[240px]">
                {track.title} • {track.artist}
              </p>
            </div>
          </div>
          <button
            id="btn-close-add-playlist-modal"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#9c8777] hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Track Preview Header */}
        <div className="px-6 py-3 bg-[#120d09] border-b border-[#2a1a11] flex items-center gap-3">
          <img 
            src={track.coverUrl} 
            alt={track.title} 
            className="w-10 h-10 rounded-lg object-cover border border-white/10"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white truncate">{track.title}</p>
            <p className="text-[11px] text-[#ded0c5] truncate">{track.artist}</p>
          </div>
          <span className="text-[10px] font-mono text-[#e59a38] bg-[#e59a38]/10 px-2 py-0.5 rounded border border-[#e59a38]/20">
            {track.genre}
          </span>
        </div>

        {/* Playlists List */}
        <div className="p-6 space-y-4 max-h-[340px] overflow-y-auto">
          {/* Quick create button or input */}
          {isCreatingNew ? (
            <form onSubmit={handleCreateSubmit} className="space-y-2.5 p-3 rounded-xl bg-[#22160f] border border-[#e59a38]/30">
              <label className="block text-xs font-bold text-[#ded0c5]">
                Nome da Nova Playlist
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newPlaylistTitle}
                  onChange={(e) => setNewPlaylistTitle(e.target.value)}
                  placeholder="Ex: Minhas Favoritas de Afro House"
                  autoFocus
                  className="flex-1 px-3 py-2 rounded-lg bg-[#140e0a] border border-[#3d2719] text-white text-xs placeholder-[#6b584b] focus:outline-none focus:border-[#e59a38]"
                />
                <button
                  type="submit"
                  disabled={!newPlaylistTitle.trim()}
                  className="px-4 py-2 rounded-lg bg-[#e59a38] hover:bg-[#f5a746] disabled:opacity-50 text-[#120d09] font-black text-xs transition-colors flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                  <span>Criar</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setIsCreatingNew(false)}
                className="text-[11px] text-[#9c8777] hover:text-white"
              >
                Cancelar
              </button>
            </form>
          ) : (
            <button
              id="btn-open-create-new-playlist-in-modal"
              onClick={() => setIsCreatingNew(true)}
              className="w-full py-2.5 px-4 rounded-xl border border-dashed border-[#e59a38]/40 hover:border-[#e59a38] bg-[#e59a38]/5 hover:bg-[#e59a38]/10 text-[#e59a38] font-bold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <FolderPlus className="w-4 h-4" />
              <span>Criar Nova Playlist com esta Música (+)</span>
            </button>
          )}

          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#9c8777]">
              Suas Playlists ({playlists.length})
            </p>

            {playlists.length === 0 ? (
              <div className="text-center py-6 text-[#9c8777] text-xs">
                Nenhuma playlist criada ainda. Crie sua primeira playlist acima!
              </div>
            ) : (
              <div className="space-y-1.5">
                {playlists.map((pl) => {
                  const isInPlaylist = pl.trackIds.includes(track.id);
                  return (
                    <div
                      key={pl.id}
                      onClick={() => onToggleTrackInPlaylist(pl.id, track.id)}
                      className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-all ${
                        isInPlaylist
                          ? 'bg-[#291b12] border-[#e59a38]/50 text-white'
                          : 'bg-[#150f0b] border-[#2f2015] hover:border-[#e59a38]/30 text-[#ded0c5] hover:bg-[#20150e]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img 
                          src={pl.coverUrl} 
                          alt={pl.title} 
                          className="w-9 h-9 rounded-lg object-cover shrink-0 bg-[#241710]"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate text-white">
                            {pl.title}
                          </p>
                          <p className="text-[10px] text-[#9c8777]">
                            {pl.trackIds.length} faixas
                          </p>
                        </div>
                      </div>

                      <button
                        className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                          isInPlaylist
                            ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/30'
                            : 'bg-[#26170e] text-[#e59a38] border border-[#e59a38]/40 hover:bg-[#e59a38] hover:text-black'
                        }`}
                        title={isInPlaylist ? 'Remover da playlist' : 'Adicionar à playlist (+)'}
                      >
                        {isInPlaylist ? (
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        ) : (
                          <Plus className="w-3.5 h-3.5 stroke-[3]" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-[#120d09] border-t border-[#2a1a11] flex justify-end">
          <button
            onClick={onClose}
            className="py-2 px-5 rounded-xl bg-[#e59a38] hover:bg-[#f5a746] text-[#120d09] font-black text-xs transition-colors"
          >
            Concluído
          </button>
        </div>
      </div>
    </div>
  );
};
