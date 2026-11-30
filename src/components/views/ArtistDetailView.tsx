import React from 'react';
import { CheckCircle2, Play, ArrowLeft, ExternalLink } from 'lucide-react';
import { Artist, Track } from '../../types';
import { TrackRow } from '../TrackRow';
import { CoverArt } from '../CoverArt';

interface ArtistDetailViewProps {
  artist: Artist;
  tracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  likedTrackIds: Set<string>;
  onPlayToggle: (track: Track) => void;
  onOpenTrack: (track: Track) => void;
  onOpenDownloadModal: (track: Track) => void;
  onToggleLike: (trackId: string) => void;
  onNavigateBack: () => void;
}

export const ArtistDetailView: React.FC<ArtistDetailViewProps> = ({
  artist,
  tracks,
  currentTrack,
  isPlaying,
  likedTrackIds,
  onPlayToggle,
  onOpenTrack,
  onOpenDownloadModal,
  onToggleLike,
  onNavigateBack,
}) => {
  const artistTracks = tracks.filter(
    (t) =>
      t.artistId === artist.id ||
      t.artist.toLowerCase().includes(artist.name.toLowerCase())
  );

  const totalPlays = artistTracks.reduce((acc, t) => acc + t.playsCount, 0) + artist.totalPlays;
  const totalDownloads = artistTracks.reduce((acc, t) => acc + t.downloadsCount, 0) + artist.totalDownloads;

  return (
    <div className="space-y-8 pb-8">
      <button
        type="button"
        onClick={onNavigateBack}
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#A1A1A1] hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Voltar</span>
      </button>

      {/* Artist Profile Header */}
      <section className="rounded-3xl bg-[#191919] border border-white/10 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center gap-6">
        <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full overflow-hidden shrink-0 bg-[#202020] border border-white/10">
          <CoverArt src={artist.avatarUrl} alt={artist.name} rounded="rounded-full" />
        </div>

        <div className="flex-1 space-y-3 min-w-0">
          <div className="flex items-center gap-2 text-xs text-[#FFD600] font-semibold">
            {artist.verified && <CheckCircle2 className="w-4 h-4" />}
            <span>Perfil de Artista · {artist.genres.join(' · ')}</span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            {artist.name}
          </h1>

          <p className="text-sm text-[#A1A1A1] max-w-2xl leading-relaxed">{artist.bio}</p>

          <div className="flex flex-wrap items-center gap-6 pt-1 text-xs text-[#A1A1A1]">
            <span>
              <strong className="font-mono-tabular text-white">{artistTracks.length}</strong> músicas
            </span>
            <span>
              <strong className="font-mono-tabular text-white">{totalPlays.toLocaleString('pt-PT')}</strong> reproduções
            </span>
            <span>
              <strong className="font-mono-tabular text-white">{totalDownloads.toLocaleString('pt-PT')}</strong> downloads
            </span>
          </div>

          {/* Social Links & Play Button */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {artistTracks[0] && (
              <button
                type="button"
                onClick={() => onPlayToggle(artistTracks[0])}
                className="h-10 px-5 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs flex items-center gap-2 hover:brightness-105 transition-all"
              >
                <Play className="w-4 h-4 fill-[#101010]" />
                <span>Ouvir Músicas</span>
              </button>
            )}

            {artist.socialLinks?.instagram && (
              <a
                href={artist.socialLinks.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 px-4 rounded-xl bg-[#202020] border border-white/10 text-xs font-medium text-white hover:border-[#FFD600] flex items-center gap-1.5"
              >
                <span>Instagram</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#A1A1A1]" />
              </a>
            )}
            {artist.socialLinks?.youtube && (
              <a
                href={artist.socialLinks.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 px-4 rounded-xl bg-[#202020] border border-white/10 text-xs font-medium text-white hover:border-[#FFD600] flex items-center gap-1.5"
              >
                <span>YouTube</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#A1A1A1]" />
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Artist Discography */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-white">Músicas de {artist.name}</h2>
        <div className="bg-[#191919] border border-white/10 rounded-2xl p-2 sm:p-4 space-y-1">
          {artistTracks.length === 0 ? (
            <p className="p-6 text-center text-xs text-[#A1A1A1]">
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
    </div>
  );
};
