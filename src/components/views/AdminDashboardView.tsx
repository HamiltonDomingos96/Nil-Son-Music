import React, { useState } from 'react';
import { 
  ShieldCheck, 
  CheckCircle2, 
  XCircle, 
  MessageSquare, 
  Play, 
  Pause, 
  Music, 
  Clock, 
  Sparkles, 
  ExternalLink,
  Trash2,
  Send,
  AlertCircle,
  Headphones
} from 'lucide-react';
import { Track, PendingSubmission, UserSession } from '../../types';

interface AdminDashboardViewProps {
  pendingSubmissions: PendingSubmission[];
  allTracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayToggle: (track: Track) => void;
  onApproveSubmission: (submission: PendingSubmission) => void;
  onRejectSubmission: (submissionId: string, reason?: string) => void;
  onDeletePublishedTrack?: (trackId: string) => void;
  onOpenDirectPublishModal: () => void;
  userSession: UserSession | null;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  pendingSubmissions,
  allTracks,
  currentTrack,
  isPlaying,
  onPlayToggle,
  onApproveSubmission,
  onRejectSubmission,
  onDeletePublishedTrack,
  onOpenDirectPublishModal,
  userSession
}) => {
  const [activeTab, setActiveTab] = useState<'pending' | 'published'>('pending');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('');

  const pendingList = pendingSubmissions.filter((s) => s.status === 'pending');
  const resolvedList = pendingSubmissions.filter((s) => s.status !== 'pending');

  const handleConfirmReject = (id: string) => {
    onRejectSubmission(id, rejectReason.trim() || 'Não atende aos critérios de áudio');
    setRejectingId(null);
    setRejectReason('');
  };

  const openArtistWhatsapp = (phone?: string, trackTitle?: string, artistName?: string) => {
    const rawNumber = (phone || '244948352425').replace(/\D/g, '');
    const cleanNumber = rawNumber.length <= 9 ? `244${rawNumber}` : rawNumber;
    const message = `Olá ${artistName || 'Artista'}! Aqui é a Administração da Nil-Son Music referente à sua faixa "${trackTitle || 'submetida'}".`;
    window.open(`https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`, '_blank');
  };

  return (
    <div id="view-admin-dashboard" className="space-y-8 pb-24 text-left">
      {/* Header Banner */}
      <div className="relative rounded-2xl p-6 md:p-8 bg-gradient-to-r from-[#2a170b] via-[#1a110a] to-[#0f0b08] border border-[#e59a38]/30 shadow-2xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#c77d24] to-[#e59a38] flex items-center justify-center text-[#120d09] shadow-xl shrink-0">
              <ShieldCheck className="w-8 h-8 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-widest text-[#e59a38]">
                  Área de Moderação Oficial
                </span>
                <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase">
                  Acesso Restrito
                </span>
              </div>
              <h1 className="text-2xl md:text-3xl font-black text-[#fdfaf6]">
                Painel do Administrador
              </h1>
              <p className="text-xs md:text-sm text-[#ded0c5]">
                Apenas o administrador pode aprovar e publicar faixas no catálogo da Nil-Son Music.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onOpenDirectPublishModal}
              className="flex items-center gap-2 bg-[#e59a38] hover:bg-[#f5a746] active:scale-95 text-[#120d09] font-black text-xs px-4 py-2.5 rounded-full transition-all shadow-lg"
            >
              <Sparkles className="w-4 h-4 fill-[#120d09]" />
              <span>Publicar Faixa Diretamente</span>
            </button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-[#382417]">
          <div className="bg-[#181009]/80 border border-[#382417] p-3 rounded-xl">
            <span className="text-[10px] font-bold text-[#bda998] uppercase">Pendentes de Revisão</span>
            <p className="text-2xl font-black text-[#e59a38]">{pendingList.length}</p>
          </div>
          <div className="bg-[#181009]/80 border border-[#382417] p-3 rounded-xl">
            <span className="text-[10px] font-bold text-[#bda998] uppercase">Catálogo Ativo</span>
            <p className="text-2xl font-black text-[#fdfaf6]">{allTracks.length}</p>
          </div>
          <div className="bg-[#181009]/80 border border-[#382417] p-3 rounded-xl">
            <span className="text-[10px] font-bold text-[#bda998] uppercase">WhatsApp Suporte</span>
            <p className="text-xs font-bold text-emerald-400 mt-1.5">+244 948 352 425</p>
          </div>
          <div className="bg-[#181009]/80 border border-[#382417] p-3 rounded-xl">
            <span className="text-[10px] font-bold text-[#bda998] uppercase">Sessão Admin</span>
            <p className="text-xs font-bold text-[#ded0c5] mt-1.5 truncate">
              {userSession ? userSession.name : 'Administrador Oficial'}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-3 border-b border-[#2d1e14] pb-3">
        <button
          onClick={() => setActiveTab('pending')}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all ${
            activeTab === 'pending'
              ? 'bg-[#e59a38] text-[#120d09] font-black shadow'
              : 'bg-[#20150e] text-[#bda998] hover:bg-[#281a12]'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Músicas Pendentes para Aprovação ({pendingList.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('published')}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all ${
            activeTab === 'published'
              ? 'bg-[#e59a38] text-[#120d09] font-black shadow'
              : 'bg-[#20150e] text-[#bda998] hover:bg-[#281a12]'
          }`}
        >
          <Music className="w-3.5 h-3.5 text-[#e59a38]" />
          <span>Músicas Publicadas no Ar ({allTracks.length})</span>
        </button>
      </div>

      {/* TAB 1: PENDING SUBMISSIONS */}
      {activeTab === 'pending' && (
        <div className="space-y-4">
          {pendingList.length === 0 ? (
            <div className="text-center py-16 bg-[#18110b] rounded-2xl border border-[#2d1e14] space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <h3 className="text-base font-bold text-white">Nenhum pedido pendente</h3>
              <p className="text-xs text-[#bda998] max-w-md mx-auto">
                Todas as músicas submetidas pelos artistas já foram revisadas e publicadas ou rejeitadas. Quando um artista preencher o formulário e enviar pelo WhatsApp, aparecerá aqui.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {pendingList.map((submission) => {
                const isThisPlaying = isPlaying && currentTrack?.id === submission.track.id;
                return (
                  <div
                    key={submission.id}
                    className="bg-[#1a120c] border border-[#3d2719] hover:border-[#e59a38]/40 rounded-2xl p-5 transition-all shadow-lg"
                  >
                    <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
                      {/* Left: Cover & Song Info */}
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 group border border-[#3d2719]">
                          <img
                            src={submission.track.coverUrl}
                            alt={submission.track.title}
                            className="w-full h-full object-cover"
                          />
                          <button
                            onClick={() => onPlayToggle(submission.track)}
                            className="absolute inset-0 bg-black/60 flex items-center justify-center text-[#e59a38] opacity-90 group-hover:opacity-100 transition-opacity"
                            title="Ouvir prévia do áudio"
                          >
                            {isThisPlaying ? (
                              <Pause className="w-6 h-6 fill-[#e59a38]" />
                            ) : (
                              <Play className="w-6 h-6 fill-[#e59a38] ml-0.5" />
                            )}
                          </button>
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] bg-amber-500/20 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded font-bold uppercase">
                              Aguardando Aprovação
                            </span>
                            <span className="text-[10px] bg-[#2d1e14] text-[#ded0c5] px-2 py-0.5 rounded font-medium">
                              Gênero: {submission.track.genre}
                            </span>
                          </div>
                          <h3 className="text-base font-extrabold text-[#fdfaf6] truncate">
                            {submission.track.title}
                          </h3>
                          <p className="text-xs font-semibold text-[#e59a38]">
                            Artista: {submission.track.artist}
                            {submission.track.album && ` • Álbum: ${submission.track.album}`}
                          </p>
                          <p className="text-[11px] text-[#8c7464] italic mt-0.5 truncate max-w-md">
                            "{submission.track.promoTagline || 'Sem frase promocional'}"
                          </p>
                        </div>
                      </div>

                      {/* Middle: Submitter & Contact details */}
                      <div className="bg-[#120d09] border border-[#2d1e14] rounded-xl p-3 text-xs space-y-1 min-w-[240px]">
                        <div className="flex items-center justify-between text-[#bda998]">
                          <span>Submetido por:</span>
                          <span className="font-bold text-[#fdfaf6]">
                            {submission.submittedBy?.name || submission.track.artist}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[#bda998]">
                          <span>WhatsApp:</span>
                          <span className="font-mono text-[#e59a38]">
                            {submission.submittedBy?.whatsapp || 'Não informado'}
                          </span>
                        </div>
                        {submission.submittedBy?.socialLink && (
                          <div className="flex items-center justify-between text-[#bda998] truncate">
                            <span>Link Social:</span>
                            <a
                              href={submission.submittedBy.socialLink.startsWith('http') ? submission.submittedBy.socialLink : `https://${submission.submittedBy.socialLink}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-cyan-400 hover:underline inline-flex items-center gap-1 truncate max-w-[140px]"
                            >
                              <span>Ver rede</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          </div>
                        )}
                        <div className="flex items-center justify-between text-[#8c7464] text-[10px] pt-1 border-t border-[#241710]">
                          <span>Data do Pedido:</span>
                          <span>{new Date(submission.submittedAt).toLocaleDateString('pt-BR')}</span>
                        </div>
                      </div>

                      {/* Right: Actions */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {/* Audio preview button */}
                        <button
                          onClick={() => onPlayToggle(submission.track)}
                          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all border ${
                            isThisPlaying
                              ? 'bg-[#e59a38] text-[#120d09] border-[#e59a38]'
                              : 'bg-[#26170e] text-[#ded0c5] border-[#3d2719] hover:bg-[#301f15]'
                          }`}
                        >
                          <Headphones className="w-3.5 h-3.5" />
                          <span>{isThisPlaying ? 'Pausar' : 'Ouvir Faixa'}</span>
                        </button>

                        {/* WhatsApp Chat button */}
                        <button
                          onClick={() => openArtistWhatsapp(
                            submission.submittedBy?.whatsapp, 
                            submission.track.title, 
                            submission.track.artist
                          )}
                          className="flex items-center gap-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/40 px-3 py-2 rounded-xl text-xs font-bold transition-all"
                          title="Abrir WhatsApp do Artista"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </button>

                        {/* Approve & Publish Button */}
                        <button
                          onClick={() => onApproveSubmission(submission)}
                          className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-[#120d09] font-black px-4 py-2 rounded-xl text-xs transition-all shadow-lg"
                          title="Aprovar e disponibilizar imediatamente para o público"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Aprovar & Publicar</span>
                        </button>

                        {/* Reject Button */}
                        <button
                          onClick={() => setRejectingId(submission.id)}
                          className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition-all"
                          title="Recusar pedido"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Reject Dialog inline */}
                    {rejectingId === submission.id && (
                      <div className="mt-4 pt-4 border-t border-[#3d2719] flex flex-col sm:flex-row items-center gap-3 bg-[#120d09] p-3 rounded-xl">
                        <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                        <input
                          type="text"
                          placeholder="Motivo da recusa (ex: qualidade do áudio, direitos autorais)"
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          className="flex-1 bg-[#1a120c] border border-[#3d2719] rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-rose-500"
                        />
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleConfirmReject(submission.id)}
                            className="bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs px-3 py-1.5 rounded-lg"
                          >
                            Confirmar Recusa
                          </button>
                          <button
                            onClick={() => setRejectingId(null)}
                            className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs px-3 py-1.5 rounded-lg"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PUBLISHED TRACKS IN CATALOG */}
      {activeTab === 'published' && (
        <div className="space-y-4">
          <div className="bg-[#18110b] border border-[#2d1e14] rounded-2xl p-4">
            <div className="grid grid-cols-12 px-4 py-2.5 text-xs font-bold text-[#bda998] uppercase tracking-wider border-b border-[#2d1e14]">
              <div className="col-span-1 text-center">#</div>
              <div className="col-span-6 md:col-span-4">Título & Artista</div>
              <div className="hidden md:block col-span-3">Gênero & Álbum</div>
              <div className="col-span-3 md:col-span-2 text-center">Downloads</div>
              <div className="col-span-2 text-right">Ação Admin</div>
            </div>

            <div className="divide-y divide-[#241710]">
              {allTracks.map((track, idx) => (
                <div 
                  key={track.id} 
                  className="grid grid-cols-12 px-4 py-3 items-center hover:bg-[#20150e]/50 rounded-xl transition-colors text-xs"
                >
                  <div className="col-span-1 text-center font-bold text-[#8c7464]">
                    {idx + 1}
                  </div>
                  <div className="col-span-6 md:col-span-4 flex items-center gap-3 min-w-0">
                    <img 
                      src={track.coverUrl} 
                      alt={track.title} 
                      className="w-10 h-10 rounded-lg object-cover border border-[#3d2719]" 
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-[#fdfaf6] truncate">{track.title}</p>
                      <p className="text-[11px] text-[#e59a38] truncate">{track.artist}</p>
                    </div>
                  </div>
                  <div className="hidden md:block col-span-3 text-[#ded0c5]">
                    <span className="bg-[#2d1e14] text-[#e59a38] px-2 py-0.5 rounded font-semibold text-[10px]">
                      {track.genre}
                    </span>
                    <span className="ml-2 text-[#8c7464]">{track.album}</span>
                  </div>
                  <div className="col-span-3 md:col-span-2 text-center font-bold text-[#ded0c5]">
                    {track.downloadsCount.toLocaleString()}
                  </div>
                  <div className="col-span-2 flex items-center justify-end gap-2">
                    <button
                      onClick={() => onPlayToggle(track)}
                      className="p-1.5 rounded-lg bg-[#2d1e14] hover:bg-[#3d2719] text-[#e59a38]"
                      title="Ouvir"
                    >
                      <Play className="w-3.5 h-3.5 fill-[#e59a38]" />
                    </button>
                    {onDeletePublishedTrack && (
                      <button
                        onClick={() => onDeletePublishedTrack(track.id)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                        title="Remover do catálogo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
