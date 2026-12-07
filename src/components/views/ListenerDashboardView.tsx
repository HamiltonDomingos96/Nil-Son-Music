import React, { useState } from 'react';
import {
  Heart,
  ListMusic,
  Users,
  History,
  Sparkles,
  UserCog,
  Plus,
  Compass,
  LogOut,
  Upload,
  CheckCircle2,
} from 'lucide-react';
import {
  UserSession,
  Track,
  Artist,
  Playlist,
  ViewType,
} from '../../types';
import { ALL_MUSIC_GENRES, COUNTRIES_LIST } from '../../data/mockData';
import { CoverArt } from '../CoverArt';
import { TrackRow } from '../TrackRow';
import { TrackCard } from '../TrackCard';
import { updateUserProfileServer, uploadUserImage } from '../../services/api';
import { syncUserToFirebase } from '../../services/firebase';

type ListenerSection =
  | 'overview'
  | 'favorites'
  | 'playlists'
  | 'following'
  | 'history'
  | 'profile';

interface ListenerDashboardViewProps {
  userSession: UserSession;
  userToken: string | null;
  tracks: Track[];
  artists: Artist[];
  playlists: Playlist[];
  likedTrackIds: Set<string>;
  playHistoryIds: string[];
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayToggle: (track: Track) => void;
  onOpenTrack: (track: Track) => void;
  onOpenDownloadModal: (track: Track) => void;
  onToggleLike: (trackId: string) => void;
  onSelectArtist: (artistId: string) => void;
  onToggleFollowArtist: (artistId: string) => void;
  onCreatePlaylist: () => void;
  onSelectPlaylist: (playlistId: string) => void;
  onUpdateUserSession: (updated: UserSession) => void;
  onNavigate: (view: ViewType) => void;
  onLogout: () => void;
  onShowToast: (msg: string) => void;
}

