import React, { useState, useEffect } from 'react';
import {
  Headphones,
  Mic2,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Upload,
  Save,
  Lock,
  Mail,
  User,
  Calendar,
  MapPin,
  Briefcase,
  Handshake,
  Globe,
} from 'lucide-react';
import {
  UserSession,
  Artist,
  ArtistOnboardingDraft,
  ArtistType,
} from '../../types';
import {
  ALL_MUSIC_GENRES,
  ARTIST_TYPES_LIST,
  EVENT_TYPES_LIST,
  SHOW_TYPES_LIST,
  COLLAB_TYPES_LIST,
  LANGUAGES_LIST,
  COUNTRIES_LIST,
} from '../../data/mockData';
import {
  registerUserAccount,
  loginUserAccount,
  uploadUserImage,
  saveArtistProfileServer,
} from '../../services/api';
import { syncUserToFirebase, syncArtistProfileToFirebase } from '../../services/firebase';
import defaultCover from '../../assets/images/cover_nilo_vibe_1796017081553.jpg';

const DRAFT_STORAGE_KEY = 'nilson_artist_onboarding_draft';
const LOCAL_ACCOUNTS_KEY = 'nilson_accounts';

type OnboardingFlowMode =
  | 'choose-role'
  | 'login'
  | 'register-listener'
  | 'register-artist'
  | 'legacy-migrate';

const EMPTY_ARTIST_DRAFT: ArtistOnboardingDraft = {
  step: 1,
  artistName: '',
  civilName: '',
  avatarUrl: '',
  coverUrl: '',
  country: 'Angola',
  province: '',
  city: '',
  birthDate: '',
  languages: ['Português'],
  artistType: 'Cantor',
  bio: '',
  primaryGenre: 'Afro House',
  secondaryGenres: [],
  careerStartYear: '',
  styleDescription: '',
  influences: '',
  achievements: '',
  featuredDiscography: '',
  availableForBooking: true,
  managerName: '',
  agencyName: '',
  professionalWhatsapp: '',
  bookingEmail: '',
  bookingCountries: 'Angola',
  bookingCities: 'Luanda',
  eventTypes: ['Shows ao vivo', 'Festivais'].filter((x) => EVENT_TYPES_LIST.includes(x)),
  minimumFee: '',
  currency: 'AOA',
  negotiableOrConsult: true,
  showPublicWhatsapp: false,
  showPublicEmail: false,
  showBookingPublicly: true,
  showPricesPublicly: false,
  availableForShows: true,
  showTypes: ['Shows ao vivo', 'Festivais'],
  averageDuration: '1h00',
  teamDescription: '',
  technicalRequirements: '',
  transportAndLodging: '',
  preferredRegions: 'Angola e PALOP',
  showNotes: '',
  availableForCollabs: 'Sim',
  collabTypes: ['Feat vocal', 'Participação em músicas'],
  collabGenres: ['Afro House'],
  collabLocations: 'Angola',
  collabConditions: 'Depende do artista',
  collabContact: '',
  collabNotes: '',
  instagram: '',
  facebook: '',
  tiktok: '',
  youtube: '',
  spotify: '',
  audiomack: '',
  soundcloud: '',
  website: '',
  videoclipsText: '',
  releasedMusicLinksText: '',
  email: '',
  acceptedTerms: false,
  updatedAt: '',
};

const ARTIST_STEPS = [
  { num: 1, title: 'Identidade Artística' },
  { num: 2, title: 'Perfil Musical' },
  { num: 3, title: 'Booking Profissional' },
  { num: 4, title: 'Disponibilidade Shows' },
  { num: 5, title: 'Colaborações / Feats' },
  { num: 6, title: 'Portfólio e Redes' },
];

interface AuthOnboardingViewProps {
  initialMode?: 'choose-role' | 'login' | 'register-listener' | 'register-artist';
  legacySessionToMigrate?: UserSession | null;
  onAuthComplete: (params: {
    session: UserSession;
    token: string | null;
    artistProfile?: Artist | null;
    isNewRegistration?: boolean;
  }) => void;
  onShowToast: (msg: string) => void;
  onBack: () => void;
}

