import React, { useState } from 'react';
import { Heart, Music2, ArrowDownToLine, PlusSquare } from 'lucide-react';
import { Track, Playlist } from '../../types';
import { TrackRow } from '../TrackRow';
import { CoverArt } from '../CoverArt';

interface LibraryViewProps {
  likedTracks: Track[];
  playlists: Playlist[];
  downloadedTracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  likedTrackIds: Set<string>;
  onPlayToggle: (track: Track) => void;
  onOpenTrack: (track: Track) => void;
  onOpenDownloadModal: (track: Track) => void;
  onToggleLike: (trackId: string) => void;
  onCreatePlaylist: () => void;
  onSelectPlaylist: (playlistId: string) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  likedTracks,
  playlists,
  downloadedTracks,
  currentTrack,
  isPlaying,
  likedTrackIds,
  onPlayToggle,
  onOpenTrack,
  onOpenDownloadModal,
  onToggleLike,
  onCreatePlaylist,
  onSelectPlaylist,
}) => {
  const [activeTab, setActiveTab] = useState<'liked' | 'playlists' | 'downloads'>('liked');

  return (
    <div className="space-y-6 pb-8">
      <div className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs dark:shadow-none">
        <div>
          <p className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">Biblioteca Pessoal</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#121212] dark:text-white mt-1">
            A Tua Colecção
          </h1>
          <p className="text-xs sm:text-sm text-[#575757] dark:text-[#A1A1A1] mt-1">
            Favoritos, playlists personalizadas e downloads realizados neste dispositivo — acesso livre sem login.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreatePlaylist}
          className="h-10 px-4 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs flex items-center gap-2 self-start sm:self-auto hover:brightness-105 transition-all"
        >
          <PlusSquare className="w-4 h-4" />
          <span>Criar Playlist</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('liked')}
          className={`h-9 px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
            activeTab === 'liked'
              ? 'bg-[#FFD600] text-[#101010]'
              : 'bg-white dark:bg-[#191919] text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-white border border-black/10 dark:border-white/10'
          }`}
        >
          <Heart className="w-3.5 h-3.5" />
          <span>Favoritos ({likedTracks.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('playlists')}
          className={`h-9 px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
            activeTab === 'playlists'
              ? 'bg-[#FFD600] text-[#101010]'
              : 'bg-white dark:bg-[#191919] text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-white border border-black/10 dark:border-white/10'
          }`}
        >
          <Music2 className="w-3.5 h-3.5" />
          <span>Playlists ({playlists.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('downloads')}
          className={`h-9 px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
            activeTab === 'downloads'
              ? 'bg-[#FFD600] text-[#101010]'
              : 'bg-white dark:bg-[#191919] text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-white border border-black/10 dark:border-white/10'
          }`}
        >
          <ArrowDownToLine className="w-3.5 h-3.5" />
          <span>Downloads ({downloadedTracks.length})</span>
        </button>
      </div>

      {activeTab === 'liked' && (
        <div className="bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-2xl p-2 sm:p-4 shadow-xs dark:shadow-none">
          {likedTracks.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Heart className="w-10 h-10 text-[#575757] dark:text-[#A1A1A1] mx-auto" />
              <p className="text-sm font-semibold text-[#121212] dark:text-white">
                Sem músicas nos favoritos
              </p>
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
                Toque no coração de qualquer música para guardá-la aqui.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {likedTracks.map((track, idx) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  index={idx}
                  isPlaying={isPlaying}
                  isCurrentTrack={currentTrack?.id === track.id}
                  isLiked={true}
                  onPlayToggle={onPlayToggle}
                  onOpenTrack={onOpenTrack}
                  onOpenDownloadModal={onOpenDownloadModal}
                  onToggleLike={onToggleLike}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'playlists' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {playlists.map((pl) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => onSelectPlaylist(pl.id)}
              className="bg-white hover:bg-[#FAFAF7] dark:bg-[#202020] dark:hover:bg-[#262626] rounded-2xl p-3.5 text-left border border-black/10 hover:border-black/20 dark:border-white/5 dark:hover:border-white/15 shadow-xs dark:shadow-none transition-colors flex flex-col"
            >
              <div className="aspect-square w-full rounded-xl overflow-hidden mb-3 bg-[#EFEFEA] dark:bg-[#191919]">
                <CoverArt src={pl.coverUrl} alt={pl.title} rounded="rounded-xl" />
              </div>
              <h3 className="text-sm font-semibold text-[#121212] dark:text-white truncate">{pl.title}</h3>
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1] line-clamp-2 mt-0.5">
                {pl.description}
              </p>
              <p className="text-[11px] font-mono-tabular text-[#8A6500] dark:text-[#FFD600] mt-2">
                {pl.trackIds.length} faixas
              </p>
            </button>
          ))}
        </div>
      )}

      {activeTab === 'downloads' && (
        <div className="bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-2xl p-2 sm:p-4 shadow-xs dark:shadow-none">
          {downloadedTracks.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <ArrowDownToLine className="w-10 h-10 text-[#575757] dark:text-[#A1A1A1] mx-auto" />
              <p className="text-sm font-semibold text-[#121212] dark:text-white">
                Sem downloads registados
              </p>
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
                As faixas descarregadas na plataforma ficarão listadas aqui.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {downloadedTracks.map((track, idx) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  index={idx}
                  isPlaying={isPlaying}
                  isCurrentTrack={currentTrack?.id === track.id}
                  isLiked={likedTrackIds.has(track.id)}
                  onPlayToggle={onPlayToggle}
                  onOpenTrack={onOpenTrack}
                  onOpenDownloadModal={onOpenDownloadModal}
                  onToggleLike={onToggleLike}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
