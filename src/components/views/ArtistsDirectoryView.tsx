import React, { useState, useMemo } from 'react';
import {
  Search,
  MapPin,
  CheckCircle2,
  SlidersHorizontal,
  X,
  Briefcase,
  Handshake,
  Music2,
  UserCheck,
} from 'lucide-react';
import { Artist, ArtistType, GenreCategory } from '../../types';
import { ALL_MUSIC_GENRES } from '../../data/mockData';
import { CoverArt } from '../CoverArt';

interface ArtistsDirectoryViewProps {
  artists: Artist[];
  genres?: GenreCategory[];
  genresLoading?: boolean;
  onSelectArtist: (artistIdOrSlug: string) => void;
  onRegisterAsArtist: () => void;
}

const ARTIST_TYPE_FILTERS: { id: 'all' | ArtistType; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'Cantor', label: 'Cantores' },
  { id: 'Rapper', label: 'Rappers' },
  { id: 'DJ', label: 'DJs' },
  { id: 'Produtor musical', label: 'Produtores musicais' },
  { id: 'Beatmaker', label: 'Beatmakers' },
  { id: 'Instrumentista', label: 'Instrumentalistas' },
  { id: 'Grupo ou banda', label: 'Bandas' },
  { id: 'Outro', label: 'Outros' },
];

