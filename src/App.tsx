import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  DEMO_TRACKS,
  FEATURED_ARTISTS,
  GENRES_LIST,
  INITIAL_PLAYLISTS,
  INITIAL_BLOG_ARTICLES,
  INITIAL_AD_BANNERS,
} from './data/mockData';
import {
  Track,
  Artist,
  GenreCategory,
  Playlist,
  BlogArticle,
  AdBanner,
  ViewType,
  UserSession,
  PendingSubmission,
  PlaybackMode,
  SignatureJob,
  BookingRequest,
  FeatProposal,
  ArtistNotification,
  AccountReport,
} from './types';
import { audioEngine, downloadTrackFile } from './utils/audioEngine';
import {
  apiUrl,
  fetchPublicArtistsServer,
  toggleFollowArtistServer,
  updateUserProfileServer,
} from './services/api';
import {
  syncFavoritesToFirebase,
  fetchFavoritesFromFirebase,
  syncPlaylistsToFirebase,
  syncUserToFirebase,
  syncArtistProfileToFirebase,
  updateSubmissionStatusInFirebase,
  fetchPendingSubmissionsFromFirebase,
} from './services/firebase';
import { fetchPublicGenres } from './services/genres';

import { TopBar } from './components/TopBar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { PlayerBottomBar } from './components/PlayerBottomBar';
import { Footer } from './components/Footer';
import { DownloadModal } from './components/DownloadModal';
import { LyricsModal } from './components/LyricsModal';
import { QueueDrawer } from './components/QueueDrawer';
import { CreatePlaylistModal } from './components/CreatePlaylistModal';
import { AddToPlaylistModal } from './components/AddToPlaylistModal';
import { ToastNotification } from './components/ToastNotification';
import { AuthModal } from './components/AuthModal';
import { AdminAccessModal } from './components/AdminAccessModal';

import { HomeView } from './components/views/HomeView';
import { DiscoverView } from './components/views/DiscoverView';
import { ArtistsDirectoryView } from './components/views/ArtistsDirectoryView';
import { SearchView } from './components/views/SearchView';
import { TrackDetailView } from './components/views/TrackDetailView';
import { ArtistDetailView } from './components/views/ArtistDetailView';
import { BlogView } from './components/views/BlogView';
import { SubmitMusicView } from './components/views/SubmitMusicView';
import { LibraryView } from './components/views/LibraryView';
import { PlaylistDetailView } from './components/views/PlaylistDetailView';
import { AccountView } from './components/views/AccountView';
import { AuthOnboardingView } from './components/views/AuthOnboardingView';
import { ListenerDashboardView } from './components/views/ListenerDashboardView';
import { ArtistDashboardView } from './components/views/ArtistDashboardView';
import { LegalView } from './components/views/LegalView';
import { AdminDashboardView } from './components/views/AdminDashboardView';
import { NotFoundView } from './components/views/NotFoundView';
import defaultCover from './assets/images/cover_nilo_vibe_1796017081553.jpg';

const STORAGE_KEYS = {
  tracks: 'nilson_v2_tracks',
  artists: 'nilson_v2_artists',
  genres: 'nilson_v2_genres',
  playlists: 'nilson_v2_playlists',
  liked: 'nilson_v2_liked',
  downloads: 'nilson_v2_downloads',
  history: 'nilson_v2_history',
  bookings: 'nilson_v2_bookings',
  feats: 'nilson_v2_feats',
  notifications: 'nilson_v2_notifications',
  reports: 'nilson_v2_reports',
  articles: 'nilson_v2_articles',
  ads: 'nilson_v2_ads',
  submissions: 'nilson_v2_submissions',
  visits: 'nilson_v2_visits',
};

function mergeInitialItems<T extends { id: string }>(stored: T[], defaults: T[]): T[] {
  const map = new Map<string, T>();
  defaults.forEach((d) => map.set(d.id, d));
  stored.forEach((s) => {
    const def = map.get(s.id);
    map.set(s.id, def ? { ...def, ...s } : s);
  });
  return Array.from(map.values());
}

