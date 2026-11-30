import React, { useState } from 'react';
import { Track, GenreCategory, Playlist } from '../../types';
import { TrackCard } from '../TrackCard';
import { TrackRow } from '../TrackRow';
import { CoverArt } from '../CoverArt';

interface DiscoverViewProps {
  tracks: Track[];
  genres: GenreCategory[];
  playlists: Playlist[];
  initialGenreFilter?: string;
  currentTrack: Track | null;
  isPlaying: boolean;
  likedTrackIds: Set<string>;
  onPlayToggle: (track: Track) => void;
  onOpenTrack: (track: Track) => void;
  onOpenDownloadModal: (track: Track) => void;
  onToggleLike: (trackId: string) => void;
  onSelectArtist: (artistId: string) => void;
  onSelectPlaylist: (playlistId: string) => void;
}

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  tracks,
  genres,
  playlists,
  initialGenreFilter = 'Todos',
  currentTrack,
  isPlaying,
  likedTrackIds,
  onPlayToggle,
  onOpenTrack,
  onOpenDownloadModal,
  onToggleLike,
  onSelectArtist,
  onSelectPlaylist,
}) => {
  const [selectedGenre, setSelectedGenre] = useState(initialGenreFilter);
  const [sortBy, setSortBy] = useState<'recent' | 'downloads' | 'plays'>('recent');

  const filtered = tracks
    .filter((t) => selectedGenre === 'Todos' || t.genre.toLowerCase() === selectedGenre.toLowerCase())
    .sort((a, b) => {
      if (sortBy === 'downloads') return b.downloadsCount - a.downloadsCount;
      if (sortBy === 'plays') return b.playsCount - a.playsCount;
      return b.releaseDate.localeCompare(a.releaseDate);
    });

  return (
    <div className="space-y-8 pb-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">Descobrir</h1>
          <p className="text-xs sm:text-sm text-[#A1A1A1]">
            Explore por género musical, playlists oficiais e músicas mais descarregadas
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#191919] border border-white/10 rounded-xl self-start">
          {[
            { id: 'recent', label: 'Recentes' },
            { id: 'downloads', label: 'Mais Descarregadas' },
            { id: 'plays', label: 'Mais Ouvidas' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSortBy(opt.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                sortBy === opt.id ? 'bg-[#FFD600] text-[#101010]' : 'text-[#A1A1A1] hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Genre Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => setSelectedGenre('Todos')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
            selectedGenre === 'Todos'
              ? 'bg-[#FFD600] text-[#101010]'
              : 'bg-[#191919] text-[#A1A1A1] hover:text-white border border-white/10'
          }`}
        >
          Todos
        </button>
        {genres.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setSelectedGenre(g.name)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
              selectedGenre === g.name
                ? 'bg-[#FFD600] text-[#101010]'
                : 'bg-[#191919] text-[#A1A1A1] hover:text-white border border-white/10'
            }`}
          >
            {g.name}
          </button>
        ))}
      </div>

      {/* Filtered Tracks */}
      {filtered.length === 0 ? (
        <div className="bg-[#191919] border border-white/10 rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-white">Sem faixas neste género ainda</p>
          <p className="text-xs text-[#A1A1A1]">
            Seleccione outro género ou envie uma música para esta categoria.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
          {filtered.map((track) => (
            <TrackCard
              key={track.id}
              track={track}
              isPlaying={isPlaying}
              isCurrentTrack={currentTrack?.id === track.id}
              isLiked={likedTrackIds.has(track.id)}
              onPlayToggle={onPlayToggle}
              onOpenTrack={onOpenTrack}
              onOpenDownload={onOpenDownloadModal}
              onToggleLike={onToggleLike}
              onSelectArtist={onSelectArtist}
            />
          ))}
        </div>
      )}

      {/* Playlists */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-white">Playlists Seleccionadas</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {playlists.map((pl) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => onSelectPlaylist(pl.id)}
              className="bg-[#202020] hover:bg-[#262626] rounded-2xl p-4 border border-white/5 flex items-center gap-4 text-left transition-colors group"
            >
              <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-[#191919]">
                <CoverArt src={pl.coverUrl} alt={pl.title} rounded="rounded-xl" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-white truncate group-hover:text-[#FFD600] transition-colors">
                  {pl.title}
                </h3>
                <p className="text-xs text-[#A1A1A1] line-clamp-2 mt-0.5">{pl.description}</p>
                <p className="text-[11px] text-[#FFD600] mt-1">{pl.trackIds.length} faixas</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Géneros com Capas */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-white">Explorar por Género</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {genres.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setSelectedGenre(g.name)}
              style={{ backgroundColor: g.color }}
              className="relative overflow-hidden rounded-2xl p-4 text-left border border-white/10 hover:border-[#FFD600]/60 min-h-[100px] flex flex-col justify-between group"
            >
              <div className="relative z-10 pr-12">
                <span className="font-display font-bold text-sm text-white block">{g.name}</span>
                <span className="text-xs text-white/75 mt-1 block">
                  {tracks.filter((t) => t.genre.toLowerCase() === g.name.toLowerCase()).length} músicas
                </span>
              </div>
              {g.imageUrl && (
                <img
                  src={g.imageUrl}
                  alt={g.name}
                  className="absolute -bottom-2 -right-3 w-20 h-20 rounded-xl object-cover shadow-2xl rotate-[22deg] opacity-90 group-hover:rotate-[15deg] transition-transform"
                />
              )}
            </button>
          ))}
        </div>
      </section>

      {/* Ranking Top 5 */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-white">Top 5 Popularidade</h2>
        <div className="bg-[#191919] border border-white/10 rounded-2xl p-2 sm:p-4 space-y-1">
          {[...tracks]
            .sort((a, b) => b.downloadsCount + b.playsCount - (a.downloadsCount + a.playsCount))
            .slice(0, 5)
            .map((track, idx) => (
              <TrackRow
                key={`rank-${track.id}`}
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
      </section>
    </div>
  );
};
