import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  User,
  Camera,
  FileEdit,
  Disc3,
  Film,
  Share2,
  Music,
  Briefcase,
  Calendar,
  Handshake,
  SlidersHorizontal,
  BarChart3,
  Bell,
  Shield,
  Upload,
  CheckCircle2,
  XCircle,
  MessageSquare,
  ExternalLink,
  ShieldAlert,
  LogOut,
  Eye,
  Play,
  ArrowDownToLine,
  Users,
  Trash2,
  Plus,
} from 'lucide-react';
import {
  UserSession,
  Artist,
  Track,
  BookingRequest,
  FeatProposal,
  ArtistNotification,
  ViewType,
  ArtistType,
  PricingMode,
  OpportunityStatus,
} from '../../types';
import {
  ALL_MUSIC_GENRES,
  ARTIST_TYPES_LIST,
  EVENT_TYPES_LIST,
  SHOW_TYPES_LIST,
  COLLAB_TYPES_LIST,
  LANGUAGES_LIST,
} from '../../data/mockData';
import {
  saveArtistProfileServer,
  fetchMyRequestsServer,
  respondOpportunityServer,
  uploadUserImage,
} from '../../services/api';
import { syncArtistProfileToFirebase } from '../../services/firebase';
import { CoverArt } from '../CoverArt';
import { TrackRow } from '../TrackRow';
import defaultCover from '../../assets/images/cover_nilo_vibe_1796017081553.jpg';

type ArtistSectionId =
  | 'visao-geral'
  | 'editar-perfil'
  | 'gerir-fotografias'
  | 'biografia'
  | 'generos-musicais'
  | 'portfolio'
  | 'redes-sociais'
  | 'minhas-musicas'
  | 'booking'
  | 'pedidos-shows'
  | 'propostas-feats'
  | 'disponibilidade'
  | 'estatisticas'
  | 'notificacoes'
  | 'privacidade';

interface ArtistDashboardViewProps {
  userSession: UserSession | null;
  userToken: string | null;
  artistProfile: Artist | null;
  tracks: Track[];
  bookingRequests: BookingRequest[];
  featProposals: FeatProposal[];
  notifications: ArtistNotification[];
  currentTrack: Track | null;
  isPlaying: boolean;
  likedTrackIds: Set<string>;
  onPlayToggle: (track: Track) => void;
  onOpenTrack: (track: Track) => void;
  onOpenDownloadModal: (track: Track) => void;
  onToggleLike: (trackId: string) => void;
  onUpdateArtistProfile: (updated: Artist) => void;
  onUpdateBookingRequest: (updated: BookingRequest) => void;
  onUpdateFeatProposal: (updated: FeatProposal) => void;
  onMarkNotificationRead: (notifId: string) => void;
  onSyncServerOpportunities: (data: {
    bookings: BookingRequest[];
    feats: FeatProposal[];
    notifications: ArtistNotification[];
  }) => void;
  onNavigate: (view: ViewType, slugOrId?: string) => void;
  onLogout: () => void;
  onShowToast: (msg: string) => void;
}

const OPPORTUNITY_STATUS_META: Record<
  OpportunityStatus,
  { label: string; badgeClass: string }