export default function App() {
  // Catalog & Editorial State
  const [tracks, setTracks] = useState<Track[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.tracks);
      if (raw) {
        const parsed: Track[] = JSON.parse(raw);
        return mergeInitialItems(parsed, DEMO_TRACKS).map((t) => {
          const demo = DEMO_TRACKS.find((d) => d.id === t.id);
          return demo
            ? {
                ...t,
                audioUrl: t.signedAudioUrl || demo.audioUrl,
                originalAudioUrl: demo.originalAudioUrl,
                coverUrl: demo.coverUrl,
              }
            : t;
        });
      }
    } catch {}
    return DEMO_TRACKS;
  });

  const [artists, setArtists] = useState<Artist[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.artists);
      if (raw) {
        return mergeInitialItems(JSON.parse(raw), FEATURED_ARTISTS).map((a) => {
          const demo = FEATURED_ARTISTS.find((d) => d.id === a.id);
          return demo ? { ...a, avatarUrl: demo.avatarUrl, coverUrl: demo.coverUrl } : a;
        });
      }
    } catch {}
    return FEATURED_ARTISTS;
  });

  const [genres, setGenres] = useState<GenreCategory[]>(GENRES_LIST);
  const [genresLoading, setGenresLoading] = useState<boolean>(true);
  const [genresError, setGenresError] = useState<string | null>(null);
  const [genresSource, setGenresSource] = useState<'supabase' | 'empty' | 'fallback'>('fallback');

  const loadGenres = useCallback(async () => {
    setGenresLoading(true);
    setGenresError(null);
    const result = await fetchPublicGenres();
    if (result.ok) {
      setGenres(result.genres);
      setGenresSource(result.source);
      setGenresError(null);
    } else {
      setGenres(GENRES_LIST);
      setGenresSource('fallback');
      setGenresError(result.errorMessage);
    }
    setGenresLoading(false);
  }, []);

  useEffect(() => {
    void loadGenres();
  }, [loadGenres]);

  const [playlists, setPlaylists] = useState<Playlist[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.playlists);
      const legacyRaw = localStorage.getItem('soundvault_playlists');
      const currentStored: Playlist[] = raw ? JSON.parse(raw) : [];
      const legacyCustom: Playlist[] = legacyRaw
        ? (JSON.parse(legacyRaw) as Playlist[]).filter((p) => p.isCustom)
        : [];
      const combined = [...currentStored, ...legacyCustom];
      if (combined.length > 0) {
        return mergeInitialItems(combined, INITIAL_PLAYLISTS).map((p) => {
          const demo = INITIAL_PLAYLISTS.find((d) => d.id === p.id);
          return demo ? { ...p, coverUrl: demo.coverUrl } : p;
        });
      }
    } catch {}
    return INITIAL_PLAYLISTS;
  });

  const [articles, setArticles] = useState<BlogArticle[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.articles);
      if (raw) {
        return mergeInitialItems(JSON.parse(raw), INITIAL_BLOG_ARTICLES).map((art) => {
          const demo = INITIAL_BLOG_ARTICLES.find((d) => d.id === art.id);
          return demo ? { ...art, imageUrl: demo.imageUrl } : art;
        });
      }
    } catch {}
    return INITIAL_BLOG_ARTICLES;
  });

  const [adBanners, setAdBanners] = useState<AdBanner[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.ads);
      if (raw) return JSON.parse(raw);
    } catch {}
    return INITIAL_AD_BANNERS;
  });

  const [pendingSubmissions, setPendingSubmissions] = useState<PendingSubmission[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.submissions);
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  });

  const [visitCount] = useState<number>(() => {
    try {
      const prev = Number(localStorage.getItem(STORAGE_KEYS.visits) || '0');
      const counted = sessionStorage.getItem('nilson_visit_counted');
      if (!counted) {
        const next = prev + 1;
        localStorage.setItem(STORAGE_KEYS.visits, String(next));
        sessionStorage.setItem('nilson_visit_counted', '1');
        return next;
      }
      return prev || 1;
    } catch {
      return 1;
    }
  });

  // Listener Favorites & Downloads (Free access without login)
  const [likedTrackIds, setLikedTrackIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.liked);
      if (raw) return new Set<string>(JSON.parse(raw));
    } catch {}
    return new Set<string>();
  });

  const [downloadHistoryIds, setDownloadHistoryIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.downloads);
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  });

  const [playHistoryIds, setPlayHistoryIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.history);
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  });

  const [bookingRequests, setBookingRequests] = useState<BookingRequest[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.bookings);
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  });

  const [featProposals, setFeatProposals] = useState<FeatProposal[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.feats);
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  });

  const [artistNotifications, setArtistNotifications] = useState<ArtistNotification[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.notifications);
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  });

  const [accountReports, setAccountReports] = useState<AccountReport[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.reports);
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  });

  // User Session (Listener or Artist) & Memory-only Tokens
  const [userSession, setUserSession] = useState<UserSession | null>(() => {
    try {
      const raw = localStorage.getItem('user_session');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [userToken, setUserToken] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminName, setAdminName] = useState<string>('Administrador Nil-Son');

  // Theme State (light | dark, persisted in localStorage)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('nilson_theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {}
    return 'dark';
  });

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = theme;
    try {
      localStorage.setItem('nilson_theme', theme);
    } catch {}
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#101010' : '#F6F6F4');
    }
  }, [theme]);

  // Navigation & Route State
  const [currentView, setCurrentView] = useState<ViewType>('home');
  const [authOnboardingMode, setAuthOnboardingMode] = useState<
    'choose-role' | 'login' | 'register-listener' | 'register-artist'
  >('choose-role');
  const [selectedTrackSlugOrId, setSelectedTrackSlugOrId] = useState<string | null>(null);
  const [selectedArtistSlugOrId, setSelectedArtistSlugOrId] = useState<string | null>(null);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [selectedArticleSlugOrId, setSelectedArticleSlugOrId] = useState<string | null>(null);
  const [discoverGenreFilter, setDiscoverGenreFilter] = useState<string>('Todos');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isLoadingPublicArtists, setIsLoadingPublicArtists] = useState<boolean>(true);

  // Audio Player State
  const [currentTrack, setCurrentTrack] = useState<Track | null>(() => DEMO_TRACKS[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(DEMO_TRACKS[0].duration || 28);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>('all');
  const [queue, setQueue] = useState<Track[]>(() => DEMO_TRACKS.slice(1, 4));

  // Modals & Drawers
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
  const [trackToDownload, setTrackToDownload] = useState<Track | null>(null);
  const [isLyricsModalOpen, setIsLyricsModalOpen] = useState(false);
  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const [isCreatePlaylistOpen, setIsCreatePlaylistOpen] = useState(false);
  const [isAddToPlaylistOpen, setIsAddToPlaylistOpen] = useState(false);
  const [trackForPlaylist, setTrackForPlaylist] = useState<Track | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAdminAccessModalOpen, setIsAdminAccessModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3500);
  }, []);

  // Optional GA4, AdSense & Search Console dynamic tags (only when configured in Vercel env vars)
  useEffect(() => {
    const env = (import.meta as any).env || {};
    if (env.VITE_GA_MEASUREMENT_ID && !document.getElementById('nilson-ga4')) {
      const s1 = document.createElement('script');
      s1.id = 'nilson-ga4';
      s1.async = true;
      s1.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(env.VITE_GA_MEASUREMENT_ID)}`;
      document.head.appendChild(s1);

      const s2 = document.createElement('script');
      s2.textContent = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${env.VITE_GA_MEASUREMENT_ID}');`;
      document.head.appendChild(s2);
    }

    if (env.VITE_ADSENSE_CLIENT_ID && !document.getElementById('nilson-adsense')) {
      const adScript = document.createElement('script');
      adScript.id = 'nilson-adsense';
      adScript.async = true;
      adScript.crossOrigin = 'anonymous';
      adScript.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        env.VITE_ADSENSE_CLIENT_ID
      )}`;
      document.head.appendChild(adScript);
    }

    if (env.VITE_GOOGLE_SITE_VERIFICATION && !document.querySelector('meta[name="google-site-verification"]')) {
      const meta = document.createElement('meta');
      meta.name = 'google-site-verification';
      meta.content = env.VITE_GOOGLE_SITE_VERIFICATION;
      document.head.appendChild(meta);
    }
  }, []);

  // Persist local collections
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.tracks, JSON.stringify(tracks));
    } catch {}
  }, [tracks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.artists, JSON.stringify(artists));
    } catch {}
  }, [artists]);

  useEffect(() => {
    if (genresSource !== 'supabase') return;
    try {
      localStorage.setItem(STORAGE_KEYS.genres, JSON.stringify(genres));
    } catch {}
  }, [genres, genresSource]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.playlists, JSON.stringify(playlists));
    } catch {}
  }, [playlists]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.articles, JSON.stringify(articles));
    } catch {}
  }, [articles]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ads, JSON.stringify(adBanners));
    } catch {}
  }, [adBanners]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.submissions, JSON.stringify(pendingSubmissions));
    } catch {}
  }, [pendingSubmissions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.liked, JSON.stringify(Array.from(likedTrackIds)));
    } catch {}
  }, [likedTrackIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.downloads, JSON.stringify(downloadHistoryIds));
    } catch {}
  }, [downloadHistoryIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(playHistoryIds));
    } catch {}
  }, [playHistoryIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.bookings, JSON.stringify(bookingRequests));
    } catch {}
  }, [bookingRequests]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.feats, JSON.stringify(featProposals));
    } catch {}
  }, [featProposals]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.notifications, JSON.stringify(artistNotifications));
    } catch {}
  }, [artistNotifications]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.reports, JSON.stringify(accountReports));
    } catch {}
  }, [accountReports]);

  useEffect(() => {
    try {
      if (userSession) {
        localStorage.setItem('user_session', JSON.stringify(userSession));
      } else {
        localStorage.removeItem('user_session');
      }
    } catch {}
  }, [userSession]);

  // Sync Firebase submissions & public server artists if configured
  useEffect(() => {
    fetchPendingSubmissionsFromFirebase()
      .then((remote) => {
        if (remote && remote.length > 0) {
          setPendingSubmissions((prev) => mergeInitialItems(prev, remote));
        }
      })
      .catch(() => {});

    fetchPublicArtistsServer()
      .then((remoteArtists) => {
        if (remoteArtists && remoteArtists.length > 0) {
          setArtists((prev) =>
            mergeInitialItems(remoteArtists, prev).map((a) => {
              const demo = FEATURED_ARTISTS.find((d) => d.id === a.id);
              return demo
                ? { ...a, avatarUrl: a.avatarUrl || demo.avatarUrl, coverUrl: a.coverUrl || demo.coverUrl }
                : a;
            })
          );
        }
      })
      .catch(() => {})
      .finally(() => {
        setIsLoadingPublicArtists(false);
      });
  }, []);

  // Friendly URL Parsing & Sync
  const applyRouteFromPath = useCallback((pathname: string) => {
    const clean = pathname.replace(/\/+$/, '') || '/';
    if (clean === '/') {
      setCurrentView('home');
    } else if (clean === '/descobrir') {
      setCurrentView('discover');
    } else if (clean === '/artistas') {
      setCurrentView('artists-directory');
    } else if (clean === '/pesquisa') {
      setCurrentView('search');
    } else if (clean === '/biblioteca') {
      setCurrentView('library');
    } else if (clean === '/conta') {
      setCurrentView('account');
    } else if (clean === '/entrar') {
      setAuthOnboardingMode('login');
      setCurrentView('auth-onboarding');
    } else if (clean === '/registar') {
      setAuthOnboardingMode('choose-role');
      setCurrentView('auth-onboarding');
    } else if (clean === '/painel-ouvinte') {
      setCurrentView('listener-dashboard');
    } else if (clean === '/painel-artista') {
      setCurrentView('artist-dashboard');
    } else if (clean === '/enviar-musica') {
      setCurrentView('submit-music');
    } else if (clean === '/admin') {
      setCurrentView('admin-dashboard');
    } else if (clean === '/sobre') {
      setCurrentView('legal-about');
    } else if (clean === '/contactos') {
      setCurrentView('legal-contact');
    } else if (clean === '/privacidade') {
      setCurrentView('legal-privacy');
    } else if (clean === '/termos') {
      setCurrentView('legal-terms');
    } else if (clean === '/blog') {
      setSelectedArticleSlugOrId(null);
      setCurrentView('blog');
    } else if (clean.startsWith('/blog/')) {
      setSelectedArticleSlugOrId(decodeURIComponent(clean.slice(6)));
      setCurrentView('blog-detail');
    } else if (clean.startsWith('/musica/')) {
      setSelectedTrackSlugOrId(decodeURIComponent(clean.slice(8)));
      setCurrentView('track-detail');
    } else if (clean.startsWith('/artista/')) {
      setSelectedArtistSlugOrId(decodeURIComponent(clean.slice(9)));
      setCurrentView('artist-detail');
    } else if (clean.startsWith('/playlist/')) {
      setSelectedPlaylistId(decodeURIComponent(clean.slice(10)));
      setCurrentView('playlist-detail');
    } else {
      setCurrentView('not-found');
    }
  }, []);

  useEffect(() => {
    applyRouteFromPath(window.location.pathname);
    const onPopState = () => applyRouteFromPath(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [applyRouteFromPath]);

  const navigateTo = useCallback((view: ViewType, slugOrId?: string) => {
    let nextPath = '/';
    if (view === 'discover') nextPath = '/descobrir';
    else if (view === 'artists-directory') nextPath = '/artistas';
    else if (view === 'search') nextPath = '/pesquisa';
    else if (view === 'library') nextPath = '/biblioteca';
    else if (view === 'account') nextPath = '/conta';
    else if (view === 'auth-onboarding') nextPath = '/registar';
    else if (view === 'listener-dashboard') nextPath = '/painel-ouvinte';
    else if (view === 'artist-dashboard') nextPath = '/painel-artista';
    else if (view === 'submit-music') nextPath = '/enviar-musica';
    else if (view === 'admin-dashboard') nextPath = '/admin';
    else if (view === 'legal-about') nextPath = '/sobre';
    else if (view === 'legal-contact') nextPath = '/contactos';
    else if (view === 'legal-privacy') nextPath = '/privacidade';
    else if (view === 'legal-terms') nextPath = '/termos';
    else if (view === 'blog') {
      setSelectedArticleSlugOrId(null);
      nextPath = '/blog';
    } else if (view === 'blog-detail' && slugOrId) {
      setSelectedArticleSlugOrId(slugOrId);
      nextPath = `/blog/${encodeURIComponent(slugOrId)}`;
    } else if (view === 'track-detail' && slugOrId) {
      setSelectedTrackSlugOrId(slugOrId);
      nextPath = `/musica/${encodeURIComponent(slugOrId)}`;
    } else if (view === 'artist-detail' && slugOrId) {
      setSelectedArtistSlugOrId(slugOrId);
      nextPath = `/artista/${encodeURIComponent(slugOrId)}`;
    } else if (view === 'playlist-detail' && slugOrId) {
      setSelectedPlaylistId(slugOrId);
      nextPath = `/playlist/${encodeURIComponent(slugOrId)}`;
    }

    setCurrentView(view);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleInternalNavigate = useCallback(
    (path: string) => {
      if (path.startsWith('http://') || path.startsWith('https://')) {
        window.open(path, '_blank', 'noopener,noreferrer');
        return;
      }
      if (window.location.pathname !== path) {
        window.history.pushState({}, '', path);
      }
      applyRouteFromPath(path);
    },
    [applyRouteFromPath]
  );

  // Selected Entity Resolution
  const publishedTracks = useMemo(
    () => tracks.filter((t) => t.publicationStatus === 'published'),
    [tracks]
  );

  const featuredTrack = useMemo(
    () => publishedTracks.find((t) => t.isPromoted) || publishedTracks[0] || tracks[0],
    [publishedTracks, tracks]
  );

  const selectedTrack = useMemo(() => {
    if (currentView !== 'track-detail' || !selectedTrackSlugOrId) return null;
    return (
      tracks.find(
        (t) =>
          (t.id === selectedTrackSlugOrId || t.slug === selectedTrackSlugOrId) &&
          (t.publicationStatus === 'published' || Boolean(adminToken))
      ) || null
    );
  }, [currentView, tracks, selectedTrackSlugOrId, adminToken]);

  const visibleArtists = useMemo(
    () =>
      artists.filter((a) => !a.moderationStatus || a.moderationStatus === 'approved'),
    [artists]
  );

  const selectedArtist = useMemo(() => {
    if (currentView !== 'artist-detail' || !selectedArtistSlugOrId) return null;
    const canView = (a: Artist) =>
      !a.moderationStatus ||
      a.moderationStatus === 'approved' ||
      (userSession?.role === 'artist' &&
        (a.userId === userSession.id || a.id === userSession.artistId)) ||
      Boolean(adminToken);

    return (
      artists.find(
        (a) =>
          (a.id === selectedArtistSlugOrId || a.slug === selectedArtistSlugOrId) &&
          canView(a)
      ) || null
    );
  }, [currentView, artists, selectedArtistSlugOrId, userSession, adminToken]);

  const currentArtistProfile = useMemo(() => {
    if (userSession?.role !== 'artist') return null;
    return (
      artists.find(
        (a) => a.id === userSession.artistId || a.userId === userSession.id
      ) || null
    );
  }, [userSession, artists]);

  const selectedPlaylist = useMemo(() => {
    if (currentView !== 'playlist-detail' || !selectedPlaylistId) return null;
    return playlists.find((p) => p.id === selectedPlaylistId) || null;
  }, [currentView, playlists, selectedPlaylistId]);

  const selectedArticle = useMemo(() => {
    if (currentView !== 'blog-detail' || !selectedArticleSlugOrId) return null;
    return (
      articles.find(
        (a) => a.id === selectedArticleSlugOrId || a.slug === selectedArticleSlugOrId
      ) || null
    );
  }, [currentView, articles, selectedArticleSlugOrId]);

  // Dynamic Document Title, Meta Robots, Open Graph, Canonical & Schema.org Structured Data for SEO
  useEffect(() => {
    const SITE_ORIGIN = 'https://nilsonmusic.vercel.app';
    const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-default.jpg`;

    const resolveSeoImage = (src?: string): string => {
      if (!src || src.startsWith('data:')) return DEFAULT_OG_IMAGE;
      if (src.startsWith('http://') || src.startsWith('https://')) return src;
      if (src.startsWith('/')) return `${SITE_ORIGIN}${src}`;
      return `${SITE_ORIGIN}/${src.replace(/^\.?\//, '')}`;
    };

    const toIsoDuration = (sec?: number): string | undefined => {
      if (!sec || !Number.isFinite(sec) || sec <= 0) return undefined;
      const mins = Math.floor(sec / 60);
      const rem = Math.floor(sec % 60);
      return mins > 0 ? `PT${mins}M${rem}S` : `PT${rem}S`;
    };

    let title = 'NIL-SON MUSIC — A tua música, o teu espaço';
    let desc =
      'Descobre novos talentos angolanos e lusófonos, lê notícias musicais e faz download grátis com assinatura sonora na NIL-SON MUSIC.';
    let robots = 'index, follow';
    let ogType = 'website';
    let ogImage = DEFAULT_OG_IMAGE;
    const pathname = window.location.pathname || '/';
    let canonicalUrl = `${SITE_ORIGIN}${pathname === '/' ? '/' : pathname.replace(/\/+$/, '')}`;
    let structuredData: Record<string, any> | null = null;

    if (currentView === 'track-detail') {
      if (selectedTrack) {
        title = `${selectedTrack.title} — ${selectedTrack.artist} | NIL-SON MUSIC`;
        desc =
          selectedTrack.description ||
          `Ouve e faz download de ${selectedTrack.title} por ${selectedTrack.artist} na NIL-SON MUSIC.`;
        ogType = 'music.song';
        ogImage = resolveSeoImage(selectedTrack.coverUrl);
        const isoDuration = toIsoDuration(selectedTrack.duration);
        structuredData = {
          '@context': 'https://schema.org',
          '@type': 'MusicRecording',
          name: selectedTrack.title,
          byArtist: { '@type': 'MusicGroup', name: selectedTrack.artist },
          genre: selectedTrack.genre,
          datePublished: selectedTrack.releaseDate,
          url: canonicalUrl,
          description: desc,
          image: ogImage,
          inLanguage: 'pt-AO',
          publisher: { '@id': `${SITE_ORIGIN}/#organization` },
          ...(isoDuration ? { duration: isoDuration } : {}),
          ...(selectedTrack.album
            ? { inAlbum: { '@type': 'MusicAlbum', name: selectedTrack.album } }
            : {}),
        };
      } else {
        title = '404 — Música não encontrada | NIL-SON MUSIC';
        desc = 'A faixa solicitada não está disponível no catálogo público da NIL-SON MUSIC.';
        robots = 'noindex, nofollow';
      }
    } else if (currentView === 'artist-detail') {
      if (selectedArtist) {
        title = `${selectedArtist.name} — Perfil Oficial | NIL-SON MUSIC`;
        desc =
          selectedArtist.bio ||
          `Perfil oficial de ${selectedArtist.name} na NIL-SON MUSIC: músicas, biografia, espetáculos e colaborações.`;
        ogType = 'profile';
        ogImage = resolveSeoImage(selectedArtist.coverUrl || selectedArtist.avatarUrl);
        const socialUrls = Object.values(selectedArtist.socialLinks || {}).filter((u): u is string => {
          if (!u || typeof u !== 'string') return false;
          try {
            const parsed = new URL(u);
            return parsed.pathname.length > 1;
          } catch {
            return false;
          }
        });
        const locationLabel =
          [selectedArtist.city, selectedArtist.country].filter(Boolean).join(', ') ||
          selectedArtist.location;
        structuredData = {
          '@context': 'https://schema.org',
          '@type': 'MusicGroup',
          name: selectedArtist.name,
          genre: selectedArtist.genres,
          url: canonicalUrl,
          description: desc,
          image: ogImage,
          ...(locationLabel
            ? { foundingLocation: { '@type': 'Place', name: locationLabel } }
            : {}),
          ...(socialUrls.length > 0 ? { sameAs: socialUrls } : {}),
        };
      } else if (!isLoadingPublicArtists) {
        title = '404 — Artista não encontrado | NIL-SON MUSIC';
        desc = 'O perfil de artista solicitado não existe ou não está disponível publicamente.';
        robots = 'noindex, nofollow';
      }
    } else if (currentView === 'blog-detail') {
      if (selectedArticle) {
        title = `${selectedArticle.title} | Blog NIL-SON MUSIC`;
        desc = selectedArticle.excerpt;
        ogType = 'article';
        ogImage = resolveSeoImage(selectedArticle.imageUrl);
        structuredData = {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: selectedArticle.title,
          author: { '@type': 'Person', name: selectedArticle.author },
          datePublished: selectedArticle.publishedAt,
          articleSection: selectedArticle.category,
          url: canonicalUrl,
          mainEntityOfPage: canonicalUrl,
          description: desc,
          image: ogImage,
          inLanguage: 'pt-AO',
          publisher: { '@id': `${SITE_ORIGIN}/#organization` },
        };
      } else {
        title = '404 — Artigo não encontrado | NIL-SON MUSIC';
        desc = 'O artigo ou notícia solicitada não foi encontrada no blog da NIL-SON MUSIC.';
        robots = 'noindex, nofollow';
      }
    } else if (currentView === 'discover') {
      title = 'Descobrir Músicas e Géneros | NIL-SON MUSIC';
      desc =
        'Explora lançamentos de Afro House, Semba, Kizomba, Rap, Trap e R&B de artistas angolanos e lusófonos na NIL-SON MUSIC.';
    } else if (currentView === 'artists-directory') {
      title = 'Diretório de Artistas | NIL-SON MUSIC';
      desc =
        'Descobre artistas angolanos e lusófonos, contrata talentos para espetáculos e cria novas colaborações musicais na NIL-SON MUSIC.';
    } else if (currentView === 'blog') {
      title = 'Blog e Notícias Musicais | NIL-SON MUSIC';
      desc =
        'Lê notícias, entrevistas e análises sobre a música angolana, Afro House, Hip-Hop, Semba e cultura lusófona na NIL-SON MUSIC.';
    } else if (currentView === 'submit-music') {
      title = 'Enviar Música | NIL-SON MUSIC';
      desc =
        'Envia a tua música para avaliação editorial e publicação gratuita com assinatura sonora oficial na NIL-SON MUSIC.';
    } else if (currentView === 'legal-about') {
      title = 'Sobre a NIL-SON MUSIC — Plataforma Musical de Angola';
      desc =
        'Conhece a missão da NIL-SON MUSIC na divulgação de artistas independentes, curadoria editorial e cultura musical em Angola e nos PALOP.';
    } else if (currentView === 'legal-contact') {
      title = 'Contactos Oficiais | NIL-SON MUSIC';
      desc =
        'Entra em contacto com a equipa da NIL-SON MUSIC para envio de lançamentos, parcerias comerciais e atendimento editorial.';
    } else if (currentView === 'legal-privacy') {
      title = 'Política de Privacidade | NIL-SON MUSIC';
      desc =
        'Consulta como a NIL-SON MUSIC trata dados de ouvintes, artistas e submissões musicais com transparência e segurança.';
    } else if (currentView === 'legal-terms') {
      title = 'Termos de Utilização | NIL-SON MUSIC';
      desc =
        'Lê as regras de submissão de faixas, direitos autorais e autorização da Assinatura Sonora Oficial da NIL-SON MUSIC.';
    } else if (currentView === 'search') {
      title = 'Pesquisa de Músicas, Artistas e Artigos | NIL-SON MUSIC';
      desc =
        'Pesquisa faixas, artistas, géneros musicais e notícias publicadas na plataforma NIL-SON MUSIC.';
      robots = 'noindex, follow';
      canonicalUrl = `${SITE_ORIGIN}/pesquisa`;
    } else if (currentView === 'admin-dashboard') {
      title = 'Painel Administrativo | NIL-SON MUSIC';
      desc = 'Área administrativa protegida da plataforma NIL-SON MUSIC.';
      robots = 'noindex, nofollow';
    } else if (currentView === 'account') {
      title = 'A Minha Conta | NIL-SON MUSIC';
      desc = 'Gestão de conta e preferências na NIL-SON MUSIC.';
      robots = 'noindex, nofollow';
    } else if (currentView === 'auth-onboarding') {
      title = 'Entrar ou Criar Conta | NIL-SON MUSIC';
      desc = 'Autenticação e registo de ouvintes e artistas na NIL-SON MUSIC.';
      robots = 'noindex, nofollow';
    } else if (currentView === 'listener-dashboard') {
      title = 'Painel do Ouvinte | NIL-SON MUSIC';
      desc = 'Painel privado do ouvinte na NIL-SON MUSIC.';
      robots = 'noindex, nofollow';
    } else if (currentView === 'artist-dashboard') {
      title = 'Painel do Artista | NIL-SON MUSIC';
      desc = 'Painel privado de gestão artística na NIL-SON MUSIC.';
      robots = 'noindex, nofollow';
    } else if (currentView === 'library') {
      title = 'A Minha Biblioteca Musical | NIL-SON MUSIC';
      desc = 'Favoritos, downloads e playlists pessoais na NIL-SON MUSIC.';
      robots = 'noindex, nofollow';
    } else if (currentView === 'playlist-detail') {
      if (selectedPlaylist) {
        title = `${selectedPlaylist.title} | Playlist NIL-SON MUSIC`;
        desc = selectedPlaylist.description || `Playlist ${selectedPlaylist.title} na NIL-SON MUSIC.`;
        ogImage = resolveSeoImage(selectedPlaylist.coverUrl);
        robots =
          selectedPlaylist.isCustom || Boolean(selectedPlaylist.ownerUserId)
            ? 'noindex, nofollow'
            : 'noindex, follow';
      } else {
        title = '404 — Playlist não encontrada | NIL-SON MUSIC';
        desc = 'A playlist solicitada não existe ou está disponível apenas no dispositivo de origem.';
        robots = 'noindex, nofollow';
      }
    } else if (currentView === 'not-found') {
      title = '404 — Página não encontrada | NIL-SON MUSIC';
      desc = 'O endereço solicitado não existe na plataforma NIL-SON MUSIC.';
      robots = 'noindex, nofollow';
    }

    document.title = title;
    const upsertMeta = (
      attrName: 'name' | 'property',
      attrValue: string,
      contentAttr: 'content' | 'href',
      val: string,
      tagName: 'meta' | 'link' = 'meta'
    ) => {
      const selector = `${tagName}[${attrName}="${attrValue}"]`;
      let el = document.head.querySelector(selector);
      if (!el) {
        el = document.createElement(tagName);
        el.setAttribute(attrName, attrValue);
        document.head.appendChild(el);
      }
      el.setAttribute(contentAttr, val);
    };

    upsertMeta('name', 'description', 'content', desc);
    upsertMeta('name', 'robots', 'content', robots);
    upsertMeta('property', 'og:type', 'content', ogType);
    upsertMeta('property', 'og:title', 'content', title);
    upsertMeta('property', 'og:description', 'content', desc);
    upsertMeta('property', 'og:url', 'content', canonicalUrl);
    upsertMeta('property', 'og:image', 'content', ogImage);
    upsertMeta('name', 'twitter:title', 'content', title);
    upsertMeta('name', 'twitter:description', 'content', desc);
    upsertMeta('name', 'twitter:image', 'content', ogImage);
    upsertMeta('rel' as any, 'canonical', 'href', canonicalUrl, 'link');

    const existingDynamicLd = document.getElementById('dynamic-jsonld') as HTMLScriptElement | null;
    if (structuredData) {
      let ldEl = existingDynamicLd;
      if (!ldEl) {
        ldEl = document.createElement('script');
        ldEl.id = 'dynamic-jsonld';
        ldEl.type = 'application/ld+json';
        document.head.appendChild(ldEl);
      }
      ldEl.textContent = JSON.stringify(structuredData);
    } else if (existingDynamicLd) {
      existingDynamicLd.remove();
    }
  }, [
    currentView,
    selectedTrack,
    selectedArtist,
    selectedArticle,
    selectedPlaylist,
    isLoadingPublicArtists,
  ]);

  // Audio Playback Handlers
  const handlePlayTrack = useCallback(
    (track: Track) => {
      const streamUrl = track.signedAudioUrl || track.audioUrl;
      if (currentTrack?.id === track.id) {
        if (isPlaying) {
          audioEngine.pause();
        } else {
          audioEngine.resume(streamUrl);
        }
        return;
      }

      setCurrentTrack(track);
      setCurrentTime(0);
      setDuration(track.duration || 28);
      audioEngine.playTrack(streamUrl);

      setTracks((prev) =>
        prev.map((t) => (t.id === track.id ? { ...t, playsCount: t.playsCount + 1 } : t))
      );
      setPlayHistoryIds((prev) => [track.id, ...prev.filter((id) => id !== track.id)].slice(0, 50));
    },
    [currentTrack, isPlaying]
  );

  const handlePlayPause = useCallback(() => {
    if (!currentTrack) {
      if (publishedTracks[0]) handlePlayTrack(publishedTracks[0]);
      return;
    }
    if (isPlaying) {
      audioEngine.pause();
    } else {
      audioEngine.resume(currentTrack.signedAudioUrl || currentTrack.audioUrl);
    }
  }, [currentTrack, isPlaying, publishedTracks, handlePlayTrack]);

  const handleNextTrack = useCallback(() => {
    if (playbackMode === 'one' && currentTrack) {
      audioEngine.seek(0);
      audioEngine.playTrack(currentTrack.signedAudioUrl || currentTrack.audioUrl);
      return;
    }
    if (queue.length > 0) {
      const next = queue[0];
      setQueue((prev) => prev.slice(1));
      handlePlayTrack(next);
      return;
    }
    if (publishedTracks.length === 0) return;
    let nextIdx = 0;
    if (playbackMode === 'shuffle') {
      nextIdx = Math.floor(Math.random() * publishedTracks.length);
    } else if (currentTrack) {
      const idx = publishedTracks.findIndex((t) => t.id === currentTrack.id);
      nextIdx = (idx + 1) % publishedTracks.length;
    }
    handlePlayTrack(publishedTracks[nextIdx]);
  }, [playbackMode, currentTrack, queue, publishedTracks, handlePlayTrack]);

  const handlePrevTrack = useCallback(() => {
    if (currentTime > 3) {
      audioEngine.seek(0);
      setCurrentTime(0);
      return;
    }
    if (publishedTracks.length === 0) return;
    const idx = currentTrack ? publishedTracks.findIndex((t) => t.id === currentTrack.id) : 0;
    const prevIdx = (idx - 1 + publishedTracks.length) % publishedTracks.length;
    handlePlayTrack(publishedTracks[prevIdx]);
  }, [currentTime, currentTrack, publishedTracks, handlePlayTrack]);

  useEffect(() => {
    audioEngine.setCallbacks(
      (time, dur) => {
        setCurrentTime(time);
        if (dur && Number.isFinite(dur) && dur > 0) setDuration(dur);
      },
      () => handleNextTrack(),
      (playing) => setIsPlaying(playing)
    );
  }, [handleNextTrack]);

  const handleSeek = useCallback((sec: number) => {
    setCurrentTime(sec);
    audioEngine.seek(sec);
  }, []);

  const handleVolumeChange = useCallback(
    (val: number) => {
      setVolume(val);
      audioEngine.setVolume(val);
      if (isMuted && val > 0) setIsMuted(false);
    },
    [isMuted]
  );

  const handleToggleMute = useCallback(() => {
    const next = !isMuted;
    setIsMuted(next);
    audioEngine.toggleMute(next);
  }, [isMuted]);

  const handleToggleRepeat = useCallback(() => {
    setPlaybackMode((prev) => {
      const next: PlaybackMode = prev === 'one' ? 'all' : 'one';
      audioEngine.setLoop(next === 'one');
      showToast(
        next === 'one'
          ? 'Repetir música activado'
          : 'Repetir música desactivado'
      );
      return next;
    });
  }, [showToast]);

  const handleToggleShuffle = useCallback(() => {
    setPlaybackMode((prev) => {
      const next: PlaybackMode = prev === 'shuffle' ? 'all' : 'shuffle';
      audioEngine.setLoop(false);
      showToast(
        next === 'shuffle'
          ? 'Reprodução aleatória activada'
          : 'Reprodução aleatória desactivada'
      );
      return next;
    });
  }, [showToast]);

  const handlePlayPlaylist = useCallback(
    (playlistTracks: Track[]) => {
      if (playlistTracks.length === 0) return;
      const [first, ...rest] = playlistTracks;
      setPlaybackMode('all');
      audioEngine.setLoop(false);
      setQueue(rest);
      handlePlayTrack(first);
    },
    [handlePlayTrack]
  );

  const handlePlayPlaylistShuffled = useCallback(
    (playlistTracks: Track[]) => {
      if (playlistTracks.length === 0) return;
      const shuffled = [...playlistTracks];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      const [first, ...rest] = shuffled;
      setPlaybackMode('shuffle');
      audioEngine.setLoop(false);
      setQueue(rest);
      handlePlayTrack(first);
      showToast('Playlist em modo aleatório');
    },
    [handlePlayTrack, showToast]
  );

  // Likes & Playlists
  const handleToggleLike = useCallback(
    (trackId: string) => {
      setLikedTrackIds((prev) => {
        const next = new Set<string>(prev);
        if (next.has(trackId)) {
          next.delete(trackId);
          showToast('Removida dos favoritos');
        } else {
          next.add(trackId);
          showToast('Guardada nos favoritos');
        }
        if (userSession) {
          syncFavoritesToFirebase(userSession.id, Array.from(next) as string[]).catch(() => {});
        }
        return next;
      });
    },
    [userSession, showToast]
  );

  const handleCreatePlaylist = useCallback(
    (newPlaylist: Playlist) => {
      setPlaylists((prev) => {
        const updated = [newPlaylist, ...prev];
        if (userSession) syncPlaylistsToFirebase(userSession.id, updated).catch(() => {});
        return updated;
      });
      showToast(`Playlist "${newPlaylist.title}" criada!`);
      navigateTo('playlist-detail', newPlaylist.id);
    },
    [userSession, showToast, navigateTo]
  );

  const handleToggleTrackInPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      setPlaylists((prev) =>
        prev.map((p) => {
          if (p.id !== playlistId) return p;
          const exists = p.trackIds.includes(trackId);
          const nextIds = exists
            ? p.trackIds.filter((id) => id !== trackId)
            : [...p.trackIds, trackId];
          showToast(
            exists
              ? `Removida de "${p.title}"`
              : `Adicionada à playlist "${p.title}"`
          );
          return { ...p, trackIds: nextIds };
        })
      );
    },
    [showToast]
  );

  const handleCreateAndAddPlaylist = useCallback(
    (title: string, trackId: string) => {
      const created: Playlist = {
        id: `custom-pl-${Date.now()}`,
        title: title.trim(),
        description: 'Playlist pessoal na NIL-SON MUSIC',
        coverUrl: defaultCover,
        trackIds: [trackId],
        isCustom: true,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setPlaylists((prev) => [created, ...prev]);
      showToast(`Playlist "${created.title}" criada!`);
    },
    [showToast]
  );

  // Download Action (prefers signedAudioUrl from Assinatura Sonora FFmpeg)
  const handleConfirmDownload = useCallback(async (track: Track) => {
    await downloadTrackFile(track.title, track.artist, track.audioUrl, track.signedAudioUrl);
    setTracks((prev) =>
      prev.map((t) => (t.id === track.id ? { ...t, downloadsCount: t.downloadsCount + 1 } : t))
    );
    setDownloadHistoryIds((prev) => Array.from(new Set([track.id, ...prev])));
  }, []);

  // Submissions & Admin Approval (Gated by Assinatura Sonora validation)
  const handleApproveSubmission = useCallback(
    (submission: PendingSubmission, signedJob?: SignatureJob) => {
      if (!signedJob || signedJob.state !== 'Concluído' || !signedJob.signedUrl) {
        showToast(
          'A publicação só é permitida após incorporar as 2 assinaturas oficiais via FFmpeg.'
        );
        return;
      }

      const signedFullUrl = apiUrl(signedJob.signedUrl);
      const publishedTrack: Track = {
        ...submission.track,
        audioUrl: signedFullUrl,
        signedAudioUrl: signedFullUrl,
        publicationStatus: 'published',
        signatureStatus: 'Concluído',
        signaturePoints:
          signedJob.point1Sec !== null && signedJob.point2Sec !== null
            ? [signedJob.point1Sec, signedJob.point2Sec]
            : undefined,
      };

      setPendingSubmissions((prev) =>
        prev.map((s) => (s.id === submission.id ? { ...s, status: 'approved' } : s))
      );
      updateSubmissionStatusInFirebase(submission.id, 'approved').catch(() => {});
      setTracks((prev) => [publishedTrack, ...prev.filter((t) => t.id !== publishedTrack.id)]);
      showToast(`"${publishedTrack.title}" assinada e publicada no catálogo!`);
    },
    [showToast]
  );

  const handleRejectSubmission = useCallback(
    (submissionId: string, reason?: string) => {
      setPendingSubmissions((prev) =>
        prev.map((s) =>
          s.id === submissionId ? { ...s, status: 'rejected', notes: reason } : s
        )
      );
      updateSubmissionStatusInFirebase(submissionId, 'rejected', reason).catch(() => {});
      showToast('Submissão recusada.');
    },
    [showToast]
  );

  const likedTracksList = useMemo(
    () => publishedTracks.filter((t) => likedTrackIds.has(t.id)),
    [publishedTracks, likedTrackIds]
  );

  const downloadedTracksList = useMemo(
    () => publishedTracks.filter((t) => downloadHistoryIds.includes(t.id)),
    [publishedTracks, downloadHistoryIds]
  );

  const handleToggleFollowArtist = useCallback(
    (artistId: string) => {
      if (!userSession) {
        showToast('Crie uma conta gratuita de Ouvinte ou inicie sessão para seguir artistas.');
        setAuthOnboardingMode('choose-role');
        navigateTo('auth-onboarding');
        return;
      }
      const prevFollowed = userSession.followedArtistIds || [];
      const isCurrentlyFollowing = prevFollowed.includes(artistId);
      const nextFollowed = isCurrentlyFollowing
        ? prevFollowed.filter((id) => id !== artistId)
        : [...prevFollowed, artistId];
      const updatedSession: UserSession = {
        ...userSession,
        followedArtistIds: nextFollowed,
      };
      setUserSession(updatedSession);
      setArtists((prev) =>
        prev.map((a) =>
          a.id === artistId
            ? {
                ...a,
                followersCount: Math.max(
                  0,
                  (a.followersCount || 0) + (isCurrentlyFollowing ? -1 : 1)
                ),
              }
            : a
        )
      );
      if (userToken) {
        toggleFollowArtistServer(userToken, artistId).catch(() => {});
      }
      syncUserToFirebase(updatedSession).catch(() => {});
      showToast(
        isCurrentlyFollowing
          ? 'Deixou de seguir este artista.'
          : 'Artista adicionado aos seus seguidos!'
      );
    },
    [userSession, userToken, navigateTo, showToast]
  );

  const openAuthFlow = useCallback(
    (mode: 'choose-role' | 'login' | 'register-listener' | 'register-artist') => {
      setAuthOnboardingMode(mode);
      navigateTo('auth-onboarding');
    },
    [navigateTo]
  );

  return (
    <div className="min-h-screen bg-[#F6F6F4] text-[#121212] dark:bg-[#101010] dark:text-white flex flex-col transition-colors duration-200">
      <TopBar
        currentView={currentView}
        searchTerm={searchTerm}
        onNavigate={(v, id) => navigateTo(v, id)}
        onSearchChange={setSearchTerm}
        userSession={userSession}
        isAdminAuthenticated={Boolean(adminToken)}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-36 md:pb-28">
        {currentView === 'home' && featuredTrack && (
          <HomeView
            featuredTrack={featuredTrack}
            tracks={publishedTracks}
            artists={visibleArtists}
            genres={genres}
            genresLoading={genresLoading}
            genresError={genresError}
            onRetryGenres={loadGenres}
            playlists={playlists}
            articles={articles}
            adBanners={adBanners}
            currentTrack={currentTrack}
            isPlaying={isPlaying}
            likedTrackIds={likedTrackIds}
            onPlayToggle={handlePlayTrack}
            onOpenTrack={(t) => navigateTo('track-detail', t.slug)}
            onOpenDownloadModal={(t) => {
              setTrackToDownload(t);
              setIsDownloadModalOpen(true);
            }}
            onToggleLike={handleToggleLike}
            onSelectArtist={(id) => {
              const art = artists.find((a) => a.id === id);
              navigateTo('artist-detail', art?.slug || id);
            }}
            onSelectGenre={(genreName) => {
              setDiscoverGenreFilter(genreName);
              navigateTo('discover');
            }}
            onOpenArticle={(art) => navigateTo('blog-detail', art.slug)}
            onSelectPlaylist={(plId) => navigateTo('playlist-detail', plId)}
            onNavigate={(v) => navigateTo(v)}
            onInternalNavigate={handleInternalNavigate}
          />
        )}

        {currentView === 'discover' && (
          <DiscoverView
            tracks={publishedTracks}
            genres={genres}
            genresLoading={genresLoading}
            genresError={genresError}
            onRetryGenres={loadGenres}
            playlists={playlists}
            initialGenreFilter={discoverGenreFilter}
            currentTrack={currentTrack}
            isPlaying={isPlaying}
            likedTrackIds={likedTrackIds}
            onPlayToggle={handlePlayTrack}
            onOpenTrack={(t) => navigateTo('track-detail', t.slug)}
            onOpenDownloadModal={(t) => {
              setTrackToDownload(t);
              setIsDownloadModalOpen(true);
            }}
            onToggleLike={handleToggleLike}
            onSelectArtist={(id) => {
              const art = visibleArtists.find((a) => a.id === id);
              navigateTo('artist-detail', art?.slug || id);
            }}
            onSelectPlaylist={(plId) => navigateTo('playlist-detail', plId)}
          />
        )}

        {currentView === 'artists-directory' && (
          <ArtistsDirectoryView
            artists={artists}
            genres={genres}
            genresLoading={genresLoading}
            onSelectArtist={(slugOrId) => navigateTo('artist-detail', slugOrId)}
            onRegisterAsArtist={() => openAuthFlow('register-artist')}
          />
        )}

        {currentView === 'search' && (
          <SearchView
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            tracks={publishedTracks}
            artists={visibleArtists}
            genres={genres}
            genresLoading={genresLoading}
            genresError={genresError}
            onRetryGenres={loadGenres}
            articles={articles}
            currentTrack={currentTrack}
            isPlaying={isPlaying}
            likedTrackIds={likedTrackIds}
            onPlayToggle={handlePlayTrack}
            onOpenTrack={(t) => navigateTo('track-detail', t.slug)}
            onOpenDownloadModal={(t) => {
              setTrackToDownload(t);
              setIsDownloadModalOpen(true);
            }}
            onToggleLike={handleToggleLike}
            onSelectArtist={(id) => {
              const art = visibleArtists.find((a) => a.id === id);
              navigateTo('artist-detail', art?.slug || id);
            }}
            onSelectGenre={(genreName) => {
              setDiscoverGenreFilter(genreName);
              navigateTo('discover');
            }}
            onOpenArticle={(art) => navigateTo('blog-detail', art.slug)}
          />
        )}

        {currentView === 'track-detail' && (
          selectedTrack ? (
            <TrackDetailView
              track={selectedTrack}
              allTracks={publishedTracks}
              adBanners={adBanners}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              currentTime={currentTime}
              duration={duration}
              likedTrackIds={likedTrackIds}
              onPlayToggle={handlePlayTrack}
              onSeek={handleSeek}
              onOpenDownloadModal={(t) => {
                setTrackToDownload(t);
                setIsDownloadModalOpen(true);
              }}
              onToggleLike={handleToggleLike}
              onAddToQueue={(t) => {
                setQueue((prev) => [...prev, t]);
                showToast(`"${t.title}" adicionada à fila`);
              }}
              onAddToPlaylist={(t) => {
                setTrackForPlaylist(t);
                setIsAddToPlaylistOpen(true);
              }}
              onSelectArtist={(id) => {
                const art = artists.find((a) => a.id === id);
                navigateTo('artist-detail', art?.slug || id);
              }}
              onOpenTrack={(t) => navigateTo('track-detail', t.slug)}
              onShareTrack={(t) => {
                navigator.clipboard?.writeText(`${window.location.origin}/musica/${t.slug}`);
                showToast(`Link de "${t.title}" copiado!`);
              }}
              onBack={() => navigateTo('home')}
              onInternalNavigate={handleInternalNavigate}
            />
          ) : (
            <NotFoundView
              kind="track"
              onGoHome={() => navigateTo('home')}
              onDiscover={() => navigateTo('discover')}
            />
          )
        )}

        {currentView === 'artist-detail' && (
          selectedArtist ? (
            <ArtistDetailView
              artist={selectedArtist}
              tracks={publishedTracks}
              userSession={userSession}
              userToken={userToken}
              isFollowing={Boolean(userSession?.followedArtistIds?.includes(selectedArtist.id))}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              likedTrackIds={likedTrackIds}
              onPlayToggle={handlePlayTrack}
              onOpenTrack={(t) => navigateTo('track-detail', t.slug)}
              onOpenDownloadModal={(t) => {
                setTrackToDownload(t);
                setIsDownloadModalOpen(true);
              }}
              onToggleLike={handleToggleLike}
              onToggleFollow={handleToggleFollowArtist}
              onRecordViewLocal={(artId) =>
                setArtists((prev) =>
                  prev.map((a) =>
                    a.id === artId ? { ...a, profileViews: (a.profileViews || 0) + 1 } : a
                  )
                )
              }
              onBookingSubmitted={(req) => {
                setBookingRequests((prev) => [req, ...prev]);
                setArtistNotifications((prev) => [
                  {
                    id: `notif-${Date.now()}`,
                    targetArtistId: req.targetArtistId,
                    type: 'booking',
                    title: `Novo pedido de Booking: ${req.requesterName}`,
                    body: `${req.eventType} em ${req.city}, ${req.country} (${req.eventDate})`,
                    read: false,
                    relatedId: req.id,
                    createdAt: new Date().toISOString(),
                  },
                  ...prev,
                ]);
              }}
              onFeatSubmitted={(prop) => {
                setFeatProposals((prev) => [prop, ...prev]);
                setArtistNotifications((prev) => [
                  {
                    id: `notif-${Date.now()}`,
                    targetArtistId: prop.targetArtistId,
                    type: 'feat',
                    title: `Nova proposta de Feat de ${prop.artistName}`,
                    body: `${prop.projectTitle} (${prop.collabType})`,
                    read: false,
                    relatedId: prop.id,
                    createdAt: new Date().toISOString(),
                  },
                  ...prev,
                ]);
              }}
              onReportSubmitted={(rep) => setAccountReports((prev) => [rep, ...prev])}
              onShowToast={showToast}
              onNavigateBack={() => navigateTo('home')}
            />
          ) : isLoadingPublicArtists ? (
            <div className="max-w-3xl mx-auto py-16 text-center text-sm text-[#575757] dark:text-[#A1A1A1]">
              A carregar perfil do artista...
            </div>
          ) : (
            <NotFoundView
              kind="artist"
              onGoHome={() => navigateTo('home')}
              onDiscover={() => navigateTo('artists-directory')}
            />
          )
        )}

        {(currentView === 'blog' || (currentView === 'blog-detail' && selectedArticle)) && (
          <BlogView
            articles={articles}
            selectedArticle={selectedArticle}
            adBanners={adBanners}
            onSelectArticle={(art) =>
              art ? navigateTo('blog-detail', art.slug) : navigateTo('blog')
            }
            onShowToast={showToast}
            onInternalNavigate={handleInternalNavigate}
          />
        )}

        {currentView === 'blog-detail' && !selectedArticle && (
          <NotFoundView
            kind="article"
            onGoHome={() => navigateTo('home')}
            onDiscover={() => navigateTo('blog')}
          />
        )}

        {currentView === 'submit-music' && (
          <SubmitMusicView
            userSession={userSession}
            onSubmissionCreated={(sub) => setPendingSubmissions((prev) => [sub, ...prev])}
            onShowToast={showToast}
          />
        )}

        {currentView === 'library' && (
          <LibraryView
            likedTracks={likedTracksList}
            playlists={playlists}
            downloadedTracks={downloadedTracksList}
            currentTrack={currentTrack}
            isPlaying={isPlaying}
            likedTrackIds={likedTrackIds}
            onPlayToggle={handlePlayTrack}
            onOpenTrack={(t) => navigateTo('track-detail', t.slug)}
            onOpenDownloadModal={(t) => {
              setTrackToDownload(t);
              setIsDownloadModalOpen(true);
            }}
            onToggleLike={handleToggleLike}
            onCreatePlaylist={() => setIsCreatePlaylistOpen(true)}
            onSelectPlaylist={(plId) => navigateTo('playlist-detail', plId)}
          />
        )}

        {currentView === 'playlist-detail' && (
          selectedPlaylist ? (
            <PlaylistDetailView
              playlist={selectedPlaylist}
              allTracks={publishedTracks}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              playbackMode={playbackMode}
              likedTrackIds={likedTrackIds}
              onPlayToggle={handlePlayTrack}
              onPlayPlaylist={handlePlayPlaylist}
              onPlayPlaylistShuffled={handlePlayPlaylistShuffled}
              onToggleRepeat={handleToggleRepeat}
              onToggleShuffle={handleToggleShuffle}
              onOpenTrack={(t) => navigateTo('track-detail', t.slug)}
              onOpenDownloadModal={(t) => {
                setTrackToDownload(t);
                setIsDownloadModalOpen(true);
              }}
              onToggleLike={handleToggleLike}
              onBack={() => navigateTo('library')}
            />
          ) : (
            <NotFoundView
              kind="playlist"
              onGoHome={() => navigateTo('home')}
              onDiscover={() => navigateTo('discover')}
            />
          )
        )}

        {currentView === 'account' && (
          <AccountView
            userSession={userSession}
            isAdminAuthenticated={Boolean(adminToken)}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onOpenAuthOnboarding={openAuthFlow}
            onOpenAdminAccessModal={() => setIsAdminAccessModalOpen(true)}
            onLogoutUser={() => {
              localStorage.removeItem('user_session');
              setUserSession(null);
              setUserToken(null);
              showToast('Sessão encerrada.');
            }}
            onLogoutAdmin={() => {
              setAdminToken(null);
              showToast('Sessão administrativa terminada.');
            }}
            onNavigate={(v) => navigateTo(v)}
          />
        )}

        {currentView === 'auth-onboarding' && (
          <AuthOnboardingView
            key={authOnboardingMode}
            initialMode={authOnboardingMode}
            legacySessionToMigrate={userSession && !userSession.role ? userSession : null}
            onAuthComplete={({ session, token, artistProfile, isNewRegistration }) => {
              setUserSession(session);
              if (token) setUserToken(token);
              if (artistProfile) {
                setArtists((prev) => {
                  const exists = prev.some((a) => a.id === artistProfile.id);
                  return exists
                    ? prev.map((a) => (a.id === artistProfile.id ? { ...a, ...artistProfile } : a))
                    : [artistProfile, ...prev];
                });
              }
              fetchFavoritesFromFirebase(session.id)
                .then((cloudLikes) => {
                  if (cloudLikes && cloudLikes.length > 0) {
                    setLikedTrackIds(
                      (prev) => new Set<string>([...(Array.from(prev) as string[]), ...cloudLikes])
                    );
                  }
                })
                .catch(() => {});
              showToast(
                isNewRegistration
                  ? `Conta criada! Bem-vindo, ${session.name}!`
                  : `Bem-vindo de volta, ${session.name}!`
              );
              navigateTo(session.role === 'artist' ? 'artist-dashboard' : 'listener-dashboard');
            }}
            onShowToast={showToast}
            onBack={() => navigateTo('account')}
          />
        )}

        {currentView === 'listener-dashboard' && (
          userSession ? (
            <ListenerDashboardView
              userSession={userSession}
              userToken={userToken}
              tracks={publishedTracks}
              artists={visibleArtists}
              playlists={playlists}
              likedTrackIds={likedTrackIds}
              playHistoryIds={playHistoryIds}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              onPlayToggle={handlePlayTrack}
              onOpenTrack={(t) => navigateTo('track-detail', t.slug)}
              onOpenDownloadModal={(t) => {
                setTrackToDownload(t);
                setIsDownloadModalOpen(true);
              }}
              onToggleLike={handleToggleLike}
              onSelectArtist={(id) => {
                const art = visibleArtists.find((a) => a.id === id);
                navigateTo('artist-detail', art?.slug || id);
              }}
              onToggleFollowArtist={handleToggleFollowArtist}
              onCreatePlaylist={() => setIsCreatePlaylistOpen(true)}
              onSelectPlaylist={(plId) => navigateTo('playlist-detail', plId)}
              onUpdateUserSession={(updated) => {
                setUserSession(updated);
                if (userToken) {
                  updateUserProfileServer(userToken, {
                    name: updated.name,
                    country: updated.country,
                    avatarUrl: updated.avatarUrl,
                    favoriteGenres: updated.favoriteGenres,
                  }).catch(() => {});
                }
              }}
              onNavigate={(v) => navigateTo(v)}
              onLogout={() => {
                localStorage.removeItem('user_session');
                setUserSession(null);
                setUserToken(null);
                showToast('Sessão encerrada.');
                navigateTo('home');
              }}
              onShowToast={showToast}
            />
          ) : (
            <AuthOnboardingView
              initialMode="login"
              onAuthComplete={({ session, token, artistProfile }) => {
                setUserSession(session);
                if (token) setUserToken(token);
                if (artistProfile) {
                  setArtists((prev) => [artistProfile, ...prev.filter((a) => a.id !== artistProfile.id)]);
                }
                navigateTo(session.role === 'artist' ? 'artist-dashboard' : 'listener-dashboard');
              }}
              onShowToast={showToast}
              onBack={() => navigateTo('home')}
            />
          )
        )}

        {currentView === 'artist-dashboard' && (
          <ArtistDashboardView
            userSession={userSession}
            userToken={userToken}
            artistProfile={currentArtistProfile}
            tracks={tracks}
            bookingRequests={bookingRequests}
            featProposals={featProposals}
            notifications={artistNotifications}
            currentTrack={currentTrack}
            isPlaying={isPlaying}
            likedTrackIds={likedTrackIds}
            onPlayToggle={handlePlayTrack}
            onOpenTrack={(t) => navigateTo('track-detail', t.slug)}
            onOpenDownloadModal={(t) => {
              setTrackToDownload(t);
              setIsDownloadModalOpen(true);
            }}
            onToggleLike={handleToggleLike}
            onUpdateArtistProfile={(updated) => {
              setArtists((prev) => {
                const exists = prev.some((a) => a.id === updated.id);
                return exists ? prev.map((a) => (a.id === updated.id ? updated : a)) : [updated, ...prev];
              });
              syncArtistProfileToFirebase(updated).catch(() => {});
            }}
            onUpdateBookingRequest={(updated) =>
              setBookingRequests((prev) =>
                prev.map((b) => (b.id === updated.id ? updated : b))
              )
            }
            onUpdateFeatProposal={(updated) =>
              setFeatProposals((prev) =>
                prev.map((f) => (f.id === updated.id ? updated : f))
              )
            }
            onMarkNotificationRead={(id) =>
              setArtistNotifications((prev) =>
                prev.map((n) => (n.id === id ? { ...n, read: true } : n))
              )
            }
            onSyncServerOpportunities={({ bookings, feats, notifications }) => {
              if (bookings.length > 0) {
                setBookingRequests((prev) => mergeInitialItems(bookings, prev));
              }
              if (feats.length > 0) {
                setFeatProposals((prev) => mergeInitialItems(feats, prev));
              }
              if (notifications.length > 0) {
                setArtistNotifications((prev) => mergeInitialItems(notifications, prev));
              }
            }}
            onNavigate={(v, slug) => navigateTo(v, slug)}
            onLogout={() => {
              localStorage.removeItem('user_session');
              setUserSession(null);
              setUserToken(null);
              showToast('Sessão artística encerrada.');
              navigateTo('home');
            }}
            onShowToast={showToast}
          />
        )}

        {(currentView === 'legal-about' ||
          currentView === 'legal-contact' ||
          currentView === 'legal-privacy' ||
          currentView === 'legal-terms') && (
          <LegalView
            mode={currentView}
            onBack={() => navigateTo('home')}
            onNavigate={(v) => navigateTo(v)}
          />
        )}

        {currentView === 'admin-dashboard' && (
          <AdminDashboardView
            adminToken={adminToken}
            adminName={adminName}
            tracks={tracks}
            artists={artists}
            genres={genres}
            articles={articles}
            adBanners={adBanners}
            pendingSubmissions={pendingSubmissions}
            visitCount={visitCount}
            currentTrack={currentTrack}
            isPlaying={isPlaying}
            onPlayToggle={handlePlayTrack}
            onRequestAdminAuth={() => setIsAdminAccessModalOpen(true)}
            onLogoutAdmin={() => {
              setAdminToken(null);
              navigateTo('account');
            }}
            onUpdateTrack={(updated) =>
              setTracks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
            }
            onAddTrack={(created) => setTracks((prev) => [created, ...prev])}
            onDeleteTrack={(id) => {
              setTracks((prev) => prev.filter((t) => t.id !== id));
              showToast('Faixa removida.');
            }}
            onSetFeaturedTrack={(id) => {
              setTracks((prev) =>
                prev.map((t) => ({ ...t, isPromoted: t.id === id }))
              );
              showToast('Lançamento da Semana atualizado!');
            }}
            onApproveSubmission={handleApproveSubmission}
            onRejectSubmission={handleRejectSubmission}
            onAddArtist={(art) => setArtists((prev) => [art, ...prev])}
            onUpdateArtist={(updated) =>
              setArtists((prev) => prev.map((a) => (a.id === updated.id ? updated : a)))
            }
            onDeleteArtist={(id) => {
              setArtists((prev) => prev.filter((a) => a.id !== id));
              showToast('Artista removido.');
            }}
            onUpsertGenre={(genre) =>
              setGenres((prev) => {
                const exists = prev.some((g) => g.id === genre.id);
                return exists
                  ? prev.map((g) => (g.id === genre.id ? genre : g))
                  : [...prev, genre];
              })
            }
            onDeleteGenre={(id) => {
              setGenres((prev) => prev.filter((g) => g.id !== id));
              showToast('Género removido.');
            }}
            onAddArticle={(art) => setArticles((prev) => [art, ...prev])}
            onUpdateArticle={(updated) =>
              setArticles((prev) => prev.map((a) => (a.id === updated.id ? updated : a)))
            }
            onDeleteArticle={(id) => {
              setArticles((prev) => prev.filter((a) => a.id !== id));
              showToast('Artigo removido.');
            }}
            onUpsertAdBanner={(banner) =>
              setAdBanners((prev) => {
                const exists = prev.some((b) => b.id === banner.id);
                return exists
                  ? prev.map((b) => (b.id === banner.id ? banner : b))
                  : [banner, ...prev];
              })
            }
            onDeleteAdBanner={(id) =>
              setAdBanners((prev) => prev.filter((b) => b.id !== id))
            }
            bookingRequests={bookingRequests}
            featProposals={featProposals}
            accountReports={accountReports}
            onUpdateReport={(updated) =>
              setAccountReports((prev) =>
                prev.some((r) => r.id === updated.id)
                  ? prev.map((r) => (r.id === updated.id ? updated : r))
                  : [updated, ...prev]
              )
            }
            onSelectArtistPublic={(artId) => {
              const art = artists.find((a) => a.id === artId);
              navigateTo('artist-detail', art?.slug || artId);
            }}
            onShowToast={showToast}
          />
        )}

        {currentView === 'not-found' && (
          <NotFoundView
            kind="page"
            onGoHome={() => navigateTo('home')}
            onDiscover={() => navigateTo('discover')}
          />
        )}

        <Footer
          onNavigate={(v) => navigateTo(v)}
          theme={theme}
          onToggleTheme={handleToggleTheme}
        />
      </main>

      {/* Fixed Persistent Bottom Audio Player */}
      <PlayerBottomBar
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        isMuted={isMuted}
        isLiked={currentTrack ? likedTrackIds.has(currentTrack.id) : false}
        isLyricsOpen={isLyricsModalOpen}
        isQueueOpen={isQueueOpen}
        playbackMode={playbackMode}
        onToggleRepeat={handleToggleRepeat}
        onToggleShuffle={handleToggleShuffle}
        onPlayPause={handlePlayPause}
        onPrev={handlePrevTrack}
        onNext={handleNextTrack}
        onSeek={handleSeek}
        onVolumeChange={handleVolumeChange}
        onToggleMute={handleToggleMute}
        onToggleLike={handleToggleLike}
        onToggleLyrics={() => setIsLyricsModalOpen((v) => !v)}
        onToggleQueue={() => setIsQueueOpen((v) => !v)}
        onOpenDownloadModal={(t) => {
          setTrackToDownload(t);
          setIsDownloadModalOpen(true);
        }}
        onOpenTrackDetail={(t) => navigateTo('track-detail', t.slug)}
      />

      {/* Mobile 5-Tab Navigation */}
      <MobileBottomNav currentView={currentView} onNavigate={(v) => navigateTo(v)} />

      {/* Drawers & Modals */}
      <QueueDrawer
        isOpen={isQueueOpen}
        onClose={() => setIsQueueOpen(false)}
        currentTrack={currentTrack}
        queue={queue}
        playbackMode={playbackMode}
        onToggleRepeat={handleToggleRepeat}
        onToggleShuffle={handleToggleShuffle}
        onPlayTrack={handlePlayTrack}
        onRemoveFromQueue={(idx) => setQueue((prev) => prev.filter((_, i) => i !== idx))}
        onClearQueue={() => setQueue([])}
      />

      <LyricsModal
        track={currentTrack}
        isOpen={isLyricsModalOpen}
        onClose={() => setIsLyricsModalOpen(false)}
        currentTime={currentTime}
      />

      <DownloadModal
        track={trackToDownload}
        isOpen={isDownloadModalOpen}
        adBanners={adBanners}
        onClose={() => setIsDownloadModalOpen(false)}
        onConfirmDownload={handleConfirmDownload}
        onShowToast={showToast}
        onInternalNavigate={handleInternalNavigate}
      />

      <CreatePlaylistModal
        isOpen={isCreatePlaylistOpen}
        onClose={() => setIsCreatePlaylistOpen(false)}
        onCreate={handleCreatePlaylist}
      />

      <AddToPlaylistModal
        isOpen={isAddToPlaylistOpen}
        track={trackForPlaylist}
        playlists={playlists}
        onClose={() => setIsAddToPlaylistOpen(false)}
        onToggleTrackInPlaylist={handleToggleTrackInPlaylist}
        onCreateAndAdd={handleCreateAndAddPlaylist}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSelectFlow={openAuthFlow}
      />

      <AdminAccessModal
        isOpen={isAdminAccessModalOpen}
        onClose={() => setIsAdminAccessModalOpen(false)}
        onSuccess={(token, name) => {
          setAdminToken(token);
          setAdminName(name);
          navigateTo('admin-dashboard');
        }}
        onShowToast={showToast}
      />

      <ToastNotification message={toastMessage} onDismiss={() => setToastMessage(null)} />
    </div>
  );
}
