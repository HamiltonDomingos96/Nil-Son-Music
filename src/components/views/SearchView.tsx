import React, { useState, useMemo } from 'react';
import { Search, X } from 'lucide-react';
import { Track, Artist, GenreCategory, BlogArticle } from '../../types';
import { TrackCard } from '../TrackCard';
import { CoverArt } from '../CoverArt';

interface SearchViewProps {
  searchTerm: string;
  onSearchChange: (term: string) => void;
  tracks: Track[];
  artists: Artist[];
  genres: GenreCategory[];
  genresLoading?: boolean;
  genresError?: string | null;
  onRetryGenres?: () => void;
  articles: BlogArticle[];
  currentTrack: Track | null;
  isPlaying: boolean;
  likedTrackIds: Set<string>;
  onPlayToggle: (track: Track) => void;
  onOpenTrack: (track: Track) => void;
  onOpenDownloadModal: (track: Track) => void;
  onToggleLike: (trackId: string) => void;
  onSelectArtist: (artistId: string) => void;
  onSelectGenre: (genreName: string) => void;
  onOpenArticle: (article: BlogArticle) => void;
}

export const SearchView: React.FC<SearchViewProps> = ({
  searchTerm,
  onSearchChange,
  tracks,
  artists,
  genres,
  genresLoading = false,
  genresError = null,
  onRetryGenres,
  articles,
  currentTrack,
  isPlaying,
  likedTrackIds,
  onPlayToggle,
  onOpenTrack,
  onOpenDownloadModal,
  onToggleLike,
  onSelectArtist,
  onSelectGenre,
  onOpenArticle,
}) => {
  const [genreFilter, setGenreFilter] = useState('Todos');
  const [artistFilter, setArtistFilter] = useState('Todos');
  const [sortOrder, setSortOrder] = useState<'date' | 'popularity'>('date');

  const q = searchTerm.trim().toLowerCase();

  const matchingTracks = useMemo(() => {
    return tracks
      .filter((t) => {
        const matchesQuery =
          !q ||
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.album.toLowerCase().includes(q) ||
          t.genre.toLowerCase().includes(q);
        const matchesGenre = genreFilter === 'Todos' || t.genre === genreFilter;
        const matchesArtist = artistFilter === 'Todos' || t.artist === artistFilter;
        return matchesQuery && matchesGenre && matchesArtist;
      })
      .sort((a, b) => {
        if (sortOrder === 'popularity') {
          return b.downloadsCount + b.playsCount - (a.downloadsCount + a.playsCount);
        }
        return b.releaseDate.localeCompare(a.releaseDate);
      });
  }, [tracks, q, genreFilter, artistFilter, sortOrder]);

  const matchingArtists = useMemo(() => {
    if (!q) return artists;
    return artists.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.genres.some((g) => g.toLowerCase().includes(q))
    );
  }, [artists, q]);

  const matchingAlbums = useMemo(() => {
    const map = new Map<string, Track>();
    tracks.forEach((t) => {
      if (!q || t.album.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)) {
        if (!map.has(t.album)) map.set(t.album, t);
      }
    });
    return Array.from(map.values());
  }, [tracks, q]);

  const matchingArticles = useMemo(() => {
    if (!q) return articles.slice(0, 3);
    return articles.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
    );
  }, [articles, q]);

  const matchingGenres = useMemo(() => {
    if (!q) return genres;
    return genres.filter((g) => g.name.toLowerCase().includes(q));
  }, [genres, q]);

  return (
    <div className="space-y-8 pb-6">
      <div className="space-y-4">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#121212] dark:text-white">Pesquisa</h1>

        {/* Main Search Input */}
        <div className="relative">
          <Search className="w-5 h-5 text-[#575757] dark:text-[#A1A1A1] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Pesquisar músicas, artistas, álbuns, notícias ou géneros..."
            className="w-full h-12 bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-2xl pl-12 pr-10 text-sm text-[#121212] dark:text-white placeholder-[#575757] dark:placeholder-[#A1A1A1] shadow-xs dark:shadow-none outline-none"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Limpar pesquisa"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#575757] hover:text-[#121212] dark:text-[#A1A1A1] dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filters: Data, Popularidade, Género, Artista */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as any)}
            aria-label="Ordenar por"
            className="h-10 bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#FFD600]"
          >
            <option value="date" className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">Ordenar: Mais recentes (Data)</option>
            <option value="popularity" className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">Ordenar: Popularidade</option>
          </select>

          <select
            value={genreFilter}
            onChange={(e) => setGenreFilter(e.target.value)}
            aria-label="Filtrar por género"
            className="h-10 bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#FFD600]"
          >
            <option value="Todos" className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">
              {genresLoading ? 'Género: A carregar...' : 'Género: Todos'}
            </option>
            {genres.map((g) => (
              <option key={g.id} value={g.name} className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">
                {g.name}
              </option>
            ))}
          </select>

          <select
            value={artistFilter}
            onChange={(e) => setArtistFilter(e.target.value)}
            aria-label="Filtrar por artista"
            className="h-10 bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#FFD600]"
          >
            <option value="Todos" className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">Artista: Todos</option>
            {artists.map((a) => (
              <option key={a.id} value={a.name} className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">
                {a.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Músicas */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
          Músicas ({matchingTracks.length})
        </h2>
        {matchingTracks.length === 0 ? (
          <p className="text-xs text-[#575757] dark:text-[#A1A1A1] bg-white dark:bg-[#191919] p-6 rounded-2xl border border-black/10 dark:border-white/10">
            Nenhuma música encontrada com os filtros actuais.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {matchingTracks.map((track) => (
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
      </section>

      {/* Artistas */}
      {matchingArtists.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">Artistas</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {matchingArtists.map((artist) => (
              <button
                key={artist.id}
                type="button"
                onClick={() => onSelectArtist(artist.id)}
                className="bg-white hover:bg-[#FAFAF7] dark:bg-[#202020] dark:hover:bg-[#262626] rounded-2xl p-4 text-center border border-black/10 dark:border-white/5 shadow-xs dark:shadow-none transition-colors"
              >
                <div className="w-20 h-20 mx-auto rounded-full overflow-hidden mb-2.5">
                  <CoverArt src={artist.avatarUrl} alt={artist.name} rounded="rounded-full" />
                </div>
                <p className="text-sm font-semibold text-[#121212] dark:text-white truncate">{artist.name}</p>
                <p className="text-xs text-[#575757] dark:text-[#A1A1A1] truncate">{artist.genres[0]}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Álbuns */}
      {matchingAlbums.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">Álbuns e EPs</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {matchingAlbums.map((t) => (
              <button
                key={t.album}
                type="button"
                onClick={() => onOpenTrack(t)}
                className="bg-white hover:bg-[#FAFAF7] dark:bg-[#202020] dark:hover:bg-[#262626] rounded-2xl p-3 text-left border border-black/10 dark:border-white/5 shadow-xs dark:shadow-none flex items-center gap-3 transition-colors"
              >
                <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0">
                  <CoverArt src={t.coverUrl} alt={t.album} rounded="rounded-xl" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#121212] dark:text-white truncate">{t.album}</p>
                  <p className="text-[11px] text-[#575757] dark:text-[#A1A1A1] truncate">{t.artist}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Notícias */}
      {matchingArticles.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">Notícias e Blog</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {matchingArticles.map((article) => (
              <button
                key={article.id}
                type="button"
                onClick={() => onOpenArticle(article)}
                className="bg-white hover:bg-[#FAFAF7] dark:bg-[#202020] dark:hover:bg-[#262626] rounded-2xl p-4 text-left border border-black/10 dark:border-white/5 shadow-xs dark:shadow-none space-y-1.5 transition-colors"
              >
                <p className="text-[11px] font-medium text-[#8A6500] dark:text-[#FFD600]">{article.category} · {article.publishedAt}</p>
                <p className="text-sm font-semibold text-[#121212] dark:text-white line-clamp-2">{article.title}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Géneros */}
      {(genresLoading || genresError || matchingGenres.length > 0 || !q) && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">Géneros</h2>
          {genresLoading ? (
            <div className="flex flex-wrap gap-2" aria-busy="true" aria-label="A carregar géneros">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={`search-genre-skel-${idx}`}
                  className="h-8 w-24 rounded-xl bg-black/5 dark:bg-white/5 animate-pulse"
                />
              ))}
            </div>
          ) : (
            <>
              {genresError && (
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/40 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
                  <span>{genresError} A mostrar géneros de demonstração.</span>
                  {onRetryGenres && (
                    <button
                      type="button"
                      onClick={onRetryGenres}
                      className="font-semibold underline hover:no-underline text-[#8A6500] dark:text-[#FFD600]"
                    >
                      Tentar novamente
                    </button>
                  )}
                </div>
              )}

              {matchingGenres.length === 0 ? (
                <p className="text-xs text-[#575757] dark:text-[#A1A1A1] bg-white dark:bg-[#191919] p-4 rounded-2xl border border-black/10 dark:border-white/10">
                  Nenhum género musical disponível no momento.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {matchingGenres.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => onSelectGenre(g.name)}
                      className="px-4 py-2 rounded-xl bg-white hover:bg-[#FFD600] text-[#121212] hover:text-[#101010] dark:bg-[#202020] dark:hover:bg-[#FFD600] dark:text-white dark:hover:text-[#101010] border border-black/10 dark:border-white/10 text-xs font-semibold transition-colors"
                    >
                      {g.name}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
};
