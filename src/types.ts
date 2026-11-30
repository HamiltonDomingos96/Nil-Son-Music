export type SignatureProcessingState =
  | 'Aguardando'
  | 'A analisar áudio'
  | 'A inserir assinatura 1/2'
  | 'A inserir assinatura 2/2'
  | 'A exportar'
  | 'Concluído'
  | 'Revisão manual'
  | 'Erro';

export interface SignatureHistoryEntry {
  timestamp: string;
  state: SignatureProcessingState;
  detail: string;
}

export interface SignatureJob {
  trackId: string;
  trackTitle: string;
  artistName: string;
  state: SignatureProcessingState;
  originalUrl?: string;
  signedUrl?: string;
  point1Sec: number | null;
  point2Sec: number | null;
  introDurationSec: number;
  introVolume: number;
  trackDurationSec: number;
  waveformBars: number[]; // 64 normalized RMS energy bars (0..1)
  approvedForPublish: boolean;
  errorMessage?: string;
  manualReviewReason?: string;
  updatedAt: string;
  history: SignatureHistoryEntry[];
}

export interface Track {
  id: string;
  slug: string;
  title: string;
  artist: string;
  artistId?: string;
  producer?: string;
  composer?: string;
  album: string;
  duration: number;
  durationFormatted: string;
  audioUrl: string;
  originalAudioUrl?: string;
  signedAudioUrl?: string;
  coverUrl: string;
  downloadsCount: number;
  playsCount: number;
  releaseDate: string;
  genre: string;
  description?: string;
  isPromoted?: boolean;
  promoTagline?: string;
  isTrending?: boolean;
  isDemo?: boolean;
  publicationStatus: 'published' | 'pending' | 'draft' | 'rejected';
  signatureStatus: SignatureProcessingState;
  signaturePoints?: [number, number];
  filesize: string;
  bitrate: string;
  lyrics?: string[];
  bpm?: number;
}

export interface ArtistSocialLinks {
  instagram?: string;
  youtube?: string;
  spotify?: string;
  whatsapp?: string;
}

export interface Artist {
  id: string;
  slug: string;
  name: string;
  avatarUrl: string;
  coverUrl: string;
  monthlyListeners: number;
  totalDownloads: number;
  totalPlays: number;
  bio: string;
  verified: boolean;
  genres: string[];
  location?: string;
  socialLinks?: ArtistSocialLinks;
  isDemo?: boolean;
}

export interface GenreCategory {
  id: string;
  name: string;
  color: string;
  trackCount: number;
  description?: string;
  imageUrl?: string;
}

export interface Playlist {
  id: string;
  title: string;
  description: string;
  coverUrl: string;
  trackIds: string[];
  genreTag?: string;
  isCustom?: boolean;
  isDemo?: boolean;
  createdAt: string;
}

export type BlogCategory =
  | 'Música Angolana'
  | 'Notícias'
  | 'Lançamentos'
  | 'Hip-Hop'
  | 'Entrevistas'
  | 'Cultura'
  | 'Eventos'
  | 'Música Internacional';

export interface BlogArticle {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string[];
  imageUrl: string;
  author: string;
  category: BlogCategory;
  publishedAt: string;
  readTime: string;
  tags: string[];
  isDemo?: boolean;
}

export type AdPlacement =
  | 'hero_sponsor'
  | 'between_sections'
  | 'download_page'
  | 'article_inline'
  | 'promoted_track';

export interface AdBanner {
  id: string;
  placement: AdPlacement;
  advertiserName: string;
  headline: string;
  imageUrl?: string;
  targetUrl: string;
  startDate: string;
  endDate: string;
  active: boolean;
  ctaText: string;
}

export type ViewType =
  | 'home'
  | 'discover'
  | 'search'
  | 'library'
  | 'account'
  | 'track-detail'
  | 'artist-detail'
  | 'playlist-detail'
  | 'blog'
  | 'blog-detail'
  | 'submit-music'
  | 'admin-dashboard'
  | 'legal-about'
  | 'legal-contact'
  | 'legal-privacy'
  | 'legal-terms';

export type PlaybackMode = 'all' | 'one' | 'shuffle';

export type UserRole = 'listener' | 'artist' | 'admin';

export interface UserSession {
  id: string;
  name: string;
  role: UserRole;
  genre?: string;
  whatsapp?: string;
  email?: string;
  socialLink?: string;
  isAdmin?: boolean;
  registeredAt: string;
}

export interface ArtistCandidacy {
  id: string;
  userId: string;
  artistName: string;
  genre: string;
  whatsapp: string;
  socialLink?: string;
  bio?: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface PendingSubmission {
  id: string;
  track: Track;
  submittedBy: {
    name: string;
    whatsapp: string;
    email?: string;
    socialLink?: string;
  };
  authorizationConfirmed: boolean;
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  notes?: string;
}
