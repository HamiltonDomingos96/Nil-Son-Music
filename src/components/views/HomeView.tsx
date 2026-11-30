import React from 'react';
import { ArrowRight, Play, Pause, ArrowDownToLine, Trophy } from 'lucide-react';
import {
  Track,
  Artist,
  GenreCategory,
  Playlist,
  BlogArticle,
  AdBanner,
  ViewType,
} from '../../types';
import { CoverArt } from '../CoverArt';
import { TrackCard } from '../TrackCard';
import { TrackRow } from '../TrackRow';
import { AdSlot } from '../AdSlot';
import { FeaturedCarousel } from '../FeaturedCarousel';

interface HomeViewProps {
  featuredTrack: Track;
  tracks: Track[];
  artists: Artist[];
  genres: GenreCategory[];
  playlists: Playlist[];
  articles: BlogArticle[];
  adBanners: AdBanner[];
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
  onSelectPlaylist: (playlistId: string) => void;
  onNavigate: (view: ViewType) => void;
  onInternalNavigate: (path: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  featuredTrack,
  tracks,
  artists,
  genres,
  playlists,
  articles,
  adBanners,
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
  onSelectPlaylist,
  onNavigate,
  onInternalNavigate,
}) => {
  const carouselTracks = featuredTrack
    ? [featuredTrack, ...tracks.filter((t) => t.id !== featuredTrack.id)]
    : tracks;

  const recentReleases = tracks.slice(0, 6);
  const top5Tracks = [...tracks]
    .sort((a, b) => b.downloadsCount + b.playsCount - (a.downloadsCount + a.playsCount))
    .slice(0, 5);
  const topDownloaded = [...tracks]
    .sort((a, b) => b.downloadsCount - a.downloadsCount)
    .slice(0, 5);
  const recentArticles = articles.slice(0, 3);

  return (
    <div className="space-y-12 pb-6">
      {/* B. CARROSSEL DE DESTAQUE — Música, Notícia e Publicidade sobrepostos à capa */}
      <FeaturedCarousel
        tracks={carouselTracks}
        articles={articles}
        adBanners={adBanners}
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        onPlayToggle={onPlayToggle}
        onOpenTrack={onOpenTrack}
        onOpenDownloadModal={onOpenDownloadModal}
        onSelectArtist={onSelectArtist}
        onOpenArticle={onOpenArticle}
        onInternalNavigate={onInternalNavigate}
      />

      {/* C. LANÇAMENTOS RECENTES */}
      <section aria-labelledby="heading-recent-releases" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="heading-recent-releases" className="font-display text-xl sm:text-2xl font-bold text-white">
              Lançamentos Recentes
            </h2>
            <p className="text-xs sm:text-sm text-[#A1A1A1]">
              As novidades mais recentes da música angolana e lusófona
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="text-xs font-semibold text-[#FFD600] hover:underline flex items-center gap-1 whitespace-nowrap"
          >
            <span>Ver todos</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {recentReleases.map((track) => (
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
      </section>

      {/* Espaço Publicitário entre secções */}
      <AdSlot
        placement="between_sections"
        banners={adBanners}
        onInternalNavigate={onInternalNavigate}
      />

      {/* D. ARTISTAS POPULARES */}
      <section aria-labelledby="heading-popular-artists" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="heading-popular-artists" className="font-display text-xl sm:text-2xl font-bold text-white">
              Artistas Populares
            </h2>
            <p className="text-xs sm:text-sm text-[#A1A1A1]">
              Talentos em destaque com perfil completo e catálogo disponível
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {artists.map((artist) => (
            <button
              key={artist.id}
              type="button"
              onClick={() => onSelectArtist(artist.id)}
              className="bg-[#202020] hover:bg-[#262626] rounded-2xl p-4 text-center border border-white/5 hover:border-white/15 transition-colors group"
            >
              <div className="w-24 h-24 sm:w-28 sm:h-28 mx-auto rounded-full overflow-hidden mb-3 bg-[#191919] border border-white/10">
                <CoverArt
                  src={artist.avatarUrl}
                  alt={artist.name}
                  rounded="rounded-full"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <h3 className="text-sm font-semibold text-white truncate group-hover:text-[#FFD600] transition-colors">
                {artist.name}
              </h3>
              <p className="text-xs text-[#A1A1A1] truncate mt-0.5">
                {artist.genres[0] || 'Artista'}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* TOP 5 NIL-SON MUSIC */}
      <section aria-labelledby="heading-top-5" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-[#FFD600] shrink-0" />
            <div>
              <h2 id="heading-top-5" className="font-display text-xl sm:text-2xl font-bold text-white">
                Top 5 NIL-SON MUSIC
              </h2>
              <p className="text-xs sm:text-sm text-[#A1A1A1]">
                As 5 faixas em maior destaque na plataforma
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="text-xs font-semibold text-[#FFD600] hover:underline flex items-center gap-1 whitespace-nowrap"
          >
            <span>Ver ranking</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {top5Tracks.map((track, idx) => {
            const isThisPlaying = isPlaying && currentTrack?.id === track.id;
            return (
              <div
                key={`top5-${track.id}`}
                onClick={() => onOpenTrack(track)}
                className={`group relative rounded-2xl bg-[#202020] hover:bg-[#262626] border p-3.5 transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                  isThisPlaying ? 'border-[#FFD600]/60' : 'border-white/5 hover:border-white/15'
                }`}
              >
                <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-[#191919]">
                  <CoverArt src={track.coverUrl} alt={track.title} rounded="rounded-xl" />
                  <span className="absolute top-2 left-2 w-8 h-8 rounded-lg bg-[#FFD600] text-[#101010] font-display font-extrabold text-sm flex items-center justify-center shadow-lg">
                    #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPlayToggle(track);
                    }}
                    aria-label={isThisPlaying ? `Pausar ${track.title}` : `Reproduzir ${track.title}`}
                    className="absolute bottom-2 right-2 w-10 h-10 rounded-full bg-[#FFD600] text-[#101010] flex items-center justify-center shadow-xl hover:scale-105 active:scale-95 transition-transform"
                  >
                    {isThisPlaying ? (
                      <Pause className="w-4 h-4 fill-[#101010]" />
                    ) : (
                      <Play className="w-4 h-4 fill-[#101010] ml-0.5" />
                    )}
                  </button>
                </div>

                <div className="space-y-1 min-w-0">
                  <h3 className="text-sm font-bold text-white truncate group-hover:text-[#FFD600] transition-colors">
                    {track.title}
                  </h3>
                  <p className="text-xs text-[#A1A1A1] truncate">
                    {track.artist} · {track.genre}
                  </p>
                  <div className="flex items-center justify-between pt-1.5 text-[11px] font-mono-tabular text-[#A1A1A1]">
                    <span>{track.downloadsCount.toLocaleString('pt-PT')} dl</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenDownloadModal(track);
                      }}
                      aria-label={`Descarregar ${track.title}`}
                      className="text-[#FFD600] hover:underline inline-flex items-center gap-1 font-sans font-semibold"
                    >
                      <ArrowDownToLine className="w-3.5 h-3.5" />
                      <span>Baixar</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* E. MAIS DESCARREGADAS */}
      <section aria-labelledby="heading-most-downloaded" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="heading-most-downloaded" className="font-display text-xl sm:text-2xl font-bold text-white">
              Mais Descarregadas
            </h2>
            <p className="text-xs sm:text-sm text-[#A1A1A1]">
              Ranking por número de downloads na plataforma
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="text-xs font-semibold text-[#FFD600] hover:underline flex items-center gap-1 whitespace-nowrap"
          >
            <span>Explorar ranking</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-[#191919] border border-white/10 rounded-2xl p-2 sm:p-4 space-y-1">
          {topDownloaded.map((track, idx) => (
            <TrackRow
              key={`top-${track.id}`}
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

      {/* F. PLAYLISTS E GÉNEROS */}
      <section aria-labelledby="heading-genres-playlists" className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="heading-genres-playlists" className="font-display text-xl sm:text-2xl font-bold text-white">
              Playlists e Géneros
            </h2>
            <p className="text-xs sm:text-sm text-[#A1A1A1]">
              Colecções organizadas por estilo musical
            </p>
          </div>
        </div>

        {/* 10 Genre Collections with Preserved Cover Art */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {genres.map((genre) => (
            <button
              key={genre.id}
              type="button"
              onClick={() => onSelectGenre(genre.name)}
              style={{ backgroundColor: genre.color }}
              className="relative overflow-hidden rounded-2xl p-4 text-left border border-white/10 hover:border-[#FFD600]/60 transition-transform hover:scale-[1.02] flex flex-col justify-between min-h-[104px] group"
            >
              <div className="relative z-10 pr-12">
                <span className="font-display font-bold text-sm sm:text-base text-white block">
                  {genre.name}
                </span>
                <span className="text-xs text-white/75 mt-1 block">
                  {tracks.filter((t) => t.genre.toLowerCase() === genre.name.toLowerCase()).length} músicas
                </span>
              </div>
              {genre.imageUrl && (
                <img
                  src={genre.imageUrl}
                  alt={genre.name}
                  className="absolute -bottom-2 -right-3 w-20 h-20 rounded-xl object-cover shadow-2xl rotate-[22deg] opacity-90 group-hover:rotate-[15deg] transition-transform"
                />
              )}
            </button>
          ))}
        </div>

        {/* Editorial Playlists with Preserved Square Cover Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {playlists.slice(0, 3).map((pl) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => onSelectPlaylist(pl.id)}
              className="bg-[#202020] hover:bg-[#262626] rounded-2xl p-4 border border-white/5 hover:border-white/15 flex items-center gap-4 text-left transition-colors group"
            >
              <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-[#191919] shadow-lg">
                <CoverArt
                  src={pl.coverUrl}
                  alt={pl.title}
                  rounded="rounded-xl"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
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

      {/* G. BLOG E NOTÍCIAS */}
      <section aria-labelledby="heading-blog-news" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="heading-blog-news" className="font-display text-xl sm:text-2xl font-bold text-white">
              Blog e Notícias
            </h2>
            <p className="text-xs sm:text-sm text-[#A1A1A1]">
              Artigos, entrevistas e novidades da cultura musical
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('blog')}
            className="text-xs font-semibold text-[#FFD600] hover:underline flex items-center gap-1 whitespace-nowrap"
          >
            <span>Ler blog completo</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {recentArticles.map((article) => (
            <article
              key={article.id}
              onClick={() => onOpenArticle(article)}
              className="bg-[#202020] hover:bg-[#262626] rounded-2xl overflow-hidden border border-white/5 hover:border-white/15 transition-colors cursor-pointer flex flex-col"
            >
              <div className="aspect-[16/10] w-full bg-[#191919] overflow-hidden">
                <CoverArt
                  src={article.imageUrl}
                  alt={article.title}
                  rounded="rounded-none"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <p className="text-xs text-[#A1A1A1]">
                    {article.category} · {article.publishedAt}
                  </p>
                  <h3 className="font-display text-base font-bold text-white leading-snug line-clamp-2">
                    {article.title}
                  </h3>
                  <p className="text-xs text-[#A1A1A1] line-clamp-2 leading-relaxed">
                    {article.excerpt}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#FFD600]">Ler artigo →</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
