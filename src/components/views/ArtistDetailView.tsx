import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Play,
  ArrowLeft,
  ExternalLink,
  UserPlus,
  UserCheck,
  Briefcase,
  Handshake,
  Flag,
  MapPin,
  Globe,
  Calendar,
  Award,
  Film,
  Lock,
} from 'lucide-react';
import {
  Artist,
  Track,
  UserSession,
  BookingRequest,
  FeatProposal,
  AccountReport,
} from '../../types';
import { TrackRow } from '../TrackRow';
import { CoverArt } from '../CoverArt';
import {
  SolicitarBookingModal,
  ProporFeatModal,
  DenunciarPerfilModal,
} from '../ArtistConversionModals';
import { recordArtistViewServer } from '../../services/api';

interface ArtistDetailViewProps {
  artist: Artist;
  tracks: Track[];
  userSession: UserSession | null;
  userToken: string | null;
  isFollowing: boolean;
  currentTrack: Track | null;
  isPlaying: boolean;
  likedTrackIds: Set<string>;
  onPlayToggle: (track: Track) => void;
  onOpenTrack: (track: Track) => void;
  onOpenDownloadModal: (track: Track) => void;
  onToggleLike: (trackId: string) => void;
  onToggleFollow: (artistId: string) => void;
  onRecordViewLocal: (artistId: string) => void;
  onBookingSubmitted: (req: BookingRequest) => void;
  onFeatSubmitted: (prop: FeatProposal) => void;
  onReportSubmitted: (rep: AccountReport) => void;
  onShowToast: (msg: string) => void;
  onNavigateBack: () => void;
}

