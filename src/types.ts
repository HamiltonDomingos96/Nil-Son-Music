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

export type ArtistType =
  | 'Cantor'
  | 'Rapper'
  | 'DJ'
  | 'Produtor musical'
  | 'Beatmaker'
  | 'Instrumentista'
  | 'Grupo ou banda'
  | 'Outro';

export type AccountModerationStatus = 'approved' | 'pending' | 'rejected' | 'suspended';

export interface ArtistSocialLinks {
  instagram?: string;
  facebook?: string;
  tiktok?: string;
  youtube?: string;
  spotify?: string;
  audiomack?: string;
  soundcloud?: string;
  website?: string;
  whatsapp?: string;
}

export type PricingMode = 'fixed' | 'negotiable' | 'consult' | 'hidden';

export interface ArtistBookingConfig {
  availableForBooking: boolean;
  managerName?: string;
  agencyName?: string;
  professionalWhatsapp?: string;
  bookingEmail?: string;
  countries: string[];
  cities: string[];
  eventTypes: string[];
  minimumFee?: number;
  currency: 'AOA' | 'USD' | 'EUR';
  negotiableOrConsult: boolean;
  pricingMode?: PricingMode;
}

export interface ArtistShowAvailability {
  availableForShows: boolean;
  availableForPrivateEvents?: boolean;
  availableForCorporateEvents?: boolean;
  availableForFestivals?: boolean;
  showTypes: string[]; // Shows ao vivo, Festivais, Eventos privados, Eventos corporativos, Eventos promocionais, Digressões
  averageDuration?: string;
  teamDescription?: string;
  technicalRequirements?: string;
  transportAndLodging?: string;
  preferredRegions?: string;
  additionalNotes?: string;
}

export interface ArtistCollaborationConfig {
  availableForCollabs: 'Sim' | 'Não' | 'Depende';
  availableForProduction?: boolean;
  collabTypes: string[];
  preferredGenres: string[];
  preferredLocations?: string;
  conditions?: string;
  collabContact?: string;
  notes?: string;
}

export interface ArtistPrivacySettings {
  showPublicWhatsapp: boolean;
  showPublicEmail: boolean;
  showBookingPublicly: boolean;
  showPricesPublicly: boolean;
}