export const AuthOnboardingView: React.FC<AuthOnboardingViewProps> = ({
  initialMode = 'choose-role',
  legacySessionToMigrate = null,
  onAuthComplete,
  onShowToast,
  onBack,
}) => {
  const [flowMode, setFlowMode] = useState<OnboardingFlowMode>(
    legacySessionToMigrate ? 'legacy-migrate' : initialMode
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Login State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Listener Registration State
  const [listenerName, setListenerName] = useState(legacySessionToMigrate?.name || '');
  const [listenerEmail, setListenerEmail] = useState(legacySessionToMigrate?.email || '');
  const [listenerPassword, setListenerPassword] = useState('');
  const [listenerConfirm, setListenerConfirm] = useState('');
  const [listenerCountry, setListenerCountry] = useState('Angola');
  const [listenerAvatarUrl, setListenerAvatarUrl] = useState('');
  const [listenerGenres, setListenerGenres] = useState<string[]>(['Afro House', 'Kizomba']);

  // 6-Step Artist Registration State (loads saved draft automatically)
  const [draft, setDraft] = useState<ArtistOnboardingDraft>(() => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        return { ...EMPTY_ARTIST_DRAFT, ...JSON.parse(raw) };
      }
    } catch {}
    return {
      ...EMPTY_ARTIST_DRAFT,
      artistName: legacySessionToMigrate?.name || '',
      email: legacySessionToMigrate?.email || '',
      professionalWhatsapp: legacySessionToMigrate?.whatsapp || '',
    };
  });
  const [artistPassword, setArtistPassword] = useState('');
  const [artistConfirm, setArtistConfirm] = useState('');
  const [uploadingField, setUploadingField] = useState<'listener' | 'avatar' | 'cover' | null>(null);

  useEffect(() => {
    if (legacySessionToMigrate) {
      setFlowMode('legacy-migrate');
    } else {
      setFlowMode(initialMode);
    }
  }, [initialMode, legacySessionToMigrate]);

  const persistDraftLocally = (next: ArtistOnboardingDraft) => {
    const withTs = { ...next, updatedAt: new Date().toISOString() };
    setDraft(withTs);
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(withTs));
    } catch {}
  };

  const handleSaveDraftExplicit = () => {
    persistDraftLocally(draft);
    onShowToast('Rascunho guardado! Pode continuar mais tarde neste dispositivo.');
  };

  const toggleInArray = (arr: string[], val: string): string[] =>
    arr.includes(val) ? arr.filter((item) => item !== val) : [...arr, val];

  const handleImageFileUpload = async (
    file: File,
    target: 'listener' | 'avatar' | 'cover'
  ) => {
    setUploadingField(target);
    try {
      const serverUrl = await uploadUserImage(file);
      const finalUrl = serverUrl || (await fileToDataUrl(file));
      if (target === 'listener') {
        setListenerAvatarUrl(finalUrl);
      } else if (target === 'avatar') {
        persistDraftLocally({ ...draft, avatarUrl: finalUrl });
      } else {
        persistDraftLocally({ ...draft, coverUrl: finalUrl });
      }
      onShowToast('Imagem carregada com sucesso.');
    } catch {
      onShowToast('Não foi possível carregar a imagem.');
    } finally {
      setUploadingField(null);
    }
  };

  // --- Login Submit ---
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setErrorMsg('Informe o seu e-mail (ou nome) e palavra-passe.');
      return;
    }

    setIsSubmitting(true);
    try {
      const serverRes = await loginUserAccount({
        email: loginEmail.trim(),
        password: loginPassword.trim(),
      });

      if (serverRes.ok && serverRes.user) {
        const session: UserSession = serverRes.user;
        localStorage.setItem('user_session', JSON.stringify(session));
        onAuthComplete({
          session,
          token: serverRes.token || null,
          artistProfile: serverRes.artistProfile || null,
          isNewRegistration: false,
        });
        return;
      }

      if (serverRes.error !== 'OFFLINE_MODE') {
        setErrorMsg(serverRes.error || 'Credenciais inválidas.');
        return;
      }

      // Offline / Static Vercel fallback (compatible with pre-existing local accounts)
      const listRaw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
      const list: any[] = listRaw ? JSON.parse(listRaw) : [];
      const q = loginEmail.trim().toLowerCase();
      const found = list.find(
        (u) => u.email?.toLowerCase() === q || u.name?.toLowerCase() === q
      );
      if (!found) {
        setErrorMsg('Conta não encontrada neste dispositivo.');
        return;
      }
      if (found.password && found.password !== loginPassword.trim()) {
        setErrorMsg('Palavra-passe incorreta.');
        return;
      }
      const { password: _p, ...safeSession } = found;
      localStorage.setItem('user_session', JSON.stringify(safeSession));
      onAuthComplete({
        session: safeSession,
        token: null,
        artistProfile: found.artistProfile || null,
        isNewRegistration: false,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- Listener Registration Submit ---
  const handleListenerRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!listenerName.trim() || !listenerEmail.trim() || !listenerEmail.includes('@')) {
      setErrorMsg('Preencha o seu nome e um e-mail válido.');
      return;
    }
    if (listenerPassword.length < 6) {
      setErrorMsg('A palavra-passe deve ter pelo menos 6 caracteres.');
      return;
    }
    if (listenerPassword !== listenerConfirm) {
      setErrorMsg('A confirmação da palavra-passe não coincide.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await registerUserAccount({
        role: 'listener',
        name: listenerName.trim(),
        email: listenerEmail.trim().toLowerCase(),
        password: listenerPassword,
        avatarUrl: listenerAvatarUrl || undefined,
        country: listenerCountry,
        favoriteGenres: listenerGenres,
      });

      if (res.ok && res.user) {
        localStorage.setItem('user_session', JSON.stringify(res.user));
        syncUserToFirebase(res.user).catch(() => {});
        onAuthComplete({
          session: res.user,
          token: res.token || null,
          isNewRegistration: true,
        });
        return;
      }

      if (res.error !== 'OFFLINE_MODE') {
        setErrorMsg(res.error || 'Não foi possível concluir o registo.');
        return;
      }

      // Offline fallback
      const session: UserSession = {
        id: `usr_${Date.now().toString(36)}`,
        name: listenerName.trim(),
        email: listenerEmail.trim().toLowerCase(),
        role: 'listener',
        avatarUrl: listenerAvatarUrl || undefined,
        country: listenerCountry,
        favoriteGenres: listenerGenres,
        followedArtistIds: [],
        accountStatus: 'active',
        moderationStatus: 'approved',
        hasCompletedOnboarding: true,
        registeredAt: new Date().toISOString(),
      };
      const listRaw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
      const list: any[] = listRaw ? JSON.parse(listRaw) : [];
      list.push({ ...session, password: listenerPassword });
      localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(list));
      localStorage.setItem('user_session', JSON.stringify(session));
      syncUserToFirebase(session).catch(() => {});
      onAuthComplete({ session, token: null, isNewRegistration: true });
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- Artist Wizard Validation per Step ---
  const validateArtistStep = (stepNum: number): string | null => {
    if (stepNum === 1) {
      if (!draft.artistName.trim()) return 'Informe o Nome Artístico (obrigatório).';
      if (!draft.country.trim()) return 'Informe o País de actuação.';
    }
    if (stepNum === 2) {
      if (!draft.bio.trim()) return 'Escreva uma biografia profissional resumida.';
      if (!draft.primaryGenre.trim()) return 'Seleccione o género musical principal.';
    }
    if (stepNum === 6) {
      if (!legacySessionToMigrate) {
        if (!draft.email.trim() || !draft.email.includes('@')) {
          return 'Informe um e-mail válido para acesso à sua conta de artista.';
        }
        if (artistPassword.length < 6) {
          return 'Defina uma palavra-passe com pelo menos 6 caracteres.';
        }
        if (artistPassword !== artistConfirm) {
          return 'A confirmação da palavra-passe não coincide.';
        }
      }
      if (!draft.acceptedTerms) {
        return 'Aceite os Termos de Uso e Política de Privacidade para concluir.';
      }
    }
    return null;
  };

  const handleNextArtistStep = () => {
    const err = validateArtistStep(draft.step);
    if (err) {
      setErrorMsg(err);
      return;
    }
    setErrorMsg(null);
    persistDraftLocally({ ...draft, step: Math.min(6, draft.step + 1) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrevArtistStep = () => {
    setErrorMsg(null);
    persistDraftLocally({ ...draft, step: Math.max(1, draft.step - 1) });
  };

  const buildArtistProfileObject = (userId: string): Artist => {
    const splitCsv = (val: string) =>
      val
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    const splitLines = (val: string) =>
      val
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

    const slugBase = draft.artistName
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const id = `artist_${Date.now().toString(36)}`;
    const allGenres = Array.from(new Set([draft.primaryGenre, ...draft.secondaryGenres]));

    return {
      id,
      userId,
      slug: slugBase || id,
      name: draft.artistName.trim(),
      civilName: draft.civilName.trim() || undefined,
      avatarUrl: draft.avatarUrl || defaultCover,
      coverUrl: draft.coverUrl || draft.avatarUrl || defaultCover,
      monthlyListeners: 0,
      followersCount: 0,
      profileViews: 0,
      totalDownloads: 0,
      totalPlays: 0,
      bio: draft.bio.trim(),
      verified: false,
      isFeatured: false,
      moderationStatus: 'pending',
      genres: allGenres,
      secondaryGenres: draft.secondaryGenres,
      country: draft.country.trim(),
      province: draft.province.trim() || undefined,
      city: draft.city.trim() || undefined,
      location: [draft.city.trim(), draft.country.trim()].filter(Boolean).join(', '),
      birthDate: draft.birthDate || undefined,
      languages: draft.languages,
      artistType: draft.artistType,
      careerStartYear: draft.careerStartYear ? Number(draft.careerStartYear) : undefined,
      styleDescription: draft.styleDescription.trim() || undefined,
      influences: draft.influences.trim() || undefined,
      achievements: draft.achievements.trim() || undefined,
      featuredDiscography: draft.featuredDiscography.trim() || undefined,
      videoclips: splitLines(draft.videoclipsText),
      releasedMusicLinks: splitLines(draft.releasedMusicLinksText),
      booking: {
        availableForBooking: draft.availableForBooking,
        managerName: draft.managerName.trim() || undefined,
        agencyName: draft.agencyName.trim() || undefined,
        professionalWhatsapp: draft.professionalWhatsapp.trim() || undefined,
        bookingEmail: draft.bookingEmail.trim() || undefined,
        countries: splitCsv(draft.bookingCountries),
        cities: splitCsv(draft.bookingCities),
        eventTypes: draft.eventTypes,
        minimumFee: draft.minimumFee ? Number(draft.minimumFee) : undefined,
        currency: draft.currency,
        negotiableOrConsult: draft.negotiableOrConsult,
      },
      showAvailability: {
        availableForShows: draft.availableForShows,
        showTypes: draft.showTypes,
        averageDuration: draft.averageDuration.trim() || undefined,
        teamDescription: draft.teamDescription.trim() || undefined,
        technicalRequirements: draft.technicalRequirements.trim() || undefined,
        transportAndLodging: draft.transportAndLodging.trim() || undefined,
        preferredRegions: draft.preferredRegions.trim() || undefined,
        additionalNotes: draft.showNotes.trim() || undefined,
      },
      collaborations: {
        availableForCollabs: draft.availableForCollabs,
        collabTypes: draft.collabTypes,
        preferredGenres: draft.collabGenres,
        preferredLocations: draft.collabLocations.trim() || undefined,
        conditions: draft.collabConditions.trim() || undefined,
        collabContact: draft.collabContact.trim() || undefined,
        notes: draft.collabNotes.trim() || undefined,
      },
      privacySettings: {
        showPublicWhatsapp: draft.showPublicWhatsapp,
        showPublicEmail: draft.showPublicEmail,
        showBookingPublicly: draft.showBookingPublicly,
        showPricesPublicly: draft.showPricesPublicly,
      },
      socialLinks: {
        instagram: draft.instagram.trim() || undefined,
        facebook: draft.facebook.trim() || undefined,
        tiktok: draft.tiktok.trim() || undefined,
        youtube: draft.youtube.trim() || undefined,
        spotify: draft.spotify.trim() || undefined,
        audiomack: draft.audiomack.trim() || undefined,
        soundcloud: draft.soundcloud.trim() || undefined,
        website: draft.website.trim() || undefined,
        whatsapp: draft.professionalWhatsapp.trim() || undefined,
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  };

  const handleArtistRegisterFinal = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateArtistStep(6);
    if (err) {
      setErrorMsg(err);
      return;
    }
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const tempUserId = legacySessionToMigrate?.id || `usr_${Date.now().toString(36)}`;
      const artistProfile = buildArtistProfileObject(tempUserId);

      // If migrating legacy session, upgrade role
      if (legacySessionToMigrate) {
        const migratedSession: UserSession = {
          ...legacySessionToMigrate,
          name: draft.artistName.trim(),
          role: 'artist',
          artistId: artistProfile.id,
          avatarUrl: artistProfile.avatarUrl,
          country: artistProfile.country,
          genre: draft.primaryGenre,
          whatsapp: draft.professionalWhatsapp.trim() || legacySessionToMigrate.whatsapp,
          hasCompletedOnboarding: true,
          moderationStatus: 'pending',
          accountStatus: 'active',
        };
        localStorage.setItem('user_session', JSON.stringify(migratedSession));
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        syncUserToFirebase(migratedSession).catch(() => {});
        syncArtistProfileToFirebase(artistProfile).catch(() => {});
        onAuthComplete({
          session: migratedSession,
          token: null,
          artistProfile,
          isNewRegistration: true,
        });
        return;
      }

      const res = await registerUserAccount({
        role: 'artist',
        name: draft.artistName.trim(),
        email: draft.email.trim().toLowerCase(),
        password: artistPassword,
        avatarUrl: artistProfile.avatarUrl,
        country: artistProfile.country,
        artistProfile,
      });

      if (res.ok && res.user) {
        const finalArtist = res.artistProfile || artistProfile;
        localStorage.setItem('user_session', JSON.stringify(res.user));
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        syncUserToFirebase(res.user).catch(() => {});
        syncArtistProfileToFirebase(finalArtist).catch(() => {});
        onAuthComplete({
          session: res.user,
          token: res.token || null,
          artistProfile: finalArtist,
          isNewRegistration: true,
        });
        return;
      }

      if (res.error !== 'OFFLINE_MODE') {
        setErrorMsg(res.error || 'Erro ao registar conta de artista.');
        return;
      }

      // Offline fallback
      const session: UserSession = {
        id: tempUserId,
        name: draft.artistName.trim(),
        email: draft.email.trim().toLowerCase(),
        role: 'artist',
        artistId: artistProfile.id,
        avatarUrl: artistProfile.avatarUrl,
        country: artistProfile.country,
        genre: draft.primaryGenre,
        whatsapp: draft.professionalWhatsapp.trim() || undefined,
        accountStatus: 'active',
        moderationStatus: 'pending',
        hasCompletedOnboarding: true,
        registeredAt: new Date().toISOString(),
      };
      const listRaw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
      const list: any[] = listRaw ? JSON.parse(listRaw) : [];
      list.push({ ...session, password: artistPassword, artistProfile });
      localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(list));
      localStorage.setItem('user_session', JSON.stringify(session));
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      syncUserToFirebase(session).catch(() => {});
      syncArtistProfileToFirebase(artistProfile).catch(() => {});
      await saveArtistProfileServer('', artistProfile).catch(() => {});

      onAuthComplete({
        session,
        token: null,
        artistProfile,
        isNewRegistration: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            if (flowMode === 'register-listener' || flowMode === 'register-artist') {
              setFlowMode(legacySessionToMigrate ? 'legacy-migrate' : 'choose-role');
              setErrorMsg(null);
            } else {
              onBack();
            }
          }}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-[#121212] dark:text-white min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar</span>
        </button>

        {!legacySessionToMigrate && (
          <div className="flex items-center gap-2 bg-white dark:bg-[#191919] p-1 rounded-xl border border-black/10 dark:border-white/10">
            <button
              type="button"
              onClick={() => {
                setFlowMode('choose-role');
                setErrorMsg(null);
              }}
              className={`h-9 px-4 rounded-lg text-xs font-semibold transition-colors ${
                flowMode !== 'login'
                  ? 'bg-[#FFD600] text-[#101010]'
                  : 'text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-[#121212] dark:text-white'
              }`}
            >
              Criar Conta
            </button>
            <button
              type="button"
              onClick={() => {
                setFlowMode('login');
                setErrorMsg(null);
              }}
              className={`h-9 px-4 rounded-lg text-xs font-semibold transition-colors ${
                flowMode === 'login'
                  ? 'bg-[#FFD600] text-[#101010]'
                  : 'text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-[#121212] dark:text-white'
              }`}
            >
              Já Tenho Conta
            </button>
          </div>
        )}
      </div>

      {/* LEGACY MIGRATION BANNER */}
      {flowMode === 'legacy-migrate' && legacySessionToMigrate && (
        <div className="rounded-3xl bg-white dark:bg-[#191919] border border-[#C79A00]/40 dark:border-[#FFD600]/40 p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">Actualização da Conta Existente</p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#121212] dark:text-white">
              Olá, {legacySessionToMigrate.name}. Escolha o seu tipo de perfil
            </h1>
            <p className="text-sm text-[#575757] dark:text-[#A1A1A1] max-w-2xl">
              Actualizámos a NIL-SON MUSIC com experiências dedicadas para Ouvintes e Artistas. As suas playlists e favoritos existentes serão mantidos intactos.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-2xl bg-[#EFEFEA] dark:bg-[#202020] border border-black/10 dark:border-white/10 p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] text-[#8A6500] dark:text-[#FFD600] flex items-center justify-center">
                  <Headphones className="w-6 h-6" />
                </div>
                <h2 className="font-display text-xl font-bold text-[#121212] dark:text-white">SOU OUVINTE</h2>
                <p className="text-sm text-[#575757] dark:text-[#A1A1A1] leading-relaxed">
                  Quero descobrir músicas, acompanhar artistas, ouvir lançamentos e criar a minha biblioteca musical.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const updated: UserSession = {
                    ...legacySessionToMigrate,
                    role: 'listener',
                    hasCompletedOnboarding: true,
                    accountStatus: 'active',
                  };
                  localStorage.setItem('user_session', JSON.stringify(updated));
                  onAuthComplete({ session: updated, token: null, isNewRegistration: false });
                }}
                className="w-full h-12 rounded-xl bg-[#FFD600] text-[#101010] font-bold text-xs tracking-wide hover:brightness-105"
              >
                CONTINUAR COMO OUVINTE
              </button>
            </div>

            <div className="rounded-2xl bg-[#EFEFEA] dark:bg-[#202020] border border-[#C79A00]/30 dark:border-[#FFD600]/30 p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#FFD600] text-[#101010] flex items-center justify-center">
                  <Mic2 className="w-6 h-6" />
                </div>
                <h2 className="font-display text-xl font-bold text-[#121212] dark:text-white">SOU ARTISTA</h2>
                <p className="text-sm text-[#575757] dark:text-[#A1A1A1] leading-relaxed">
                  Sou músico, cantor, rapper, DJ, produtor ou profissional musical e quero divulgar os meus trabalhos, apresentar o meu perfil profissional e receber oportunidades de booking e colaborações.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFlowMode('register-artist')}
                className="w-full h-12 rounded-xl bg-[#FFD600] text-[#101010] font-bold text-xs tracking-wide hover:brightness-105"
              >
                COMPLETAR PERFIL DE ARTISTA (6 ETAPAS)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. CHOOSE ACCOUNT TYPE */}
      {flowMode === 'choose-role' && (
        <div className="space-y-6">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">NIL-SON MUSIC · Ecossistema Oficial</p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#121212] dark:text-white">
              Escolha o seu tipo de conta
            </h1>
            <p className="text-sm text-[#575757] dark:text-[#A1A1A1]">
              Cada perfil oferece ferramentas e um painel desenhado para a sua experiência na plataforma.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* CARTÃO 1 — SOU OUVINTE */}
            <article className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 hover:border-[#C79A00]/50 dark:hover:border-[#C79A00]/50 dark:border-[#FFD600]/50 transition-colors p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-[#EFEFEA] dark:bg-[#202020] border border-black/10 dark:border-white/10 text-[#8A6500] dark:text-[#FFD600] flex items-center justify-center">
                  <Headphones className="w-7 h-7" />
                </div>
                <div className="space-y-2">
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#121212] dark:text-white">
                    SOU OUVINTE
                  </h2>
                  <p className="text-sm text-[#575757] dark:text-[#A1A1A1] leading-relaxed">
                    Quero descobrir músicas, acompanhar artistas, ouvir lançamentos e criar a minha biblioteca musical.
                  </p>
                </div>
                <ul className="text-xs text-[#575757] dark:text-[#A1A1A1] space-y-1.5 pt-2 border-t border-black/10 dark:border-white/10">
                  <li>· Registo simples e rápido</li>
                  <li>· Favoritos, playlists e histórico de reprodução sincronizados</li>
                  <li>· Seguir artistas e acompanhar novos lançamentos</li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => {
                  setFlowMode('register-listener');
                  setErrorMsg(null);
                }}
                className="w-full h-12 rounded-xl bg-[#FFD600] hover:brightness-105 text-[#101010] font-bold text-xs tracking-wide transition-all"
              >
                REGISTAR COMO OUVINTE
              </button>
            </article>

            {/* CARTÃO 2 — SOU ARTISTA */}
            <article className="rounded-3xl bg-white dark:bg-[#191919] border border-[#C79A00]/30 dark:border-[#FFD600]/30 hover:border-[#C79A00] dark:hover:border-[#C79A00] dark:border-[#FFD600] transition-colors p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-[#FFD600] text-[#101010] flex items-center justify-center">
                  <Mic2 className="w-7 h-7" />
                </div>
                <div className="space-y-2">
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#121212] dark:text-white">
                    SOU ARTISTA
                  </h2>
                  <p className="text-sm text-[#575757] dark:text-[#A1A1A1] leading-relaxed">
                    Sou músico, cantor, rapper, DJ, produtor ou profissional musical e quero divulgar os meus trabalhos, apresentar o meu perfil profissional e receber oportunidades de booking e colaborações.
                  </p>
                </div>
                <ul className="text-xs text-[#575757] dark:text-[#A1A1A1] space-y-1.5 pt-2 border-t border-black/10 dark:border-white/10">
                  <li>· Perfil profissional completo em 6 etapas (com rascunho guardável)</li>
                  <li>· Receber pedidos de booking, shows e propostas de feats</li>
                  <li>· Painel de artista com estatísticas, portfólio e privacidade</li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => {
                  setFlowMode('register-artist');
                  setErrorMsg(null);
                }}
                className="w-full h-12 rounded-xl bg-[#FFD600] hover:brightness-105 text-[#101010] font-bold text-xs tracking-wide transition-all"
              >
                REGISTAR COMO ARTISTA
              </button>
            </article>
          </div>
        </div>
      )}

      {/* LOGIN FORM */}
      {flowMode === 'login' && (
        <form
          onSubmit={handleLoginSubmit}
          className="max-w-lg mx-auto rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-6 sm:p-8 space-y-5"
        >
          <div>
            <p className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">Acesso à Conta</p>
            <h1 className="font-display text-2xl font-extrabold text-[#121212] dark:text-white mt-1">Entrar na NIL-SON MUSIC</h1>
            <p className="text-xs text-[#575757] dark:text-[#A1A1A1] mt-1">
              Entre com a sua conta de Ouvinte ou Artista para aceder ao seu painel.
            </p>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/60 flex items-center gap-2 text-xs text-red-800 dark:text-red-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">E-mail ou Nome *</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#575757] dark:text-[#A1A1A1] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl pl-10 pr-4 text-sm text-[#121212] dark:text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">Palavra-passe *</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#575757] dark:text-[#A1A1A1] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Introduza a sua palavra-passe"
                className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl pl-10 pr-4 text-sm text-[#121212] dark:text-white outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-12 rounded-xl bg-[#FFD600] hover:brightness-105 text-[#101010] font-bold text-sm transition-all disabled:opacity-60"
          >
            {isSubmitting ? 'A verificar...' : 'Entrar'}
          </button>
        </form>
      )}

      {/* 2. LISTENER REGISTRATION */}
      {flowMode === 'register-listener' && (
        <form
          onSubmit={handleListenerRegister}
          className="max-w-2xl mx-auto rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-6 sm:p-8 space-y-5"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">Conta de Ouvinte · Registo Simples</p>
              <h1 className="font-display text-2xl font-extrabold text-[#121212] dark:text-white mt-0.5">
                Criar Conta de Ouvinte
              </h1>
            </div>
            <Headphones className="w-8 h-8 text-[#8A6500] dark:text-[#FFD600] shrink-0" />
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/60 flex items-center gap-2 text-xs text-red-800 dark:text-red-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">Nome *</label>
              <div className="relative">
                <User className="w-4 h-4 text-[#575757] dark:text-[#A1A1A1] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={listenerName}
                  onChange={(e) => setListenerName(e.target.value)}
                  placeholder="O seu nome"
                  className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl pl-10 pr-3.5 text-sm text-[#121212] dark:text-white outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">E-mail *</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#575757] dark:text-[#A1A1A1] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={listenerEmail}
                  onChange={(e) => setListenerEmail(e.target.value)}
                  placeholder="ouvinte@email.com"
                  className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl pl-10 pr-3.5 text-sm text-[#121212] dark:text-white outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">Palavra-passe *</label>
              <input
                type="password"
                required
                value={listenerPassword}
                onChange={(e) => setListenerPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                Confirmação da Palavra-passe *
              </label>
              <input
                type="password"
                required
                value={listenerConfirm}
                onChange={(e) => setListenerConfirm(e.target.value)}
                placeholder="Repetir palavra-passe"
                className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-black/10 dark:border-white/10">
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">País (opcional)</label>
              <select
                value={listenerCountry}
                onChange={(e) => setListenerCountry(e.target.value)}
                className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none"
              >
                {COUNTRIES_LIST.map((c) => (
                  <option key={c} value={c} className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                Fotografia de Perfil (opcional)
              </label>
              <label className="h-11 px-3.5 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] border border-dashed border-black/20 dark:border-white/20 hover:border-[#C79A00] dark:hover:border-[#C79A00] dark:border-[#FFD600] flex items-center justify-between text-xs text-[#575757] dark:text-[#A1A1A1] cursor-pointer">
                <span className="truncate">
                  {uploadingField === 'listener'
                    ? 'A carregar...'
                    : listenerAvatarUrl
                    ? 'Foto carregada'
                    : 'Carregar imagem (JPG/PNG)'}
                </span>
                <Upload className="w-4 h-4 text-[#8A6500] dark:text-[#FFD600] shrink-0" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleImageFileUpload(f, 'listener');
                  }}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-2">
              Géneros musicais favoritos (opcional)
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_MUSIC_GENRES.map((g) => {
                const selected = listenerGenres.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setListenerGenres((prev) => toggleInArray(prev, g))}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border transition-colors ${
                      selected
                        ? 'bg-[#FFD600] text-[#101010] border-[#FFD600]'
                        : 'bg-[#F5F5F2] dark:bg-[#101010] text-[#575757] dark:text-[#A1A1A1] border-black/10 dark:border-white/10 hover:text-[#121212] dark:hover:text-[#121212] dark:text-white'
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
            disabled={isSubmitting}
            className="w-full h-12 rounded-xl bg-[#FFD600] hover:brightness-105 text-[#101010] font-bold text-sm transition-all disabled:opacity-60"
          >
            {isSubmitting ? 'A criar conta...' : 'Concluir Registo de Ouvinte'}
          </button>
        </form>
      )}

      {/* 3. ARTIST 6-STEP REGISTRATION WIZARD */}
      {flowMode === 'register-artist' && (
        <div className="space-y-6">
          <div className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">
                  Cadastro Profissional de Artista · Etapa {draft.step} de 6
                </p>
                <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#121212] dark:text-white mt-0.5">
                  {ARTIST_STEPS[draft.step - 1].title}
                </h1>
              </div>

              <button
                type="button"
                onClick={handleSaveDraftExplicit}
                className="h-10 px-4 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] hover:bg-[#E4E4DE] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#121212] dark:text-white flex items-center gap-2 self-start sm:self-auto"
              >
                <Save className="w-4 h-4 text-[#8A6500] dark:text-[#FFD600]" />
                <span>Guardar Rascunho / Continuar Depois</span>
              </button>
            </div>

            {/* Progress Indicator */}
            <div className="space-y-2">
              <div className="h-2 w-full rounded-full bg-[#F5F5F2] dark:bg-[#101010] overflow-hidden">
                <div
                  className="h-full bg-[#FFD600] transition-all duration-300"
                  style={{ width: `${(draft.step / 6) * 100}%` }}
                />
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {ARTIST_STEPS.map((st) => {
                  const active = st.num === draft.step;
                  const done = st.num < draft.step;
                  return (
                    <button
                      key={st.num}
                      type="button"
                      onClick={() => {
                        if (st.num <= draft.step) {
                          setErrorMsg(null);
                          persistDraftLocally({ ...draft, step: st.num });
                        }
                      }}
                      className={`px-2 py-2 rounded-xl text-left text-[11px] font-semibold border transition-colors ${
                        active
                          ? 'bg-[#FFD600] text-[#101010] border-[#FFD600]'
                          : done
                          ? 'bg-[#EFEFEA] dark:bg-[#202020] text-[#121212] dark:text-white border-[#C79A00]/40 dark:border-[#FFD600]/40'
                          : 'bg-[#F5F5F2] dark:bg-[#101010] text-[#575757] dark:text-[#A1A1A1] border-black/5 dark:border-white/5'
                      }`}
                    >
                      <span className="font-mono-tabular block">{st.num}.</span>
                      <span className="truncate block">{st.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <form
            onSubmit={handleArtistRegisterFinal}
            className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 sm:p-8 space-y-5"
          >
            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/60 flex items-center gap-2 text-xs text-red-800 dark:text-red-200">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* ETAPA 1 — IDENTIDADE ARTÍSTICA */}
            {draft.step === 1 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Nome Artístico *
                    </label>
                    <input
                      type="text"
                      required
                      value={draft.artistName}
                      onChange={(e) => persistDraftLocally({ ...draft, artistName: e.target.value })}
                      placeholder="Ex: Nilo Vibe"
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Nome Civil (opcional)
                    </label>
                    <input
                      type="text"
                      value={draft.civilName}
                      onChange={(e) => persistDraftLocally({ ...draft, civilName: e.target.value })}
                      placeholder="Nome completo"
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Tipo de Artista *
                    </label>
                    <select
                      value={draft.artistType}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, artistType: e.target.value as ArtistType })
                      }
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none"
                    >
                      {ARTIST_TYPES_LIST.map((t) => (
                        <option key={t} value={t} className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Data de Nascimento (opcional)
                    </label>
                    <input
                      type="date"
                      value={draft.birthDate}
                      onChange={(e) => persistDraftLocally({ ...draft, birthDate: e.target.value })}
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">País *</label>
                    <select
                      value={draft.country}
                      onChange={(e) => persistDraftLocally({ ...draft, country: e.target.value })}
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none"
                    >
                      {COUNTRIES_LIST.map((c) => (
                        <option key={c} value={c} className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Província ou Região
                    </label>
                    <input
                      type="text"
                      value={draft.province}
                      onChange={(e) => persistDraftLocally({ ...draft, province: e.target.value })}
                      placeholder="Ex: Luanda, Benguela"
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">Cidade</label>
                    <input
                      type="text"
                      value={draft.city}
                      onChange={(e) => persistDraftLocally({ ...draft, city: e.target.value })}
                      placeholder="Ex: Luanda"
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none"
                    />
                  </div>
                </div>

                {/* Photos */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] border border-dashed border-black/20 dark:border-white/20 hover:border-[#C79A00] dark:hover:border-[#C79A00] dark:border-[#FFD600] flex items-center justify-between gap-3 cursor-pointer">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#121212] dark:text-white">Fotografia de Perfil</p>
                      <p className="text-[11px] text-[#575757] dark:text-[#A1A1A1] truncate">
                        {uploadingField === 'avatar'
                          ? 'A carregar...'
                          : draft.avatarUrl
                          ? 'Imagem carregada'
                          : 'Seleccionar JPG/PNG'}
                      </p>
                    </div>
                    <Upload className="w-5 h-5 text-[#8A6500] dark:text-[#FFD600] shrink-0" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleImageFileUpload(f, 'avatar');
                      }}
                      className="sr-only"
                    />
                  </label>

                  <label className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] border border-dashed border-black/20 dark:border-white/20 hover:border-[#C79A00] dark:hover:border-[#C79A00] dark:border-[#FFD600] flex items-center justify-between gap-3 cursor-pointer">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#121212] dark:text-white">Fotografia de Capa</p>
                      <p className="text-[11px] text-[#575757] dark:text-[#A1A1A1] truncate">
                        {uploadingField === 'cover'
                          ? 'A carregar...'
                          : draft.coverUrl
                          ? 'Capa carregada'
                          : 'Seleccionar banner horizontal'}
                      </p>
                    </div>
                    <Upload className="w-5 h-5 text-[#8A6500] dark:text-[#FFD600] shrink-0" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleImageFileUpload(f, 'cover');
                      }}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-2">
                    Idiomas em que canta
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {LANGUAGES_LIST.map((lang) => {
                      const active = draft.languages.includes(lang);
                      return (
                        <button
                          key={lang}
                          type="button"
                          onClick={() =>
                            persistDraftLocally({
                              ...draft,
                              languages: toggleInArray(draft.languages, lang),
                            })
                          }
                          className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-[#FFD600] text-[#101010] border-[#FFD600]'
                              : 'bg-[#F5F5F2] dark:bg-[#101010] text-[#575757] dark:text-[#A1A1A1] border-black/10 dark:border-white/10 hover:text-[#121212] dark:hover:text-[#121212] dark:text-white'
                          }`}
                        >
                          {lang}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ETAPA 2 — PERFIL MUSICAL */}
            {draft.step === 2 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                    Biografia Profissional *
                  </label>
                  <textarea
                    rows={4}
                    value={draft.bio}
                    onChange={(e) => persistDraftLocally({ ...draft, bio: e.target.value })}
                    placeholder="Apresente a sua trajectória artística, sonoridade, colaborações e visão musical..."
                    className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl p-3.5 text-sm text-[#121212] dark:text-white outline-none resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Género Musical Principal *
                    </label>
                    <select
                      value={draft.primaryGenre}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, primaryGenre: e.target.value })
                      }
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none"
                    >
                      {ALL_MUSIC_GENRES.map((g) => (
                        <option key={g} value={g} className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Ano de Início da Carreira (opcional)
                    </label>
                    <input
                      type="number"
                      min="1960"
                      max="2027"
                      value={draft.careerStartYear}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, careerStartYear: e.target.value })
                      }
                      placeholder="Ex: 2020"
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-2">
                    Géneros Musicais Secundários
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {ALL_MUSIC_GENRES.filter((g) => g !== draft.primaryGenre).map((g) => {
                      const active = draft.secondaryGenres.includes(g);
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() =>
                            persistDraftLocally({
                              ...draft,
                              secondaryGenres: toggleInArray(draft.secondaryGenres, g),
                            })
                          }
                          className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-[#FFD600] text-[#101010] border-[#FFD600]'
                              : 'bg-[#F5F5F2] dark:bg-[#101010] text-[#575757] dark:text-[#A1A1A1] border-black/10 dark:border-white/10 hover:text-[#121212] dark:hover:text-[#121212] dark:text-white'
                          }`}
                        >
                          {g}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Descrição do Estilo Musical
                    </label>
                    <input
                      type="text"
                      value={draft.styleDescription}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, styleDescription: e.target.value })
                      }
                      placeholder="Ex: Afro House melódico com percussão orgânica"
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Influências Musicais
                    </label>
                    <input
                      type="text"
                      value={draft.influences}
                      onChange={(e) => persistDraftLocally({ ...draft, influences: e.target.value })}
                      placeholder="Ex: Bonga, Paulo Flores, Wizkid"
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Principais Conquistas
                    </label>
                    <textarea
                      rows={2}
                      value={draft.achievements}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, achievements: e.target.value })
                      }
                      placeholder="Prémios, festivais, marcos importantes..."
                      className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl p-3 text-sm text-[#121212] dark:text-white outline-none resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Discografia ou Trabalhos de Destaque
                    </label>
                    <textarea
                      rows={2}
                      value={draft.featuredDiscography}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, featuredDiscography: e.target.value })
                      }
                      placeholder="Álbuns, EPs, mixtapes..."
                      className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600] rounded-xl p-3 text-sm text-[#121212] dark:text-white outline-none resize-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ETAPA 3 — BOOKING E CONTRATAÇÕES */}
            {draft.step === 3 && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Briefcase className="w-5 h-5 text-[#8A6500] dark:text-[#FFD600] shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-[#121212] dark:text-white">Disponível para contratação (Booking)?</p>
                      <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
                        Activa o botão "Solicitar Booking" e o selo profissional no seu perfil público.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {[true, false].map((val) => (
                      <button
                        key={String(val)}
                        type="button"
                        onClick={() =>
                          persistDraftLocally({ ...draft, availableForBooking: val })
                        }
                        className={`h-10 px-4 rounded-xl text-xs font-bold ${
                          draft.availableForBooking === val
                            ? 'bg-[#FFD600] text-[#101010]'
                            : 'bg-[#EFEFEA] dark:bg-[#202020] text-[#575757] dark:text-[#A1A1A1]'
                        }`}
                      >
                        {val ? 'Sim' : 'Não'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Empresário / Agente (se aplicável)
                    </label>
                    <input
                      type="text"
                      value={draft.managerName}
                      onChange={(e) => persistDraftLocally({ ...draft, managerName: e.target.value })}
                      placeholder="Nome do manager"
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Agência ou Produtora (opcional)
                    </label>
                    <input
                      type="text"
                      value={draft.agencyName}
                      onChange={(e) => persistDraftLocally({ ...draft, agencyName: e.target.value })}
                      placeholder="Ex: Horizonte Bookings"
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      WhatsApp Profissional (Privado por defeito)
                    </label>
                    <input
                      type="tel"
                      value={draft.professionalWhatsapp}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, professionalWhatsapp: e.target.value })
                      }
                      placeholder="+244 9XX XXX XXX"
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      E-mail de Booking (Privado por defeito)
                    </label>
                    <input
                      type="email"
                      value={draft.bookingEmail}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, bookingEmail: e.target.value })
                      }
                      placeholder="booking@artista.com"
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Países onde aceita actuar
                    </label>
                    <input
                      type="text"
                      value={draft.bookingCountries}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, bookingCountries: e.target.value })
                      }
                      placeholder="Angola, Portugal, Cabo Verde"
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Cidades onde aceita actuar
                    </label>
                    <input
                      type="text"
                      value={draft.bookingCities}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, bookingCities: e.target.value })
                      }
                      placeholder="Luanda, Benguela, Lubango"
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-2">
                    Disponibilidade por tipo de evento
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {EVENT_TYPES_LIST.map((ev) => {
                      const active = draft.eventTypes.includes(ev);
                      return (
                        <button
                          key={ev}
                          type="button"
                          onClick={() =>
                            persistDraftLocally({
                              ...draft,
                              eventTypes: toggleInArray(draft.eventTypes, ev),
                            })
                          }
                          className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border ${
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

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Cachê Mínimo (opcional)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={draft.minimumFee}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, minimumFee: e.target.value })
                      }
                      placeholder="Ex: 500000"
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">Moeda</label>
                    <select
                      value={draft.currency}
                      onChange={(e) =>
                        persistDraftLocally({
                          ...draft,
                          currency: e.target.value as 'AOA' | 'USD' | 'EUR',
                        })
                      }
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none"
                    >
                      <option value="AOA">AOA (Kwanza)</option>
                      <option value="USD">USD (Dólar)</option>
                      <option value="EUR">EUR (Euro)</option>
                    </select>
                  </div>
                  <label className="h-11 px-3.5 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 flex items-center gap-2.5 text-xs text-[#121212] dark:text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.negotiableOrConsult}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, negotiableOrConsult: e.target.checked })
                      }
                      className="w-4 h-4 accent-[#FFD600]"
                    />
                    <span>Negociável / Preço sob consulta</span>
                  </label>
                </div>

                <div className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 space-y-2.5">
                  <p className="text-xs font-bold text-[#8A6500] dark:text-[#FFD600]">
                    Privacidade dos Contactos Profissionais
                  </p>
                  <label className="flex items-center gap-2.5 text-xs text-[#575757] dark:text-[#A1A1A1] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.showPublicWhatsapp}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, showPublicWhatsapp: e.target.checked })
                      }
                      className="w-4 h-4 accent-[#FFD600]"
                    />
                    <span>Autorizo mostrar o WhatsApp profissional publicamente no meu perfil</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-xs text-[#575757] dark:text-[#A1A1A1] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.showPublicEmail}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, showPublicEmail: e.target.checked })
                      }
                      className="w-4 h-4 accent-[#FFD600]"
                    />
                    <span>Autorizo mostrar o E-mail de booking publicamente no meu perfil</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-xs text-[#575757] dark:text-[#A1A1A1] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.showPricesPublicly}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, showPricesPublicly: e.target.checked })
                      }
                      className="w-4 h-4 accent-[#FFD600]"
                    />
                    <span>Exibir valor indicativo de cachê publicamente (caso contrário apenas sob consulta)</span>
                  </label>
                </div>
              </div>
            )}

            {/* ETAPA 4 — DISPONIBILIDADE PARA SHOWS */}
            {draft.step === 4 && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Calendar className="w-5 h-5 text-[#8A6500] dark:text-[#FFD600] shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-[#121212] dark:text-white">Disponível para Shows e Eventos?</p>
                      <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
                        Mostra o selo "DISPONÍVEL PARA SHOWS" no seu perfil público.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {[true, false].map((val) => (
                      <button
                        key={String(val)}
                        type="button"
                        onClick={() =>
                          persistDraftLocally({ ...draft, availableForShows: val })
                        }
                        className={`h-10 px-4 rounded-xl text-xs font-bold ${
                          draft.availableForShows === val
                            ? 'bg-[#FFD600] text-[#101010]'
                            : 'bg-[#EFEFEA] dark:bg-[#202020] text-[#575757] dark:text-[#A1A1A1]'
                        }`}
                      >
                        {val ? 'Sim' : 'Não'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-2">
                    Formatos de actuação aceites
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {SHOW_TYPES_LIST.map((st) => {
                      const active = draft.showTypes.includes(st);
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            persistDraftLocally({
                              ...draft,
                              showTypes: toggleInArray(draft.showTypes, st),
                            })
                          }
                          className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border ${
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
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Duração média da actuação
                    </label>
                    <input
                      type="text"
                      value={draft.averageDuration}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, averageDuration: e.target.value })
                      }
                      placeholder="Ex: 45 min, 1h30"
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Equipa técnica ou acompanhantes
                    </label>
                    <input
                      type="text"
                      value={draft.teamDescription}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, teamDescription: e.target.value })
                      }
                      placeholder="Ex: DJ + 2 bailarinos / Banda completa / Solo"
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Regiões ou países preferenciais
                    </label>
                    <input
                      type="text"
                      value={draft.preferredRegions}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, preferredRegions: e.target.value })
                      }
                      placeholder="Ex: Luanda, Benguela, Europa"
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Condições de transporte e alojamento
                    </label>
                    <input
                      type="text"
                      value={draft.transportAndLodging}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, transportAndLodging: e.target.value })
                      }
                      placeholder="Ex: Deslocação e hotel incluídos fora de Luanda"
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                    Necessidades técnicas básicas (Rider resumido)
                  </label>
                  <textarea
                    rows={2}
                    value={draft.technicalRequirements}
                    onChange={(e) =>
                      persistDraftLocally({ ...draft, technicalRequirements: e.target.value })
                    }
                    placeholder="Ex: 2 microfones sem fio, monitoração in-ear ou retorno de chão..."
                    className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl p-3 text-sm text-[#121212] dark:text-white outline-none resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                    Observações adicionais
                  </label>
                  <textarea
                    rows={2}
                    value={draft.showNotes}
                    onChange={(e) => persistDraftLocally({ ...draft, showNotes: e.target.value })}
                    placeholder="Detalhes relevantes para promotores e organizadores de eventos"
                    className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl p-3 text-sm text-[#121212] dark:text-white outline-none resize-none"
                  />
                </div>
              </div>
            )}

            {/* ETAPA 5 — COLABORAÇÕES MUSICAIS / FEATS */}
            {draft.step === 5 && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Handshake className="w-5 h-5 text-[#8A6500] dark:text-[#FFD600] shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-[#121212] dark:text-white">Disponível para colaborações / feats?</p>
                      <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
                        Activa a opção "Propor Feat" e os selos de colaboração no seu perfil.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {(['Sim', 'Não', 'Depende'] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          persistDraftLocally({ ...draft, availableForCollabs: opt })
                        }
                        className={`h-10 px-4 rounded-xl text-xs font-bold ${
                          draft.availableForCollabs === opt
                            ? 'bg-[#FFD600] text-[#101010]'
                            : 'bg-[#EFEFEA] dark:bg-[#202020] text-[#575757] dark:text-[#A1A1A1]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-2">
                    Tipos de colaboração aceites
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {COLLAB_TYPES_LIST.map((ct) => {
                      const active = draft.collabTypes.includes(ct);
                      return (
                        <button
                          key={ct}
                          type="button"
                          onClick={() =>
                            persistDraftLocally({
                              ...draft,
                              collabTypes: toggleInArray(draft.collabTypes, ct),
                            })
                          }
                          className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border ${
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
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-2">
                    Géneros musicais de interesse
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {ALL_MUSIC_GENRES.map((g) => {
                      const active = draft.collabGenres.includes(g);
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() =>
                            persistDraftLocally({
                              ...draft,
                              collabGenres: toggleInArray(draft.collabGenres, g),
                            })
                          }
                          className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border ${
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

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Condições habituais
                    </label>
                    <select
                      value={draft.collabConditions}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, collabConditions: e.target.value })
                      }
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none"
                    >
                      <option value="Gratuito">Gratuito (intercâmbio criativo)</option>
                      <option value="Pago">Pago (orçamento)</option>
                      <option value="Depende do artista">Depende do artista / projecto</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Países ou cidades preferenciais
                    </label>
                    <input
                      type="text"
                      value={draft.collabLocations}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, collabLocations: e.target.value })
                      }
                      placeholder="Ex: Angola, Portugal, Remoto"
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Contacto ou canal específico (opcional)
                    </label>
                    <input
                      type="text"
                      value={draft.collabContact}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, collabContact: e.target.value })
                      }
                      placeholder="Ex: feats@artista.com"
                      className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                    Observações para colaborações
                  </label>
                  <textarea
                    rows={2}
                    value={draft.collabNotes}
                    onChange={(e) => persistDraftLocally({ ...draft, collabNotes: e.target.value })}
                    placeholder="Ex: Envie sempre guia ou demo com BPM e tonalidade"
                    className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl p-3 text-sm text-[#121212] dark:text-white outline-none resize-none"
                  />
                </div>
              </div>
            )}

            {/* ETAPA 6 — PORTFÓLIO, REDES SOCIAIS & ACESSO */}
            {draft.step === 6 && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { key: 'instagram', label: 'Instagram' },
                    { key: 'facebook', label: 'Facebook' },
                    { key: 'tiktok', label: 'TikTok' },
                    { key: 'youtube', label: 'YouTube' },
                    { key: 'spotify', label: 'Spotify' },
                    { key: 'audiomack', label: 'Audiomack' },
                    { key: 'soundcloud', label: 'SoundCloud' },
                    { key: 'website', label: 'Website Oficial' },
                  ].map((item) => (
                    <div key={item.key}>
                      <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">
                        {item.label}
                      </label>
                      <input
                        type="url"
                        value={(draft as any)[item.key] || ''}
                        onChange={(e) =>
                          persistDraftLocally({ ...draft, [item.key]: e.target.value } as any)
                        }
                        placeholder="https://..."
                        className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Links de Videoclipes (um por linha)
                    </label>
                    <textarea
                      rows={3}
                      value={draft.videoclipsText}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, videoclipsText: e.target.value })
                      }
                      placeholder="https://youtube.com/watch?v=..."
                      className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl p-3 text-xs text-[#121212] dark:text-white outline-none resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                      Links de Músicas Já Lançadas (um por linha)
                    </label>
                    <textarea
                      rows={3}
                      value={draft.releasedMusicLinksText}
                      onChange={(e) =>
                        persistDraftLocally({ ...draft, releasedMusicLinksText: e.target.value })
                      }
                      placeholder="https://open.spotify.com/track/..."
                      className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl p-3 text-xs text-[#121212] dark:text-white outline-none resize-none"
                    />
                  </div>
                </div>

                {!legacySessionToMigrate && (
                  <div className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 space-y-4">
                    <p className="text-xs font-bold text-[#8A6500] dark:text-[#FFD600]">Credenciais de Acesso da Conta de Artista</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                          E-mail da Conta *
                        </label>
                        <input
                          type="email"
                          required
                          value={draft.email}
                          onChange={(e) =>
                            persistDraftLocally({ ...draft, email: e.target.value })
                          }
                          placeholder="artista@email.com"
                          className="w-full h-11 bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                          Palavra-passe *
                        </label>
                        <input
                          type="password"
                          required
                          value={artistPassword}
                          onChange={(e) => setArtistPassword(e.target.value)}
                          placeholder="Mínimo 6 caracteres"
                          className="w-full h-11 bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                          Confirmar Palavra-passe *
                        </label>
                        <input
                          type="password"
                          required
                          value={artistConfirm}
                          onChange={(e) => setArtistConfirm(e.target.value)}
                          placeholder="Repetir palavra-passe"
                          className="w-full h-11 bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#C79A00] dark:border-[#FFD600]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <label className="flex items-start gap-3 text-xs text-[#575757] dark:text-[#A1A1A1] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={draft.acceptedTerms}
                    onChange={(e) =>
                      persistDraftLocally({ ...draft, acceptedTerms: e.target.checked })
                    }
                    className="mt-0.5 w-4 h-4 accent-[#FFD600]"
                  />
                  <span>
                    Confirmo a veracidade dos dados fornecidos e aceito os Termos de Uso e Política de Privacidade da plataforma NIL-SON MUSIC.
                  </span>
                </label>
              </div>
            )}

            {/* Wizard Navigation Footer */}
            <div className="pt-4 border-t border-black/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
              {draft.step > 1 ? (
                <button
                  type="button"
                  onClick={handlePrevArtistStep}
                  className="h-11 px-5 rounded-xl bg-[#EFEFEA] dark:bg-[#202020] hover:bg-[#E4E4DE] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#121212] dark:text-white flex items-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Etapa Anterior</span>
                </button>
              ) : (
                <div className="text-xs text-[#575757] dark:text-[#A1A1A1] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#8A6500] dark:text-[#FFD600]" />
                  <span>O rascunho é guardado automaticamente neste dispositivo</span>
                </div>
              )}

              {draft.step < 6 ? (
                <button
                  type="button"
                  onClick={handleNextArtistStep}
                  className="h-11 px-6 rounded-xl bg-[#FFD600] hover:brightness-105 text-[#101010] font-bold text-xs flex items-center gap-2"
                >
                  <span>Próxima Etapa ({draft.step + 1}/6)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-12 px-7 rounded-xl bg-[#FFD600] hover:brightness-105 text-[#101010] font-extrabold text-sm flex items-center gap-2 disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isSubmitting ? 'A concluir...' : 'Concluir Perfil Profissional'}</span>
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