export const ArtistDetailView: React.FC<ArtistDetailViewProps> = ({
  artist,
  tracks,
  userSession,
  userToken,
  isFollowing,
  currentTrack,
  isPlaying,
  likedTrackIds,
  onPlayToggle,
  onOpenTrack,
  onOpenDownloadModal,
  onToggleLike,
  onToggleFollow,
  onRecordViewLocal,
  onBookingSubmitted,
  onFeatSubmitted,
  onReportSubmitted,
  onShowToast,
  onNavigateBack,
}) => {
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [isFeatOpen, setIsFeatOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);

  useEffect(() => {
    recordArtistViewServer(artist.id);
    onRecordViewLocal(artist.id);
  }, [artist.id]);

  const artistTracks = tracks.filter(
    (t) =>
      t.artistId === artist.id ||
      t.artist.toLowerCase().includes(artist.name.toLowerCase())
  );

  const totalPlays = artistTracks.reduce((acc, t) => acc + t.playsCount, 0) + artist.totalPlays;
  const totalDownloads = artistTracks.reduce((acc, t) => acc + t.downloadsCount, 0) + artist.totalDownloads;

  const isBookingActive = Boolean(artist.booking?.availableForBooking);
  const isShowsAvailable = Boolean(artist.showAvailability?.availableForShows);
  const isOpenToFeats =
    artist.collaborations?.availableForCollabs === 'Sim' ||
    artist.collaborations?.availableForCollabs === 'Depende';

  const privacy = artist.privacySettings || {
    showPublicWhatsapp: false,
    showPublicEmail: false,
    showBookingPublicly: true,
    showPricesPublicly: false,
  };

  const socialItems = [
    { label: 'Instagram', url: artist.socialLinks?.instagram },
    { label: 'YouTube', url: artist.socialLinks?.youtube },
    { label: 'Spotify', url: artist.socialLinks?.spotify },
    { label: 'TikTok', url: artist.socialLinks?.tiktok },
    { label: 'Facebook', url: artist.socialLinks?.facebook },
    { label: 'Audiomack', url: artist.socialLinks?.audiomack },
    { label: 'SoundCloud', url: artist.socialLinks?.soundcloud },
    { label: 'Website', url: artist.socialLinks?.website },
  ].filter((s) => Boolean(s.url));

  const dynamicBadges: string[] = [];
  if (isShowsAvailable) dynamicBadges.push('DISPONÍVEL PARA SHOWS');
  if (isOpenToFeats) dynamicBadges.push('ABERTO A FEATS');
  if (isBookingActive) dynamicBadges.push('BOOKING ACTIVO');
  if (artist.collaborations?.availableForCollabs === 'Sim') {
    dynamicBadges.push('ACEITA COLABORAÇÕES');
  }

  return (
    <div className="space-y-8 pb-10">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onNavigateBack}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#575757] hover:text-[#121212] dark:text-[#A1A1A1] dark:hover:text-white transition-colors min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar</span>
        </button>

        <button
          type="button"
          onClick={() => setIsReportOpen(true)}
          className="inline-flex items-center gap-1.5 text-xs text-[#575757] hover:text-red-700 dark:text-[#A1A1A1] dark:hover:text-red-300 transition-colors min-h-[40px]"
        >
          <Flag className="w-3.5 h-3.5" />
          <span>Denunciar Perfil</span>
        </button>
      </div>

      {/* Hero Cover + Identity Header */}
      <section className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none overflow-hidden">
        {/* Cover Banner with Scrim */}
        <div className="relative h-40 sm:h-56 w-full bg-[#EFEFEA] dark:bg-[#202020]">
          <img
            src={artist.coverUrl || artist.avatarUrl}
            alt={`Capa de ${artist.name}`}
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-white via-white/40 dark:from-[#191919] dark:via-[#191919]/45 to-black/20" />
        </div>

        <div className="px-6 sm:px-8 pb-7 -mt-14 relative z-10 flex flex-col md:flex-row items-start md:items-end gap-6">
          <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full overflow-hidden shrink-0 bg-[#EFEFEA] dark:bg-[#202020] border-4 border-white dark:border-[#191919] shadow-2xl">
            <CoverArt src={artist.avatarUrl} alt={artist.name} rounded="rounded-full" />
          </div>

          <div className="flex-1 space-y-3 min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#8A6500] dark:text-[#FFD600] font-semibold">
              {artist.verified && <CheckCircle2 className="w-4 h-4 shrink-0" />}
              <span>
                {artist.artistType || 'Artista'} · {artist.genres.join(' · ')}
              </span>
              {(artist.city || artist.country || artist.location) && (
                <span className="text-[#575757] dark:text-[#A1A1A1] font-normal inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#8A6500] dark:text-[#FFD600]" />
                  {[artist.city, artist.country].filter(Boolean).join(', ') || artist.location}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#121212] dark:text-white tracking-tight">
                {artist.name}
              </h1>
              {artist.isDemo && (
                <span className="px-2.5 py-0.5 rounded-md bg-[#EFEFEA] dark:bg-black/60 border border-black/10 dark:border-white/15 text-[11px] font-semibold text-[#575757] dark:text-[#A1A1A1]">
                  Perfil de Demonstração
                </span>
              )}
            </div>

            {/* Dynamic Conditional Status Indicators */}
            {dynamicBadges.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-0.5">
                {dynamicBadges.map((badge) => (
                  <span
                    key={badge}
                    className="px-2.5 py-1 rounded-md bg-[#FFD600]/20 dark:bg-[#FFD600]/15 border border-[#C79A00]/60 dark:border-[#FFD600]/40 text-[10px] font-bold tracking-wider text-[#7A5900] dark:text-[#FFD600]"
                  >
                    {badge}
                  </span>
                ))}
              </div>
            )}

            <p className="text-sm text-[#575757] dark:text-[#A1A1A1] max-w-3xl leading-relaxed">{artist.bio}</p>

            {/* Real Tabular Metrics */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs text-[#575757] dark:text-[#A1A1A1]">
              <span>
                <strong className="font-mono-tabular text-[#121212] dark:text-white">
                  {(artist.followersCount || 0).toLocaleString('pt-PT')}
                </strong>{' '}
                seguidores
              </span>
              <span>
                <strong className="font-mono-tabular text-[#121212] dark:text-white">{artistTracks.length}</strong>{' '}
                músicas
              </span>
              <span>
                <strong className="font-mono-tabular text-[#121212] dark:text-white">
                  {totalPlays.toLocaleString('pt-PT')}
                </strong>{' '}
                reproduções
              </span>
              <span>
                <strong className="font-mono-tabular text-[#121212] dark:text-white">
                  {totalDownloads.toLocaleString('pt-PT')}
                </strong>{' '}
                downloads
              </span>
              <span>
                <strong className="font-mono-tabular text-[#121212] dark:text-white">
                  {(artist.profileViews || 0).toLocaleString('pt-PT')}
                </strong>{' '}
                visualizações
              </span>
            </div>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              {artistTracks[0] && (
                <button
                  type="button"
                  onClick={() => onPlayToggle(artistTracks[0])}
                  className="h-11 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-bold text-xs flex items-center gap-2 hover:brightness-105 transition-all"
                >
                  <Play className="w-4 h-4 fill-[#101010]" />
                  <span>Ouvir Músicas</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onToggleFollow(artist.id)}
                className={`h-11 px-4 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-colors ${
                  isFollowing
                    ? 'bg-[#FFD600]/20 dark:bg-[#FFD600]/15 border-[#C79A00] dark:border-[#FFD600] text-[#7A5900] dark:text-[#FFD600]'
                    : 'bg-[#EFEFEA] dark:bg-[#202020] border-black/10 dark:border-white/10 text-[#121212] dark:text-white hover:border-[#C79A00] dark:hover:border-[#FFD600]'
                }`}
              >
                {isFollowing ? (
                  <>
                    <UserCheck className="w-4 h-4" />
                    <span>A Seguir</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Seguir</span>
                  </>
                )}
              </button>

              {isBookingActive && privacy.showBookingPublicly !== false && (
                <button
                  type="button"
                  onClick={() => setIsBookingOpen(true)}
                  className="h-11 px-4 rounded-xl bg-[#EFEFEA] hover:bg-[#FFD600] dark:bg-[#202020] dark:hover:bg-[#FFD600] text-[#121212] hover:text-[#101010] dark:text-white dark:hover:text-[#101010] border border-[#C79A00]/60 dark:border-[#FFD600]/50 font-bold text-xs flex items-center gap-2 transition-colors"
                >
                  <Briefcase className="w-4 h-4" />
                  <span>SOLICITAR BOOKING</span>
                </button>
              )}

              {isOpenToFeats && (
                <button
                  type="button"
                  onClick={() => setIsFeatOpen(true)}
                  className="h-11 px-4 rounded-xl bg-[#EFEFEA] hover:bg-[#E4E4DE] dark:bg-[#202020] dark:hover:bg-[#2a2a2a] border border-black/15 dark:border-white/15 text-[#121212] dark:text-white font-bold text-xs flex items-center gap-2 transition-colors"
                >
                  <Handshake className="w-4 h-4 text-[#8A6500] dark:text-[#FFD600]" />
                  <span>PROPOR FEAT</span>
                </button>
              )}
            </div>

            {/* Social Links */}
            {socialItems.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {socialItems.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-9 px-3 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 text-xs font-medium text-[#121212] dark:text-white hover:border-[#C79A00] dark:hover:border-[#FFD600] flex items-center gap-1.5"
                  >
                    <span>{s.label}</span>
                    <ExternalLink className="w-3 h-3 text-[#575757] dark:text-[#A1A1A1]" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Musical Identity & Career Highlights */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">Perfil Musical & Trajectória</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-[#575757] dark:text-[#A1A1A1]">Estilo Musical</p>
              <p className="text-[#121212] dark:text-white font-medium mt-1">
                {artist.styleDescription || artist.genres.join(', ')}
              </p>
            </div>
            <div>
              <p className="text-[#575757] dark:text-[#A1A1A1]">Idiomas</p>
              <p className="text-[#121212] dark:text-white font-medium mt-1">
                {artist.languages?.join(', ') || 'Português'}
              </p>
            </div>
            {artist.influences && (
              <div>
                <p className="text-[#575757] dark:text-[#A1A1A1]">Influências Musicais</p>
                <p className="text-[#121212] dark:text-white font-medium mt-1">{artist.influences}</p>
              </div>
            )}
            {artist.careerStartYear && (
              <div>
                <p className="text-[#575757] dark:text-[#A1A1A1]">Início de Carreira</p>
                <p className="text-[#121212] dark:text-white font-mono-tabular font-medium mt-1">
                  {artist.careerStartYear}
                </p>
              </div>
            )}
          </div>

          {artist.achievements && (
            <div className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/5 flex items-start gap-3">
              <Award className="w-5 h-5 text-[#8A6500] dark:text-[#FFD600] shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold text-[#121212] dark:text-white">Principais Conquistas</p>
                <p className="text-[#575757] dark:text-[#A1A1A1] mt-0.5 leading-relaxed">{artist.achievements}</p>
              </div>
            </div>
          )}

          {artist.featuredDiscography && (
            <div className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/5 text-xs">
              <p className="font-bold text-[#121212] dark:text-white">Discografia & Trabalhos em Destaque</p>
              <p className="text-[#575757] dark:text-[#A1A1A1] mt-1 leading-relaxed">{artist.featuredDiscography}</p>
            </div>
          )}
        </div>

        {/* Public Booking, Show & Collab Panel (Privacy-Filtered) */}
        <div className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#8A6500] dark:text-[#FFD600]" />
            <span>Booking & Colaborações</span>
          </h2>

          {isBookingActive ? (
            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] space-y-1">
                <p className="text-[#575757] dark:text-[#A1A1A1]">Territórios de Actuação</p>
                <p className="text-[#121212] dark:text-white font-semibold">
                  {artist.booking?.countries?.join(', ') || artist.country || 'Angola'}
                  {artist.booking?.cities?.length
                    ? ` (${artist.booking.cities.join(', ')})`
                    : ''}
                </p>
              </div>

              {artist.booking?.eventTypes && artist.booking.eventTypes.length > 0 && (
                <div className="p-3 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] space-y-1">
                  <p className="text-[#575757] dark:text-[#A1A1A1]">Tipos de Evento</p>
                  <p className="text-[#121212] dark:text-white font-medium">{artist.booking.eventTypes.join(' · ')}</p>
                </div>
              )}

              {artist.showAvailability?.availableForShows && (
                <div className="p-3 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] space-y-1">
                  <p className="text-[#575757] dark:text-[#A1A1A1] flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#8A6500] dark:text-[#FFD600]" />
                    <span>Formato de Show</span>
                  </p>
                  <p className="text-[#121212] dark:text-white font-medium">
                    {artist.showAvailability.showTypes?.join(', ') || 'Shows ao vivo'}
                    {artist.showAvailability.averageDuration
                      ? ` · Duração: ${artist.showAvailability.averageDuration}`
                      : ''}
                  </p>
                  {artist.showAvailability.teamDescription && (
                    <p className="text-[#575757] dark:text-[#A1A1A1] text-[11px]">
                      Equipa: {artist.showAvailability.teamDescription}
                    </p>
                  )}
                </div>
              )}

              <div className="p-3 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] space-y-1">
                <p className="text-[#575757] dark:text-[#A1A1A1]">Condições & Cachê</p>
                <p className="text-[#121212] dark:text-white font-semibold">
                  {(() => {
                    const mode =
                      artist.booking?.pricingMode ||
                      (artist.booking?.negotiableOrConsult ? 'negotiable' : 'fixed');
                    if (!privacy.showPricesPublicly || mode === 'hidden') {
                      return 'Valores não apresentados publicamente';
                    }
                    if (mode === 'consult') {
                      return 'Valor sob consulta';
                    }
                    if (mode === 'fixed' && artist.booking?.minimumFee) {
                      return `Preço fixo: ${artist.booking.minimumFee.toLocaleString('pt-PT')} ${artist.booking.currency}`;
                    }
                    if (artist.booking?.minimumFee) {
                      return `Preço negociável · Base ${artist.booking.minimumFee.toLocaleString('pt-PT')} ${artist.booking.currency}`;
                    }
                    return 'Preço negociável / sob consulta';
                  })()}
                </p>
              </div>

              {/* Contact Privacy Enforcement */}
              <div className="p-3 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/5 space-y-1">
                {privacy.showPublicWhatsapp && artist.booking?.professionalWhatsapp && (
                  <p className="text-[#121212] dark:text-white">
                    WhatsApp Booking: <strong>{artist.booking.professionalWhatsapp}</strong>
                  </p>
                )}
                {privacy.showPublicEmail && artist.booking?.bookingEmail && (
                  <p className="text-[#121212] dark:text-white">
                    E-mail Booking: <strong>{artist.booking.bookingEmail}</strong>
                  </p>
                )}
                {!privacy.showPublicWhatsapp && !privacy.showPublicEmail && (
                  <p className="text-[#575757] dark:text-[#A1A1A1] flex items-center gap-1.5 text-[11px]">
                    <Lock className="w-3.5 h-3.5 text-[#8A6500] dark:text-[#FFD600] shrink-0" />
                    <span>
                      Contactos diretos protegidos. Utilize o botão "Solicitar Booking" acima para enviar uma proposta oficial.
                    </span>
                  </p>
                )}
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
              Booking temporariamente indisponível para este artista.
            </p>
          )}

          {isOpenToFeats && artist.collaborations && (
            <div className="pt-2 border-t border-black/10 dark:border-white/10 text-xs space-y-1">
              <p className="font-bold text-[#8A6500] dark:text-[#FFD600]">Colaborações / Feats ({artist.collaborations.availableForCollabs})</p>
              <p className="text-[#121212] dark:text-white">
                {artist.collaborations.collabTypes?.join(' · ') || 'Feat vocal'}
              </p>
              {artist.collaborations.conditions && (
                <p className="text-[#575757] dark:text-[#A1A1A1]">Condições: {artist.collaborations.conditions}</p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Artist Nil-Son Catalog Tracks */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[#121212] dark:text-white">Músicas de {artist.name}</h2>
        <div className="bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none rounded-2xl p-2 sm:p-4 space-y-1">
          {artistTracks.length === 0 ? (
            <p className="p-6 text-center text-xs text-[#575757] dark:text-[#A1A1A1]">
              Nenhuma música publicada para este artista ainda.
            </p>
          ) : (
            artistTracks.map((track, idx) => (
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
        </div>
      </section>

      {/* Galeria de Fotografias */}
      {artist.galleryImages && artist.galleryImages.length > 0 && (
        <section className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">Galeria de Fotografias</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {artist.galleryImages.map((imgUrl, idx) => (
              <div
                key={`gal-${idx}`}
                className="aspect-square rounded-2xl overflow-hidden bg-[#EFEFEA] dark:bg-[#101010] border border-black/10 dark:border-white/10"
              >
                <img
                  src={imgUrl}
                  alt={`${artist.name} — foto ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Portfolio Videoclipes & External Links */}
      {((artist.videoclips && artist.videoclips.length > 0) ||
        (artist.releasedMusicLinks && artist.releasedMusicLinks.length > 0)) && (
        <section className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white flex items-center gap-2">
            <Film className="w-5 h-5 text-[#8A6500] dark:text-[#FFD600]" />
            <span>Videoclipes & Portfólio Externo</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {(artist.videoclips || []).map((url, idx) => (
              <a
                key={`vid-${idx}`}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 hover:border-[#C79A00] dark:hover:border-[#FFD600] flex items-center justify-between gap-2 text-[#121212] dark:text-white"
              >
                <span className="truncate">Videoclipe #{idx + 1} · {url}</span>
                <ExternalLink className="w-4 h-4 text-[#8A6500] dark:text-[#FFD600] shrink-0" />
              </a>
            ))}
            {(artist.releasedMusicLinks || []).map((url, idx) => (
              <a
                key={`rel-${idx}`}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 hover:border-[#C79A00] dark:hover:border-[#FFD600] flex items-center justify-between gap-2 text-[#121212] dark:text-white"
              >
                <span className="truncate">Lançamento #{idx + 1} · {url}</span>
                <ExternalLink className="w-4 h-4 text-[#8A6500] dark:text-[#FFD600] shrink-0" />
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Conversion & Report Modals */}
      <SolicitarBookingModal
        isOpen={isBookingOpen}
        artist={artist}
        userSession={userSession}
        userToken={userToken}
        onClose={() => setIsBookingOpen(false)}
        onSuccess={onBookingSubmitted}
        onShowToast={onShowToast}
      />

      <ProporFeatModal
        isOpen={isFeatOpen}
        artist={artist}
        userSession={userSession}
        userToken={userToken}
        onClose={() => setIsFeatOpen(false)}
        onSuccess={onFeatSubmitted}
        onShowToast={onShowToast}
      />

      <DenunciarPerfilModal
        isOpen={isReportOpen}
        artist={artist}
        userSession={userSession}
        onClose={() => setIsReportOpen(false)}
        onReportCreated={onReportSubmitted}
        onShowToast={onShowToast}
      />
    </div>
  );
};
