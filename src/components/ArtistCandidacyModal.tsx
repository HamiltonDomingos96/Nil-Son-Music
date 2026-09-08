import React, { useState } from 'react';
import { 
  Mic2, 
  X, 
  Send, 
  Sparkles, 
  Music, 
  Phone, 
  Globe, 
  FileText, 
  CheckCircle2, 
  ShieldCheck, 
  Clock 
} from 'lucide-react';
import { UserSession, ArtistCandidacy } from '../types';
import { saveArtistCandidacyToFirebase, notifyWhatsAppSupport } from '../services/firebase';

const OFFICIAL_WHATSAPP_NUMBER = '244948352425';
const OFFICIAL_WHATSAPP_FORMATTED = '+244 948 352 425';

const POPULAR_GENRES = [
  'Afro House',
  'Kuduro',
  'Kizomba',
  'Amapiano',
  'Semba',
  'Hip-Hop / Rap',
  'R&B / Soul',
  'Ghetto Zouk',
  'Afrobeats',
  'Pop / Alternativo'
];

export interface ArtistCandidacyModalProps {
  userSession: UserSession | null;
  onClose: () => void;
  onSuccess: (candidacy: ArtistCandidacy) => void;
  onShowToast: (msg: string) => void;
}

export const ArtistCandidacyModal: React.FC<ArtistCandidacyModalProps> = ({
  userSession,
  onClose,
  onSuccess,
  onShowToast
}) => {
  const [artistName, setArtistName] = useState(userSession?.artistName || userSession?.name || '');
  const [genre, setGenre] = useState(userSession?.genre || 'Afro House');
  const [whatsapp, setWhatsapp] = useState(userSession?.whatsapp || '');
  const [socialLink, setSocialLink] = useState(userSession?.socialLink || '');
  const [bio, setBio] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedName = artistName.trim();
    const trimmedWa = whatsapp.trim();

    if (!trimmedName) {
      setErrorMsg('Por favor, informe seu Nome Artístico.');
      return;
    }

    if (!trimmedWa) {
      setErrorMsg('Por favor, informe o seu número de WhatsApp de contacto.');
      return;
    }

    setIsSubmitting(true);

    const candidacyId = `cand_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const newCandidacy: ArtistCandidacy = {
      id: candidacyId,
      userId: userSession?.id || `guest_${Date.now()}`,
      artistName: trimmedName,
      genre,
      whatsapp: trimmedWa,
      socialLink: socialLink.trim() || undefined,
      bio: bio.trim() || undefined,
      submittedAt: new Date().toISOString(),
      status: 'pending'
    };

    // 1. Salvar no Firebase Realtime Database
    try {
      await saveArtistCandidacyToFirebase(newCandidacy);
    } catch (err) {
      console.warn('Erro ao salvar candidatura no Firebase:', err);
    }

    // 2. Notificar a equipe de suporte no WhatsApp via registro no sistema
    // NOTA: O usuário NÃO é redirecionado para o WhatsApp; ele continua dentro do site.
    const messageText = 
`🎤 *NOVA CANDIDATURA PARA ÁREA DO ARTISTA - NIL-SON MUSIC*
• Nome Artístico: ${trimmedName}
• Género Musical: ${genre}
• Contacto / WhatsApp: ${trimmedWa}
• Redes Sociais: ${socialLink.trim() || 'Não informado'}
• Biografia: ${bio.trim() || 'Não informada'}
• Data de Submissão: ${new Date().toLocaleString('pt-AO')}
• Estado: Aguardando aprovação na plataforma`;

    try {
      await notifyWhatsAppSupport({
        type: 'candidacy',
        senderName: trimmedName,
        senderPhone: trimmedWa,
        messageText,
        targetPhone: OFFICIAL_WHATSAPP_NUMBER
      });
    } catch (err) {
      console.warn('Erro ao registrar notificação WhatsApp:', err);
    }

    // 3. Salvar candidatura localmente
    try {
      localStorage.setItem(`candidacy_${newCandidacy.userId}`, JSON.stringify(newCandidacy));
      if (userSession) {
        const updatedSession: UserSession = {
          ...userSession,
          hasPendingCandidacy: true
        };
        localStorage.setItem('portal_nilson_session', JSON.stringify(updatedSession));
      }
    } catch {
      // Ignorar erros de storage
    }

    setIsSubmitting(false);
    setIsSubmitted(true);
    onSuccess(newCandidacy);
    onShowToast(`Candidatura subscrita! Notificação enviada ao suporte no WhatsApp (${OFFICIAL_WHATSAPP_FORMATTED}).`);
  };

  return (
    <div 
      id="modal-artist-candidacy-overlay"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        id="modal-artist-candidacy-container"
        className="bg-[#18110b] border border-[#3d2719] rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl relative my-8 text-left"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="bg-gradient-to-r from-[#241710] to-[#1a110a] px-6 py-5 border-b border-[#3d2719] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#e59a38]/15 border border-[#e59a38]/30 flex items-center justify-center text-[#e59a38]">
              <Mic2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>Candidatura a Artista</span>
                <span className="text-[10px] bg-[#e59a38]/20 text-[#e59a38] border border-[#e59a38]/30 px-2 py-0.5 rounded-full uppercase font-bold">
                  Nil-Son Music
                </span>
              </h2>
              <p className="text-xs text-[#9c8777]">
                Subscreva para ter acesso exclusivo à Área do Artista
              </p>
            </div>
          </div>
          <button
            id="btn-close-candidacy-modal"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#9c8777] hover:text-white hover:bg-white/5 transition-colors"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Informação sobre WhatsApp e permanência no site */}
        <div className="bg-[#e59a38]/10 border-b border-[#e59a38]/20 px-6 py-3 flex items-start gap-2.5 text-xs text-[#ded0c5]">
          <ShieldCheck className="w-4 h-4 text-[#e59a38] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Ao subscrever, o site vai <strong className="text-white">notificar a equipa de apoio no WhatsApp ({OFFICIAL_WHATSAPP_FORMATTED})</strong>. 
            Você <strong className="text-[#e59a38]">não será reencaminhado para o WhatsApp</strong> e vai <strong className="text-white">continuar navegando no site</strong> normalmente.
          </p>
        </div>

        {isSubmitted ? (
          /* Estado de Sucesso */
          <div className="p-8 text-center space-y-5 animate-in fade-in duration-300">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 mx-auto flex items-center justify-center shadow-lg shadow-emerald-500/10">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-black text-white">
                Candidatura Subscrita com Sucesso!
              </h3>
              <p className="text-sm text-[#ded0c5] max-w-md mx-auto leading-relaxed">
                O nosso sistema notificou o WhatsApp de apoio oficial (<span className="text-[#e59a38] font-semibold">{OFFICIAL_WHATSAPP_FORMATTED}</span>).
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#22160e] border border-[#3d2719] text-left text-xs space-y-2 text-[#ded0c5]">
              <div className="flex items-center gap-2 text-emerald-400 font-bold">
                <Clock className="w-4 h-4" />
                <span>Estado: Pendente de Validação</span>
              </div>
              <p className="text-[11px] text-[#9c8777] leading-relaxed">
                A moderação do Nil-Son Music irá avaliar os seus dados. Assim que aprovada, a <strong>Área do Artista</strong> ficará automaticamente desbloqueada na sua conta para divulgação de faixas.
              </p>
              <p className="text-[11px] text-[#e59a38] font-medium">
                • Você continua com a sua sessão ativa dentro do site.
              </p>
            </div>

            <button
              id="btn-candidacy-continue-site"
              onClick={onClose}
              className="w-full py-3 px-6 rounded-xl bg-[#e59a38] hover:bg-[#f5a746] text-[#120d09] font-black text-sm transition-all shadow-lg shadow-[#e59a38]/20 flex items-center justify-center gap-2"
            >
              <span>Continuar no Site</span>
            </button>
          </div>
        ) : (
          /* Formulário de Subscrição */
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#ded0c5] mb-1.5 flex items-center gap-1.5">
                <Mic2 className="w-3.5 h-3.5 text-[#e59a38]" />
                <span>Nome Artístico ou Grupo *</span>
              </label>
              <input
                id="candidacy-artist-name"
                type="text"
                value={artistName}
                onChange={(e) => setArtistName(e.target.value)}
                placeholder="Ex: Anselmo Ralph, Gerilson Insrael, DJ Nilson..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#120d09] border border-[#3d2719] text-white text-sm placeholder-[#6b584b] focus:outline-none focus:border-[#e59a38] transition-colors"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#ded0c5] mb-1.5 flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5 text-[#e59a38]" />
                  <span>Género Musical Principal *</span>
                </label>
                <select
                  id="candidacy-genre"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#120d09] border border-[#3d2719] text-white text-sm focus:outline-none focus:border-[#e59a38] transition-colors"
                >
                  {POPULAR_GENRES.map((g) => (
                    <option key={g} value={g} className="bg-[#18110b] text-white">
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#ded0c5] mb-1.5 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#e59a38]" />
                  <span>Contacto / WhatsApp *</span>
                </label>
                <input
                  id="candidacy-whatsapp"
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="Ex: +244 923 000 000"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#120d09] border border-[#3d2719] text-white text-sm placeholder-[#6b584b] focus:outline-none focus:border-[#e59a38] transition-colors"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#ded0c5] mb-1.5 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#e59a38]" />
                <span>Link de Rede Social ou YouTube (Opcional)</span>
              </label>
              <input
                id="candidacy-social"
                type="url"
                value={socialLink}
                onChange={(e) => setSocialLink(e.target.value)}
                placeholder="https://instagram.com/seu_perfil ou canal do YouTube"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#120d09] border border-[#3d2719] text-white text-sm placeholder-[#6b584b] focus:outline-none focus:border-[#e59a38] transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#ded0c5] mb-1.5 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#e59a38]" />
                <span>Biografia Curta / Apresentação (Opcional)</span>
              </label>
              <textarea
                id="candidacy-bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={2}
                placeholder="Conte brevemente sobre o seu percurso musical ou lançamentos previstos..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#120d09] border border-[#3d2719] text-white text-sm placeholder-[#6b584b] focus:outline-none focus:border-[#e59a38] transition-colors resize-none"
              />
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                id="btn-cancel-candidacy"
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="flex-1 py-2.5 px-4 rounded-xl border border-[#3d2719] hover:bg-white/5 text-[#ded0c5] font-semibold text-xs transition-colors"
              >
                Cancelar
              </button>

              <button
                id="btn-submit-candidacy"
                type="submit"
                disabled={isSubmitting}
                className="flex-2 py-2.5 px-6 rounded-xl bg-[#e59a38] hover:bg-[#f5a746] disabled:opacity-50 text-[#120d09] font-black text-xs transition-all shadow-lg shadow-[#e59a38]/20 flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-[#120d09] border-t-transparent rounded-full animate-spin" />
                    <span>A Submeter...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Subscrever Candidatura</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