export const ListenerDashboardView: React.FC<ListenerDashboardViewProps> = ({
  userSession,
  userToken,
  tracks,
  artists,
  playlists,
  likedTrackIds,
  playHistoryIds,
  currentTrack,
  isPlaying,
  onPlayToggle,
  onOpenTrack,
  onOpenDownloadModal,
  onToggleLike,
  onSelectArtist,
  onToggleFollowArtist,
  onCreatePlaylist,
  onSelectPlaylist,
  onUpdateUserSession,
  onNavigate,
  onLogout,
  onShowToast,
}) => {
  const [section, setSection] = useState<ListenerSection>('overview');

  const [editName, setEditName] = useState(userSession.name);
  const [editCountry, setEditCountry] = useState(userSession.country || 'Angola');
  const [editAvatar, setEditAvatar] = useState(userSession.avatarUrl || '');
  const [editGenres, setEditGenres] = useState<string[]>(userSession.favoriteGenres || []);
  const [savingProfile, setSavingProfile] = useState(false);

  const likedTracks = tracks.filter((t) => likedTrackIds.has(t.id));
  const followedIds = userSession.followedArtistIds || [];
  const followedArtists = artists.filter((a) => followedIds.includes(a.id));
  const historyTracks = playHistoryIds
    .map((id) => tracks.find((t) => t.id === id))
    .filter(Boolean) as Track[];
  const recentReleases = [...tracks]
    .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate))
    .slice(0, 6);
  const myPlaylists = playlists.filter((p) => p.isCustom || !p.isDemo);

  const navItems: { id: ListenerSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Novos Lançamentos', icon: Sparkles },
    { id: 'favorites', label: `Favoritos (${likedTracks.length})`, icon: Heart },
    { id: 'playlists', label: `Playlists (${playlists.length})`, icon: ListMusic },
    { id: 'following', label: `Artistas Seguidos (${followedArtists.length})`, icon: Users },
    { id: 'history', label: `Histórico (${historyTracks.length})`, icon: History },
    { id: 'profile', label: 'Editar Perfil', icon: UserCog },
  ];

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) {
      onShowToast('O nome não pode ficar vazio.');
      return;
    }
    setSavingProfile(true);
    try {
      const updated: UserSession = {
        ...userSession,
        name: editName.trim(),
        country: editCountry,
        avatarUrl: editAvatar || undefined,
        favoriteGenres: editGenres,
      };
      if (userToken) {
        await updateUserProfileServer(userToken, {
          name: updated.name,
          country: updated.country,
          avatarUrl: updated.avatarUrl,
          favoriteGenres: updated.favoriteGenres,
        });
      }
      localStorage.setItem('user_session', JSON.stringify(updated));
      syncUserToFirebase(updated).catch(() => {});
      onUpdateUserSession(updated);
      onShowToast('Perfil de ouvinte atualizado!');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <header className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs dark:shadow-none">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full overflow-hidden bg-[#EFEFEA] dark:bg-[#202020] border border-black/10 dark:border-white/10 shrink-0 flex items-center justify-center text-[#8A6500] dark:text-[#FFD600] font-display font-bold text-lg">
            {userSession.avatarUrl ? (
              <img src={userSession.avatarUrl} alt={userSession.name} className="w-full h-full object-cover" />
            ) : (
              userSession.name.slice(0, 2).toUpperCase()
            )}
          </div>
          <div>
            <p className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">Painel de Ouvinte</p>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#121212] dark:text-white">
              {userSession.name}
            </h1>
            <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
              {userSession.country || 'Angola'}
              {userSession.favoriteGenres && userSession.favoriteGenres.length > 0
                ? ` · ${userSession.favoriteGenres.slice(0, 3).join(', ')}`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="h-10 px-4 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs flex items-center gap-1.5"
          >
            <Compass className="w-4 h-4" />
            <span>Descobrir Músicas</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="h-10 px-4 rounded-xl bg-[#EFEFEA] hover:bg-[#E4E4DE] dark:bg-[#202020] dark:hover:bg-[#2a2a2a] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#121212] dark:text-white flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair</span>
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6 items-start">
        {/* Sidebar / Mobile Nav */}
        <aside className="flex lg:flex-col gap-2 overflow-x-auto pb-1 lg:pb-0">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold flex items-center gap-2.5 whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#FFD600] text-[#101010]'
                    : 'bg-white dark:bg-[#191919] text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-white border border-black/10 dark:border-white/10'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Content */}
        <div className="space-y-6 min-w-0">
          {section === 'overview' && (
            <div className="space-y-6">
              {/* Listener Stats Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none">
                  <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Favoritas</p>
                  <p className="font-mono-tabular text-2xl font-bold text-[#121212] dark:text-white mt-1">
                    {likedTracks.length}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none">
                  <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Playlists</p>
                  <p className="font-mono-tabular text-2xl font-bold text-[#121212] dark:text-white mt-1">
                    {playlists.length}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none">
                  <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Artistas Seguidos</p>
                  <p className="font-mono-tabular text-2xl font-bold text-[#8A6500] dark:text-[#FFD600] mt-1">
                    {followedArtists.length}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none">
                  <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Ouvidas Recentemente</p>
                  <p className="font-mono-tabular text-2xl font-bold text-[#121212] dark:text-white mt-1">
                    {historyTracks.length}
                  </p>
                </div>
              </div>

              <section className="space-y-3">
                <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                  Acompanhar Novos Lançamentos
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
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
            </div>
          )}

          {section === 'favorites' && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                Minhas Músicas Favoritas
              </h2>
              <div className="bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-2xl p-2 sm:p-4 space-y-1 shadow-xs dark:shadow-none">
                {likedTracks.length === 0 ? (
                  <p className="p-6 text-center text-xs text-[#575757] dark:text-[#A1A1A1]">
                    Ainda não guardou nenhuma música favorita. Clique no coração de qualquer faixa para adicioná-la aqui.
                  </p>
                ) : (
                  likedTracks.map((track, idx) => (
                    <TrackRow
                      key={track.id}
                      track={track}
                      index={idx}
                      isPlaying={isPlaying}
                      isCurrentTrack={currentTrack?.id === track.id}
                      isLiked={true}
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

          {section === 'playlists' && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                  Minhas Playlists
                </h2>
                <button
                  type="button"
                  onClick={onCreatePlaylist}
                  className="h-10 px-4 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nova Playlist</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(myPlaylists.length > 0 ? playlists : playlists).map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => onSelectPlaylist(pl.id)}
                    className="p-4 rounded-2xl bg-white hover:bg-[#FAFAF7] dark:bg-[#191919] dark:hover:bg-[#202020] border border-black/10 dark:border-white/10 flex items-center gap-4 text-left transition-colors shadow-xs dark:shadow-none"
                  >
                    <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0">
                      <CoverArt src={pl.coverUrl} alt={pl.title} rounded="rounded-xl" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#121212] dark:text-white truncate">{pl.title}</p>
                      <p className="text-xs text-[#575757] dark:text-[#A1A1A1] line-clamp-1">
                        {pl.description}
                      </p>
                      <p className="text-[11px] text-[#8A6500] dark:text-[#FFD600] mt-1 font-mono-tabular">
                        {pl.trackIds.length} faixas
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {section === 'following' && (
            <section className="space-y-4">
              <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                Artistas Seguidos
              </h2>
              {followedArtists.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 text-center space-y-3 shadow-xs dark:shadow-none">
                  <p className="text-sm text-[#575757] dark:text-[#A1A1A1]">
                    Ainda não segue nenhum artista. Visite um perfil de artista e clique em "Seguir".
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('home')}
                    className="h-10 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs"
                  >
                    Explorar Artistas
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {followedArtists.map((art) => (
                    <div
                      key={art.id}
                      className="p-4 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 flex items-center justify-between gap-3 shadow-xs dark:shadow-none"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectArtist(art.id)}
                        className="flex items-center gap-3 text-left min-w-0"
                      >
                        <div className="w-12 h-12 rounded-full overflow-hidden shrink-0">
                          <CoverArt src={art.avatarUrl} alt={art.name} rounded="rounded-full" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#121212] dark:text-white truncate">{art.name}</p>
                          <p className="text-xs text-[#575757] dark:text-[#A1A1A1] truncate">
                            {art.genres[0]} · {art.location || art.country || 'Angola'}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFollowArtist(art.id)}
                        className="h-9 px-3 rounded-xl bg-[#EFEFEA] hover:bg-red-50 hover:text-red-700 dark:bg-[#202020] dark:hover:bg-red-950/60 dark:hover:text-red-200 text-xs text-[#121212] dark:text-white shrink-0 transition-colors"
                      >
                        Deixar de seguir
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {section === 'history' && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                Histórico de Reprodução
              </h2>
              <div className="bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-2xl p-2 sm:p-4 space-y-1 shadow-xs dark:shadow-none">
                {historyTracks.length === 0 ? (
                  <p className="p-6 text-center text-xs text-[#575757] dark:text-[#A1A1A1]">
                    As músicas que reproduzir aparecerão aqui automaticamente.
                  </p>
                ) : (
                  historyTracks.map((track, idx) => (
                    <TrackRow
                      key={`hist-${track.id}-${idx}`}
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

          {section === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 p-5 sm:p-6 space-y-4 shadow-xs dark:shadow-none"
            >
              <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                Editar Perfil de Ouvinte
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                    Nome *
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#FFD600]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                    País
                  </label>
                  <select
                    value={editCountry}
                    onChange={(e) => setEditCountry(e.target.value)}
                    className="w-full h-11 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3.5 text-sm text-[#121212] dark:text-white outline-none focus:border-[#C79A00] dark:focus:border-[#FFD600]"
                  >
                    {COUNTRIES_LIST.map((c) => (
                      <option
                        key={c}
                        value={c}
                        className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white"
                      >
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">
                  Fotografia de Perfil
                </label>
                <label className="h-11 px-4 rounded-xl bg-[#F5F5F2] dark:bg-[#101010] border border-dashed border-black/20 dark:border-white/20 hover:border-[#C79A00] dark:hover:border-[#FFD600] flex items-center justify-between text-xs text-[#575757] dark:text-[#A1A1A1] cursor-pointer">
                  <span>{editAvatar ? 'Alterar fotografia carregada' : 'Carregar fotografia (JPG/PNG)'}</span>
                  <Upload className="w-4 h-4 text-[#8A6500] dark:text-[#FFD600]" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = (await uploadUserImage(f)) || URL.createObjectURL(f);
                      setEditAvatar(url);
                    }}
                    className="sr-only"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-2">
                  Géneros Musicais Favoritos
                </label>
                <div className="flex flex-wrap gap-2">
                  {ALL_MUSIC_GENRES.map((g) => {
                    const active = editGenres.includes(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() =>
                          setEditGenres((prev) =>
                            prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]
                          )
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

              <button
                type="submit"
                disabled={savingProfile}
                className="h-11 px-6 rounded-xl bg-[#FFD600] text-[#101010] font-bold text-xs flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{savingProfile ? 'A guardar...' : 'Guardar Alterações'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
