import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getDatabase,
  ref,
  set,
  get,
  push,
  update,
  Database,
} from 'firebase/database';
import {
  UserSession,
  Playlist,
  Track,
  PendingSubmission,
  ArtistCandidacy,
  Artist,
  BookingRequest,
  FeatProposal,
  AccountReport,
} from '../types';

export const firebaseConfig = {
  apiKey: 'INSERIR_API_KEY_AQUI',
  authDomain: 'planning-with-ai-a3d22.firebaseapp.com',
  databaseURL: 'https://planning-with-ai-a3d22-default-rtdb.firebaseio.com/',
  projectId: 'planning-with-ai-a3d22',
  storageBucket: 'planning-with-ai-a3d22.appspot.com',
  messagingSenderId: 'INSERIR_SENDER_ID_AQUI',
  appId: 'INSERIR_APP_ID_AQUI',
};

let app;
let database: Database | null = null;

try {
  app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
  database = getDatabase(app);

  if (typeof window !== 'undefined') {
    (window as any).firebaseApp = app;
    (window as any).firebaseDatabase = database;
  }
} catch (error) {
  console.warn('Firebase Realtime Database initialization warning:', error);
}

export { database };

export async function syncUserToFirebase(session: UserSession): Promise<boolean> {
  if (!database) return false;
  try {
    const userRef = ref(database, `users/${session.id}`);
    await set(userRef, {
      ...session,
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch {
    return false;
  }
}

export async function syncArtistProfileToFirebase(artist: Artist): Promise<boolean> {
  if (!database || !artist?.id) return false;
  try {
    const { booking, collaborations, socialLinks, ...rest } = artist;
    const publicProfile = {
      ...rest,
      booking: booking
        ? {
            ...booking,
            professionalWhatsapp: artist.privacySettings?.showPublicWhatsapp
              ? booking.professionalWhatsapp || null
              : null,
            bookingEmail: artist.privacySettings?.showPublicEmail
              ? booking.bookingEmail || null
              : null,
            minimumFee: artist.privacySettings?.showPricesPublicly
              ? booking.minimumFee || null
              : null,
          }
        : null,
      collaborations: collaborations
        ? {
            ...collaborations,
            collabContact:
              artist.privacySettings?.showPublicEmail ||
              artist.privacySettings?.showPublicWhatsapp
                ? collaborations.collabContact || null
                : null,
          }
        : null,
      socialLinks: socialLinks
        ? {
            ...socialLinks,
            whatsapp: artist.privacySettings?.showPublicWhatsapp
              ? socialLinks.whatsapp || null
              : null,
          }
        : null,
      privateContacts: {
        professionalWhatsapp: booking?.professionalWhatsapp || null,
        bookingEmail: booking?.bookingEmail || null,
        collabContact: collaborations?.collabContact || null,
      },
      updatedAt: new Date().toISOString(),
    };
    const artRef = ref(database, `artist_profiles/${artist.id}`);
    await set(artRef, publicProfile);
    return true;
  } catch {
    return false;
  }
}

export async function syncBookingRequestToFirebase(req: BookingRequest): Promise<boolean> {
  if (!database || !req?.id) return false;
  try {
    await set(ref(database, `booking_requests/${req.id}`), req);
    return true;
  } catch {
    return false;
  }
}

export async function syncFeatProposalToFirebase(prop: FeatProposal): Promise<boolean> {
  if (!database || !prop?.id) return false;
  try {
    await set(ref(database, `feat_proposals/${prop.id}`), prop);
    return true;
  } catch {
    return false;
  }
}

export async function syncReportToFirebase(report: AccountReport): Promise<boolean> {
  if (!database || !report?.id) return false;
  try {
    await set(ref(database, `account_reports/${report.id}`), report);
    return true;
  } catch {
    return false;
  }
}

export async function syncFavoritesToFirebase(userId: string, likedTrackIds: string[]): Promise<boolean> {
  if (!database || !userId) return false;
  try {
    const favRef = ref(database, `user_favorites/${userId}`);
    await set(favRef, {
      trackIds: likedTrackIds,
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch {
    return false;
  }
}

export async function fetchFavoritesFromFirebase(userId: string): Promise<string[] | null> {
  if (!database || !userId) return null;
  try {
    const favRef = ref(database, `user_favorites/${userId}`);
    const snapshot = await get(favRef);
    if (snapshot.exists()) {
      const data = snapshot.val();
      return Array.isArray(data.trackIds) ? data.trackIds : [];
    }
  } catch {}
  return null;
}

export async function syncPlaylistsToFirebase(userId: string, playlists: Playlist[]): Promise<boolean> {
  if (!database || !userId) return false;
  try {
    const playlistRef = ref(database, `user_playlists/${userId}`);
    await set(playlistRef, {
      playlists: playlists.filter((p) => p.isCustom),
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch {
    return false;
  }
}

export async function submitPromotionToFirebase(track: Track, userSession?: UserSession | null): Promise<boolean> {
  if (!database) return false;
  try {
    const promoRef = push(ref(database, 'music_promotions'));
    await set(promoRef, {
      trackId: track.id,
      title: track.title,
      artist: track.artist,
      genre: track.genre,
      submittedBy: userSession
        ? {
            id: userSession.id,
            name: userSession.name,
            role: userSession.role || 'listener',
            whatsapp: userSession.whatsapp || null,
          }
        : null,
      createdAt: new Date().toISOString(),
      status: 'pending_review',
    });
    return true;
  } catch {
    return false;
  }
}

export async function savePendingSubmissionToFirebase(submission: PendingSubmission): Promise<boolean> {
  if (!database) return false;
  try {
    const subRef = ref(database, `pending_submissions/${submission.id}`);
    await set(subRef, submission);
    return true;
  } catch {
    return false;
  }
}

export async function updateSubmissionStatusInFirebase(
  submissionId: string,
  status: 'approved' | 'rejected',
  notes?: string
): Promise<boolean> {
  if (!database) return false;
  try {
    const subRef = ref(database, `pending_submissions/${submissionId}`);
    await update(subRef, {
      status,
      notes: notes || null,
      reviewedAt: new Date().toISOString(),
    });
    return true;
  } catch {
    return false;
  }
}

export async function fetchPendingSubmissionsFromFirebase(): Promise<PendingSubmission[]> {
  if (!database) return [];
  try {
    const subsRef = ref(database, 'pending_submissions');
    const snapshot = await get(subsRef);
    if (snapshot.exists()) {
      return Object.values(snapshot.val()) as PendingSubmission[];
    }
  } catch {}
  return [];
}

export async function saveArtistCandidacyToFirebase(candidacy: ArtistCandidacy): Promise<boolean> {
  if (!database) return false;
  try {
    const candRef = ref(database, `artist_candidacies/${candidacy.id}`);
    await set(candRef, candidacy);
    return true;
  } catch {
    return false;
  }
}

export async function notifyWhatsAppSupport(payload: {
  type: 'candidacy' | 'track_submission' | 'registration';
  senderName: string;
  senderPhone?: string;
  messageText: string;
  targetPhone?: string;
}): Promise<boolean> {
  if (!database) return false;
  try {
    const alertsRef = push(ref(database, 'whatsapp_notifications'));
    await set(alertsRef, {
      ...payload,
      targetPhone: payload.targetPhone || '244948352425',
      timestamp: new Date().toISOString(),
      delivered: true,
    });
    return true;
  } catch {
    return false;
  }
}
