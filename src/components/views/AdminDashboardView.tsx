import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ShieldCheck,
  Volume2,
  Upload,
  RefreshCw,
  Play,
  Pause,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Star,
  Plus,
  ExternalLink,
  MessageSquare,
  Sliders,
  BarChart3,
  Music,
  Inbox,
  Users,
  FileText,
  Megaphone,
  Lock,
  Pencil,
  X,
  UserCheck,
  Ban,
  Flag,
  Briefcase,
  Handshake,
  Eye,
  Filter,
} from 'lucide-react';
import {
  Track,
  Artist,
  GenreCategory,
  BlogArticle,
  BlogCategory,
  AdBanner,
  AdPlacement,
  PendingSubmission,
  SignatureJob,
  SignatureProcessingState,
  AccountModerationStatus,
  BookingRequest,
  FeatProposal,
  AccountReport,
} from '../../types';
import { ALL_MUSIC_GENRES } from '../../data/mockData';
import {
  apiUrl,
  fetchIntroStatus,
  uploadIntroM4a,
  fetchOfficialIntroDropbox,
  fetchSignatureJobs,
  processAudioSignature,
  approveSignatureJob,
  fetchServerSubmissions,
  uploadAdminImage,
  fetchAuthorizedBlobUrl,
  fetchAdminUsersOverview,
  moderateArtistServer,
  updateAccountStatusServer,
  resolveReportServer,
  fetchDropboxOAuthStatus,
  requestDropboxAuthUrl,
} from '../../services/api';
import { CoverArt } from '../CoverArt';
import defaultCover from '../../assets/images/cover_nilo_vibe_1796017081553.jpg';

type AdminTab =
  | 'dashboard'
  | 'signature'
  | 'tracks'
  | 'submissions'
  | 'artists'
  | 'accounts'
  | 'opportunities'
  | 'blog'
  | 'ads';

const BLOG_CATEGORIES: BlogCategory[] = [
  'Música Angolana',
  'Notícias',
  'Lançamentos',
  'Hip-Hop',
  'Entrevistas',
  'Cultura',
  'Eventos',
  'Música Internacional',
];

const AD_PLACEMENTS: { id: AdPlacement; label: string }[] = [
  { id: 'hero_sponsor', label: 'Banner Principal (Carrossel)' },
  { id: 'between_sections', label: 'Entre Secções (Homepage)' },
  { id: 'download_page', label: 'Página / Modal de Download' },
  { id: 'article_inline', label: 'Dentro dos Artigos do Blog' },
  { id: 'promoted_track', label: 'Música Promovida (Destaque Pago)' },
];

interface AdminDashboardViewProps {
  adminToken: string | null;
  adminName: string;
  tracks: Track[];
  artists: Artist[];
  genres: GenreCategory[];
  articles: BlogArticle[];
  adBanners: AdBanner[];
  pendingSubmissions: PendingSubmission[];
  visitCount: number;
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayToggle: (track: Track) => void;
  onRequestAdminAuth: () => void;
  onLogoutAdmin: () => void;
  onUpdateTrack: (track: Track) => void;
  onAddTrack: (track: Track) => void;
  onDeleteTrack: (trackId: string) => void;
  onSetFeaturedTrack: (trackId: string) => void;
  onApproveSubmission: (submission: PendingSubmission, signedJob?: SignatureJob) => void;
  onRejectSubmission: (submissionId: string, reason?: string) => void;
  onAddArtist: (artist: Artist) => void;
  onUpdateArtist: (artist: Artist) => void;
  onDeleteArtist: (artistId: string) => void;
  onUpsertGenre: (genre: GenreCategory) => void;
  onDeleteGenre: (genreId: string) => void;
  onAddArticle: (article: BlogArticle) => void;
  onUpdateArticle: (article: BlogArticle) => void;
  onDeleteArticle: (articleId: string) => void;
  onUpsertAdBanner: (banner: AdBanner) => void;
  onDeleteAdBanner: (bannerId: string) => void;
  bookingRequests?: BookingRequest[];
  featProposals?: FeatProposal[];
  accountReports?: AccountReport[];
  onUpdateReport?: (updated: AccountReport) => void;
  onSelectArtistPublic?: (artistId: string) => void;
  onShowToast: (msg: string) => void;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  adminToken,
  adminName,
  tracks,
  artists,
  genres,
  articles,
  adBanners,
  pendingSubmissions,
  visitCount,
  currentTrack,
  isPlaying,
  onPlayToggle,
  onRequestAdminAuth,
  onLogoutAdmin,
  onUpdateTrack,
  onAddTrack,
  onDeleteTrack,
  onSetFeaturedTrack,
  onApproveSubmission,
  onRejectSubmission,
  onAddArtist,
  onUpdateArtist,
  onDeleteArtist,
  onUpsertGenre,
  onDeleteGenre,
  onAddArticle,
  onUpdateArticle,
  onDeleteArticle,
  onUpsertAdBanner,
  onDeleteAdBanner,
  bookingRequests = [],
  featProposals = [],
  accountReports = [],
  onUpdateReport,
  onSelectArtistPublic,
  onShowToast,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');

  // --- Signature Studio State ---
  const [introStatus, setIntroStatus] = useState<{
    available: boolean;
    duration: number;
    size: number;
    source: string;
    url: string;
    updatedAt?: string;
  } | null>(null);
  const [jobs, setJobs] = useState<SignatureJob[]>([]);
  const [selectedJobTrackId, setSelectedJobTrackId] = useState<string>(tracks[0]?.id || '');
  const [introVolume, setIntroVolume] = useState<number>(0.85);
  const [manualP1, setManualP1] = useState<string>('');
  const [manualP2, setManualP2] = useState<string>('');
  const [customAudioFile, setCustomAudioFile] = useState<File | null>(null);
  const [processingStateLabel, setProcessingStateLabel] = useState<SignatureProcessingState | null>(null);
  const [isIntroLoading, setIsIntroLoading] = useState(false);

  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const [previewPlayingKey, setPreviewPlayingKey] = useState<string | null>(null);

  // Server submissions merge
  const [serverSubmissions, setServerSubmissions] = useState<any[]>([]);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // --- Track Add / Edit State ---
  const [editingTrack, setEditingTrack] = useState<Track | null>(null);
  const [editTrackCover, setEditTrackCover] = useState<File | null>(null);
  const [newTrackTitle, setNewTrackTitle] = useState('');
  const [newTrackArtist, setNewTrackArtist] = useState(artists[0]?.name || '');
  const [newTrackGenre, setNewTrackGenre] = useState(genres[0]?.name || 'Afro House');
  const [newTrackProducer, setNewTrackProducer] = useState('');
  const [newTrackComposer, setNewTrackComposer] = useState('');
  const [newTrackDesc, setNewTrackDesc] = useState('');
  const [newTrackAudio, setNewTrackAudio] = useState<File | null>(null);
  const [newTrackCover, setNewTrackCover] = useState<File | null>(null);
  const [isAddingTrack, setIsAddingTrack] = useState(false);

  // --- Artist Add / Edit State ---
  const [editingArtist, setEditingArtist] = useState<Artist | null>(null);
  const [newArtistName, setNewArtistName] = useState('');
  const [newArtistBio, setNewArtistBio] = useState('');
  const [newArtistGenre, setNewArtistGenre] = useState(genres[0]?.name || 'Afro House');
  const [newArtistInsta, setNewArtistInsta] = useState('');
  const [newArtistYoutube, setNewArtistYoutube] = useState('');
  const [newArtistPhoto, setNewArtistPhoto] = useState<File | null>(null);

  // --- Genre / Category State ---
  const [newGenreName, setNewGenreName] = useState('');
  const [newGenreDesc, setNewGenreDesc] = useState('');
  const [newGenreColor, setNewGenreColor] = useState('#262214');

  // --- Blog Article Add / Edit State ---
  const [editingArticle, setEditingArticle] = useState<BlogArticle | null>(null);
  const [newArtTitle, setNewArtTitle] = useState('');
  const [newArtCategory, setNewArtCategory] = useState<BlogCategory>('Música Angolana');
  const [newArtExcerpt, setNewArtExcerpt] = useState('');
  const [newArtContent, setNewArtContent] = useState('');
  const [newArtTags, setNewArtTags] = useState('');
  const [newArtImage, setNewArtImage] = useState<File | null>(null);

  // --- Ad Banner Add / Edit State ---
  const [editingAd, setEditingAd] = useState<AdBanner | null>(null);
  const [newAdPlacement, setNewAdPlacement] = useState<AdPlacement>('between_sections');
  const [newAdAdvertiser, setNewAdAdvertiser] = useState('');
  const [newAdHeadline, setNewAdHeadline] = useState('');
  const [newAdUrl, setNewAdUrl] = useState('/enviar-musica');
  const [newAdCta, setNewAdCta] = useState('Saber Mais');
  const [newAdStart, setNewAdStart] = useState(new Date().toISOString().slice(0, 10));
  const [newAdEnd, setNewAdEnd] = useState('2027-12-31');
  const [newAdImage, setNewAdImage] = useState<File | null>(null);

  // --- Accounts, Moderation & Opportunities State ---
  const [serverListeners, setServerListeners] = useState<any[]>([]);
  const [serverArtists, setServerArtists] = useState<Artist[]>([]);
  const [serverBookings, setServerBookings] = useState<BookingRequest[]>([]);
  const [serverFeats, setServerFeats] = useState<FeatProposal[]>([]);
  const [serverReports, setServerReports] = useState<AccountReport[]>([]);
  const [isLoadingOverview, setIsLoadingOverview] = useState(false);

  const [filterArtistName, setFilterArtistName] = useState<string>('');
  const [filterGenre, setFilterGenre] = useState<string>('Todos');
  const [filterCity, setFilterCity] = useState<string>('');
  const [filterShowAvail, setFilterShowAvail] = useState<'all' | 'yes'>('all');
  const [filterFeatOpen, setFilterFeatOpen] = useState<'all' | 'yes'>('all');
  const [filterBookingActive, setFilterBookingActive] = useState<'all' | 'yes'>('all');
  const [filterModStatus, setFilterModStatus] = useState<'all' | AccountModerationStatus>('all');
  const [inspectingArtist, setInspectingArtist] = useState<Artist | null>(null);

  const loadAdminOverview = React.useCallback(async () => {
    if (!adminToken) return;
    setIsLoadingOverview(true);
    try {
      const ov = await fetchAdminUsersOverview(adminToken);
      if (ov.ok) {
        if (Array.isArray(ov.listeners)) setServerListeners(ov.listeners);
        if (Array.isArray(ov.artists)) setServerArtists(ov.artists);
        if (Array.isArray(ov.bookings)) setServerBookings(ov.bookings);
        if (Array.isArray(ov.feats)) setServerFeats(ov.feats);
        if (Array.isArray(ov.reports)) setServerReports(ov.reports);
      }
    } finally {
      setIsLoadingOverview(false);
    }
  }, [adminToken]);

  const [dropboxState, setDropboxState] = useState<'checking' | 'connected' | 'disconnected' | 'error'>('checking');
  const [dropboxDetail, setDropboxDetail] = useState<string>('');
  const [isDropboxBusy, setIsDropboxBusy] = useState(false);

  const loadDropboxStatus = React.useCallback(async () => {
    if (!adminToken) return;
    setDropboxState('checking');
    setDropboxDetail('');
    try {
      const res = await fetchDropboxOAuthStatus(adminToken);
      if (res.connected) {
        setDropboxState('connected');
        setDropboxDetail(res.dropbox?.accountName ? `Conta: ${res.dropbox.accountName}` : 'App Folder operacional.');
      } else if (!res.configured) {
        setDropboxState('disconnected');
        setDropboxDetail(res.readyForAuthFlow ? 'Pronta para autorizar a conta Dropbox.' : 'Credenciais da Dropbox por configurar no servidor.');
      } else {
        setDropboxState('error');
        setDropboxDetail(res.error || 'Não foi possível validar a ligação com a Dropbox.');
      }
    } catch (err: any) {
      setDropboxState('error');
      setDropboxDetail(err?.message || 'Erro ao contactar /api/dropbox/status.');
    }
  }, [adminToken]);

