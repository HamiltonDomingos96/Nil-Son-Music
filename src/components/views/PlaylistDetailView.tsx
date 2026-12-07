import React from 'react';
import { Play, ArrowLeft, Shuffle, Repeat, Repeat1 } from 'lucide-react';
import { Playlist, Track, PlaybackMode } from '../../types';
import { TrackRow } from '../TrackRow';
import { CoverArt } from '../CoverArt';

interface PlaylistDetailViewProps {
  playlist: Playlist;
  allTracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  playbackMode: PlaybackMode;
  likedTrackIds: Set<string>;
  onPlayToggle: (track: Track) => void;
  onPlayPlaylist: (tracks: Track[]) => void;
  onPlayPlaylistShuffled: (tracks: Track[]) => void;
  onToggleRepeat: () => void;
  onToggleShuffle: () => void;
  onOpenTrack: (track: Track) => void;
  onOpenDownloadModal: (track: Track) => void;
  onToggleLike: (trackId: string) => void;
  onBack: () => void;
}

export const PlaylistDetailView: React.FC<PlaylistDetailViewProps> = ({
  playlist,
  allTracks,
  currentTrack,
  isPlaying,
  playbackMode,
  likedTrackIds,
  onPlayToggle,
  onPlayPlaylist,
  onPlayPlaylistShuffled,
  onToggleRepeat,
  onToggleShuffle,
  onOpenTrack,
  onOpenDownloadModal,
  onToggleLike,
  onBack,
}) => {
  const playlistTracks = allTracks.filter((t) => playlist.trackIds.includes(t.id));
  const isShuffleActive = playbackMode === 'shuffle';
  const isRepeatOneActive = playbackMode === 'one';

  return (
    <div className="space-y-6 pb-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#575757] hover:text-[#121212] dark:text-[#A1A1A1] dark:hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Voltar</span>
      </button>

      {/* Playlist Hero with Overlaid Info */}
      <section className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center gap-6 shadow-xs dark:shadow-none">
        <div className="w-40 h-40 sm:w-48 sm:h-48 rounded-2xl overflow-hidden shrink-0 bg-[#EFEFEA] dark:bg-[#202020]">
          <CoverArt src={playlist.coverUrl} alt={playlist.title} rounded="rounded-2xl" />
        </div>

        <div className="space-y-3 min-w-0 flex-1">
          <p className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">
            Playlist · {playlist.genreTag || 'Curadoria NIL-SON'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#121212] dark:text-white">
            {playlist.title}
          </h1>
          <p className="text-sm text-[#575757] dark:text-[#A1A1A1] max-w-xl">{playlist.description}</p>
          <p className="text-xs font-mono-tabular text-[#121212] dark:text-white">
            {playlistTracks.length} faixas
          </p>

          {/* Barra de Acção da Playlist: Ouvir, Aleatória, Repetir Música */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            {playlistTracks.length > 0 && (
              <button
                type="button"
                onClick={() => onPlayPlaylist(playlistTracks)}
                className="h-11 px-6 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-sm inline-flex items-center gap-2 hover:brightness-105 transition-all active:scale-95"
              >
                <Play className="w-4 h-4 fill-[#101010]" />
                <span>Ouvir Playlist</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (playlistTracks.length > 0 && !isShuffleActive) {
                  onPlayPlaylistShuffled(playlistTracks);
                } else {
                  onToggleShuffle();
                }
              }}
              aria-pressed={isShuffleActive}
              className={`h-11 px-4 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                isShuffleActive
                  ? 'bg-[#FFD600] text-[#101010] border-[#FFD600]'
                  : 'bg-[#EFEFEA] hover:bg-[#E4E4DE] dark:bg-[#202020] dark:hover:bg-[#2a2a2a] text-[#121212] dark:text-white border-black/10 dark:border-white/10'
              }`}
            >
              <Shuffle className="w-4 h-4" />
              <span>Aleatória</span>
            </button>

            <button
              type="button"
              onClick={onToggleRepeat}
              aria-pressed={isRepeatOneActive}
              className={`h-11 px-4 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                isRepeatOneActive
                  ? 'bg-[#FFD600] text-[#101010] border-[#FFD600]'
                  : 'bg-[#EFEFEA] hover:bg-[#E4E4DE] dark:bg-[#202020] dark:hover:bg-[#2a2a2a] text-[#121212] dark:text-white border-black/10 dark:border-white/10'
              }`}
            >
              {isRepeatOneActive ? (
                <Repeat1 className="w-4 h-4" />
              ) : (
                <Repeat className="w-4 h-4" />
              )}
              <span>{isRepeatOneActive ? 'Repetir Música (Activa)' : 'Repetir Música'}</span>
            </button>
          </div>
        </div>
      </section>

      <section className="bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-2xl p-2 sm:p-4 space-y-1 shadow-xs dark:shadow-none">
        {playlistTracks.length === 0 ? (
          <p className="p-8 text-center text-xs text-[#575757] dark:text-[#A1A1A1]">
            Ainda não existem músicas nesta playlist.
          </p>
        ) : (
          playlistTracks.map((track, idx) => (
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
          ))
        )}
      </section>
    </div>
  );
};