export const ArtistsDirectoryView: React.FC<ArtistsDirectoryViewProps> = ({
  artists,
  genres,
  genresLoading = false,
  onSelectArtist,
  onRegisterAsArtist,
}) => {
  const genreOptions = useMemo(
    () => (genres ? genres.map((g) => g.name) : ALL_MUSIC_GENRES),
    [genres]
  );
  const [searchName, setSearchName] = useState('');
  const [selectedType, setSelectedType] = useState<'all' | ArtistType>('all');
  const [selectedGenre, setSelectedGenre] = useState<string>('Todos');
  const [locationFilter, setLocationFilter] = useState('');

  const [onlyShows, setOnlyShows] = useState(false);
  const [onlyFeats, setOnlyFeats] = useState(false);
  const [onlyPrivateEvents, setOnlyPrivateEvents] = useState(false);
  const [onlyCorporateEvents, setOnlyCorporateEvents] = useState(false);
  const [onlyFestivals, setOnlyFestivals] = useState(false);
  const [hideDemo, setHideDemo] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Only approved artists appear in the public directory
  const approvedArtists = useMemo(
    () => artists.filter((a) => a.moderationStatus === 'approved'),
    [artists]
  );

  const realApprovedCount = useMemo(
    () => approvedArtists.filter((a) => !a.isDemo).length,
    [approvedArtists]
  );

  const filteredArtists = useMemo(() => {
    return approvedArtists.filter((a) => {
      if (hideDemo && a.isDemo) return false;

      if (searchName.trim()) {
        const q = searchName.trim().toLowerCase();
        if (!a.name.toLowerCase().includes(q)) return false;
      }

      if (selectedType !== 'all') {
        if ((a.artistType || 'Outro') !== selectedType) return false;
      }

      if (selectedGenre !== 'Todos') {
        const allG = [...(a.genres || []), ...(a.secondaryGenres || [])];
        if (!allG.some((g) => g.toLowerCase() === selectedGenre.toLowerCase())) return false;
      }

      if (locationFilter.trim()) {
        const lq = locationFilter.trim().toLowerCase();
        const locStr = [
          a.province,
          a.city,
          a.country,
          a.location,
          ...(a.booking?.cities || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!locStr.includes(lq)) return false;
      }

      if (onlyShows && !a.showAvailability?.availableForShows) return false;

      if (onlyFeats) {
        const openFeat =
          a.collaborations?.availableForCollabs === 'Sim' ||
          a.collaborations?.availableForCollabs === 'Depende';
        if (!openFeat) return false;
      }

      if (onlyPrivateEvents) {
        const supportsPrivate =
          Boolean(a.showAvailability?.availableForPrivateEvents) ||
          Boolean(a.showAvailability?.showTypes?.some((s) => s.toLowerCase().includes('privad'))) ||
          Boolean(
            a.booking?.eventTypes?.some(
              (ev) =>
                ev.toLowerCase().includes('privad') ||
                ev.toLowerCase().includes('casamento') ||
                ev.toLowerCase().includes('aniversário')
            )
          );
        if (!supportsPrivate) return false;
      }

      if (onlyCorporateEvents) {
        const supportsCorp =
          Boolean(a.showAvailability?.availableForCorporateEvents) ||
          Boolean(a.showAvailability?.showTypes?.some((s) => s.toLowerCase().includes('corporat'))) ||
          Boolean(
            a.booking?.eventTypes?.some(
              (ev) => ev.toLowerCase().includes('empresar') || ev.toLowerCase().includes('corporat')
            )
          );
        if (!supportsCorp) return false;
      }

      if (onlyFestivals) {
        const supportsFest =
          Boolean(a.showAvailability?.availableForFestivals) ||
          Boolean(a.showAvailability?.showTypes?.some((s) => s.toLowerCase().includes('festiv'))) ||
          Boolean(a.booking?.eventTypes?.some((ev) => ev.toLowerCase().includes('festiv')));
        if (!supportsFest) return false;
      }

      return true;
    });
  }, [
    approvedArtists,
    hideDemo,
    searchName,
    selectedType,
    selectedGenre,
    locationFilter,
    onlyShows,
    onlyFeats,
    onlyPrivateEvents,
    onlyCorporateEvents,
    onlyFestivals,
  ]);

  const activeFiltersCount = [
    selectedType !== 'all',
    selectedGenre !== 'Todos',
    Boolean(locationFilter.trim()),
    onlyShows,
    onlyFeats,
    onlyPrivateEvents,
    onlyCorporateEvents,
    onlyFestivals,
    hideDemo,
  ].filter(Boolean).length;

  const resetAllFilters = () => {
    setSearchName('');
    setSelectedType('all');
    setSelectedGenre('Todos');
    setLocationFilter('');
    setOnlyShows(false);
    setOnlyFeats(false);
    setOnlyPrivateEvents(false);
    setOnlyCorporateEvents(false);
    setOnlyFestivals(false);
    setHideDemo(false);
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Header Banner */}
      <header className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none p-6 sm:p-8 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-bold tracking-wider uppercase text-[#8A6500] dark:text-[#FFD600]">
              Directório de Artistas NIL-SON MUSIC
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#121212] dark:text-white tracking-tight">
              Descobre artistas
            </h1>
            <p className="text-sm text-[#575757] dark:text-[#A1A1A1] leading-relaxed">
              Encontra talentos, contrata artistas e cria novas colaborações.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="text-xs text-[#575757] dark:text-[#A1A1A1] font-mono-tabular">
              <strong className="text-[#121212] dark:text-white">{realApprovedCount}</strong> registados ·{' '}
              <strong className="text-[#8A6500] dark:text-[#FFD600]">{filteredArtists.length}</strong> visíveis
            </div>
            <button
              type="button"
              onClick={onRegisterAsArtist}
              className="h-10 px-4 rounded-xl bg-[#FFD600] text-[#101010] font-bold text-xs hover:brightness-105 transition-all whitespace-nowrap"
            >
              Registar Perfil de Artista
            </button>
          </div>
        </div>

        {/* Search & Quick Mobile Filter Trigger */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#575757] dark:text-[#A1A1A1] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              placeholder="Pesquisar por nome artístico..."
              aria-label="Pesquisar por nome artístico"
              className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl pl-10 pr-4 text-sm text-[#121212] dark:text-white placeholder-[#575757] dark:placeholder-[#A1A1A1] outline-none transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowMobileFilters((v) => !v)}
            className="sm:hidden h-11 px-4 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#121212] dark:text-white flex items-center justify-center gap-2"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#8A6500] dark:text-[#FFD600]" />
            <span>Filtros {activeFiltersCount > 0 ? `(${activeFiltersCount})` : ''}</span>
          </button>
        </div>

        {/* Artist Type Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {ARTIST_TYPE_FILTERS.map((typeItem) => {
            const active = selectedType === typeItem.id;
            return (
              <button
                key={typeItem.id}
                type="button"
                onClick={() => setSelectedType(typeItem.id)}
                className={`h-9 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors border ${
                  active
                    ? 'bg-[#FFD600] text-[#101010] border-[#FFD600]'
                    : 'bg-[#F5F5F2] text-[#575757] hover:text-[#121212] border-black/10 dark:bg-[#101010] dark:text-[#A1A1A1] dark:hover:text-white dark:border-white/10'
                }`}
              >
                {typeItem.label}
              </button>
            );
          })}
        </div>

        {/* Additional Functional Filters */}
        <div
          className={`${
            showMobileFilters ? 'block' : 'hidden sm:block'
          } pt-3 border-t border-black/10 dark:border-white/10 space-y-3`}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#575757] dark:text-[#A1A1A1] mb-1">
                Província / Cidade
              </label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-[#8A6500] dark:text-[#FFD600] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  placeholder="Ex: Luanda, Benguela, Huambo..."
                  className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl pl-8 pr-3 text-xs text-[#121212] dark:text-white placeholder-[#575757]/75 dark:placeholder-[#A1A1A1]/70 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#575757] dark:text-[#A1A1A1] mb-1">
                Género musical
              </label>
              <select
                value={selectedGenre}
                onChange={(e) => setSelectedGenre(e.target.value)}
                aria-label="Filtrar por género musical"
                className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              >
                <option value="Todos" className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">
                  {genresLoading ? 'A carregar géneros...' : 'Todos os géneros'}
                </option>
                {genreOptions.map((g) => (
                  <option key={g} value={g} className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end justify-between gap-2">
              <label className="h-10 px-3 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 flex items-center gap-2 text-xs text-[#575757] dark:text-[#A1A1A1] cursor-pointer flex-1">
                <input
                  type="checkbox"
                  checked={hideDemo}
                  onChange={(e) => setHideDemo(e.target.checked)}
                  className="w-4 h-4 accent-[#FFD600]"
                />
                <span>Apenas registados (ocultar demonstração)</span>
              </label>
              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="h-10 px-3 rounded-xl bg-[#EFEFEA] hover:bg-[#E4E4DE] dark:bg-[#202020] dark:hover:bg-[#2a2a2a] text-xs font-semibold text-[#8A6500] dark:text-[#FFD600] flex items-center gap-1 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Limpar</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              {
                active: onlyShows,
                toggle: () => setOnlyShows((v) => !v),
                label: 'Disponível para espectáculos',
              },
              {
                active: onlyFeats,
                toggle: () => setOnlyFeats((v) => !v),
                label: 'Aberto a feats',
              },
              {
                active: onlyPrivateEvents,
                toggle: () => setOnlyPrivateEvents((v) => !v),
                label: 'Disponível para eventos privados',
              },
              {
                active: onlyCorporateEvents,
                toggle: () => setOnlyCorporateEvents((v) => !v),
                label: 'Disponível para eventos corporativos',
              },
              {
                active: onlyFestivals,
                toggle: () => setOnlyFestivals((v) => !v),
                label: 'Disponível para festivais',
              },
            ].map((f) => (
              <button
                key={f.label}
                type="button"
                onClick={f.toggle}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold border transition-colors ${
                  f.active
                    ? 'bg-[#FFD600]/20 border-[#C79A00] dark:border-[#FFD600] text-[#7A5900] dark:text-[#FFD600]'
                    : 'bg-[#F5F5F2] border-black/10 text-[#575757] hover:text-[#121212] dark:bg-[#101010] dark:border-white/10 dark:text-[#A1A1A1] dark:hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Transparency banner separating demo examples from registered accounts */}
      {filteredArtists.some((a) => a.isDemo) && (
        <div className="px-4 py-3 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none text-xs text-[#575757] dark:text-[#A1A1A1] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>
            Os perfis assinalados como <strong className="text-[#121212] dark:text-white">Demonstração</strong> ilustram o formato do directório. Perfis reais de artistas aparecem após registo e aprovação administrativa.
          </span>
        </div>
      )}

      {/* Results Grid */}
      {filteredArtists.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none p-10 text-center space-y-3">
          <UserCheck className="w-10 h-10 text-[#8A6500] dark:text-[#FFD600] mx-auto" />
          <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
            Nenhum artista encontrado com estes critérios
          </h2>
          <p className="text-xs text-[#575757] dark:text-[#A1A1A1] max-w-md mx-auto">
            {hideDemo && realApprovedCount === 0
              ? 'Ainda não existem artistas registados e aprovados neste ambiente. Desactive o filtro para visualizar os perfis de demonstração ou registe o primeiro artista.'
              : 'Experimente limpar alguns filtros ou pesquisar por outro nome artístico, província ou género.'}
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="h-10 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-bold text-xs"
          >
            Repor Filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredArtists.map((artist) => {
            const isBookingActive =
              Boolean(artist.booking?.availableForBooking) &&
              artist.privacySettings?.showBookingPublicly !== false;
            const isShows = Boolean(artist.showAvailability?.availableForShows);
            const isFeats =
              artist.collaborations?.availableForCollabs === 'Sim' ||
              artist.collaborations?.availableForCollabs === 'Depende';
            const locText =
              [artist.city, artist.province, artist.country].filter(Boolean).join(', ') ||
              artist.location ||
              'Angola';

            return (
              <article
                key={artist.id}
                onClick={() => onSelectArtist(artist.slug || artist.id)}
                className="rounded-3xl bg-white hover:bg-[#FAFAF7] dark:bg-[#191919] dark:hover:bg-[#202020] border border-black/10 dark:border-white/10 hover:border-[#C79A00] dark:hover:border-[#FFD600]/45 shadow-xs dark:shadow-none overflow-hidden cursor-pointer transition-all flex flex-col justify-between group"
              >
                <div>
                  {/* Cover Banner */}
                  <div className="relative h-28 w-full bg-[#EFEFEA] dark:bg-[#202020] overflow-hidden">
                    <img
                      src={artist.coverUrl || artist.avatarUrl}
                      alt={`Capa de ${artist.name}`}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-white via-white/35 dark:from-[#191919] dark:via-[#191919]/40 to-black/25" />

                    {artist.isDemo && (
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/75 border border-white/15 text-[10px] font-semibold text-white/90">
                        Demonstração
                      </span>
                    )}
                  </div>

                  {/* Avatar & Identity */}
                  <div className="px-5 pb-4 -mt-9 relative z-10 space-y-3">
                    <div className="flex items-end justify-between gap-3">
                      <div className="w-16 h-16 rounded-full overflow-hidden border-4 border-white dark:border-[#191919] bg-[#EFEFEA] dark:bg-[#202020] shrink-0 shadow-xl">
                        <CoverArt src={artist.avatarUrl} alt={artist.name} rounded="rounded-full" />
                      </div>

                      <span className="text-[11px] font-semibold text-[#8A6500] dark:text-[#FFD600] truncate">
                        {artist.artistType || 'Artista'}
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5">
                        <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white truncate group-hover:text-[#8A6500] dark:group-hover:text-[#FFD600] transition-colors">
                          {artist.name}
                        </h2>
                        {artist.verified && (
                          <CheckCircle2
                            className="w-4 h-4 text-[#8A6500] dark:text-[#FFD600] shrink-0"
                            aria-label="Artista verificado"
                          />
                        )}
                      </div>

                      <p className="text-xs text-[#575757] dark:text-[#A1A1A1] flex items-center gap-1 mt-0.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#8A6500] dark:text-[#FFD600] shrink-0" />
                        <span className="truncate">{locText}</span>
                      </p>

                      <p className="text-xs text-[#121212]/85 dark:text-white/85 flex items-center gap-1 mt-1 truncate">
                        <Music2 className="w-3.5 h-3.5 text-[#575757] dark:text-[#A1A1A1] shrink-0" />
                        <span className="truncate">{artist.genres.join(' · ')}</span>
                      </p>
                    </div>

                    <p className="text-xs text-[#575757] dark:text-[#A1A1A1] line-clamp-2 leading-relaxed">
                      {artist.bio}
                    </p>
                  </div>
                </div>

                {/* Conditional Availability Indicators & Action Footer */}
                <div className="px-5 pb-5 pt-2 border-t border-black/10 dark:border-white/5 space-y-3">
                  {(isShows || isFeats || isBookingActive) && (
                    <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                      {isShows && (
                        <span className="px-2 py-0.5 rounded-md bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 text-[#121212] dark:text-white">
                          Espectáculos
                        </span>
                      )}
                      {isBookingActive && (
                        <span className="px-2 py-0.5 rounded-md bg-[#FFD600]/20 dark:bg-[#FFD600]/10 border border-[#C79A00]/50 dark:border-[#FFD600]/30 text-[#7A5900] dark:text-[#FFD600] inline-flex items-center gap-1">
                          <Briefcase className="w-3 h-3" />
                          <span>Booking</span>
                        </span>
                      )}
                      {isFeats && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-[#101010] border border-emerald-200 dark:border-white/10 text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1">
                          <Handshake className="w-3 h-3" />
                          <span>Feats</span>
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <span className="text-[#575757] dark:text-[#A1A1A1] font-mono-tabular">
                      {(artist.followersCount || 0).toLocaleString('pt-PT')} seguidores
                    </span>
                    <span className="font-bold text-[#8A6500] dark:text-[#FFD600] group-hover:underline">
                      Ver perfil →
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