  const handleConnectDropbox = async () => {
    if (!adminToken || isDropboxBusy) return;
    setIsDropboxBusy(true);
    try {
      const res = await requestDropboxAuthUrl(adminToken);
      const inIframe = typeof window !== 'undefined' && window.self !== window.top;
      if (inIframe) {
        const popup = window.open(res.authUrl, 'nilson_dropbox_oauth', 'width=640,height=740');
        if (!popup) {
          window.location.assign(res.authUrl);
        }
      } else {
        window.location.assign(res.authUrl);
      }
    } catch (err: any) {
      setDropboxState('error');
      setDropboxDetail(err?.message || 'Erro ao iniciar autorização OAuth da Dropbox.');
      onShowToast(err?.message || 'Erro ao conectar conta Dropbox.');
    } finally {
      setIsDropboxBusy(false);
    }
  };

  useEffect(() => {
    if (!adminToken) return;
    fetchIntroStatus().then(setIntroStatus).catch(() => {});
    fetchSignatureJobs(adminToken).then(setJobs).catch(() => {});
    fetchServerSubmissions(adminToken).then(setServerSubmissions).catch(() => {});
    loadAdminOverview();
    loadDropboxStatus();
  }, [adminToken, loadAdminOverview, loadDropboxStatus]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'NILSON_DROPBOX_OAUTH_CALLBACK') {
        loadDropboxStatus();
        if (event.data?.ok) {
          onShowToast('Autorização Dropbox concluída.');
        }
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [loadDropboxStatus, onShowToast]);