> = {
  pending: { label: 'Pendente', badgeClass: 'bg-[#EFEFEA] dark:bg-[#202020] text-[#8A6500] dark:text-[#FFD600]' },
  negotiating: { label: 'Em negociação', badgeClass: 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300' },
  replied: { label: 'Respondida', badgeClass: 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300' },
  accepted: { label: 'Aceite', badgeClass: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300' },
  rejected: { label: 'Recusada', badgeClass: 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300' },
  completed: { label: 'Concluída', badgeClass: 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300' },
  cancelled: { label: 'Cancelada', badgeClass: 'bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-400' },
};

export const ArtistDashboardView: React.FC<ArtistDashboardViewProps> = ({
  userSession,
  userToken,
  artistProfile,
  tracks,
  bookingRequests,
  featProposals,
  notifications,
  currentTrack,
  isPlaying,
  likedTrackIds,
  onPlayToggle,
  onOpenTrack,
  onOpenDownloadModal,
  onToggleLike,
  onUpdateArtistProfile,
  onUpdateBookingRequest,
  onUpdateFeatProposal,
  onMarkNotificationRead,
  onSyncServerOpportunities,
  onNavigate,
  onLogout,
  onShowToast,
}) => {
  const [section, setSection] = useState<ArtistSectionId>('visao-geral');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [feeDrafts, setFeeDrafts] = useState<Record<string, string>>({});
  const [termsDrafts, setTermsDrafts] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Strict RBAC guard
  if (!userSession || userSession.role !== 'artist') {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-700/50 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#121212] dark:text-white">Acesso Restrito a Artistas</h1>
        <p className="text-sm text-[#575757] dark:text-[#A1A1A1]">
          O Painel de Artista está disponível apenas para contas registadas como Artista.
        </p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() =>
              onNavigate(userSession?.role === 'listener' ? 'listener-dashboard' : 'auth-onboarding')
            }
            className="h-11 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs"
          >
            {userSession?.role === 'listener' ? 'Ir para Painel de Ouvinte' : 'Criar Conta de Artista'}
          </button>
        </div>
      </div>
    );
  }

  const effectiveArtist: Artist = artistProfile || {
    id: userSession.artistId || `artist_${userSession.id}`,
    userId: userSession.id,
    slug: userSession.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    name: userSession.name,
    avatarUrl: userSession.avatarUrl || defaultCover,
    coverUrl: userSession.avatarUrl || defaultCover,
    galleryImages: [],
    monthlyListeners: 0,
    followersCount: 0,
    profileViews: 0,
    totalDownloads: 0,
    totalPlays: 0,
    bio: 'Perfil artístico em construção na NIL-SON MUSIC.',
    verified: false,
    moderationStatus: userSession.moderationStatus || 'pending',
    genres: [userSession.genre || 'Afro House'],
    country: userSession.country || 'Angola',
    booking: {
      availableForBooking: true,
      countries: ['Angola'],
      cities: ['Luanda'],
      eventTypes: ['Festival'],
      currency: 'AOA',
      negotiableOrConsult: true,
      pricingMode: 'negotiable',
    },
    showAvailability: {
      availableForShows: true,
      availableForPrivateEvents: true,
      availableForCorporateEvents: false,
      availableForFestivals: true,
      showTypes: ['Shows ao vivo'],
    },
    collaborations: {
      availableForCollabs: 'Sim',
      availableForProduction: false,
      collabTypes: ['Participação vocal'],
      preferredGenres: ['Afro House'],
    },
    privacySettings: {
      showPublicWhatsapp: false,
      showPublicEmail: false,
      showBookingPublicly: true,
      showPricesPublicly: false,
    },
  };

  const [formState, setFormState] = useState<Artist>(effectiveArtist);

  useEffect(() => {
    setFormState(effectiveArtist);
  }, [artistProfile?.id, artistProfile?.updatedAt, userSession.id]);

  // Fetch scoped opportunities from server when authenticated
  useEffect(() => {
    if (!userToken) return;
    fetchMyRequestsServer(userToken).then((res) => {
      if (res.ok) {
        onSyncServerOpportunities({
          bookings: res.bookings || [],
          feats: res.feats || [],
          notifications: res.notifications || [],
        });
      }
    });
  }, [userToken]);

  const myTracks = tracks.filter(
    (t) =>
      t.artistId === effectiveArtist.id ||
      t.artist.toLowerCase() === effectiveArtist.name.toLowerCase()
  );
  const myBookings = bookingRequests.filter((b) => b.targetArtistId === effectiveArtist.id);
  const myFeats = featProposals.filter((f) => f.targetArtistId === effectiveArtist.id);
  const myNotifs = notifications.filter((n) => n.targetArtistId === effectiveArtist.id);
  const unreadNotifs = myNotifs.filter((n) => !n.read).length;

  const totalPlays = myTracks.reduce((acc, t) => acc + t.playsCount, 0) + effectiveArtist.totalPlays;
  const totalDownloads =
    myTracks.reduce((acc, t) => acc + t.downloadsCount, 0) + effectiveArtist.totalDownloads;

  const persistArtistChanges = async (
    next: Artist,
    successMsg = 'Perfil artístico actualizado!'
  ) => {
    setSaving(true);
    try {
      const updated: Artist = { ...next, updatedAt: new Date().toISOString() };
      if (userToken) {
        const res = await saveArtistProfileServer(userToken, updated);
        if (!res.ok) {
          onShowToast(res.error || 'Erro ao guardar alterações no servidor.');
          return;
        }
        const saved = res.artistProfile ? { ...updated, ...res.artistProfile } : updated;
        syncArtistProfileToFirebase(saved).catch(() => {});
        onUpdateArtistProfile(saved);
        setFormState(saved);
        onShowToast(successMsg);
      } else {
        syncArtistProfileToFirebase(updated).catch(() => {});
        onUpdateArtistProfile(updated);
        setFormState(updated);
        onShowToast(successMsg);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleRespond = async (
    kind: 'booking' | 'feat',
    id: string,
    status: OpportunityStatus
  ) => {
    const reply = (replyDrafts[id] || '').trim();
    const proposedFee = (feeDrafts[id] || '').trim();
    const proposedTerms = (termsDrafts[id] || '').trim();

    if (userToken) {
      const res = await respondOpportunityServer(userToken, kind, id, status, reply, {
        proposedFee: proposedFee || undefined,
        proposedTerms: proposedTerms || undefined,
      });
      if (!res.ok) {
        onShowToast(res.error || 'Não foi possível actualizar a solicitação.');
        return;
      }
    }

    if (kind === 'booking') {
      const target = myBookings.find((b) => b.id === id);
      if (target) {
        onUpdateBookingRequest({
          ...target,
          status,
          artistReply: reply || target.artistReply,
          proposedFee: proposedFee || target.proposedFee,
          proposedTerms: proposedTerms || target.proposedTerms,
          respondedAt: new Date().toISOString(),
        });
      }
    } else {
      const target = myFeats.find((f) => f.id === id);
      if (target) {
        onUpdateFeatProposal({
          ...target,
          status,
          artistReply: reply || target.artistReply,
          proposedFee: proposedFee || target.proposedFee,
          proposedTerms: proposedTerms || target.proposedTerms,
          respondedAt: new Date().toISOString(),
        });
      }
    }

    const toastMap: Record<OpportunityStatus, string> = {
      pending: 'Marcado como pendente.',
      negotiating: 'Contraproposta / pedido de informação enviado!',
      replied: 'Resposta enviada!',
      accepted: 'Solicitação aceite!',
      rejected: 'Solicitação recusada.',
      completed: 'Marcado como concluído!',
      cancelled: 'Solicitação cancelada.',
    };
    onShowToast(toastMap[status] || 'Actualizado!');
  };

  const menuItems: {
    id: ArtistSectionId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'visao-geral', label: 'Visão geral', icon: LayoutDashboard },
    { id: 'editar-perfil', label: 'Editar perfil', icon: User },
    { id: 'gerir-fotografias', label: 'Gerir fotografias', icon: Camera },
    { id: 'biografia', label: 'Biografia', icon: FileEdit },
    { id: 'generos-musicais', label: 'Géneros musicais', icon: Disc3 },
    { id: 'portfolio', label: 'Portfólio', icon: Film },
    { id: 'redes-sociais', label: 'Redes sociais', icon: Share2 },
    { id: 'minhas-musicas', label: `Minhas músicas (${myTracks.length})`, icon: Music },
    { id: 'booking', label: 'Booking', icon: Briefcase },
    { id: 'pedidos-shows', label: `Pedidos de espectáculos (${myBookings.length})`, icon: Calendar },
    { id: 'propostas-feats', label: `Propostas de feats (${myFeats.length})`, icon: Handshake },
    { id: 'disponibilidade', label: 'Disponibilidade', icon: SlidersHorizontal },
    { id: 'estatisticas', label: 'Estatísticas', icon: BarChart3 },
    {
      id: 'notificacoes',
      label: `Notificações${unreadNotifs > 0 ? ` (${unreadNotifs})` : ''}`,
      icon: Bell,
    },
    { id: 'privacidade', label: 'Definições de privacidade', icon: Shield },
  ];

  const modStatusLabel =
    effectiveArtist.moderationStatus === 'approved'
      ? 'Aprovado no Directório'
      : effectiveArtist.moderationStatus === 'rejected'
      ? 'Requer revisão editorial'
      : effectiveArtist.moderationStatus === 'suspended'
      ? 'Suspenso'
      : 'Aguardando aprovação editorial';

  const pricingMode: PricingMode =
    formState.booking?.pricingMode ||
    (formState.privacySettings?.showPricesPublicly
      ? formState.booking?.negotiableOrConsult
        ? 'negotiable'
        : 'fixed'
      : 'consult');

  return (
    <div className="space-y-6 pb-10">
      {/* Artist Panel Header */}
      <header className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 rounded-full overflow-hidden shrink-0 border border-black/15 dark:border-white/15 bg-[#EFEFEA] dark:bg-[#202020]">
            <CoverArt src={effectiveArtist.avatarUrl} alt={effectiveArtist.name} rounded="rounded-full" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">
              Painel Profissional do Artista · {modStatusLabel}
            </p>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#121212] dark:text-white truncate">
              {effectiveArtist.name}
            </h1>
            <p className="text-xs text-[#575757] dark:text-[#A1A1A1] truncate">
              {effectiveArtist.artistType || 'Artista'} · {effectiveArtist.genres.join(' · ')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('artist-detail', effectiveArtist.slug || effectiveArtist.id)}
            className="h-10 px-4 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] hover:bg-[#E4E4DE] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#121212] dark:text-white flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#8A6500] dark:text-[#FFD600]" />
            <span>Ver Perfil Público</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('submit-music')}
            className="h-10 px-4 rounded-xl bg-[#FFD600] text-[#101010] text-xs font-bold flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Enviar Música</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="h-10 px-4 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] hover:bg-[#E4E4DE] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#121212] dark:text-white flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair</span>
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 items-start">
        {/* 15-Section Artist Navigation */}
        <aside className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#FFD600] text-[#101010]'
                    : 'bg-white dark:bg-[#191919] text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-[#121212] dark:text-white border border-black/10 dark:border-white/10'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Workspace */}
        <div className="space-y-6 min-w-0">
          {/* 1. VISÃO GERAL */}
          {section === 'visao-geral' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10">
                  <p className="text-[11px] text-[#575757] dark:text-[#A1A1A1] flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5 text-[#8A6500] dark:text-[#FFD600]" />
                    <span>Visualizações</span>
                  </p>
                  <p className="font-mono-tabular text-2xl font-bold text-[#121212] dark:text-white mt-1">
                    {(effectiveArtist.profileViews || 0).toLocaleString('pt-PT')}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10">
                  <p className="text-[11px] text-[#575757] dark:text-[#A1A1A1] flex items-center gap-1">
                    <Play className="w-3.5 h-3.5 text-[#8A6500] dark:text-[#FFD600]" />
                    <span>Reproduções</span>
                  </p>
                  <p className="font-mono-tabular text-2xl font-bold text-[#121212] dark:text-white mt-1">
                    {totalPlays.toLocaleString('pt-PT')}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10">
                  <p className="text-[11px] text-[#575757] dark:text-[#A1A1A1] flex items-center gap-1">
                    <ArrowDownToLine className="w-3.5 h-3.5 text-[#8A6500] dark:text-[#FFD600]" />
                    <span>Downloads</span>
                  </p>
                  <p className="font-mono-tabular text-2xl font-bold text-[#121212] dark:text-white mt-1">
                    {totalDownloads.toLocaleString('pt-PT')}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10">
                  <p className="text-[11px] text-[#575757] dark:text-[#A1A1A1] flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#8A6500] dark:text-[#FFD600]" />
                    <span>Seguidores</span>
                  </p>
                  <p className="font-mono-tabular text-2xl font-bold text-[#121212] dark:text-white mt-1">
                    {(effectiveArtist.followersCount || 0).toLocaleString('pt-PT')}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10">
                  <p className="text-[11px] text-[#575757] dark:text-[#A1A1A1]">Pedidos Booking</p>
                  <p className="font-mono-tabular text-2xl font-bold text-[#8A6500] dark:text-[#FFD600] mt-1">
                    {myBookings.length}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10">
                  <p className="text-[11px] text-[#575757] dark:text-[#A1A1A1]">Propostas Feats</p>
                  <p className="font-mono-tabular text-2xl font-bold text-[#8A6500] dark:text-[#FFD600] mt-1">
                    {myFeats.length}
                  </p>
                </div>
              </div>

              {/* Quick Availability Status */}
              <section className="rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 space-y-3">
                <h2 className="font-display text-base font-bold text-[#121212] dark:text-white">
                  Estado Rápido de Disponibilidade
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      persistArtistChanges(
                        {
                          ...effectiveArtist,
                          booking: {
                            ...(effectiveArtist.booking || {
                              countries: ['Angola'],
                              cities: [],
                              eventTypes: [],
                              currency: 'AOA',
                              negotiableOrConsult: true,
                              availableForBooking: true,
                            }),
                            availableForBooking: !effectiveArtist.booking?.availableForBooking,
                          },
                        },
                        'Disponibilidade de Booking actualizada!'
                      )
                    }
                    className={`p-3.5 rounded-xl border text-left transition-colors ${
                      effectiveArtist.booking?.availableForBooking
                        ? 'bg-[#EFEFEA] dark:bg-[#202020] border-[#C79A00]/60 dark:border-[#FFD600]/60 text-[#121212] dark:text-white'
                        : 'bg-[#F5F5F2] dark:bg-[#101010] border-black/10 dark:border-white/10 text-[#575757] dark:text-[#A1A1A1]'
                    }`}
                  >
                    <p className="text-xs font-bold">
                      Booking: {effectiveArtist.booking?.availableForBooking ? 'Activo' : 'Inactivo'}
                    </p>
                    <p className="text-[11px] text-[#575757] dark:text-[#A1A1A1] mt-0.5">Clique para alternar</p>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      persistArtistChanges(
                        {
                          ...effectiveArtist,
                          showAvailability: {
                            ...(effectiveArtist.showAvailability || {
                              showTypes: ['Shows ao vivo'],
                              availableForShows: true,
                            }),
                            availableForShows: !effectiveArtist.showAvailability?.availableForShows,
                          },
                        },
                        'Disponibilidade para Espectáculos actualizada!'
                      )
                    }
                    className={`p-3.5 rounded-xl border text-left transition-colors ${
                      effectiveArtist.showAvailability?.availableForShows
                        ? 'bg-[#EFEFEA] dark:bg-[#202020] border-[#C79A00]/60 dark:border-[#FFD600]/60 text-[#121212] dark:text-white'
                        : 'bg-[#F5F5F2] dark:bg-[#101010] border-black/10 dark:border-white/10 text-[#575757] dark:text-[#A1A1A1]'
                    }`}
                  >
                    <p className="text-xs font-bold">
                      Espectáculos:{' '}
                      {effectiveArtist.showAvailability?.availableForShows
                        ? 'Disponível'
                        : 'Indisponível'}
                    </p>
                    <p className="text-[11px] text-[#575757] dark:text-[#A1A1A1] mt-0.5">Clique para alternar</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const curr = effectiveArtist.collaborations?.availableForCollabs || 'Sim';
                      const nextVal = curr === 'Sim' ? 'Depende' : curr === 'Depende' ? 'Não' : 'Sim';
                      persistArtistChanges(
                        {
                          ...effectiveArtist,
                          collaborations: {
                            ...(effectiveArtist.collaborations || {
                              collabTypes: [],
                              preferredGenres: [],
                              availableForCollabs: 'Sim',
                            }),
                            availableForCollabs: nextVal,
                          },
                        },
                        `Estado de Feats definido como: ${nextVal}`
                      );
                    }}
                    className="p-3.5 rounded-xl border bg-[#EFEFEA] dark:bg-[#202020] border-black/10 dark:border-white/10 text-left text-[#121212] dark:text-white"
                  >
                    <p className="text-xs font-bold">
                      Feats / Colaborações: {effectiveArtist.collaborations?.availableForCollabs || 'Sim'}
                    </p>
                    <p className="text-[11px] text-[#575757] dark:text-[#A1A1A1] mt-0.5">Clique para alternar</p>
                  </button>
                </div>
              </section>

              {/* Recent Notifications Preview */}
              <section className="rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#8A6500] dark:text-[#FFD600]" />
                    <h2 className="font-display text-base font-bold text-[#121212] dark:text-white">
                      Notificações Recentes ({unreadNotifs} por ler)
                    </h2>
                  </div>
                  {myNotifs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSection('notificacoes')}
                      className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600] hover:underline"
                    >
                      Ver todas
                    </button>
                  )}
                </div>
                {myNotifs.length === 0 ? (
                  <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Sem notificações recentes.</p>
                ) : (
                  <div className="space-y-2">
                    {myNotifs.slice(0, 4).map((n) => (
                      <div
                        key={n.id}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                          n.read
                            ? 'bg-[#F5F5F2] dark:bg-[#101010] border-black/5 dark:border-white/5 text-[#575757] dark:text-[#A1A1A1]'
                            : 'bg-[#EFEFEA] dark:bg-[#202020] border-[#C79A00]/40 dark:border-[#FFD600]/40 text-[#121212] dark:text-white'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">{n.title}</p>
                          <p className="text-[11px] text-[#575757] dark:text-[#A1A1A1]">{n.body}</p>
                        </div>
                        {!n.read && (
                          <button
                            type="button"
                            onClick={() => onMarkNotificationRead(n.id)}
                            className="h-8 px-3 rounded-lg bg-[#FFD600] text-[#101010] text-[11px] font-bold shrink-0"
                          >
                            Marcar lida
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* 2. EDITAR PERFIL */}
          {section === 'editar-perfil' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                persistArtistChanges(
                  {
                    ...formState,
                    location: [formState.city, formState.province, formState.country]
                      .filter(Boolean)
                      .join(', '),
                  },
                  'Dados do perfil guardados!'
                );
              }}
              className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                  Editar Perfil & Identidade Artística
                </h2>
                <span className="text-xs text-[#8A6500] dark:text-[#FFD600] font-semibold">{modStatusLabel}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                    Nome Artístico *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                    Nome Civil (opcional)
                  </label>
                  <input
                    type="text"
                    value={formState.civilName || ''}
                    onChange={(e) => setFormState({ ...formState, civilName: e.target.value })}
                    className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                    Tipo de Artista
                  </label>
                  <select
                    value={formState.artistType || 'Cantor'}
                    onChange={(e) =>
                      setFormState({ ...formState, artistType: e.target.value as ArtistType })
                    }
                    className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                  >
                    {ARTIST_TYPES_LIST.map((t) => (
                      <option key={t} value={t} className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                    Ano de Início da Carreira
                  </label>
                  <input
                    type="number"
                    min={1950}
                    max={2030}
                    value={formState.careerStartYear || ''}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        careerStartYear: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    placeholder="Ex: 2019"
                    className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">País</label>
                  <input
                    type="text"
                    value={formState.country || ''}
                    onChange={(e) => setFormState({ ...formState, country: e.target.value })}
                    placeholder="Angola"
                    className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                    Província & Cidade
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={formState.province || ''}
                      onChange={(e) => setFormState({ ...formState, province: e.target.value })}
                      placeholder="Província"
                      className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                    />
                    <input
                      type="text"
                      value={formState.city || ''}
                      onChange={(e) => setFormState({ ...formState, city: e.target.value })}
                      placeholder="Cidade"
                      className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-2">Idiomas</label>
                <div className="flex flex-wrap gap-2">
                  {LANGUAGES_LIST.map((lang) => {
                    const active = (formState.languages || []).includes(lang);
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => {
                          const curr = formState.languages || [];
                          setFormState({
                            ...formState,
                            languages: active ? curr.filter((x) => x !== lang) : [...curr, lang],
                          });
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                          active
                            ? 'bg-[#FFD600] text-[#101010] border-[#FFD600]'
                            : 'bg-[#F5F5F2] dark:bg-[#101010] text-[#575757] dark:text-[#A1A1A1] border-black/10 dark:border-white/10'
                        }`}
                      >
                        {lang}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="h-11 px-6 rounded-xl bg-[#FFD600] text-[#101010] font-bold text-xs disabled:opacity-50"
              >
                {saving ? 'A guardar...' : 'Guardar Dados do Perfil'}
              </button>
            </form>
          )}

          {/* 3. GERIR FOTOGRAFIAS */}
          {section === 'gerir-fotografias' && (
            <div className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-6 space-y-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                    Gerir Fotografias & Galeria Promocional
                  </h2>
                  <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
                    Actualize a fotografia de perfil, imagem de capa e galeria pública do seu perfil.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    persistArtistChanges(formState, 'Fotografias actualizadas com sucesso!')
                  }
                  className="h-10 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-bold text-xs shrink-0"
                >
                  {saving ? 'A guardar...' : 'Guardar Fotografias'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 space-y-3">
                  <p className="text-xs font-bold text-[#121212] dark:text-white">Fotografia de Perfil</p>
                  <div className="w-24 h-24 rounded-full overflow-hidden border border-black/15 dark:border-white/15">
                    <CoverArt
                      src={formState.avatarUrl || defaultCover}
                      alt={formState.name}
                      rounded="rounded-full"
                    />
                  </div>
                  <label className="h-10 px-4 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] hover:bg-[#E4E4DE] dark:hover:bg-[#2a2a2a] border border-dashed border-black/20 dark:border-white/20 flex items-center justify-between text-xs text-[#121212] dark:text-white cursor-pointer">
                    <span>Carregar Nova Foto de Perfil</span>
                    <Upload className="w-4 h-4 text-[#8A6500] dark:text-[#FFD600]" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const url = await uploadUserImage(f);
                        if (!url) {
                          onShowToast('Não foi possível carregar a imagem para o servidor.');
                          return;
                        }
                        const updated = { ...formState, avatarUrl: url };
                        setFormState(updated);
                        await persistArtistChanges(updated, 'Foto de perfil actualizada!');
                      }}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 space-y-3">
                  <p className="text-xs font-bold text-[#121212] dark:text-white">Fotografia de Capa (Banner)</p>
                  <div className="h-24 w-full rounded-xl overflow-hidden border border-black/15 dark:border-white/15">
                    <CoverArt
                      src={formState.coverUrl || defaultCover}
                      alt={formState.name}
                      aspect="video"
                    />
                  </div>
                  <label className="h-10 px-4 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] hover:bg-[#E4E4DE] dark:hover:bg-[#2a2a2a] border border-dashed border-black/20 dark:border-white/20 flex items-center justify-between text-xs text-[#121212] dark:text-white cursor-pointer">
                    <span>Carregar Nova Capa</span>
                    <Upload className="w-4 h-4 text-[#8A6500] dark:text-[#FFD600]" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const url = await uploadUserImage(f);
                        if (!url) {
                          onShowToast('Não foi possível carregar a capa para o servidor.');
                          return;
                        }
                        const updated = { ...formState, coverUrl: url };
                        setFormState(updated);
                        await persistArtistChanges(updated, 'Foto de capa actualizada!');
                      }}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              {/* Galeria Promocional */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[#121212] dark:text-white">
                    Galeria de Fotografias ({(formState.galleryImages || []).length})
                  </p>
                  <label className="h-9 px-3.5 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] hover:bg-[#E4E4DE] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#121212] dark:text-white inline-flex items-center gap-1.5 cursor-pointer">
                    <Plus className="w-3.5 h-3.5 text-[#8A6500] dark:text-[#FFD600]" />
                    <span>Adicionar Fotografia</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const url = await uploadUserImage(f);
                        if (!url) {
                          onShowToast('Não foi possível carregar esta fotografia.');
                          return;
                        }
                        const updated: Artist = {
                          ...formState,
                          galleryImages: [...(formState.galleryImages || []), url],
                        };
                        setFormState(updated);
                        await persistArtistChanges(updated, 'Fotografia adicionada à galeria!');
                      }}
                      className="sr-only"
                    />
                  </label>
                </div>

                {(formState.galleryImages || []).length === 0 ? (
                  <p className="text-xs text-[#575757] dark:text-[#A1A1A1] p-4 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/5 dark:border-white/5">
                    Ainda não adicionou fotografias extras à galeria do seu perfil público.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {(formState.galleryImages || []).map((imgUrl, idx) => (
                      <div
                        key={`${imgUrl}-${idx}`}
                        className="relative rounded-xl overflow-hidden border border-black/10 dark:border-white/10 bg-[#F5F5F2] dark:bg-[#101010] aspect-square"
                      >
                        <img src={imgUrl} alt={`Galeria ${idx + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = {
                              ...formState,
                              galleryImages: (formState.galleryImages || []).filter((_, i) => i !== idx),
                            };
                            setFormState(updated);
                          }}
                          aria-label="Remover fotografia"
                          className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-black/80 text-red-400 flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4. BIOGRAFIA */}
          {section === 'biografia' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                persistArtistChanges(formState, 'Biografia artística actualizada!');
              }}
              className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">Biografia & Trajectória</h2>
              <div>
                <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                  Biografia Profissional *
                </label>
                <textarea
                  rows={5}
                  required
                  value={formState.bio}
                  onChange={(e) => setFormState({ ...formState, bio: e.target.value })}
                  className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl p-3 text-xs text-[#121212] dark:text-white outline-none resize-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                    Estilo e Sonoridade
                  </label>
                  <input
                    type="text"
                    value={formState.styleDescription || ''}
                    onChange={(e) =>
                      setFormState({ ...formState, styleDescription: e.target.value })
                    }
                    placeholder="Ex: Fusão de Afro House com percussão tradicional"
                    className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                    Principais Influências
                  </label>
                  <input
                    type="text"
                    value={formState.influences || ''}
                    onChange={(e) => setFormState({ ...formState, influences: e.target.value })}
                    placeholder="Ex: Bonga, Dj Malvado, Anselmo Ralph"
                    className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                  Conquistas, Prémios ou Marcos Relevantes
                </label>
                <textarea
                  rows={3}
                  value={formState.achievements || ''}
                  onChange={(e) => setFormState({ ...formState, achievements: e.target.value })}
                  placeholder="Actuações em festivais, nomeações, colaborações marcantes..."
                  className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl p-3 text-xs text-[#121212] dark:text-white outline-none resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="h-11 px-6 rounded-xl bg-[#FFD600] text-[#101010] font-bold text-xs"
              >
                {saving ? 'A guardar...' : 'Guardar Biografia'}
              </button>
            </form>
          )}

          {/* 5. GÉNEROS MUSICAIS */}
          {section === 'generos-musicais' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                persistArtistChanges(formState, 'Géneros musicais actualizados!');
              }}
              className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-6 space-y-5"
            >
              <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">Géneros Musicais</h2>

              <div>
                <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                  Género Musical Principal *
                </label>
                <select
                  value={formState.genres[0] || ALL_MUSIC_GENRES[0]}
                  onChange={(e) => {
                    const primary = e.target.value;
                    const sec = (formState.secondaryGenres || []).filter((g) => g !== primary);
                    setFormState({
                      ...formState,
                      genres: [primary, ...sec],
                      secondaryGenres: sec,
                    });
                  }}
                  className="w-full sm:w-80 h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                >
                  {ALL_MUSIC_GENRES.map((g) => (
                    <option key={g} value={g} className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-2">
                  Géneros Secundários / Adicionais
                </label>
                <div className="flex flex-wrap gap-2">
                  {ALL_MUSIC_GENRES.filter((g) => g !== formState.genres[0]).map((g) => {
                    const currSec = formState.secondaryGenres || formState.genres.slice(1);
                    const active = currSec.includes(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => {
                          const nextSec = active ? currSec.filter((x) => x !== g) : [...currSec, g];
                          setFormState({
                            ...formState,
                            secondaryGenres: nextSec,
                            genres: [formState.genres[0] || ALL_MUSIC_GENRES[0], ...nextSec],
                          });
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                          active
                            ? 'bg-[#FFD600] text-[#101010] border-[#FFD600]'
                            : 'bg-[#F5F5F2] dark:bg-[#101010] text-[#575757] dark:text-[#A1A1A1] border-black/10 dark:border-white/10'
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="h-11 px-6 rounded-xl bg-[#FFD600] text-[#101010] font-bold text-xs"
              >
                {saving ? 'A guardar...' : 'Guardar Géneros Musicais'}
              </button>
            </form>
          )}

          {/* 6. PORTFÓLIO */}
          {section === 'portfolio' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                persistArtistChanges(formState, 'Portfólio artístico actualizado!');
              }}
              className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                Portfólio, Discografia & Videoclipes
              </h2>
              <div>
                <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                  Discografia ou Trabalhos de Destaque
                </label>
                <textarea
                  rows={3}
                  value={formState.featuredDiscography || ''}
                  onChange={(e) =>
                    setFormState({ ...formState, featuredDiscography: e.target.value })
                  }
                  className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl p-3 text-xs text-[#121212] dark:text-white outline-none resize-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                  Links de Videoclipes (um por linha)
                </label>
                <textarea
                  rows={3}
                  value={(formState.videoclips || []).join('\n')}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      videoclips: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  placeholder="https://youtube.com/watch?v=..."
                  className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl p-3 text-xs text-[#121212] dark:text-white outline-none resize-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                  Links de Músicas Lançadas (um por linha)
                </label>
                <textarea
                  rows={3}
                  value={(formState.releasedMusicLinks || []).join('\n')}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      releasedMusicLinks: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl p-3 text-xs text-[#121212] dark:text-white outline-none resize-none"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="h-10 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-bold text-xs"
              >
                {saving ? 'A guardar...' : 'Guardar Portfólio'}
              </button>
            </form>
          )}

          {/* 7. REDES SOCIAIS */}
          {section === 'redes-sociais' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                persistArtistChanges(formState, 'Redes sociais actualizadas!');
              }}
              className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                Redes Sociais & Plataformas Digitais
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { key: 'instagram', label: 'Instagram' },
                  { key: 'facebook', label: 'Facebook' },
                  { key: 'tiktok', label: 'TikTok' },
                  { key: 'youtube', label: 'YouTube' },
                  { key: 'spotify', label: 'Spotify' },
                  { key: 'audiomack', label: 'Audiomack' },
                  { key: 'soundcloud', label: 'SoundCloud' },
                  { key: 'website', label: 'Website Oficial' },
                ].map((net) => (
                  <div key={net.key}>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">{net.label}</label>
                    <input
                      type="url"
                      value={(formState.socialLinks as any)?.[net.key] || ''}
                      onChange={(e) =>
                        setFormState({
                          ...formState,
                          socialLinks: {
                            ...(formState.socialLinks || {}),
                            [net.key]: e.target.value,
                          },
                        })
                      }
                      placeholder="https://..."
                      className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                    />
                  </div>
                ))}
              </div>
              <button
                type="submit"
                disabled={saving}
                className="h-10 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-bold text-xs"
              >
                {saving ? 'A guardar...' : 'Guardar Redes Sociais'}
              </button>
            </form>
          )}

          {/* 8. MINHAS MÚSICAS */}
          {section === 'minhas-musicas' && (
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                  Minhas Músicas na Plataforma
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('submit-music')}
                  className="h-10 px-4 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs flex items-center gap-1.5"
                >
                  <Upload className="w-4 h-4" />
                  <span>Enviar Nova Música</span>
                </button>
              </div>

              <div className="bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-2xl p-2 sm:p-4 space-y-1">
                {myTracks.length === 0 ? (
                  <p className="p-6 text-center text-xs text-[#575757] dark:text-[#A1A1A1]">
                    Ainda não tem músicas associadas ao seu perfil. Utilize "Enviar Nova Música" para submeter o seu próximo lançamento.
                  </p>
                ) : (
                  myTracks.map((track, idx) => (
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
          )}

          {/* 9. BOOKING CONFIG */}
          {section === 'booking' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                persistArtistChanges(formState, 'Dados de Booking actualizados!');
              }}
              className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-6 space-y-5"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                  Configuração de Booking & Cachê
                </h2>
                <label className="flex items-center gap-2 text-xs font-semibold text-[#121212] dark:text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(formState.booking?.availableForBooking)}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        booking: {
                          ...(formState.booking || ({} as any)),
                          availableForBooking: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 accent-[#FFD600]"
                  />
                  <span>Receber pedidos de Booking</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                    Empresário / Agente
                  </label>
                  <input
                    type="text"
                    value={formState.booking?.managerName || ''}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        booking: { ...(formState.booking || ({} as any)), managerName: e.target.value },
                      })
                    }
                    className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                    Agência / Produtora
                  </label>
                  <input
                    type="text"
                    value={formState.booking?.agencyName || ''}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        booking: { ...(formState.booking || ({} as any)), agencyName: e.target.value },
                      })
                    }
                    className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                    WhatsApp Profissional
                  </label>
                  <input
                    type="tel"
                    value={formState.booking?.professionalWhatsapp || ''}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        booking: {
                          ...(formState.booking || ({} as any)),
                          professionalWhatsapp: e.target.value,
                        },
                      })
                    }
                    className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                    E-mail de Booking
                  </label>
                  <input
                    type="email"
                    value={formState.booking?.bookingEmail || ''}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        booking: { ...(formState.booking || ({} as any)), bookingEmail: e.target.value },
                      })
                    }
                    className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                    Países de Actuação (separados por vírgula)
                  </label>
                  <input
                    type="text"
                    value={(formState.booking?.countries || []).join(', ')}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        booking: {
                          ...(formState.booking || ({} as any)),
                          countries: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                        },
                      })
                    }
                    className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                    Cidades / Províncias (separadas por vírgula)
                  </label>
                  <input
                    type="text"
                    value={(formState.booking?.cities || []).join(', ')}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        booking: {
                          ...(formState.booking || ({} as any)),
                          cities: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                        },
                      })
                    }
                    className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                  />
                </div>
              </div>

              {/* Pricing Mode & Fee */}
              <div className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 space-y-3">
                <p className="text-xs font-bold text-[#121212] dark:text-white">Modalidade de Apresentação de Preços</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {[
                    { id: 'fixed' as PricingMode, label: 'Preço fixo' },
                    { id: 'negotiable' as PricingMode, label: 'Preço negociável' },
                    { id: 'consult' as PricingMode, label: 'Valor sob consulta' },
                    { id: 'hidden' as PricingMode, label: 'Não apresentar preços' },
                  ].map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() =>
                        setFormState({
                          ...formState,
                          booking: {
                            ...(formState.booking || ({} as any)),
                            pricingMode: pm.id,
                            negotiableOrConsult: pm.id === 'negotiable' || pm.id === 'consult',
                          },
                          privacySettings: {
                            ...(formState.privacySettings || {
                              showPublicWhatsapp: false,
                              showPublicEmail: false,
                              showBookingPublicly: true,
                              showPricesPublicly: false,
                            }),
                            showPricesPublicly: pm.id === 'fixed' || pm.id === 'negotiable',
                          },
                        })
                      }
                      className={`h-10 px-3 rounded-xl text-xs font-semibold border ${
                        pricingMode === pm.id
                          ? 'bg-[#FFD600] text-[#101010] border-[#FFD600]'
                          : 'bg-white dark:bg-[#191919] text-[#575757] dark:text-[#A1A1A1] border-black/10 dark:border-white/10'
                      }`}
                    >
                      {pm.label}
                    </button>
                  ))}
                </div>

                {(pricingMode === 'fixed' || pricingMode === 'negotiable') && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                        Cachê Base / Mínimo
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={formState.booking?.minimumFee || ''}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            booking: {
                              ...(formState.booking || ({} as any)),
                              minimumFee: e.target.value ? Number(e.target.value) : undefined,
                            },
                          })
                        }
                        placeholder="Ex: 250000"
                        className="w-full h-10 bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">Moeda</label>
                      <select
                        value={formState.booking?.currency || 'AOA'}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            booking: {
                              ...(formState.booking || ({} as any)),
                              currency: e.target.value as 'AOA' | 'USD' | 'EUR',
                            },
                          })
                        }
                        className="w-full h-10 bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                      >
                        <option value="AOA">AOA (Kwanza)</option>
                        <option value="USD">USD (Dólar)</option>
                        <option value="EUR">EUR (Euro)</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-2">
                  Tipos de Evento Aceites para Booking
                </label>
                <div className="flex flex-wrap gap-2">
                  {EVENT_TYPES_LIST.map((ev) => {
                    const curr = formState.booking?.eventTypes || [];
                    const active = curr.includes(ev);
                    return (
                      <button
                        key={ev}
                        type="button"
                        onClick={() =>
                          setFormState({
                            ...formState,
                            booking: {
                              ...(formState.booking || ({} as any)),
                              eventTypes: active ? curr.filter((x) => x !== ev) : [...curr, ev],
                            },
                          })
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                          active
                            ? 'bg-[#FFD600] text-[#101010] border-[#FFD600]'
                            : 'bg-[#F5F5F2] dark:bg-[#101010] text-[#575757] dark:text-[#A1A1A1] border-black/10 dark:border-white/10'
                        }`}
                      >
                        {ev}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="h-11 px-6 rounded-xl bg-[#FFD600] text-[#101010] font-bold text-xs"
              >
                {saving ? 'A guardar...' : 'Guardar Definições de Booking'}
              </button>
            </form>
          )}

          {/* 10. PEDIDOS DE ESPECTÁCULOS */}
          {section === 'pedidos-shows' && (
            <section className="space-y-4">
              <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                Pedidos de Espectáculos & Booking Recebidos
              </h2>
              {myBookings.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 text-center text-xs text-[#575757] dark:text-[#A1A1A1]">
                  Ainda não recebeu pedidos de booking ou contratação de shows. Quando promotores solicitarem no seu perfil público, aparecerão aqui.
                </div>
              ) : (
                <div className="space-y-4">
                  {myBookings.map((req) => {
                    const meta = OPPORTUNITY_STATUS_META[req.status] || OPPORTUNITY_STATUS_META.pending;
                    return (
                      <div
                        key={req.id}
                        className="p-5 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">
                              {req.eventType} · {req.eventDate} · {req.provinceCity || req.city},{' '}
                              {req.country}
                            </p>
                            <h3 className="text-base font-bold text-[#121212] dark:text-white">
                              {req.requesterName} {req.companyName ? `(${req.companyName})` : ''}
                            </h3>
                            <p className="text-xs text-[#575757] dark:text-[#A1A1A1] mt-0.5">
                              Local: {req.venue} · Orçamento:{' '}
                              <span className="text-[#121212] dark:text-white">
                                {req.estimatedBudget || 'Sob consulta'}
                              </span>
                            </p>
                            <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
                              WhatsApp: {req.whatsapp} · E-mail: {req.email}
                            </p>
                          </div>
                          <span className={`px-3 py-1 rounded-lg text-[11px] font-bold ${meta.badgeClass}`}>
                            {meta.label}
                          </span>
                        </div>

                        <p className="text-xs text-[#121212] dark:text-white bg-[#F5F5F2] dark:bg-[#101010] p-3 rounded-xl">{req.message}</p>

                        {req.additionalNotes && (
                          <p className="text-xs text-[#575757] dark:text-[#A1A1A1] bg-[#F5F5F2] dark:bg-[#101010] px-3 py-2 rounded-xl">
                            Notas adicionais: {req.additionalNotes}
                          </p>
                        )}

                        {(req.artistReply || req.proposedFee || req.proposedTerms) && (
                          <div className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 p-3 rounded-xl space-y-1">
                            {req.artistReply && <p>Sua resposta: {req.artistReply}</p>}
                            {req.proposedFee && <p>Valor proposto: {req.proposedFee}</p>}
                            {req.proposedTerms && <p>Condições propostas: {req.proposedTerms}</p>}
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          <input
                            type="text"
                            value={feeDrafts[req.id] ?? req.proposedFee ?? ''}
                            onChange={(e) =>
                              setFeeDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                            }
                            placeholder="Propor cachê / valor (opcional)"
                            className="h-9 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                          />
                          <input
                            type="text"
                            value={termsDrafts[req.id] ?? req.proposedTerms ?? ''}
                            onChange={(e) =>
                              setTermsDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                            }
                            placeholder="Condições de espectáculo (opcional)"
                            className="h-9 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                          />
                        </div>

                        <input
                          type="text"
                          value={replyDrafts[req.id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                          }
                          placeholder="Escrever mensagem de resposta ou pedir mais informações..."
                          className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                        />

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleRespond('booking', req.id, 'accepted')}
                            className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Aceitar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRespond('booking', req.id, 'negotiating')}
                            className="h-9 px-3.5 rounded-xl bg-[#FFD600] text-[#101010] text-xs font-semibold flex items-center gap-1"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Negociar / Pedir Info</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRespond('booking', req.id, 'completed')}
                            className="h-9 px-3.5 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] hover:bg-[#E4E4DE] dark:hover:bg-[#2a2a2a] text-sky-700 dark:text-sky-300 text-xs font-semibold"
                          >
                            Concluir
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRespond('booking', req.id, 'rejected')}
                            className="h-9 px-3.5 rounded-xl bg-red-50 dark:bg-red-950/60 hover:bg-red-100 dark:hover:bg-red-900/60 text-red-800 dark:text-red-200 text-xs font-semibold flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Recusar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRespond('booking', req.id, 'cancelled')}
                            className="h-9 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-400 hover:text-[#121212] dark:hover:text-[#121212] dark:text-white text-xs font-semibold"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* 11. PROPOSTAS DE FEATS */}
          {section === 'propostas-feats' && (
            <div className="space-y-6">
              <section className="space-y-4">
                <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                  Propostas de Colaboração & Feats Recebidas
                </h2>
                {myFeats.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 text-center text-xs text-[#575757] dark:text-[#A1A1A1]">
                    Ainda não recebeu propostas de feat. Quando outros artistas enviarem propostas pelo seu perfil, aparecerão aqui.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {myFeats.map((prop) => {
                      const meta =
                        OPPORTUNITY_STATUS_META[prop.status] || OPPORTUNITY_STATUS_META.pending;
                      return (
                        <div
                          key={prop.id}
                          className="p-5 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">
                                {prop.collabType} · {prop.genre}
                                {prop.deadline ? ` · Prazo: ${prop.deadline}` : ''}
                              </p>
                              <h3 className="text-base font-bold text-[#121212] dark:text-white">
                                {prop.projectTitle} — por {prop.artistName}
                                {prop.proponentName && prop.proponentName !== prop.artistName
                                  ? ` (${prop.proponentName})`
                                  : ''}
                              </h3>
                              <p className="text-xs text-[#575757] dark:text-[#A1A1A1] mt-0.5">
                                Condições: {prop.proposedConditions} · Contacto:{' '}
                                {[prop.whatsapp, prop.email, prop.contact].filter(Boolean).join(' · ')}
                              </p>
                              {prop.demoLink && (
                                <a
                                  href={prop.demoLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs text-[#8A6500] dark:text-[#FFD600] hover:underline mt-1"
                                >
                                  <span>Ouvir Demo / Referência</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                            <span
                              className={`px-3 py-1 rounded-lg text-[11px] font-bold ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                          </div>

                          <p className="text-xs text-[#121212] dark:text-white bg-[#F5F5F2] dark:bg-[#101010] p-3 rounded-xl">{prop.message}</p>

                          {(prop.artistReply || prop.proposedFee || prop.proposedTerms) && (
                            <div className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 p-3 rounded-xl space-y-1">
                              {prop.artistReply && <p>Sua resposta: {prop.artistReply}</p>}
                              {prop.proposedFee && <p>Valor proposto: {prop.proposedFee}</p>}
                              {prop.proposedTerms && <p>Condições propostas: {prop.proposedTerms}</p>}
                            </div>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                            <input
                              type="text"
                              value={feeDrafts[prop.id] ?? prop.proposedFee ?? ''}
                              onChange={(e) =>
                                setFeeDrafts((prev) => ({ ...prev, [prop.id]: e.target.value }))
                              }
                              placeholder="Propor orçamento / taxa (opcional)"
                              className="h-9 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                            />
                            <input
                              type="text"
                              value={termsDrafts[prop.id] ?? prop.proposedTerms ?? ''}
                              onChange={(e) =>
                                setTermsDrafts((prev) => ({ ...prev, [prop.id]: e.target.value }))
                              }
                              placeholder="Propor termos / divisão (opcional)"
                              className="h-9 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                            />
                          </div>

                          <input
                            type="text"
                            value={replyDrafts[prop.id] || ''}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({ ...prev, [prop.id]: e.target.value }))
                            }
                            placeholder="Responder à proposta de colaboração..."
                            className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                          />

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => handleRespond('feat', prop.id, 'accepted')}
                              className="h-9 px-3.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                            >
                              Aceitar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRespond('feat', prop.id, 'negotiating')}
                              className="h-9 px-3.5 rounded-xl bg-[#FFD600] text-[#101010] text-xs font-semibold"
                            >
                              Negociar / Pedir Info
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRespond('feat', prop.id, 'completed')}
                              className="h-9 px-3.5 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] text-sky-700 dark:text-sky-300 text-xs font-semibold"
                            >
                              Concluir
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRespond('feat', prop.id, 'rejected')}
                              className="h-9 px-3.5 rounded-xl bg-red-50 dark:bg-red-950/60 text-red-800 dark:text-red-200 text-xs font-semibold"
                            >
                              Recusar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRespond('feat', prop.id, 'cancelled')}
                              className="h-9 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-400 hover:text-[#121212] dark:hover:text-[#121212] dark:text-white text-xs font-semibold"
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Collaborations Config */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  persistArtistChanges(formState, 'Preferências de colaborações actualizadas!');
                }}
                className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-6 space-y-4"
              >
                <h3 className="font-display text-base font-bold text-[#121212] dark:text-white">
                  Preferências de Colaborações & Feats
                </h3>
                <div className="flex flex-wrap gap-2">
                  {COLLAB_TYPES_LIST.map((ct) => {
                    const curr = formState.collaborations?.collabTypes || [];
                    const active = curr.includes(ct);
                    return (
                      <button
                        key={ct}
                        type="button"
                        onClick={() =>
                          setFormState({
                            ...formState,
                            collaborations: {
                              ...(formState.collaborations || {
                                availableForCollabs: 'Sim',
                                preferredGenres: [],
                                collabTypes: [],
                              }),
                              collabTypes: active ? curr.filter((x) => x !== ct) : [...curr, ct],
                            },
                          })
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                          active
                            ? 'bg-[#FFD600] text-[#101010] border-[#FFD600]'
                            : 'bg-[#F5F5F2] dark:bg-[#101010] text-[#575757] dark:text-[#A1A1A1] border-black/10 dark:border-white/10'
                        }`}
                      >
                        {ct}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-10 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-bold text-xs"
                >
                  {saving ? 'A guardar...' : 'Guardar Preferências de Feats'}
                </button>
              </form>
            </div>
          )}

          {/* 12. DISPONIBILIDADE */}
          {section === 'disponibilidade' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                persistArtistChanges(formState, 'Disponibilidade artística actualizada!');
              }}
              className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-6 space-y-5"
            >
              <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                Disponibilidade Profissional para Shows, Eventos & Colaborações
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {[
                  {
                    key: 'availableForShows',
                    label: 'Disponível para espectáculos',
                    checked: Boolean(formState.showAvailability?.availableForShows),
                    toggle: (v: boolean) =>
                      setFormState({
                        ...formState,
                        showAvailability: {
                          ...(formState.showAvailability || { showTypes: [], availableForShows: true }),
                          availableForShows: v,
                        },
                      }),
                  },
                  {
                    key: 'availableForPrivateEvents',
                    label: 'Disponível para eventos privados',
                    checked: Boolean(formState.showAvailability?.availableForPrivateEvents),
                    toggle: (v: boolean) =>
                      setFormState({
                        ...formState,
                        showAvailability: {
                          ...(formState.showAvailability || { showTypes: [], availableForShows: true }),
                          availableForPrivateEvents: v,
                        },
                      }),
                  },
                  {
                    key: 'availableForCorporateEvents',
                    label: 'Disponível para eventos corporativos',
                    checked: Boolean(formState.showAvailability?.availableForCorporateEvents),
                    toggle: (v: boolean) =>
                      setFormState({
                        ...formState,
                        showAvailability: {
                          ...(formState.showAvailability || { showTypes: [], availableForShows: true }),
                          availableForCorporateEvents: v,
                        },
                      }),
                  },
                  {
                    key: 'availableForFestivals',
                    label: 'Disponível para festivais',
                    checked: Boolean(formState.showAvailability?.availableForFestivals),
                    toggle: (v: boolean) =>
                      setFormState({
                        ...formState,
                        showAvailability: {
                          ...(formState.showAvailability || { showTypes: [], availableForShows: true }),
                          availableForFestivals: v,
                        },
                      }),
                  },
                  {
                    key: 'availableForProduction',
                    label: 'Disponível para produção / beats',
                    checked: Boolean(formState.collaborations?.availableForProduction),
                    toggle: (v: boolean) =>
                      setFormState({
                        ...formState,
                        collaborations: {
                          ...(formState.collaborations || {
                            availableForCollabs: 'Sim',
                            collabTypes: [],
                            preferredGenres: [],
                          }),
                          availableForProduction: v,
                        },
                      }),
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={(e) => item.toggle(e.target.checked)}
                      className="w-4 h-4 accent-[#FFD600]"
                    />
                    <span className="text-[#121212] dark:text-white font-semibold">{item.label}</span>
                  </label>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-2">
                  Estado para Feats / Participações
                </label>
                <div className="flex gap-2">
                  {(['Sim', 'Depende', 'Não'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setFormState({
                          ...formState,
                          collaborations: {
                            ...(formState.collaborations || {
                              collabTypes: [],
                              preferredGenres: [],
                              availableForCollabs: 'Sim',
                            }),
                            availableForCollabs: opt,
                          },
                        })
                      }
                      className={`h-9 px-4 rounded-xl text-xs font-semibold border ${
                        (formState.collaborations?.availableForCollabs || 'Sim') === opt
                          ? 'bg-[#FFD600] text-[#101010] border-[#FFD600]'
                          : 'bg-[#F5F5F2] dark:bg-[#101010] text-[#575757] dark:text-[#A1A1A1] border-black/10 dark:border-white/10'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-2">
                  Formatos de Apresentação
                </label>
                <div className="flex flex-wrap gap-2">
                  {SHOW_TYPES_LIST.map((st) => {
                    const curr = formState.showAvailability?.showTypes || [];
                    const active = curr.includes(st);
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() =>
                          setFormState({
                            ...formState,
                            showAvailability: {
                              ...(formState.showAvailability || ({} as any)),
                              showTypes: active ? curr.filter((x) => x !== st) : [...curr, st],
                            },
                          })
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                          active
                            ? 'bg-[#FFD600] text-[#101010] border-[#FFD600]'
                            : 'bg-[#F5F5F2] dark:bg-[#101010] text-[#575757] dark:text-[#A1A1A1] border-black/10 dark:border-white/10'
                        }`}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                    Duração Média de Actuação
                  </label>
                  <input
                    type="text"
                    value={formState.showAvailability?.averageDuration || ''}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        showAvailability: {
                          ...(formState.showAvailability || ({} as any)),
                          averageDuration: e.target.value,
                        },
                      })
                    }
                    placeholder="Ex: 60 minutos"
                    className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                    Regiões Preferenciais
                  </label>
                  <input
                    type="text"
                    value={formState.showAvailability?.preferredRegions || ''}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        showAvailability: {
                          ...(formState.showAvailability || ({} as any)),
                          preferredRegions: e.target.value,
                        },
                      })
                    }
                    placeholder="Ex: Luanda, Benguela, CPLP"
                    className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                    Equipa Técnica / Banda
                  </label>
                  <input
                    type="text"
                    value={formState.showAvailability?.teamDescription || ''}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        showAvailability: {
                          ...(formState.showAvailability || ({} as any)),
                          teamDescription: e.target.value,
                        },
                      })
                    }
                    placeholder="Ex: DJ + Técnico de som + 2 bailarinos"
                    className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                    Requisitos Técnicos (Rider)
                  </label>
                  <input
                    type="text"
                    value={formState.showAvailability?.technicalRequirements || ''}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        showAvailability: {
                          ...(formState.showAvailability || ({} as any)),
                          technicalRequirements: e.target.value,
                        },
                      })
                    }
                    placeholder="Ex: 2 microfones sem fios + Pioneer CDJ"
                    className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="h-11 px-6 rounded-xl bg-[#FFD600] text-[#101010] font-bold text-xs"
              >
                {saving ? 'A guardar...' : 'Guardar Disponibilidade'}
              </button>
            </form>
          )}

          {/* 13. ESTATÍSTICAS */}
          {section === 'estatisticas' && (
            <section className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-6 space-y-5">
              <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">Desempenho do Artista</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010]">
                  <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Visitas ao Perfil</p>
                  <p className="font-mono-tabular text-2xl font-bold text-[#121212] dark:text-white mt-1">
                    {(effectiveArtist.profileViews || 0).toLocaleString('pt-PT')}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010]">
                  <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Total de Streams</p>
                  <p className="font-mono-tabular text-2xl font-bold text-[#121212] dark:text-white mt-1">
                    {totalPlays.toLocaleString('pt-PT')}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010]">
                  <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Total de Downloads</p>
                  <p className="font-mono-tabular text-2xl font-bold text-[#8A6500] dark:text-[#FFD600] mt-1">
                    {totalDownloads.toLocaleString('pt-PT')}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010]">
                  <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Oportunidades (Booking+Feats)</p>
                  <p className="font-mono-tabular text-2xl font-bold text-[#121212] dark:text-white mt-1">
                    {myBookings.length + myFeats.length}
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#121212] dark:text-white">Desempenho por Faixa</p>
                {myTracks.length === 0 ? (
                  <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Sem faixas publicadas ainda.</p>
                ) : (
                  myTracks.map((t) => (
                    <div
                      key={t.id}
                      className="p-3 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] flex items-center justify-between text-xs"
                    >
                      <span className="text-[#121212] dark:text-white font-semibold truncate">{t.title}</span>
                      <span className="font-mono-tabular text-[#575757] dark:text-[#A1A1A1] shrink-0">
                        {t.playsCount} plays · {t.downloadsCount} downloads
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {/* 14. NOTIFICAÇÕES */}
          {section === 'notificacoes' && (
            <section className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                  Notificações ({unreadNotifs} não lidas)
                </h2>
              </div>
              {myNotifs.length === 0 ? (
                <p className="text-xs text-[#575757] dark:text-[#A1A1A1] py-6 text-center">
                  Sem notificações registadas de momento.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {myNotifs.map((n) => (
                    <div
                      key={n.id}
                      className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                        n.read
                          ? 'bg-[#F5F5F2] dark:bg-[#101010] border-black/5 dark:border-white/5 text-[#575757] dark:text-[#A1A1A1]'
                          : 'bg-[#EFEFEA] dark:bg-[#202020] border-[#C79A00]/40 dark:border-[#FFD600]/40 text-[#121212] dark:text-white'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-xs font-bold">{n.title}</p>
                        <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">{n.body}</p>
                        <p className="text-[11px] text-[#575757]/70 dark:text-[#A1A1A1]/70">
                          {n.createdAt.slice(0, 10)}
                        </p>
                      </div>
                      {!n.read && (
                        <button
                          type="button"
                          onClick={() => onMarkNotificationRead(n.id)}
                          className="h-8 px-3 rounded-lg bg-[#FFD600] text-[#101010] text-xs font-bold shrink-0"
                        >
                          Marcar lida
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* 15. DEFINIÇÕES DE PRIVACIDADE */}
          {section === 'privacidade' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                persistArtistChanges(formState, 'Definições de privacidade guardadas!');
              }}
              className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-6 space-y-5"
            >
              <div>
                <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                  Definições de Privacidade & Visibilidade Pública
                </h2>
                <p className="text-xs text-[#575757] dark:text-[#A1A1A1] mt-1">
                  Controlo rigoroso do que é apresentado no seu perfil público e no Directório de Artistas. Os contactos ocultados são removidos das respostas públicas da plataforma.
                </p>
              </div>
              <div className="space-y-3 text-xs">
                <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(formState.privacySettings?.showBookingPublicly ?? true)}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        privacySettings: {
                          ...(formState.privacySettings || {
                            showPublicWhatsapp: false,
                            showPublicEmail: false,
                            showBookingPublicly: true,
                            showPricesPublicly: false,
                          }),
                          showBookingPublicly: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 accent-[#FFD600]"
                  />
                  <span className="text-[#121212] dark:text-white">
                    Apresentar secção pública de Booking no meu perfil
                  </span>
                </label>

                <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(formState.privacySettings?.showPublicWhatsapp)}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        privacySettings: {
                          ...(formState.privacySettings || {
                            showPublicWhatsapp: false,
                            showPublicEmail: false,
                            showBookingPublicly: true,
                            showPricesPublicly: false,
                          }),
                          showPublicWhatsapp: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 accent-[#FFD600]"
                  />
                  <span className="text-[#121212] dark:text-white">
                    Exibir WhatsApp profissional publicamente (caso contrário permanece privado)
                  </span>
                </label>

                <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(formState.privacySettings?.showPublicEmail)}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        privacySettings: {
                          ...(formState.privacySettings || {
                            showPublicWhatsapp: false,
                            showPublicEmail: false,
                            showBookingPublicly: true,
                            showPricesPublicly: false,
                          }),
                          showPublicEmail: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 accent-[#FFD600]"
                  />
                  <span className="text-[#121212] dark:text-white">
                    Exibir E-mail de booking publicamente no meu perfil
                  </span>
                </label>

                <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(formState.privacySettings?.showPricesPublicly)}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        privacySettings: {
                          ...(formState.privacySettings || {
                            showPublicWhatsapp: false,
                            showPublicEmail: false,
                            showBookingPublicly: true,
                            showPricesPublicly: false,
                          }),
                          showPricesPublicly: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 accent-[#FFD600]"
                  />
                  <span className="text-[#121212] dark:text-white">
                    Mostrar cachê indicativo no perfil público (quando o modo de preço for fixo ou negociável)
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="h-10 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-bold text-xs"
              >
                {saving ? 'A guardar...' : 'Guardar Privacidade'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