export interface Artist {
  id: string;
  userId?: string;
  slug: string;
  name: string;
  civilName?: string;
  avatarUrl: string;
  coverUrl: string;
  galleryImages?: string[];
  monthlyListeners: number;
  followersCount?: number;
  profileViews?: number;
  totalDownloads: number;
  totalPlays: number;
  bio: string;
  verified: boolean;
  isFeatured?: boolean;
  moderationStatus?: AccountModerationStatus;
  genres: string[];
  secondaryGenres?: string[];
  country?: string;
  province?: string;
  city?: string;
  location?: string;
  birthDate?: string;
  languages?: string[];
  artistType?: ArtistType;
  careerStartYear?: number;
  styleDescription?: string;
  influences?: string;
  achievements?: string;
  featuredDiscography?: string;
  videoclips?: string[];
  releasedMusicLinks?: string[];
  booking?: ArtistBookingConfig;
  showAvailability?: ArtistShowAvailability;
  collaborations?: ArtistCollaborationConfig;
  privacySettings?: ArtistPrivacySettings;
  socialLinks?: ArtistSocialLinks;
  isDemo?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface GenreCategory {
  id: string;
  name: string;
  slug?: string;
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
  ownerUserId?: string;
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
  | 'artists-directory'
  | 'search'
  | 'library'
  | 'account'
  | 'auth-onboarding'
  | 'artist-dashboard'
  | 'listener-dashboard'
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
  | 'legal-terms'
  | 'not-found';

export type PlaybackMode = 'all' | 'one' | 'shuffle';

export type UserRole = 'listener' | 'artist' | 'admin';

export interface UserSession {
  id: string;
  name: string;
  role?: UserRole; // optional only during legacy migration detection
  email?: string;
  avatarUrl?: string;
  country?: string;
  favoriteGenres?: string[];
  followedArtistIds?: string[];
  artistId?: string;
  genre?: string;
  whatsapp?: string;
  socialLink?: string;
  accountStatus?: 'active' | 'suspended';
  moderationStatus?: AccountModerationStatus;
  hasCompletedOnboarding?: boolean;
  isAdmin?: boolean;
  registeredAt: string;
}

export interface ArtistOnboardingDraft {
  step: number;
  artistName: string;
  civilName: string;
  avatarUrl: string;
  coverUrl: string;
  country: string;
  province: string;
  city: string;
  birthDate: string;
  languages: string[];
  artistType: ArtistType;
  bio: string;
  primaryGenre: string;
  secondaryGenres: string[];
  careerStartYear: string;
  styleDescription: string;
  influences: string;
  achievements: string;
  featuredDiscography: string;
  availableForBooking: boolean;
  managerName: string;
  agencyName: string;
  professionalWhatsapp: string;
  bookingEmail: string;
  bookingCountries: string;
  bookingCities: string;
  eventTypes: string[];
  minimumFee: string;
  currency: 'AOA' | 'USD' | 'EUR';
  negotiableOrConsult: boolean;
  showPublicWhatsapp: boolean;
  showPublicEmail: boolean;
  showBookingPublicly: boolean;
  showPricesPublicly: boolean;
  availableForShows: boolean;
  showTypes: string[];
  averageDuration: string;
  teamDescription: string;
  technicalRequirements: string;
  transportAndLodging: string;
  preferredRegions: string;
  showNotes: string;
  availableForCollabs: 'Sim' | 'Não' | 'Depende';
  collabTypes: string[];
  collabGenres: string[];
  collabLocations: string;
  collabConditions: string;
  collabContact: string;
  collabNotes: string;
  instagram: string;
  facebook: string;
  tiktok: string;
  youtube: string;
  spotify: string;
  audiomack: string;
  soundcloud: string;
  website: string;
  videoclipsText: string;
  releasedMusicLinksText: string;
  email: string;
  acceptedTerms: boolean;
  updatedAt: string;
}

export type OpportunityStatus =
  | 'pending'
  | 'negotiating'
  | 'accepted'
  | 'rejected'
  | 'completed'
  | 'cancelled'
  | 'replied';

export interface BookingRequest {
  id: string;
  targetArtistId: string;
  targetArtistName: string;
  senderUserId?: string;
  requesterName: string;
  companyName?: string;
  email: string;
  whatsapp: string;
  eventType: string;
  eventDate: string;
  venue: string;
  country: string;
  provinceCity?: string;
  city: string;
  estimatedBudget?: string;
  message: string;
  additionalNotes?: string;
  status: OpportunityStatus;
  artistReply?: string;
  proposedFee?: string;
  proposedTerms?: string;
  createdAt: string;
  respondedAt?: string;
}

export interface FeatProposal {
  id: string;
  targetArtistId: string;
  targetArtistName: string;
  senderUserId?: string;
  proponentName?: string;
  artistName: string;
  email?: string;
  whatsapp?: string;
  genre: string;
  projectTitle: string;
  collabType: string;
  demoLink?: string;
  deadline?: string;
  proposedConditions: string;
  contact: string;
  message: string;
  status: OpportunityStatus;
  artistReply?: string;
  proposedFee?: string;
  proposedTerms?: string;
  createdAt: string;
  respondedAt?: string;
}

export interface ArtistNotification {
  id: string;
  targetArtistId: string;
  type: 'booking' | 'feat' | 'moderation' | 'system';
  title: string;
  body: string;
  read: boolean;
  relatedId?: string;
  createdAt: string;
}

export interface AccountReport {
  id: string;
  targetArtistId: string;
  targetArtistName: string;
  reporterUserId?: string;
  reporterName: string;
  reason: string;
  details: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: string;
  resolvedAt?: string;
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
    userId?: string;
    artistId?: string;
  };
  authorizationConfirmed: boolean;
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  notes?: string;
}
