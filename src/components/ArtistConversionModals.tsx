import React, { useState } from 'react';
import { X, Briefcase, Handshake, Flag, AlertCircle } from 'lucide-react';
import { Artist, BookingRequest, FeatProposal, AccountReport, UserSession } from '../types';
import { ALL_MUSIC_GENRES, COLLAB_TYPES_LIST, EVENT_TYPES_LIST } from '../data/mockData';
import {
  submitBookingRequestServer,
  submitFeatProposalServer,
  submitReportServer,
} from '../services/api';
import {
  syncBookingRequestToFirebase,
  syncFeatProposalToFirebase,
  syncReportToFirebase,
} from '../services/firebase';

interface BookingModalProps {
  isOpen: boolean;
  artist: Artist;
  userSession: UserSession | null;
  userToken: string | null;
  onClose: () => void;
  onSuccess: (req: BookingRequest) => void;
  onShowToast: (msg: string) => void;
}

export const SolicitarBookingModal: React.FC<BookingModalProps> = ({
  isOpen,
  artist,
  userSession,
  userToken,
  onClose,
  onSuccess,
  onShowToast,
}) => {
  const [requesterName, setRequesterName] = useState(userSession?.name || '');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState(userSession?.email || '');
  const [whatsapp, setWhatsapp] = useState(userSession?.whatsapp || '');
  const [eventType, setEventType] = useState(EVENT_TYPES_LIST[0]);
  const [eventDate, setEventDate] = useState('');
  const [venue, setVenue] = useState('');
  const [country, setCountry] = useState(artist.country || 'Angola');
  const [provinceCity, setProvinceCity] = useState(
    [artist.province, artist.city].filter(Boolean).join(', ') || 'Luanda'
  );
  const [estimatedBudget, setEstimatedBudget] = useState('');
  const [message, setMessage] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (
      !requesterName.trim() ||
      !email.trim() ||
      !whatsapp.trim() ||
      !eventDate ||
      !country.trim() ||
      !provinceCity.trim() ||
      !message.trim()
    ) {
      setErrorMsg('Preencha todos os campos obrigatórios para enviar o pedido.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        targetArtistId: artist.id,
        targetArtistName: artist.name,
        requesterName: requesterName.trim(),
        companyName: companyName.trim() || undefined,
        email: email.trim(),
        whatsapp: whatsapp.trim(),
        eventType,
        eventDate,
        venue: venue.trim() || 'A confirmar',
        country: country.trim(),
        provinceCity: provinceCity.trim(),
        city: provinceCity.trim(),
        estimatedBudget: estimatedBudget.trim() || undefined,
        message: message.trim(),
        additionalNotes: additionalNotes.trim() || undefined,
      };

      const res = await submitBookingRequestServer(payload, userToken);
      if (!res.ok && res.error && res.error !== 'OFFLINE_MODE') {
        setErrorMsg(res.error);
        return;
      }

      const created: BookingRequest =
        res.ok && res.request
          ? res.request
          : {
              id: `book_${Date.now().toString(36)}`,
              ...payload,
              senderUserId: userSession?.id,
              status: 'pending',
              createdAt: new Date().toISOString(),
            };

      syncBookingRequestToFirebase(created).catch(() => {});
      onSuccess(created);
      onShowToast(`Pedido de booking enviado com sucesso para ${artist.name}!`);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-3xl overflow-hidden shadow-2xl my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFD600] text-[#101010] flex items-center justify-center">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                Solicitar Booking · {artist.name}
              </h2>
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
                A solicitação segue directamente para o painel privado do artista. Sem confirmação automática.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#575757] hover:text-[#121212] dark:text-[#A1A1A1] dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/60 flex items-center gap-2 text-xs text-red-800 dark:text-red-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">Nome do solicitante *</label>
              <input
                type="text"
                required
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
                className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">Empresa ou organização (opcional)</label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Opcional"
                className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">E-mail *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="promotor@evento.com"
                className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">WhatsApp *</label>
              <input
                type="tel"
                required
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="+244 9XX XXX XXX"
                className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">Tipo de evento *</label>
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              >
                {EVENT_TYPES_LIST.map((ev) => (
                  <option key={ev} value={ev} className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">
                    {ev}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">Data pretendida *</label>
              <input
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">País *</label>
              <input
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">Província / cidade *</label>
              <input
                type="text"
                required
                value={provinceCity}
                onChange={(e) => setProvinceCity(e.target.value)}
                placeholder="Ex: Luanda, Talatona"
                className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">Local do evento</label>
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="Ex: Pavilhão da Cidadela"
                className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">Orçamento disponível</label>
              <input
                type="text"
                value={estimatedBudget}
                onChange={(e) => setEstimatedBudget(e.target.value)}
                placeholder="Ex: 1.500.000 AOA ou Negociável"
                className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">Descrição do evento *</label>
            <textarea
              rows={3}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Descreva o horário previsto, formato do espectáculo, público esperado e condições..."
              className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl p-3 text-xs text-[#121212] dark:text-white outline-none resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">Observações adicionais</label>
            <textarea
              rows={2}
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              placeholder="Detalhes logísticos, hospedagem, som ou notas complementares (opcional)..."
              className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl p-3 text-xs text-[#121212] dark:text-white outline-none resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-xl bg-[#FFD600] hover:brightness-105 text-[#101010] font-bold text-xs tracking-wide disabled:opacity-60"
          >
            {submitting ? 'A enviar pedido...' : 'ENVIAR PEDIDO DE BOOKING'}
          </button>
        </form>
      </div>
    </div>
  );
};

interface FeatModalProps {
  isOpen: boolean;
  artist: Artist;
  userSession: UserSession | null;
  userToken: string | null;
  onClose: () => void;
  onSuccess: (prop: FeatProposal) => void;
  onShowToast: (msg: string) => void;
}

export const ProporFeatModal: React.FC<FeatModalProps> = ({
  isOpen,
  artist,
  userSession,
  userToken,
  onClose,
  onSuccess,
  onShowToast,
}) => {
  const [proponentName, setProponentName] = useState(userSession?.name || '');
  const [artistName, setArtistName] = useState(userSession?.name || '');
  const [email, setEmail] = useState(userSession?.email || '');
  const [whatsapp, setWhatsapp] = useState(userSession?.whatsapp || '');
  const [genre, setGenre] = useState(userSession?.genre || ALL_MUSIC_GENRES[0]);
  const [projectTitle, setProjectTitle] = useState('');
  const [collabType, setCollabType] = useState(COLLAB_TYPES_LIST[0]);
  const [demoLink, setDemoLink] = useState('');
  const [deadline, setDeadline] = useState('');
  const [proposedConditions, setProposedConditions] = useState('A negociar entre as partes');
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (
      !proponentName.trim() ||
      !artistName.trim() ||
      !email.trim() ||
      !whatsapp.trim() ||
      !projectTitle.trim() ||
      !message.trim()
    ) {
      setErrorMsg('Preencha todos os campos obrigatórios para enviar a proposta.');
      return;
    }

    setSubmitting(true);
    try {
      const contactCombined = `${whatsapp.trim()} · ${email.trim()}`;
      const payload = {
        targetArtistId: artist.id,
        targetArtistName: artist.name,
        proponentName: proponentName.trim(),
        artistName: artistName.trim(),
        email: email.trim(),
        whatsapp: whatsapp.trim(),
        genre,
        projectTitle: projectTitle.trim(),
        collabType,
        demoLink: demoLink.trim() || undefined,
        deadline: deadline || undefined,
        proposedConditions: proposedConditions.trim() || 'A negociar',
        contact: contactCombined,
        message: message.trim(),
      };
      const res = await submitFeatProposalServer(payload, userToken);
      if (!res.ok && res.error && res.error !== 'OFFLINE_MODE') {
        setErrorMsg(res.error);
        return;
      }

      const created: FeatProposal =
        res.ok && res.proposal
          ? res.proposal
          : {
              id: `feat_${Date.now().toString(36)}`,
              ...payload,
              senderUserId: userSession?.id,
              status: 'pending',
              createdAt: new Date().toISOString(),
            };
      syncFeatProposalToFirebase(created).catch(() => {});
      onSuccess(created);
      onShowToast(`Proposta de feat enviada para ${artist.name}!`);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-3xl overflow-hidden shadow-2xl my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFD600] text-[#101010] flex items-center justify-center">
              <Handshake className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#121212] dark:text-white">
                Propor Feat / Colaboração · {artist.name}
              </h2>
              <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
                A proposta segue directamente para o painel privado de colaborações do artista.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#575757] hover:text-[#121212] dark:text-[#A1A1A1] dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/60 flex items-center gap-2 text-xs text-red-800 dark:text-red-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">Nome do artista ou proponente *</label>
              <input
                type="text"
                required
                value={proponentName}
                onChange={(e) => setProponentName(e.target.value)}
                className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">Nome artístico *</label>
              <input
                type="text"
                required
                value={artistName}
                onChange={(e) => setArtistName(e.target.value)}
                className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">E-mail *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="artista@email.com"
                className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">WhatsApp *</label>
              <input
                type="tel"
                required
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="+244 9XX XXX XXX"
                className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">Nome do projecto *</label>
              <input
                type="text"
                required
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder="Ex: Noites de Luanda (Remix)"
                className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">Tipo de colaboração *</label>
              <select
                value={collabType}
                onChange={(e) => setCollabType(e.target.value)}
                className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              >
                {COLLAB_TYPES_LIST.map((c) => (
                  <option key={c} value={c} className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">Género musical *</label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              >
                {ALL_MUSIC_GENRES.map((g) => (
                  <option key={g} value={g} className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">Link de demonstração (opcional)</label>
              <input
                type="url"
                value={demoLink}
                onChange={(e) => setDemoLink(e.target.value)}
                placeholder="https://soundcloud.com/... ou Drive"
                className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">Prazo pretendido</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">Condições ou orçamento</label>
              <input
                type="text"
                value={proposedConditions}
                onChange={(e) => setProposedConditions(e.target.value)}
                placeholder="Ex: Divisão 50/50 royalties ou 250.000 AOA"
                className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1">Descrição da proposta *</label>
            <textarea
              rows={3}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Explique a ideia musical, o verso disponível ou o formato de gravação..."
              className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl p-3 text-xs text-[#121212] dark:text-white outline-none resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-xl bg-[#FFD600] hover:brightness-105 text-[#101010] font-bold text-xs tracking-wide disabled:opacity-60"
          >
            {submitting ? 'A enviar proposta...' : 'ENVIAR PROPOSTA DE FEAT'}
          </button>
        </form>
      </div>
    </div>
  );
};

interface ReportModalProps {
  isOpen: boolean;
  artist: Artist;
  userSession: UserSession | null;
  onClose: () => void;
  onReportCreated: (report: AccountReport) => void;
  onShowToast: (msg: string) => void;
}

export const DenunciarPerfilModal: React.FC<ReportModalProps> = ({
  isOpen,
  artist,
  userSession,
  onClose,
  onReportCreated,
  onShowToast,
}) => {
  const [reason, setReason] = useState('Perfil falso / usurpação de identidade');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        targetArtistId: artist.id,
        targetArtistName: artist.name,
        reporterName: userSession?.name || 'Visitante',
        reason,
        details: details.trim(),
      };
      const res = await submitReportServer(payload);
      const created: AccountReport = res.ok && res.report
        ? res.report
        : {
            id: `rep_${Date.now().toString(36)}`,
            ...payload,
            reporterUserId: userSession?.id,
            status: 'open',
            createdAt: new Date().toISOString(),
          };
      syncReportToFirebase(created).catch(() => {});
      onReportCreated(created);
      onShowToast('Denúncia registada para análise da equipa administrativa.');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 rounded-3xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Flag className="w-5 h-5 text-red-600 dark:text-red-400" />
            <h2 className="font-display text-base font-bold text-[#121212] dark:text-white">Denunciar Perfil</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#575757] hover:text-[#121212] dark:text-[#A1A1A1] dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">
            Está a reportar o perfil de <strong className="text-[#121212] dark:text-white">{artist.name}</strong> para moderação administrativa.
          </p>

          <div>
            <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">Motivo</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full h-10 bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl px-3 text-xs text-[#121212] dark:text-white outline-none"
            >
              <option value="Perfil falso / usurpação de identidade" className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">Perfil falso / usurpação de identidade</option>
              <option value="Conteúdo impróprio ou fraudulento" className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">Conteúdo impróprio ou fraudulento</option>
              <option value="Violação de direitos autorais" className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">Violação de direitos autorais</option>
              <option value="Contactos falsos ou spam" className="bg-white text-[#121212] dark:bg-[#191919] dark:text-white">Contactos falsos ou spam</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#121212] dark:text-white mb-1.5">Detalhes adicionais</label>
            <textarea
              rows={3}
              required
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Explique o motivo da denúncia..."
              className="w-full bg-[#F5F5F2] dark:bg-[#101010] border border-black/10 dark:border-white/10 rounded-xl p-3 text-xs text-[#121212] dark:text-white outline-none resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs"
          >
            {submitting ? 'A enviar...' : 'Submeter Denúncia'}
          </button>
        </form>
      </div>
    </div>
  );
};