  useEffect(() => {
    return () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
    };
  }, []);

  // Merge client submissions + server /api/submissions cleanly without duplicates
  const mergedSubmissions = useMemo(() => {
    const map = new Map<string, PendingSubmission>();
    pendingSubmissions.forEach((s) => map.set(s.id, s));
    serverSubmissions.forEach((srv) => {
      if (!srv?.id || map.has(srv.id)) return;
      const dur = Number(srv.durationSec || 180);
      const mins = Math.floor(dur / 60);
      const secs = Math.floor(dur % 60);
      const slug = `${srv.artistName}-${srv.title}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      map.set(srv.id, {
        id: srv.id,
        track: {
          id: srv.trackId || srv.id,
          slug: slug || srv.id,
          title: srv.title || 'Sem título',
          artist: srv.artistName || 'Artista',
          producer: srv.producer || undefined,
          album: 'Single Submetido',
          duration: dur,
          durationFormatted: `${mins}:${secs < 10 ? '0' : ''}${secs}`,
          audioUrl: srv.audioFileName ? `/api/audio/signed/${srv.trackId}` : '',
          originalAudioUrl: srv.audioFileName || undefined,
          coverUrl: srv.coverUrl ? apiUrl(srv.coverUrl) : defaultCover,
          downloadsCount: 0,
          playsCount: 0,
          releaseDate: String(srv.submittedAt || new Date().toISOString()).slice(0, 10),
          genre: srv.genre || 'Afro House',
          description: srv.description || undefined,
          publicationStatus: 'pending',
          signatureStatus: 'Aguardando',
          filesize: srv.filesize || 'MP3',
          bitrate: 'MP3',
        },
        submittedBy: {
          name: srv.artistName || 'Artista',
          whatsapp: srv.whatsapp || '',
          email: srv.email || undefined,
          socialLink: srv.socialLink || undefined,
        },
        authorizationConfirmed: Boolean(srv.authorized),
        submittedAt: srv.submittedAt || new Date().toISOString(),
        status: srv.status === 'approved' || srv.status === 'rejected' ? srv.status : 'pending',
      });
    });
    return Array.from(map.values());
  }, [pendingSubmissions, serverSubmissions]);

  // Merge artists, listeners, bookings, feats, reports across local + server state
  const mergedArtistsForMod = useMemo(() => {
    const map = new Map<string, Artist>();
    artists.forEach((a) => map.set(a.id, a));
    serverArtists.forEach((sa) => {
      const prev = map.get(sa.id);
      map.set(sa.id, prev ? { ...prev, ...sa } : sa);
    });
    return Array.from(map.values());
  }, [artists, serverArtists]);

  const localAccountsList = useMemo(() => {
    try {
      const raw = localStorage.getItem('nilson_accounts');
      return raw ? (JSON.parse(raw) as any[]) : [];
    } catch {
      return [];
    }
  }, [activeTab]);

  const mergedListeners = useMemo(() => {
    const map = new Map<string, any>();
    localAccountsList
      .filter((u) => u.role === 'listener')
      .forEach((u) => map.set(u.id, u));
    serverListeners.forEach((su) => {
      map.set(su.id, su);
    });
    return Array.from(map.values());
  }, [localAccountsList, serverListeners]);

  const mergedBookings = useMemo(() => {
    const map = new Map<string, BookingRequest>();
    bookingRequests.forEach((b) => map.set(b.id, b));
    serverBookings.forEach((sb) => map.set(sb.id, sb));
    return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [bookingRequests, serverBookings]);

  const mergedFeats = useMemo(() => {
    const map = new Map<string, FeatProposal>();
    featProposals.forEach((f) => map.set(f.id, f));
    serverFeats.forEach((sf) => map.set(sf.id, sf));
    return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [featProposals, serverFeats]);

  const mergedReports = useMemo(() => {
    const map = new Map<string, AccountReport>();
    accountReports.forEach((r) => map.set(r.id, r));
    serverReports.forEach((sr) => map.set(sr.id, sr));
    return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [accountReports, serverReports]);

  const filteredModerationArtists = useMemo(() => {
    return mergedArtistsForMod.filter((a) => {
      if (filterArtistName.trim()) {
        const nameQ = filterArtistName.trim().toLowerCase();
        if (!(a.name || '').toLowerCase().includes(nameQ)) return false;
      }
      if (filterGenre !== 'Todos') {
        const allG = [...(a.genres || []), ...(a.secondaryGenres || [])];
        if (!allG.some((g) => g.toLowerCase() === filterGenre.toLowerCase())) return false;
      }
      if (filterCity.trim()) {
        const q = filterCity.trim().toLowerCase();
        const locStr = `${a.city || ''} ${a.province || ''} ${a.country || ''} ${a.location || ''}`.toLowerCase();
        if (!locStr.includes(q)) return false;
      }
      if (filterShowAvail === 'yes' && !a.showAvailability?.availableForShows) return false;
      if (filterFeatOpen === 'yes' && a.collaborations?.availableForCollabs === 'Não') return false;
      if (filterFeatOpen === 'yes' && !a.collaborations) return false;
      if (filterBookingActive === 'yes' && !a.booking?.availableForBooking) return false;
      const status: AccountModerationStatus = a.moderationStatus || 'approved';
      if (filterModStatus !== 'all' && status !== filterModStatus) return false;
      return true;
    });
  }, [
    mergedArtistsForMod,
    filterArtistName,
    filterGenre,
    filterCity,
    filterShowAvail,
    filterFeatOpen,
    filterBookingActive,
    filterModStatus,
  ]);

  if (!adminToken) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 text-[#8A6500] dark:text-[#FFD600] flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#121212] dark:text-white">Área Administrativa Protegida</h1>
        <p className="text-sm text-[#575757] dark:text-[#A1A1A1]">
          Autentique-se com a palavra-passe administrativa verificada pelo servidor para gerir o catálogo, o motor FFmpeg de Assinatura Sonora, o blog e os anúncios.
        </p>
        <button
          type="button"
          onClick={onRequestAdminAuth}
          className="h-11 px-6 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-sm"
        >
          Iniciar Sessão Admin
        </button>
      </div>
    );
  }

  const resolveImageUpload = async (file: File | null, fallbackUrl: string): Promise<string> => {
    if (!file) return fallbackUrl;
    const uploaded = await uploadAdminImage(file, adminToken);
    return uploaded || URL.createObjectURL(file);
  };

  const togglePreviewAudio = async (key: string, url: string, requiresAuthHeader = false) => {
    if (!previewAudioRef.current) {
      previewAudioRef.current = new Audio();
      previewAudioRef.current.onended = () => setPreviewPlayingKey(null);
    }
    const audio = previewAudioRef.current;
    if (previewPlayingKey === key && !audio.paused) {
      audio.pause();
      setPreviewPlayingKey(null);
      return;
    }

    try {
      const playSrc = requiresAuthHeader ? await fetchAuthorizedBlobUrl(url, adminToken) : url;
      audio.src = playSrc;
      await audio.play();
      setPreviewPlayingKey(key);
    } catch {
      onShowToast('Não foi possível reproduzir este ficheiro de áudio.');
    }
  };

  const selectedTrack = tracks.find((t) => t.id === selectedJobTrackId) || tracks[0];
  const activeJob = jobs.find((j) => j.trackId === selectedJobTrackId);

  const handleUploadIntro = async (file: File) => {
    setIsIntroLoading(true);
    try {
      const res = await uploadIntroM4a(file, adminToken);
      setIntroStatus(res.status);
      onShowToast('Intro oficial atualizado com sucesso!');
    } catch (err: any) {
      onShowToast(err?.message || 'Erro ao carregar o intro.');
    } finally {
      setIsIntroLoading(false);
    }
  };

  const handleFetchDropboxIntro = async () => {
    setIsIntroLoading(true);
    try {
      const res = await fetchOfficialIntroDropbox(adminToken);
      setIntroStatus(res.status);
      onShowToast('Intro oficial obtido do Dropbox e validado!');
    } catch (err: any) {
      onShowToast(err?.message || 'Falha ao obter do Dropbox. Use o carregamento manual M4A.');
    } finally {
      setIsIntroLoading(false);
    }
  };

  const handleRunSignatureProcessing = async (forceReprocess = false) => {
    if (!selectedTrack && !customAudioFile) {
      onShowToast('Seleccione uma faixa ou carregue um ficheiro de áudio.');
      return;
    }

    const targetId = selectedTrack?.id || `trk_${Date.now().toString(36)}`;
    const targetTitle = selectedTrack?.title || customAudioFile?.name || 'Faixa';
    const targetArtist = selectedTrack?.artist || 'Artista Nil-Son';

    setProcessingStateLabel('A analisar áudio');
    const stepTimer1 = setTimeout(() => setProcessingStateLabel('A inserir assinatura 1/2'), 500);
    const stepTimer2 = setTimeout(() => setProcessingStateLabel('A inserir assinatura 2/2'), 1100);
    const stepTimer3 = setTimeout(() => setProcessingStateLabel('A exportar'), 1600);

    try {
      const job = await processAudioSignature({
        token: adminToken,
        trackId: targetId,
        trackTitle: targetTitle,
        artistName: targetArtist,
        audioFile: customAudioFile,
        sourceAudioPath: customAudioFile ? undefined : selectedTrack?.originalAudioUrl || selectedTrack?.audioUrl,
        introVolume,
        manualPoint1Sec: manualP1 !== '' ? Number(manualP1) : undefined,
        manualPoint2Sec: manualP2 !== '' ? Number(manualP2) : undefined,
        forceReprocess,
      });

      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      clearTimeout(stepTimer3);
      setProcessingStateLabel(job.state);

      setJobs((prev) => [job, ...prev.filter((j) => j.trackId !== job.trackId)]);

      if (selectedTrack) {
        onUpdateTrack({
          ...selectedTrack,
          signatureStatus: job.state,
          signaturePoints:
            job.point1Sec !== null && job.point2Sec !== null
              ? [job.point1Sec, job.point2Sec]
              : undefined,
          signedAudioUrl: job.signedUrl ? apiUrl(job.signedUrl) : selectedTrack.signedAudioUrl,
        });
      }

      if (job.state === 'Concluído') {
        onShowToast(
          `Assinatura sonora aplicada em ${job.point1Sec}s e ${job.point2Sec}s! Ouça e aprove para publicar.`
        );
      } else if (job.state === 'Revisão manual') {
        onShowToast('Encaminhada para revisão manual: ajuste os pontos de inserção e reprocesse.');
      } else if (job.state === 'Erro') {
        onShowToast(job.errorMessage || 'Erro durante o processamento FFmpeg.');
      }
      setCustomAudioFile(null);
    } catch (err: any) {
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      clearTimeout(stepTimer3);
      setProcessingStateLabel('Erro');
      onShowToast(err?.message || 'Erro no servidor de processamento de áudio.');
    }
  };

  const handleApproveJob = async (trackId: string) => {
    try {
      const job = await approveSignatureJob(trackId, adminToken);
      setJobs((prev) => prev.map((j) => (j.trackId === trackId ? job : j)));
      const trackMatch = tracks.find((t) => t.id === trackId);
      if (trackMatch && job.signedUrl) {
        const fullSignedUrl = apiUrl(job.signedUrl);
        onUpdateTrack({
          ...trackMatch,
          audioUrl: fullSignedUrl,
          signedAudioUrl: fullSignedUrl,
          signatureStatus: 'Concluído',
          publicationStatus: 'published',
          signaturePoints:
            job.point1Sec !== null && job.point2Sec !== null
              ? [job.point1Sec, job.point2Sec]
              : trackMatch.signaturePoints,
        });
      }
      onShowToast('Versão assinada aprovada! O download público servirá este ficheiro.');
    } catch (err: any) {
      onShowToast(err?.message || 'Não foi possível aprovar.');
    }
  };

  const handlePublishTrackWithSignature = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTrackTitle.trim() || !newTrackArtist.trim() || !newTrackAudio) {
      onShowToast('Informe título, artista e ficheiro de áudio.');
      return;
    }

    setIsAddingTrack(true);
    const trackId = `trk_${Date.now().toString(36)}`;
    const slug = `${newTrackArtist}-${newTrackTitle}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    try {
      const job = await processAudioSignature({
        token: adminToken,
        trackId,
        trackTitle: newTrackTitle.trim(),
        artistName: newTrackArtist.trim(),
        audioFile: newTrackAudio,
        introVolume,
      });

      setJobs((prev) => [job, ...prev]);
      const coverUrl = await resolveImageUpload(newTrackCover, defaultCover);

      const isSignedOk = job.state === 'Concluído' && Boolean(job.signedUrl);
      const approvedJob = isSignedOk ? await approveSignatureJob(trackId, adminToken) : job;
      const finalSignedUrl = approvedJob.signedUrl ? apiUrl(approvedJob.signedUrl) : '';

      const created: Track = {
        id: trackId,
        slug: slug || trackId,
        title: newTrackTitle.trim(),
        artist: newTrackArtist.trim(),
        producer: newTrackProducer.trim() || undefined,
        composer: newTrackComposer.trim() || undefined,
        album: 'Single Oficial',
        duration: Math.round(job.trackDurationSec || 180),
        durationFormatted: `${Math.floor((job.trackDurationSec || 180) / 60)}:${String(
          Math.floor((job.trackDurationSec || 180) % 60)
        ).padStart(2, '0')}`,
        audioUrl: finalSignedUrl || URL.createObjectURL(newTrackAudio),
        originalAudioUrl: job.originalUrl ? apiUrl(job.originalUrl) : undefined,
        signedAudioUrl: finalSignedUrl || undefined,
        coverUrl,
        downloadsCount: 0,
        playsCount: 0,
        releaseDate: new Date().toISOString().slice(0, 10),
        genre: newTrackGenre,
        description: newTrackDesc.trim() || undefined,
        publicationStatus: approvedJob.approvedForPublish ? 'published' : 'draft',
        signatureStatus: approvedJob.state,
        signaturePoints:
          approvedJob.point1Sec !== null && approvedJob.point2Sec !== null
            ? [approvedJob.point1Sec, approvedJob.point2Sec]
            : undefined,
        filesize: `${(newTrackAudio.size / (1024 * 1024)).toFixed(1)} MB`,
        bitrate: '320 kbps MP3',
      };

      onAddTrack(created);
      setSelectedJobTrackId(trackId);

      if (created.publicationStatus === 'published') {
        onShowToast(`Faixa "${created.title}" assinada (2x intro) e publicada com sucesso!`);
      } else {
        onShowToast(
          `Faixa carregada em rascunho (${approvedJob.state}). Valide na aba Assinatura Sonora antes de publicar.`
        );
        setActiveTab('signature');
      }

      setNewTrackTitle('');
      setNewTrackProducer('');
      setNewTrackComposer('');
      setNewTrackDesc('');
      setNewTrackAudio(null);
      setNewTrackCover(null);
    } catch (err: any) {
      onShowToast(err?.message || 'Erro ao processar nova faixa com FFmpeg.');
    } finally {
      setIsAddingTrack(false);
    }
  };

  const handleSaveEditedTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTrack) return;
    if (
      editingTrack.publicationStatus === 'published' &&
      editingTrack.signatureStatus !== 'Concluído'
    ) {
      onShowToast('Só é possível publicar faixas com Assinatura Sonora concluída.');
      return;
    }
    const coverUrl = await resolveImageUpload(editTrackCover, editingTrack.coverUrl);
    onUpdateTrack({ ...editingTrack, coverUrl });
    setEditingTrack(null);
    setEditTrackCover(null);
    onShowToast('Música atualizada com sucesso!');
  };

  // Dashboard Metrics (explicitly distinguishing demo vs real counts)
  const totalDownloads = tracks.reduce((acc, t) => acc + t.downloadsCount, 0);
  const totalPlays = tracks.reduce((acc, t) => acc + t.playsCount, 0);
  const demoTrackCount = tracks.filter((t) => t.isDemo).length;
  const pendingList = mergedSubmissions.filter((s) => s.status === 'pending');
  const pendingCount = pendingList.length;

  const popularTracks = [...tracks]
    .sort((a, b) => b.downloadsCount + b.playsCount - (a.downloadsCount + a.playsCount))
    .slice(0, 5);
  const recentPublications = [...tracks]
    .filter((t) => t.publicationStatus === 'published')
    .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate))
    .slice(0, 5);

  const envFlags = {
    workerUrl: Boolean((import.meta as any).env?.VITE_AUDIO_WORKER_URL),
    ga4: Boolean((import.meta as any).env?.VITE_GA_MEASUREMENT_ID),
    adsense: Boolean((import.meta as any).env?.VITE_ADSENSE_CLIENT_ID),
    gsc: Boolean((import.meta as any).env?.VITE_GOOGLE_SITE_VERIFICATION),
  };

  const openReportsCount = mergedReports.filter((r) => r.status === 'open').length;
  const pendingArtistsCount = mergedArtistsForMod.filter(
    (a) => (a.moderationStatus || 'approved') === 'pending'
  ).length;

  const handleModerateArtist = async (
    artist: Artist,
    updates: { moderationStatus?: AccountModerationStatus; isFeatured?: boolean; verified?: boolean }
  ) => {
    const res = await moderateArtistServer(adminToken, artist.id, updates);
    const updatedArtist: Artist = res.ok && res.artist
      ? { ...artist, ...res.artist }
      : { ...artist, ...updates };
    setServerArtists((prev) => {
      const exists = prev.some((x) => x.id === updatedArtist.id);
      return exists ? prev.map((x) => (x.id === updatedArtist.id ? updatedArtist : x)) : [updatedArtist, ...prev];
    });
    onUpdateArtist(updatedArtist);
    if (inspectingArtist?.id === updatedArtist.id) {
      setInspectingArtist(updatedArtist);
    }
    onShowToast(`Perfil de "${artist.name}" actualizado!`);
  };

  const handleToggleListenerStatus = async (listener: any) => {
    const nextStatus: 'active' | 'suspended' =
      listener.accountStatus === 'suspended' ? 'active' : 'suspended';
    await updateAccountStatusServer(adminToken, listener.id, nextStatus);
    setServerListeners((prev) =>
      prev.map((l) => (l.id === listener.id ? { ...l, accountStatus: nextStatus } : l))
    );
    try {
      const raw = localStorage.getItem('nilson_accounts');
      if (raw) {
        const arr = JSON.parse(raw).map((u: any) =>
          u.id === listener.id ? { ...u, accountStatus: nextStatus } : u
        );
        localStorage.setItem('nilson_accounts', JSON.stringify(arr));
      }
    } catch {}
    onShowToast(
      nextStatus === 'suspended'
        ? `Conta de ${listener.name} suspensa.`
        : `Conta de ${listener.name} reactivada.`
    );
  };

  const handleResolveReport = async (
    report: AccountReport,
    status: 'resolved' | 'dismissed'
  ) => {
    const res = await resolveReportServer(adminToken, report.id, status);
    const updated: AccountReport = res.ok && res.report ? res.report : { ...report, status };
    setServerReports((prev) =>
      prev.some((r) => r.id === updated.id)
        ? prev.map((r) => (r.id === updated.id ? updated : r))
        : [updated, ...prev]
    );
    onUpdateReport?.(updated);
    onShowToast(status === 'resolved' ? 'Denúncia marcada como resolvida.' : 'Denúncia arquivada.');
  };

  const tabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'signature', label: 'Assinatura Sonora', icon: Sliders },
    { id: 'tracks', label: 'Músicas', icon: Music },
    { id: 'submissions', label: `Submissões (${pendingCount})`, icon: Inbox },
    {
      id: 'accounts',
      label: `Gestão de Artistas${pendingArtistsCount > 0 ? ` (${pendingArtistsCount})` : ''}`,
      icon: UserCheck,
    },
    {
      id: 'opportunities',
      label: `Booking & Denúncias${openReportsCount > 0 ? ` (${openReportsCount})` : ''}`,
      icon: Briefcase,
    },
    { id: 'artists', label: 'Artistas & Géneros', icon: Users },
    { id: 'blog', label: 'Blog', icon: FileText },
    { id: 'ads', label: 'Anúncios & SEO', icon: Megaphone },
  ];

  return (
    <div className="space-y-6 pb-10">
      {/* Admin Top Header */}
      <div className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#FFD600] text-[#101010] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">Painel Administrativo · {adminName}</p>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#121212] dark:text-white">
              Gestão NIL-SON MUSIC
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogoutAdmin}
          className="h-9 px-4 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] hover:bg-[#E4E4DE] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#121212] dark:text-white self-start sm:self-auto"
        >
          Terminar Sessão Admin
        </button>
      </div>

      {/* Horizontal Admin Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`h-10 px-4 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[#FFD600] text-[#101010]'
                  : 'bg-white dark:bg-[#191919] text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-[#121212] dark:text-white border border-black/10 dark:border-white/10'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10">
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Total de Músicas</p>
              <p className="font-mono-tabular text-2xl font-bold text-[#121212] dark:text-white mt-1">{tracks.length}</p>
              <p className="text-[11px] text-[#575757] dark:text-[#A1A1A1] mt-1">
                {demoTrackCount} demo · {tracks.length - demoTrackCount} reais
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10">
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Total de Artistas</p>
              <p className="font-mono-tabular text-2xl font-bold text-[#121212] dark:text-white mt-1">{artists.length}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10">
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Artigos no Blog</p>
              <p className="font-mono-tabular text-2xl font-bold text-[#121212] dark:text-white mt-1">{articles.length}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10">
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Submissões Pendentes</p>
              <p className="font-mono-tabular text-2xl font-bold text-[#8A6500] dark:text-[#FFD600] mt-1">{pendingCount}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10">
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Downloads (Sessão/Local)</p>
              <p className="font-mono-tabular text-2xl font-bold text-[#121212] dark:text-white mt-1">
                {totalDownloads.toLocaleString('pt-PT')}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10">
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Reproduções (Sessão/Local)</p>
              <p className="font-mono-tabular text-2xl font-bold text-[#121212] dark:text-white mt-1">
                {totalPlays.toLocaleString('pt-PT')}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10">
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Visitas Registadas</p>
              <p className="font-mono-tabular text-2xl font-bold text-[#121212] dark:text-white mt-1">
                {visitCount.toLocaleString('pt-PT')}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10">
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Anúncios Activos</p>
              <p className="font-mono-tabular text-2xl font-bold text-[#121212] dark:text-white mt-1">
                {adBanners.filter((b) => b.active).length}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Músicas Populares */}
            <div className="rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-4 space-y-3">
              <h2 className="text-sm font-bold text-[#121212] dark:text-white">Músicas Populares</h2>
              <div className="space-y-2">
                {popularTracks.map((t, i) => (
                  <div key={t.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#121212] dark:text-white truncate">
                      {i + 1}. {t.title} — <span className="text-[#575757] dark:text-[#A1A1A1]">{t.artist}</span>
                    </span>
                    <span className="font-mono-tabular text-[#8A6500] dark:text-[#FFD600] shrink-0">
                      {t.downloadsCount} dl
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Publicações Recentes */}
            <div className="rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-4 space-y-3">
              <h2 className="text-sm font-bold text-[#121212] dark:text-white">Publicações Recentes</h2>
              <div className="space-y-2">
                {recentPublications.map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#121212] dark:text-white truncate">
                      {t.title} <span className="text-[#575757] dark:text-[#A1A1A1]">({t.genre})</span>
                    </span>
                    <span className="font-mono-tabular text-[#575757] dark:text-[#A1A1A1] shrink-0">{t.releaseDate}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Submissões Pendentes */}
            <div className="rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#121212] dark:text-white">Submissões Pendentes</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('submissions')}
                  className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600] hover:underline"
                >
                  Gerir
                </button>
              </div>
              {pendingList.length === 0 ? (
                <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Nenhuma submissão pendente no momento.</p>
              ) : (
                <div className="space-y-2">
                  {pendingList.slice(0, 5).map((sub) => (
                    <div key={sub.id} className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#121212] dark:text-white truncate">
                        {sub.track.title} — {sub.track.artist}
                      </span>
                      <span className="text-[#8A6500] dark:text-[#FFD600] shrink-0">Pendente</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Integração Dropbox */}
          <div className="rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-sm font-bold text-[#121212] dark:text-white">Integração Dropbox</h2>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-semibold ${
                    dropboxState === 'connected'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                      : dropboxState === 'error'
                      ? 'bg-red-500/15 text-red-700 dark:text-red-400'
                      : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {dropboxState === 'connected'
                    ? 'Ligada'
                    : dropboxState === 'error'
                    ? 'Erro de ligação'
                    : dropboxState === 'checking'
                    ? 'A verificar...'
                    : 'Não ligada'}
                </span>
              </div>
              {dropboxDetail && (
                <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">{dropboxDetail}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={loadDropboxStatus}
                disabled={dropboxState === 'checking' || isDropboxBusy}
                className="h-9 px-3.5 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] hover:bg-[#E4E4DE] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#121212] dark:text-white inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${dropboxState === 'checking' ? 'animate-spin' : ''}`} />
                <span>Verificar estado</span>
              </button>
              <button
                type="button"
                onClick={handleConnectDropbox}
                disabled={isDropboxBusy}
                className="h-9 px-4 rounded-xl bg-[#FFD600] hover:brightness-105 text-[#101010] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{isDropboxBusy ? 'A iniciar...' : 'Conectar conta Dropbox'}</span>
              </button>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 text-xs text-[#575757] dark:text-[#A1A1A1]">
            Nota de transparência: Os contadores de downloads, reproduções e visitas iniciam a zero e reflectem exclusivamente acções registadas na plataforma. Os conteúdos iniciais marcados como [Demo] são demonstrativos. Para métricas globais em produção na Vercel, configure <code className="text-[#121212] dark:text-white">VITE_GA_MEASUREMENT_ID</code>.
          </div>
        </div>
      )}

      {/* TAB 2: ASSINATURA SONORA */}
      {activeTab === 'signature' && (
        <div className="space-y-6">
          {/* Intro Management */}
          <section className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">Ficheiro Oficial da Marca</p>
                <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                  Intro Oficial NIL-SON MUSIC
                </h2>
                <p className="text-xs text-[#575757] dark:text-[#A1A1A1] mt-0.5">
                  {introStatus?.available
                    ? `Activo (${introStatus.duration.toFixed(2)}s · ${(introStatus.size / 1024).toFixed(1)} KB · Origem: ${
                        introStatus.source === 'dropbox_official' ? 'Dropbox Oficial' : 'Carregamento Manual'
                      })`
                    : 'Intro não localizado no servidor — carregue o M4A manualmente ou sincronize do Dropbox.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {introStatus?.available && (
                  <button
                    type="button"
                    onClick={() => togglePreviewAudio('intro', apiUrl(introStatus.url))}
                    className="h-10 px-4 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs flex items-center gap-1.5"
                  >
                    {previewPlayingKey === 'intro' ? (
                      <>
                        <Pause className="w-4 h-4 fill-[#101010]" />
                        <span>Pausar Intro</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-[#101010]" />
                        <span>Ouvir Intro Actual</span>
                      </>
                    )}
                  </button>
                )}

                <label className="h-10 px-4 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] hover:bg-[#E4E4DE] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#121212] dark:text-white flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-4 h-4 text-[#8A6500] dark:text-[#FFD600]" />
                  <span>{isIntroLoading ? 'A carregar...' : 'Substituir Intro (M4A)'}</span>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadIntro(f);
                    }}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  onClick={handleFetchDropboxIntro}
                  disabled={isIntroLoading}
                  className="h-10 px-4 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] hover:bg-[#E4E4DE] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#121212] dark:text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  <RefreshCw className="w-4 h-4 text-[#8A6500] dark:text-[#FFD600]" />
                  <span>Sincronizar Dropbox Oficial</span>
                </button>
              </div>
            </div>
          </section>

          {/* Waveform Analyzer & 2-Point Mixer */}
          <section className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                  Processamento Automático FFmpeg (2 Inserções Inteligentes)
                </h2>
                <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
                  Analisa energia RMS, localiza 2 zonas instrumentais de baixa intensidade, mistura com transição suave e valida o MP3 final.
                </p>
              </div>
              {processingStateLabel && (
                <span className="px-3 py-1.5 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] border border-[#C79A00]/40 dark:border-[#FFD600]/40 text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">
                  Estado: {processingStateLabel}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                  Seleccionar Faixa do Catálogo
                </label>
                <select
                  value={selectedJobTrackId}
                  onChange={(e) => setSelectedJobTrackId(e.target.value)}
                  className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                >
                  {tracks.map((t) => (
                    <option key={t.id} value={t.id} className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">
                      {t.artist} — {t.title} ({t.signatureStatus})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                  Ou Carregar Novo Ficheiro de Áudio
                </label>
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => setCustomAudioFile(e.target.files?.[0] || null)}
                  className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-[#575757] dark:text-[#A1A1A1]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-[#8A6500] dark:text-[#FFD600]" />
                    Volume do Intro
                  </span>
                  <span className="font-mono-tabular text-[#8A6500] dark:text-[#FFD600]">
                    {Math.round(introVolume * 100)}%
                  </span>
                </label>
                <input
                  type="range"
                  min="0.3"
                  max="1.4"
                  step="0.05"
                  value={introVolume}
                  onChange={(e) => setIntroVolume(parseFloat(e.target.value))}
                  className="w-full h-2 mt-3 bg-black/15 dark:bg-white/15 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                  Ponto Manual 1 (segundos, opcional)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={manualP1}
                  onChange={(e) => setManualP1(e.target.value)}
                  placeholder="Automático via RMS"
                  className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                  Ponto Manual 2 (segundos, opcional)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={manualP2}
                  onChange={(e) => setManualP2(e.target.value)}
                  placeholder="Automático via RMS"
                  className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleRunSignatureProcessing(false)}
                  className="flex-1 h-10 px-4 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs hover:brightness-105"
                >
                  Analisar e Assinar (FFmpeg)
                </button>
                <button
                  type="button"
                  onClick={() => handleRunSignatureProcessing(true)}
                  className="h-10 px-3.5 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] hover:bg-[#E4E4DE] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#121212] dark:text-white"
                  title="Forçar reprocessamento"
                >
                  Reprocessar
                </button>
              </div>
            </div>

            {/* Active Job Waveform & A/B Inspection */}
            {activeJob && (
              <div className="p-5 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#121212] dark:text-white">
                      {activeJob.trackTitle} — {activeJob.artistName}
                    </p>
                    <p className="text-xs text-[#575757] dark:text-[#A1A1A1] font-mono-tabular">
                      Estado: <strong className="text-[#8A6500] dark:text-[#FFD600]">{activeJob.state}</strong> · Duração:{' '}
                      {activeJob.trackDurationSec.toFixed(1)}s · Pontos:{' '}
                      {activeJob.point1Sec !== null && activeJob.point2Sec !== null
                        ? `${activeJob.point1Sec}s e ${activeJob.point2Sec}s`
                        : 'Revisão manual necessária'}
                    </p>
                  </div>

                  {activeJob.approvedForPublish ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      Aprovado para Publicação
                    </span>
                  ) : (
                    activeJob.state === 'Concluído' && (
                      <button
                        type="button"
                        onClick={() => handleApproveJob(activeJob.trackId)}
                        className="h-9 px-4 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs"
                      >
                        Aprovar Versão Assinada
                      </button>
                    )
                  )}
                </div>

                {activeJob.manualReviewReason && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/50 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <span>{activeJob.manualReviewReason}</span>
                  </div>
                )}

                {activeJob.waveformBars.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="relative h-20 flex items-end gap-0.5 bg-white dark:bg-[#191919] rounded-xl p-2 border border-black/5 dark:border-white/5">
                      {activeJob.waveformBars.map((val, idx) => {
                        const barSec = (idx / activeJob.waveformBars.length) * activeJob.trackDurationSec;
                        const isMarker1 =
                          activeJob.point1Sec !== null &&
                          Math.abs(barSec - activeJob.point1Sec) < activeJob.trackDurationSec / 40;
                        const isMarker2 =
                          activeJob.point2Sec !== null &&
                          Math.abs(barSec - activeJob.point2Sec) < activeJob.trackDurationSec / 40;
                        const isMarked = isMarker1 || isMarker2;
                        return (
                          <div
                            key={idx}
                            title={`${barSec.toFixed(1)}s · Energia RMS ${Math.round(val * 100)}%`}
                            style={{ height: `${Math.max(10, Math.round(val * 100))}%` }}
                            className={`flex-1 rounded-sm ${isMarked ? 'bg-[#FFD600]' : 'bg-black/20 dark:bg-white/30'}`}
                          />
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-[#575757] dark:text-[#A1A1A1]">
                      Barras amarelas indicam os dois pontos de menor energia RMS onde a assinatura oficial NIL-SON MUSIC foi incorporada.
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  {activeJob.originalUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        togglePreviewAudio(`orig-${activeJob.trackId}`, activeJob.originalUrl!, true)
                      }
                      className="h-9 px-4 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] hover:bg-[#E4E4DE] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#121212] dark:text-white flex items-center gap-1.5"
                    >
                      {previewPlayingKey === `orig-${activeJob.trackId}` ? (
                        <Pause className="w-3.5 h-3.5 text-[#121212] dark:text-white" />
                      ) : (
                        <Play className="w-3.5 h-3.5 text-[#121212] dark:text-white" />
                      )}
                      <span>Ouvir Versão Original</span>
                    </button>
                  )}
                  {activeJob.signedUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        togglePreviewAudio(`sig-${activeJob.trackId}`, apiUrl(activeJob.signedUrl!))
                      }
                      className="h-9 px-4 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs flex items-center gap-1.5"
                    >
                      {previewPlayingKey === `sig-${activeJob.trackId}` ? (
                        <Pause className="w-3.5 h-3.5 fill-[#101010]" />
                      ) : (
                        <Play className="w-3.5 h-3.5 fill-[#101010]" />
                      )}
                      <span>Ouvir Versão Assinada (MP3 Final)</span>
                    </button>
                  )}
                </div>

                {activeJob.history.length > 0 && (
                  <div className="pt-2 border-t border-black/10 dark:border-white/10 space-y-1 max-h-36 overflow-y-auto text-[11px] text-[#575757] dark:text-[#A1A1A1]">
                    {activeJob.history.map((h, i) => (
                      <div key={i} className="flex items-center justify-between gap-2">
                        <span>
                          <strong className="text-[#121212] dark:text-white">{h.state}:</strong> {h.detail}
                        </span>
                        <span className="font-mono-tabular shrink-0">
                          {new Date(h.timestamp).toLocaleTimeString('pt-PT')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: MÚSICAS */}
      {activeTab === 'tracks' && (
        <div className="space-y-6">
          {/* Edit Track Drawer / Inline Card */}
          {editingTrack && (
            <form
              onSubmit={handleSaveEditedTrack}
              className="rounded-3xl bg-white dark:bg-[#191919] border border-[#C79A00]/40 dark:border-[#FFD600]/40 p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#8A6500] dark:text-[#FFD600]">
                  Editar Música: {editingTrack.title}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setEditingTrack(null);
                    setEditTrackCover(null);
                  }}
                  aria-label="Cancelar edição"
                  className="p-1.5 rounded-lg text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-[#121212] dark:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  value={editingTrack.title}
                  onChange={(e) => setEditingTrack({ ...editingTrack, title: e.target.value })}
                  placeholder="Título"
                  className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                />
                <input
                  type="text"
                  required
                  value={editingTrack.artist}
                  onChange={(e) => setEditingTrack({ ...editingTrack, artist: e.target.value })}
                  placeholder="Artista"
                  className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                />
                <select
                  value={editingTrack.genre}
                  onChange={(e) => setEditingTrack({ ...editingTrack, genre: e.target.value })}
                  className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                >
                  {genres.map((g) => (
                    <option key={g.id} value={g.name} className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">
                      {g.name}
                    </option>
                  ))}
                </select>
                <select
                  value={editingTrack.publicationStatus}
                  onChange={(e) =>
                    setEditingTrack({ ...editingTrack, publicationStatus: e.target.value as any })
                  }
                  className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                >
                  <option value="published">Publicado</option>
                  <option value="draft">Rascunho</option>
                  <option value="pending">Pendente</option>
                </select>
                <input
                  type="text"
                  value={editingTrack.producer || ''}
                  onChange={(e) => setEditingTrack({ ...editingTrack, producer: e.target.value })}
                  placeholder="Produtor"
                  className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                />
                <input
                  type="text"
                  value={editingTrack.composer || ''}
                  onChange={(e) => setEditingTrack({ ...editingTrack, composer: e.target.value })}
                  placeholder="Compositor"
                  className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                />
                <input
                  type="date"
                  value={editingTrack.releaseDate}
                  onChange={(e) => setEditingTrack({ ...editingTrack, releaseDate: e.target.value })}
                  className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                />
                <label className="h-10 px-3 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] border border-dashed border-black/20 dark:border-white/20 flex items-center text-xs text-[#575757] dark:text-[#A1A1A1] cursor-pointer truncate">
                  <span>{editTrackCover ? editTrackCover.name : 'Alterar Capa (JPG/PNG)'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setEditTrackCover(e.target.files?.[0] || null)}
                    className="sr-only"
                  />
                </label>
              </div>

              <textarea
                rows={2}
                value={editingTrack.description || ''}
                onChange={(e) => setEditingTrack({ ...editingTrack, description: e.target.value })}
                placeholder="Descrição..."
                className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl p-3 text-xs text-[#121212] dark:text-white outline-none resize-none"
              />

              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs"
                >
                  Guardar Alterações
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingTrack(null);
                    setEditTrackCover(null);
                  }}
                  className="h-10 px-4 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] text-xs text-[#121212] dark:text-white"
                >
                  Cancelar
                </button>
              </div>
            </form>
          )}

          {/* Add Track Form */}
          <form
            onSubmit={handlePublishTrackWithSignature}
            className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 sm:p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white flex items-center gap-2">
              <Plus className="w-5 h-5 text-[#8A6500] dark:text-[#FFD600]" />
              <span>Adicionar Música (Com Assinatura Sonora Obrigatória)</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <input
                type="text"
                required
                value={newTrackTitle}
                onChange={(e) => setNewTrackTitle(e.target.value)}
                placeholder="Título da música *"
                className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
              />
              <input
                type="text"
                required
                value={newTrackArtist}
                onChange={(e) => setNewTrackArtist(e.target.value)}
                placeholder="Nome artístico *"
                className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
              />
              <select
                value={newTrackGenre}
                onChange={(e) => setNewTrackGenre(e.target.value)}
                className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
              >
                {genres.map((g) => (
                  <option key={g.id} value={g.name} className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">
                    {g.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newTrackProducer}
                onChange={(e) => setNewTrackProducer(e.target.value)}
                placeholder="Produtor (opcional)"
                className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
              />
              <input
                type="text"
                value={newTrackComposer}
                onChange={(e) => setNewTrackComposer(e.target.value)}
                placeholder="Compositor (opcional)"
                className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
              />
            </div>

            <textarea
              rows={2}
              value={newTrackDesc}
              onChange={(e) => setNewTrackDesc(e.target.value)}
              placeholder="Descrição da faixa..."
              className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl p-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] resize-none"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="p-3 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] border border-dashed border-black/20 dark:border-white/20 cursor-pointer">
                <span className="text-[#121212] dark:text-white font-semibold block">Ficheiro de Áudio *</span>
                <span className="text-[#575757] dark:text-[#A1A1A1]">
                  {newTrackAudio ? newTrackAudio.name : 'Escolher áudio MP3/M4A/WAV'}
                </span>
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => setNewTrackAudio(e.target.files?.[0] || null)}
                  className="sr-only"
                />
              </label>

              <label className="p-3 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] border border-dashed border-black/20 dark:border-white/20 cursor-pointer">
                <span className="text-[#121212] dark:text-white font-semibold block">Capa (Opcional)</span>
                <span className="text-[#575757] dark:text-[#A1A1A1]">
                  {newTrackCover ? newTrackCover.name : 'Escolher imagem JPG/PNG'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setNewTrackCover(e.target.files?.[0] || null)}
                  className="sr-only"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={isAddingTrack}
              className="h-10 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs disabled:opacity-60"
            >
              {isAddingTrack ? 'A analisar e assinar via FFmpeg...' : 'Processar Assinatura e Publicar'}
            </button>
          </form>

          {/* Existing Tracks List */}
          <div className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-4 space-y-2">
            {tracks.map((track) => {
              const isThisPlaying = isPlaying && currentTrack?.id === track.id;
              return (
                <div
                  key={track.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-2xl bg-[#EFEFEA] dark:bg-[#202020] border border-black/5 dark:border-white/5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0">
                      <CoverArt src={track.coverUrl} alt={track.title} rounded="rounded-xl" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#121212] dark:text-white truncate">
                        {track.title} {track.isDemo ? '· [Demo]' : ''}
                      </p>
                      <p className="text-xs text-[#575757] dark:text-[#A1A1A1] truncate">
                        {track.artist} · {track.genre} · Assinatura: {track.signatureStatus} · {track.publicationStatus}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPlayToggle(track)}
                      className="h-9 px-3 rounded-xl bg-white dark:bg-[#191919] text-xs text-[#121212] dark:text-white flex items-center gap-1"
                    >
                      {isThisPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{isThisPlaying ? 'Pausar' : 'Ouvir'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditingTrack(track)}
                      className="h-9 px-3 rounded-xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 text-xs text-[#121212] dark:text-white flex items-center gap-1"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#8A6500] dark:text-[#FFD600]" />
                      <span>Editar</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedJobTrackId(track.id);
                        setActiveTab('signature');
                      }}
                      className="h-9 px-3 rounded-xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 text-xs text-[#8A6500] dark:text-[#FFD600]"
                    >
                      Assinatura
                    </button>

                    <button
                      type="button"
                      onClick={() => onSetFeaturedTrack(track.id)}
                      className={`h-9 px-3 rounded-xl text-xs font-semibold flex items-center gap-1 ${
                        track.isPromoted
                          ? 'bg-[#FFD600] text-[#101010]'
                          : 'bg-white dark:bg-[#191919] text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-[#121212] dark:text-white'
                      }`}
                    >
                      <Star className="w-3.5 h-3.5" />
                      <span>{track.isPromoted ? 'Promovida' : 'Promover'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteTrack(track.id)}
                      aria-label="Eliminar faixa"
                      className="h-9 w-9 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: SUBMISSÕES */}
      {activeTab === 'submissions' && (
        <div className="space-y-4">
          {pendingList.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-10 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-[#8A6500] dark:text-[#FFD600] mx-auto" />
              <p className="text-sm font-semibold text-[#121212] dark:text-white">Sem submissões pendentes</p>
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
                Novos envios recebidos através do formulário "Enviar Música" aparecerão aqui.
              </p>
            </div>
          ) : (
            pendingList.map((sub) => {
              const jobForSub = jobs.find((j) => j.trackId === sub.track.id);
              const isValidated =
                jobForSub?.state === 'Concluído' && Boolean(jobForSub.signedUrl);

              return (
                <div
                  key={sub.id}
                  className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 space-y-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0">
                        <CoverArt src={sub.track.coverUrl} alt={sub.track.title} rounded="rounded-xl" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-[#8A6500] dark:text-[#FFD600] font-semibold">
                          {sub.track.genre} · WhatsApp: {sub.submittedBy.whatsapp}
                        </p>
                        <h3 className="text-base font-bold text-[#121212] dark:text-white truncate">{sub.track.title}</h3>
                        <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
                          Artista: {sub.track.artist} · Submetido em{' '}
                          {new Date(sub.submittedAt).toLocaleDateString('pt-PT')}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {sub.track.audioUrl && (
                        <button
                          type="button"
                          onClick={() => onPlayToggle(sub.track)}
                          className="h-9 px-3 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] text-xs font-semibold text-[#121212] dark:text-white flex items-center gap-1.5"
                        >
                          <Play className="w-3.5 h-3.5 text-[#8A6500] dark:text-[#FFD600]" />
                          <span>Ouvir</span>
                        </button>
                      )}

                      <a
                        href={`https://wa.me/${sub.submittedBy.whatsapp.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 px-3 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] text-xs font-semibold text-[#121212] dark:text-white flex items-center gap-1.5"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-[#8A6500] dark:text-[#FFD600]" />
                        <span>WhatsApp</span>
                      </a>

                      {!isValidated ? (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const job = await processAudioSignature({
                                token: adminToken,
                                trackId: sub.track.id,
                                trackTitle: sub.track.title,
                                artistName: sub.track.artist,
                                sourceAudioPath: sub.track.originalAudioUrl,
                                introVolume,
                              });
                              setJobs((prev) => [job, ...prev.filter((j) => j.trackId !== job.trackId)]);
                              if (job.state === 'Concluído') {
                                onShowToast('Assinatura incorporada! Já pode aprovar e publicar.');
                              } else {
                                onShowToast(`Estado: ${job.state}`);
                              }
                            } catch (err: any) {
                              onShowToast(
                                err?.message ||
                                  'Anexe o áudio na aba Assinatura Sonora para incorporar as 2 assinaturas.'
                              );
                              setActiveTab('signature');
                            }
                          }}
                          className="h-9 px-4 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs"
                        >
                          Aplicar Assinatura Sonora
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onApproveSubmission(sub, jobForSub)}
                          className="h-9 px-4 rounded-xl bg-emerald-500 text-[#101010] font-semibold text-xs"
                        >
                          Aprovar e Publicar
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setRejectingId(sub.id)}
                        className="h-9 px-3 rounded-xl bg-red-50 dark:bg-red-950/60 text-red-800 dark:text-red-200 text-xs font-semibold"
                      >
                        Recusar
                      </button>
                    </div>
                  </div>

                  {rejectingId === sub.id && (
                    <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-black/10 dark:border-white/10">
                      <input
                        type="text"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Motivo da recusa..."
                        className="flex-1 h-9 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onRejectSubmission(sub.id, rejectReason);
                          setRejectingId(null);
                          setRejectReason('');
                        }}
                        className="h-9 px-4 rounded-xl bg-red-600 text-white text-xs font-semibold"
                      >
                        Confirmar
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 5: ARTISTAS & GÉNEROS */}
      {activeTab === 'artists' && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newArtistName.trim() && !editingArtist) return;

              if (editingArtist) {
                const avatarUrl = await resolveImageUpload(newArtistPhoto, editingArtist.avatarUrl);
                onUpdateArtist({
                  ...editingArtist,
                  avatarUrl,
                  coverUrl: avatarUrl,
                });
                setEditingArtist(null);
                setNewArtistPhoto(null);
                onShowToast('Perfil de artista atualizado!');
                return;
              }

              const slug = newArtistName
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/[^a-z0-9]+/g, '-');
              const photoUrl = await resolveImageUpload(newArtistPhoto, defaultCover);

              onAddArtist({
                id: `artist-${Date.now().toString(36)}`,
                slug,
                name: newArtistName.trim(),
                avatarUrl: photoUrl,
                coverUrl: photoUrl,
                monthlyListeners: 0,
                totalDownloads: 0,
                totalPlays: 0,
                bio: newArtistBio.trim() || 'Artista em destaque na NIL-SON MUSIC.',
                verified: true,
                genres: [newArtistGenre],
                socialLinks: {
                  instagram: newArtistInsta.trim() || undefined,
                  youtube: newArtistYoutube.trim() || undefined,
                },
              });
              setNewArtistName('');
              setNewArtistBio('');
              setNewArtistInsta('');
              setNewArtistYoutube('');
              setNewArtistPhoto(null);
              onShowToast('Artista adicionado ao catálogo!');
            }}
            className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                {editingArtist ? `Editar Artista: ${editingArtist.name}` : 'Novo Perfil de Artista'}
              </h2>
              {editingArtist && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingArtist(null);
                    setNewArtistPhoto(null);
                  }}
                  className="text-xs text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-[#121212] dark:text-white"
                >
                  Cancelar
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={editingArtist ? editingArtist.name : newArtistName}
                onChange={(e) =>
                  editingArtist
                    ? setEditingArtist({ ...editingArtist, name: e.target.value })
                    : setNewArtistName(e.target.value)
                }
                placeholder="Nome artístico *"
                className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
              <select
                value={editingArtist ? editingArtist.genres[0] || genres[0]?.name : newArtistGenre}
                onChange={(e) =>
                  editingArtist
                    ? setEditingArtist({ ...editingArtist, genres: [e.target.value] })
                    : setNewArtistGenre(e.target.value)
                }
                className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              >
                {genres.map((g) => (
                  <option key={g.id} value={g.name} className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">
                    {g.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={editingArtist ? editingArtist.socialLinks?.instagram || '' : newArtistInsta}
                onChange={(e) =>
                  editingArtist
                    ? setEditingArtist({
                        ...editingArtist,
                        socialLinks: { ...editingArtist.socialLinks, instagram: e.target.value },
                      })
                    : setNewArtistInsta(e.target.value)
                }
                placeholder="Link Instagram"
                className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
              <label className="h-10 px-3 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] border border-dashed border-black/20 dark:border-white/20 flex items-center text-xs text-[#575757] dark:text-[#A1A1A1] cursor-pointer truncate">
                <span>{newArtistPhoto ? newArtistPhoto.name : 'Fotografia (JPG/PNG)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setNewArtistPhoto(e.target.files?.[0] || null)}
                  className="sr-only"
                />
              </label>
            </div>
            <textarea
              rows={2}
              value={editingArtist ? editingArtist.bio : newArtistBio}
              onChange={(e) =>
                editingArtist
                  ? setEditingArtist({ ...editingArtist, bio: e.target.value })
                  : setNewArtistBio(e.target.value)
              }
              placeholder="Biografia curta do artista..."
              className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl p-3 text-xs text-[#121212] dark:text-white outline-none resize-none"
            />
            <button
              type="submit"
              className="h-10 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs"
            >
              {editingArtist ? 'Guardar Alterações do Artista' : 'Guardar Artista'}
            </button>
          </form>

          {/* Artists Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            {artists.map((a) => (
              <div
                key={a.id}
                className="p-3 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 text-center space-y-2"
              >
                <div className="w-16 h-16 rounded-full overflow-hidden mx-auto">
                  <CoverArt src={a.avatarUrl} alt={a.name} rounded="rounded-full" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#121212] dark:text-white truncate">{a.name}</p>
                  <p className="text-[11px] text-[#575757] dark:text-[#A1A1A1]">{a.genres[0]}</p>
                </div>
                <div className="flex items-center justify-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setEditingArtist(a)}
                    aria-label={`Editar ${a.name}`}
                    className="h-7 px-2.5 rounded-lg bg-[#EFEFEA] dark:bg-[#202020] text-[11px] text-[#121212] dark:text-white"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteArtist(a.id)}
                    aria-label={`Eliminar ${a.name}`}
                    className="h-7 w-7 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 flex items-center justify-center"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Gerir Categorias / Géneros */}
          <div className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">Gerir Categorias e Géneros</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newGenreName.trim()) return;
                const id = newGenreName
                  .toLowerCase()
                  .normalize('NFD')
                  .replace(/[\u0300-\u036f]/g, '')
                  .replace(/[^a-z0-9]+/g, '-');
                onUpsertGenre({
                  id,
                  name: newGenreName.trim(),
                  color: newGenreColor,
                  trackCount: 0,
                  description: newGenreDesc.trim() || undefined,
                  imageUrl: defaultCover,
                });
                setNewGenreName('');
                setNewGenreDesc('');
                onShowToast('Categoria/Género guardado!');
              }}
              className="grid grid-cols-1 sm:grid-cols-4 gap-3"
            >
              <input
                type="text"
                required
                value={newGenreName}
                onChange={(e) => setNewGenreName(e.target.value)}
                placeholder="Nome do género *"
                className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
              <input
                type="text"
                value={newGenreDesc}
                onChange={(e) => setNewGenreDesc(e.target.value)}
                placeholder="Descrição curta"
                className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
              <input
                type="color"
                value={newGenreColor}
                onChange={(e) => setNewGenreColor(e.target.value)}
                aria-label="Cor do cartão"
                className="h-10 w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl p-1 cursor-pointer"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs"
              >
                Adicionar Género
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
              {genres.map((g) => (
                <div
                  key={g.id}
                  style={{ backgroundColor: g.color }}
                  className="px-3 py-1.5 rounded-xl border border-black/15 dark:border-white/15 text-xs font-semibold text-white flex items-center gap-2"
                >
                  <span>{g.name}</span>
                  <button
                    type="button"
                    onClick={() => onDeleteGenre(g.id)}
                    aria-label={`Remover ${g.name}`}
                    className="text-white/70 hover:text-red-300"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: BLOG */}
      {activeTab === 'blog' && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();

              if (editingArticle) {
                const imgUrl = await resolveImageUpload(newArtImage, editingArticle.imageUrl);
                onUpdateArticle({ ...editingArticle, imageUrl: imgUrl });
                setEditingArticle(null);
                setNewArtImage(null);
                onShowToast('Artigo atualizado com sucesso!');
                return;
              }

              if (!newArtTitle.trim() || !newArtContent.trim()) return;
              const slug = newArtTitle
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/[^a-z0-9]+/g, '-');
              const imgUrl = await resolveImageUpload(newArtImage, defaultCover);

              onAddArticle({
                id: `art-${Date.now().toString(36)}`,
                slug,
                title: newArtTitle.trim(),
                excerpt:
                  newArtExcerpt.trim() || newArtContent.trim().slice(0, 140) + '...',
                content: newArtContent
                  .split('\n')
                  .map((p) => p.trim())
                  .filter(Boolean),
                imageUrl: imgUrl,
                author: adminName || 'Redacção NIL-SON MUSIC',
                category: newArtCategory,
                publishedAt: new Date().toISOString().slice(0, 10),
                readTime: '3 min',
                tags: newArtTags
                  .split(',')
                  .map((t) => t.trim())
                  .filter(Boolean),
              });
              setNewArtTitle('');
              setNewArtExcerpt('');
              setNewArtContent('');
              setNewArtTags('');
              setNewArtImage(null);
              onShowToast('Artigo publicado no blog!');
            }}
            className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                {editingArticle ? `Editar Artigo: ${editingArticle.title}` : 'Publicar Artigo no Blog'}
              </h2>
              {editingArticle && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingArticle(null);
                    setNewArtImage(null);
                  }}
                  className="text-xs text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-[#121212] dark:text-white"
                >
                  Cancelar
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={editingArticle ? editingArticle.title : newArtTitle}
                onChange={(e) =>
                  editingArticle
                    ? setEditingArticle({ ...editingArticle, title: e.target.value })
                    : setNewArtTitle(e.target.value)
                }
                placeholder="Título do artigo *"
                className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
              <select
                value={editingArticle ? editingArticle.category : newArtCategory}
                onChange={(e) =>
                  editingArticle
                    ? setEditingArticle({
                        ...editingArticle,
                        category: e.target.value as BlogCategory,
                      })
                    : setNewArtCategory(e.target.value as BlogCategory)
                }
                className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              >
                {BLOG_CATEGORIES.map((c) => (
                  <option key={c} value={c} className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">
                    {c}
                  </option>
                ))}
              </select>
              <label className="h-10 px-3 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] border border-dashed border-black/20 dark:border-white/20 flex items-center text-xs text-[#575757] dark:text-[#A1A1A1] cursor-pointer truncate">
                <span>{newArtImage ? newArtImage.name : 'Imagem de Capa (JPG/PNG)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setNewArtImage(e.target.files?.[0] || null)}
                  className="sr-only"
                />
              </label>
            </div>
            <input
              type="text"
              value={editingArticle ? editingArticle.excerpt : newArtExcerpt}
              onChange={(e) =>
                editingArticle
                  ? setEditingArticle({ ...editingArticle, excerpt: e.target.value })
                  : setNewArtExcerpt(e.target.value)
              }
              placeholder="Resumo do artigo"
              className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
            />
            <textarea
              rows={4}
              required
              value={editingArticle ? editingArticle.content.join('\n') : newArtContent}
              onChange={(e) =>
                editingArticle
                  ? setEditingArticle({
                      ...editingArticle,
                      content: e.target.value.split('\n').filter(Boolean),
                    })
                  : setNewArtContent(e.target.value)
              }
              placeholder="Conteúdo completo do artigo (separe parágrafos com Enter)..."
              className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl p-3 text-xs text-[#121212] dark:text-white outline-none resize-none"
            />
            <input
              type="text"
              value={editingArticle ? editingArticle.tags.join(', ') : newArtTags}
              onChange={(e) =>
                editingArticle
                  ? setEditingArticle({
                      ...editingArticle,
                      tags: e.target.value
                        .split(',')
                        .map((t) => t.trim())
                        .filter(Boolean),
                    })
                  : setNewArtTags(e.target.value)
              }
              placeholder="Etiquetas separadas por vírgula (ex: Afro House, Luanda)"
              className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
            />
            <button
              type="submit"
              className="h-10 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs"
            >
              {editingArticle ? 'Guardar Alterações do Artigo' : 'Publicar Artigo'}
            </button>
          </form>

          <div className="space-y-2">
            {articles.map((art) => (
              <div
                key={art.id}
                className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-[11px] text-[#8A6500] dark:text-[#FFD600]">
                    {art.category} · {art.publishedAt} {art.isDemo ? '· [Demo]' : ''}
                  </p>
                  <p className="text-sm font-bold text-[#121212] dark:text-white truncate">{art.title}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingArticle(art)}
                    aria-label="Editar artigo"
                    className="h-9 px-3 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] text-xs text-[#121212] dark:text-white flex items-center gap-1"
                  >
                    <Pencil className="w-3.5 h-3.5 text-[#8A6500] dark:text-[#FFD600]" />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteArticle(art.id)}
                    aria-label="Eliminar artigo"
                    className="h-9 w-9 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: ANÚNCIOS & SEO */}
      {activeTab === 'ads' && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (editingAd) {
                const imgUrl = await resolveImageUpload(newAdImage, editingAd.imageUrl || '');
                onUpsertAdBanner({
                  ...editingAd,
                  imageUrl: imgUrl || undefined,
                });
                setEditingAd(null);
                setNewAdImage(null);
                onShowToast('Anúncio atualizado!');
                return;
              }

              if (!newAdAdvertiser.trim() || !newAdHeadline.trim()) return;
              const imgUrl = await resolveImageUpload(newAdImage, '');

              onUpsertAdBanner({
                id: `ad-${Date.now().toString(36)}`,
                placement: newAdPlacement,
                advertiserName: newAdAdvertiser.trim(),
                headline: newAdHeadline.trim(),
                imageUrl: imgUrl || undefined,
                targetUrl: newAdUrl.trim() || '/enviar-musica',
                startDate: newAdStart,
                endDate: newAdEnd,
                active: true,
                ctaText: newAdCta.trim() || 'Ver Mais',
              });
              setNewAdAdvertiser('');
              setNewAdHeadline('');
              setNewAdImage(null);
              onShowToast('Espaço publicitário criado!');
            }}
            className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                {editingAd ? `Editar Anúncio: ${editingAd.advertiserName}` : 'Novo Anúncio / Patrocínio'}
              </h2>
              {editingAd && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingAd(null);
                    setNewAdImage(null);
                  }}
                  className="text-xs text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-[#121212] dark:text-white"
                >
                  Cancelar
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={editingAd ? editingAd.placement : newAdPlacement}
                onChange={(e) =>
                  editingAd
                    ? setEditingAd({ ...editingAd, placement: e.target.value as AdPlacement })
                    : setNewAdPlacement(e.target.value as AdPlacement)
                }
                className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              >
                {AD_PLACEMENTS.map((p) => (
                  <option key={p.id} value={p.id} className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">
                    {p.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={editingAd ? editingAd.advertiserName : newAdAdvertiser}
                onChange={(e) =>
                  editingAd
                    ? setEditingAd({ ...editingAd, advertiserName: e.target.value })
                    : setNewAdAdvertiser(e.target.value)
                }
                placeholder="Nome do anunciante *"
                className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
              <input
                type="text"
                value={editingAd ? editingAd.ctaText : newAdCta}
                onChange={(e) =>
                  editingAd
                    ? setEditingAd({ ...editingAd, ctaText: e.target.value })
                    : setNewAdCta(e.target.value)
                }
                placeholder="Texto do botão (ex: Saber Mais)"
                className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={editingAd ? editingAd.headline : newAdHeadline}
                onChange={(e) =>
                  editingAd
                    ? setEditingAd({ ...editingAd, headline: e.target.value })
                    : setNewAdHeadline(e.target.value)
                }
                placeholder="Mensagem da campanha *"
                className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
              <input
                type="text"
                value={editingAd ? editingAd.targetUrl : newAdUrl}
                onChange={(e) =>
                  editingAd
                    ? setEditingAd({ ...editingAd, targetUrl: e.target.value })
                    : setNewAdUrl(e.target.value)
                }
                placeholder="URL de destino (/enviar-musica ou https://...)"
                className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
              <input
                type="date"
                value={editingAd ? editingAd.startDate : newAdStart}
                onChange={(e) =>
                  editingAd
                    ? setEditingAd({ ...editingAd, startDate: e.target.value })
                    : setNewAdStart(e.target.value)
                }
                aria-label="Data de início"
                className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
              <input
                type="date"
                value={editingAd ? editingAd.endDate : newAdEnd}
                onChange={(e) =>
                  editingAd
                    ? setEditingAd({ ...editingAd, endDate: e.target.value })
                    : setNewAdEnd(e.target.value)
                }
                aria-label="Data de fim"
                className="h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="h-10 px-4 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] border border-dashed border-black/20 dark:border-white/20 flex items-center text-xs text-[#575757] dark:text-[#A1A1A1] cursor-pointer">
                <span>{newAdImage ? newAdImage.name : 'Imagem do Banner (Opcional)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setNewAdImage(e.target.files?.[0] || null)}
                  className="sr-only"
                />
              </label>
              <button
                type="submit"
                className="h-10 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs"
              >
                {editingAd ? 'Guardar Alterações' : 'Guardar Anúncio'}
              </button>
            </div>
          </form>

          {/* Existing Ads */}
          <div className="space-y-2">
            {adBanners.map((b) => (
              <div
                key={b.id}
                className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-[11px] text-[#8A6500] dark:text-[#FFD600]">
                    {b.placement} · {b.advertiserName} · {b.startDate} até {b.endDate}
                  </p>
                  <p className="text-sm font-semibold text-[#121212] dark:text-white truncate">{b.headline}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingAd(b)}
                    className="h-8 px-3 rounded-lg bg-[#EFEFEA] dark:bg-[#202020] text-xs text-[#121212] dark:text-white flex items-center gap-1"
                  >
                    <Pencil className="w-3 h-3 text-[#8A6500] dark:text-[#FFD600]" />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpsertAdBanner({ ...b, active: !b.active })}
                    className={`h-8 px-3 rounded-lg text-xs font-semibold ${
                      b.active ? 'bg-[#FFD600] text-[#101010]' : 'bg-[#EFEFEA] dark:bg-[#202020] text-[#575757] dark:text-[#A1A1A1]'
                    }`}
                  >
                    {b.active ? 'Activo' : 'Inactivo'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteAdBanner(b.id)}
                    aria-label="Eliminar anúncio"
                    className="h-8 w-8 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Integrations & SEO Config Status */}
          <div className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-[#121212] dark:text-white">
              Estado de Integrações (Variáveis de Ambiente Vercel)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] flex items-center justify-between">
                <span className="text-[#575757] dark:text-[#A1A1A1]">Worker FFmpeg Externo (VITE_AUDIO_WORKER_URL)</span>
                <span className={envFlags.workerUrl ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-amber-800 dark:text-amber-300'}>
                  {envFlags.workerUrl ? 'Configurado' : 'Modo Local'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] flex items-center justify-between">
                <span className="text-[#575757] dark:text-[#A1A1A1]">Google Analytics 4 (VITE_GA_MEASUREMENT_ID)</span>
                <span className={envFlags.ga4 ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-[#575757] dark:text-[#A1A1A1]'}>
                  {envFlags.ga4 ? 'Configurado' : 'Pendente'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] flex items-center justify-between">
                <span className="text-[#575757] dark:text-[#A1A1A1]">Google AdSense (VITE_ADSENSE_CLIENT_ID)</span>
                <span className={envFlags.adsense ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-[#575757] dark:text-[#A1A1A1]'}>
                  {envFlags.adsense ? 'Configurado' : 'Pendente'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] flex items-center justify-between">
                <span className="text-[#575757] dark:text-[#A1A1A1]">Search Console (VITE_GOOGLE_SITE_VERIFICATION)</span>
                <span className={envFlags.gsc ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-[#575757] dark:text-[#A1A1A1]'}>
                  {envFlags.gsc ? 'Configurado' : 'Pendente'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#575757] dark:text-[#A1A1A1] pt-1">
              <a
                href="/sitemap.xml"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#8A6500] dark:text-[#FFD600] inline-flex items-center gap-1"
              >
                <span>/sitemap.xml</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href="/robots.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#8A6500] dark:text-[#FFD600] inline-flex items-center gap-1"
              >
                <span>/robots.txt</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* TAB: CONTAS & MODERAÇÃO DE ARTISTAS / OUVINTES */}
      {activeTab === 'accounts' && (
        <div className="space-y-6">
          {/* Summary KPI Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10">
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Ouvintes Registados</p>
              <p className="font-mono-tabular text-2xl font-bold text-[#121212] dark:text-white mt-1">
                {mergedListeners.length}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10">
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Perfis de Artistas</p>
              <p className="font-mono-tabular text-2xl font-bold text-[#121212] dark:text-white mt-1">
                {mergedArtistsForMod.length}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10">
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Artistas Pendentes</p>
              <p className="font-mono-tabular text-2xl font-bold text-[#8A6500] dark:text-[#FFD600] mt-1">
                {pendingArtistsCount}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10">
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Contas / Perfis Suspensos</p>
              <p className="font-mono-tabular text-2xl font-bold text-red-600 dark:text-red-400 mt-1">
                {mergedArtistsForMod.filter((a) => a.moderationStatus === 'suspended').length +
                  mergedListeners.filter((l) => l.accountStatus === 'suspended').length}
              </p>
            </div>
          </div>

          {/* Filters & Refresh */}
          <div className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-[#8A6500] dark:text-[#FFD600]" />
                <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                  Gestão de Artistas ({filteredModerationArtists.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={loadAdminOverview}
                disabled={isLoadingOverview}
                className="h-9 px-3.5 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] hover:bg-[#E4E4DE] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#121212] dark:text-white inline-flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingOverview ? 'animate-spin' : ''}`} />
                <span>Actualizar Dados</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
              <input
                type="text"
                value={filterArtistName}
                onChange={(e) => setFilterArtistName(e.target.value)}
                placeholder="Nome artístico..."
                aria-label="Pesquisar por nome artístico"
                className="h-10 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
              />

              <select
                value={filterGenre}
                onChange={(e) => setFilterGenre(e.target.value)}
                aria-label="Filtrar por género"
                className="h-10 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
              >
                <option value="Todos">Todos os Géneros</option>
                {ALL_MUSIC_GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={filterCity}
                onChange={(e) => setFilterCity(e.target.value)}
                placeholder="Cidade / Localização..."
                className="h-10 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
              />

              <select
                value={filterModStatus}
                onChange={(e) => setFilterModStatus(e.target.value as any)}
                aria-label="Filtrar por estado"
                className="h-10 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
              >
                <option value="all">Todos os Estados</option>
                <option value="pending">Pendente</option>
                <option value="approved">Aprovado</option>
                <option value="rejected">Rejeitado</option>
                <option value="suspended">Suspenso</option>
              </select>

              <button
                type="button"
                onClick={() => setFilterBookingActive((v) => (v === 'all' ? 'yes' : 'all'))}
                className={`h-10 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                  filterBookingActive === 'yes'
                    ? 'bg-[#FFD600] text-[#101010] border-[#FFD600]'
                    : 'bg-[#F5F5F2] dark:bg-[#101010] text-[#575757] dark:text-[#A1A1A1] border-black/10 dark:border-white/10 hover:text-[#121212] dark:hover:text-[#121212] dark:text-white'
                }`}
              >
                Booking Activo
              </button>

              <button
                type="button"
                onClick={() => setFilterShowAvail((v) => (v === 'all' ? 'yes' : 'all'))}
                className={`h-10 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                  filterShowAvail === 'yes'
                    ? 'bg-[#FFD600] text-[#101010] border-[#FFD600]'
                    : 'bg-[#F5F5F2] dark:bg-[#101010] text-[#575757] dark:text-[#A1A1A1] border-black/10 dark:border-white/10 hover:text-[#121212] dark:hover:text-[#121212] dark:text-white'
                }`}
              >
                Disponível Shows
              </button>

              <button
                type="button"
                onClick={() => setFilterFeatOpen((v) => (v === 'all' ? 'yes' : 'all'))}
                className={`h-10 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                  filterFeatOpen === 'yes'
                    ? 'bg-[#FFD600] text-[#101010] border-[#FFD600]'
                    : 'bg-[#F5F5F2] dark:bg-[#101010] text-[#575757] dark:text-[#A1A1A1] border-black/10 dark:border-white/10 hover:text-[#121212] dark:hover:text-[#121212] dark:text-white'
                }`}
              >
                Aberto a Feats
              </button>
            </div>

            <div className="space-y-3 pt-2">
              {filteredModerationArtists.length === 0 ? (
                <p className="text-xs text-[#575757] dark:text-[#A1A1A1] py-6 text-center">
                  Nenhum artista corresponde aos filtros aplicados.
                </p>
              ) : (
                filteredModerationArtists.map((artist) => {
                  const status: AccountModerationStatus = artist.moderationStatus || 'approved';
                  return (
                    <div
                      key={artist.id}
                      className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <CoverArt
                          src={artist.avatarUrl || defaultCover}
                          alt={artist.name}
                          size="sm"
                          rounded="rounded-full"
                        />
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-bold text-[#121212] dark:text-white truncate">{artist.name}</p>
                            {artist.artistType && (
                              <span className="text-[11px] text-[#575757] dark:text-[#A1A1A1]">· {artist.artistType}</span>
                            )}
                            {artist.verified && (
                              <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
                                Verificado
                              </span>
                            )}
                            {artist.isFeatured && (
                              <span className="text-[10px] font-bold uppercase text-[#8A6500] dark:text-[#FFD600]">
                                Destaque
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#575757] dark:text-[#A1A1A1] truncate">
                            {artist.genres.join(', ')} ·{' '}
                            {[artist.city, artist.country].filter(Boolean).join(', ') ||
                              artist.location ||
                              'Angola'}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span
                              className={`font-semibold ${
                                status === 'approved'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : status === 'pending'
                                  ? 'text-[#8A6500] dark:text-[#FFD600]'
                                  : 'text-red-600 dark:text-red-400'
                              }`}
                            >
                              Estado: {status.toUpperCase()}
                            </span>
                            {artist.booking?.availableForBooking && (
                              <span className="text-[#575757] dark:text-[#A1A1A1]">· Booking</span>
                            )}
                            {artist.showAvailability?.availableForShows && (
                              <span className="text-[#575757] dark:text-[#A1A1A1]">· Shows</span>
                            )}
                            {artist.collaborations &&
                              artist.collaborations.availableForCollabs !== 'Não' && (
                                <span className="text-[#575757] dark:text-[#A1A1A1]">
                                  · Feats ({artist.collaborations.availableForCollabs})
                                </span>
                              )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setInspectingArtist(artist)}
                          className="h-8 px-3 rounded-lg bg-[#EFEFEA] dark:bg-[#202020] hover:bg-[#E4E4DE] dark:hover:bg-[#2a2a2a] text-xs font-semibold text-[#121212] dark:text-white inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Ficha</span>
                        </button>
                        {status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleModerateArtist(artist, { moderationStatus: 'approved' })
                            }
                            className="h-8 px-3 rounded-lg bg-emerald-50 dark:bg-emerald-500/20 hover:bg-emerald-100 dark:hover:bg-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold"
                          >
                            Aprovar
                          </button>
                        )}
                        {status === 'pending' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleModerateArtist(artist, { moderationStatus: 'rejected' })
                            }
                            className="h-8 px-3 rounded-lg bg-red-50 dark:bg-red-950/60 hover:bg-red-100 dark:hover:bg-red-950 text-red-700 dark:text-red-300 text-xs font-semibold"
                          >
                            Rejeitar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleModerateArtist(artist, {
                              moderationStatus: status === 'suspended' ? 'approved' : 'suspended',
                            })
                          }
                          className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1 ${
                            status === 'suspended'
                              ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                              : 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950'
                          }`}
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>{status === 'suspended' ? 'Reactivar' : 'Suspender'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleModerateArtist(artist, { isFeatured: !artist.isFeatured })
                          }
                          className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1 ${
                            artist.isFeatured
                              ? 'bg-[#FFD600] text-[#101010]'
                              : 'bg-[#EFEFEA] dark:bg-[#202020] text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-[#121212] dark:text-white'
                          }`}
                        >
                          <Star className="w-3.5 h-3.5" />
                          <span>{artist.isFeatured ? 'Em Destaque' : 'Destacar'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleModerateArtist(artist, { verified: !artist.verified })
                          }
                          className={`h-8 px-3 rounded-lg text-xs font-semibold ${
                            artist.verified
                              ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                              : 'bg-[#EFEFEA] dark:bg-[#202020] text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-[#121212] dark:text-white'
                          }`}
                        >
                          {artist.verified ? 'Verificado' : 'Verificar'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Listener Accounts Management */}
          <div className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
              Contas de Ouvintes ({mergedListeners.length})
            </h2>
            {mergedListeners.length === 0 ? (
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
                Ainda não existem contas de ouvintes registadas neste servidor.
              </p>
            ) : (
              <div className="space-y-2.5">
                {mergedListeners.map((listener) => {
                  const isSuspended = listener.accountStatus === 'suspended';
                  return (
                    <div
                      key={listener.id}
                      className="p-3.5 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#121212] dark:text-white truncate">{listener.name}</p>
                        <p className="text-xs text-[#575757] dark:text-[#A1A1A1] truncate">
                          {listener.email} · {listener.country || 'Angola'} ·{' '}
                          <span className={isSuspended ? 'text-red-600 dark:text-red-400 font-semibold' : 'text-emerald-700 dark:text-emerald-400'}>
                            {isSuspended ? 'Suspenso' : 'Activo'}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleListenerStatus(listener)}
                        className={`h-8 px-3.5 rounded-lg text-xs font-semibold shrink-0 ${
                          isSuspended
                            ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                            : 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950'
                        }`}
                      >
                        {isSuspended ? 'Reactivar Conta' : 'Suspender Conta'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: BOOKING, FEATS & DENÚNCIAS */}
      {activeTab === 'opportunities' && (
        <div className="space-y-6">
          {/* Denúncias */}
          <div className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Flag className="w-5 h-5 text-red-600 dark:text-red-400" />
                <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                  Denúncias de Perfis ({mergedReports.length})
                </h2>
              </div>
              <span className="text-xs text-[#575757] dark:text-[#A1A1A1]">{openReportsCount} em aberto</span>
            </div>

            {mergedReports.length === 0 ? (
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Nenhuma denúncia registada.</p>
            ) : (
              <div className="space-y-3">
                {mergedReports.map((rep) => {
                  const targetArt = mergedArtistsForMod.find((a) => a.id === rep.targetArtistId);
                  return (
                    <div
                      key={rep.id}
                      className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 space-y-2.5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#121212] dark:text-white">
                            Alvo: {rep.targetArtistName} ·{' '}
                            <span className="text-[#8A6500] dark:text-[#FFD600]">{rep.reason}</span>
                          </p>
                          <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
                            Enviado por {rep.reporterName} · {rep.createdAt.slice(0, 10)} · Estado:{' '}
                            <span
                              className={
                                rep.status === 'open'
                                  ? 'text-amber-800 dark:text-amber-300 font-semibold'
                                  : 'text-emerald-700 dark:text-emerald-400'
                              }
                            >
                              {rep.status.toUpperCase()}
                            </span>
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {rep.status === 'open' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleResolveReport(rep, 'resolved')}
                                className="h-8 px-3 rounded-lg bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-semibold"
                              >
                                Resolver
                              </button>
                              <button
                                type="button"
                                onClick={() => handleResolveReport(rep, 'dismissed')}
                                className="h-8 px-3 rounded-lg bg-[#EFEFEA] dark:bg-[#202020] text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-[#121212] dark:text-white text-xs font-semibold"
                              >
                                Arquivar
                              </button>
                            </>
                          )}
                          {targetArt && targetArt.moderationStatus !== 'suspended' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleModerateArtist(targetArt, { moderationStatus: 'suspended' })
                              }
                              className="h-8 px-3 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 text-xs font-semibold"
                            >
                              Suspender Artista
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-[#2A2A2A] dark:text-[#121212] dark:text-white/80 leading-relaxed">{rep.details}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Booking Requests */}
          <div className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-[#8A6500] dark:text-[#FFD600]" />
              <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                Pedidos de Booking & Shows ({mergedBookings.length})
              </h2>
            </div>
            {mergedBookings.length === 0 ? (
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Sem pedidos de booking registados.</p>
            ) : (
              <div className="space-y-3">
                {mergedBookings.map((b) => (
                  <div
                    key={b.id}
                    className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#121212] dark:text-white">
                        {b.requesterName}
                        {b.companyName ? ` (${b.companyName})` : ''} → {b.targetArtistName}
                      </p>
                      <span className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">
                        {b.status.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
                      {b.eventType} · {b.eventDate} · {b.city}, {b.country} · Local: {b.venue}
                      {b.estimatedBudget ? ` · Orçamento: ${b.estimatedBudget}` : ''}
                    </p>
                    <p className="text-xs text-[#2A2A2A] dark:text-[#121212] dark:text-white/80">{b.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Feat Proposals */}
          <div className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Handshake className="w-5 h-5 text-[#8A6500] dark:text-[#FFD600]" />
              <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                Propostas de Colaboração / Feat ({mergedFeats.length})
              </h2>
            </div>
            {mergedFeats.length === 0 ? (
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Sem propostas de feat registadas.</p>
            ) : (
              <div className="space-y-3">
                {mergedFeats.map((f) => (
                  <div
                    key={f.id}
                    className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#121212] dark:text-white">
                        {f.artistName} → {f.targetArtistName} · {f.projectTitle}
                      </p>
                      <span className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">
                        {f.status.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
                      {f.collabType} · {f.genre} · Condições: {f.proposedConditions}
                      {f.deadline ? ` · Prazo: ${f.deadline}` : ''}
                    </p>
                    <p className="text-xs text-[#2A2A2A] dark:text-[#121212] dark:text-white/80">{f.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal de Inspecção da Ficha Completa do Artista (6 Etapas) */}
      {inspectingArtist && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setInspectingArtist(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-black/10 dark:border-white/10 pb-4">
              <div className="flex items-center gap-3.5">
                <CoverArt
                  src={inspectingArtist.avatarUrl || defaultCover}
                  alt={inspectingArtist.name}
                  size="md"
                  rounded="rounded-full"
                />
                <div>
                  <h3 className="font-display text-xl font-bold text-[#121212] dark:text-white">
                    {inspectingArtist.name}
                  </h3>
                  <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
                    {inspectingArtist.civilName ? `Nome civil: ${inspectingArtist.civilName} · ` : ''}
                    {inspectingArtist.artistType || 'Artista'} ·{' '}
                    {[inspectingArtist.city, inspectingArtist.province, inspectingArtist.country]
                      .filter(Boolean)
                      .join(', ') || inspectingArtist.location || 'Angola'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectingArtist(null)}
                className="min-h-[36px] min-w-[36px] rounded-xl bg-[#EFEFEA] dark:bg-[#202020] text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-[#121212] dark:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] space-y-1.5">
                <p className="font-bold text-[#8A6500] dark:text-[#FFD600]">Perfil Musical</p>
                <p className="text-[#121212] dark:text-white">
                  Géneros: {inspectingArtist.genres.join(', ')}
                  {inspectingArtist.secondaryGenres?.length
                    ? ` (+ ${inspectingArtist.secondaryGenres.join(', ')})`
                    : ''}
                </p>
                {inspectingArtist.languages?.length ? (
                  <p className="text-[#575757] dark:text-[#A1A1A1]">
                    Idiomas: {inspectingArtist.languages.join(', ')}
                  </p>
                ) : null}
                {inspectingArtist.careerStartYear && (
                  <p className="text-[#575757] dark:text-[#A1A1A1]">
                    Início de carreira: {inspectingArtist.careerStartYear}
                  </p>
                )}
                {inspectingArtist.influences && (
                  <p className="text-[#575757] dark:text-[#A1A1A1]">Influências: {inspectingArtist.influences}</p>
                )}
                {inspectingArtist.achievements && (
                  <p className="text-[#575757] dark:text-[#A1A1A1]">Conquistas: {inspectingArtist.achievements}</p>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] space-y-1.5">
                <p className="font-bold text-[#8A6500] dark:text-[#FFD600]">Booking & Privacidade</p>
                <p className="text-[#121212] dark:text-white">
                  Booking activo: {inspectingArtist.booking?.availableForBooking ? 'Sim' : 'Não'}
                </p>
                {inspectingArtist.booking?.managerName && (
                  <p className="text-[#575757] dark:text-[#A1A1A1]">Manager: {inspectingArtist.booking.managerName}</p>
                )}
                {inspectingArtist.booking?.agencyName && (
                  <p className="text-[#575757] dark:text-[#A1A1A1]">Agência: {inspectingArtist.booking.agencyName}</p>
                )}
                {inspectingArtist.booking?.professionalWhatsapp && (
                  <p className="text-[#575757] dark:text-[#A1A1A1]">
                    WhatsApp: {inspectingArtist.booking.professionalWhatsapp}
                  </p>
                )}
                {inspectingArtist.booking?.bookingEmail && (
                  <p className="text-[#575757] dark:text-[#A1A1A1]">E-mail: {inspectingArtist.booking.bookingEmail}</p>
                )}
                {inspectingArtist.booking?.minimumFee ? (
                  <p className="text-[#575757] dark:text-[#A1A1A1]">
                    Cachê mín.: {inspectingArtist.booking.minimumFee.toLocaleString('pt-PT')}{' '}
                    {inspectingArtist.booking.currency}
                  </p>
                ) : null}
              </div>

              <div className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] space-y-1.5">
                <p className="font-bold text-[#8A6500] dark:text-[#FFD600]">Disponibilidade para Shows</p>
                <p className="text-[#121212] dark:text-white">
                  Disponível:{' '}
                  {inspectingArtist.showAvailability?.availableForShows ? 'Sim' : 'Não'}
                </p>
                {inspectingArtist.showAvailability?.showTypes?.length ? (
                  <p className="text-[#575757] dark:text-[#A1A1A1]">
                    Formatos: {inspectingArtist.showAvailability.showTypes.join(', ')}
                  </p>
                ) : null}
                {inspectingArtist.showAvailability?.averageDuration && (
                  <p className="text-[#575757] dark:text-[#A1A1A1]">
                    Duração média: {inspectingArtist.showAvailability.averageDuration}
                  </p>
                )}
                {inspectingArtist.showAvailability?.technicalRequirements && (
                  <p className="text-[#575757] dark:text-[#A1A1A1]">
                    Rider técnico: {inspectingArtist.showAvailability.technicalRequirements}
                  </p>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] space-y-1.5">
                <p className="font-bold text-[#8A6500] dark:text-[#FFD600]">Colaborações & Feats</p>
                <p className="text-[#121212] dark:text-white">
                  Disponível: {inspectingArtist.collaborations?.availableForCollabs || 'N/A'}
                </p>
                {inspectingArtist.collaborations?.collabTypes?.length ? (
                  <p className="text-[#575757] dark:text-[#A1A1A1]">
                    Tipos: {inspectingArtist.collaborations.collabTypes.join(', ')}
                  </p>
                ) : null}
                {inspectingArtist.collaborations?.conditions && (
                  <p className="text-[#575757] dark:text-[#A1A1A1]">
                    Condições: {inspectingArtist.collaborations.conditions}
                  </p>
                )}
                {inspectingArtist.collaborations?.collabContact && (
                  <p className="text-[#575757] dark:text-[#A1A1A1]">
                    Contacto Feats: {inspectingArtist.collaborations.collabContact}
                  </p>
                )}
              </div>
            </div>

            {inspectingArtist.bio && (
              <div className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] text-xs text-[#1A1A1A] dark:text-[#121212] dark:text-white/90 leading-relaxed">
                <p className="font-bold text-[#8A6500] dark:text-[#FFD600] mb-1">Biografia</p>
                {inspectingArtist.bio}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-black/10 dark:border-white/10">
              {onSelectArtistPublic && (
                <button
                  type="button"
                  onClick={() => {
                    const id = inspectingArtist.id;
                    setInspectingArtist(null);
                    onSelectArtistPublic(id);
                  }}
                  className="h-9 px-4 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] text-xs font-semibold text-[#121212] dark:text-white hover:bg-[#E4E4DE] dark:hover:bg-[#2a2a2a]"
                >
                  Abrir Perfil Público
                </button>
              )}
              <div className="flex flex-wrap gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() =>
                    handleModerateArtist(inspectingArtist, { moderationStatus: 'approved' })
                  }
                  className="h-9 px-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-semibold"
                >
                  Aprovar Perfil
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleModerateArtist(inspectingArtist, { moderationStatus: 'suspended' })
                  }
                  className="h-9 px-4 rounded-xl bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 text-xs font-semibold"
                >
                  Suspender Perfil
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
