import React, { useState } from 'react';
import { X, User, Lock, Phone, Music, AlertCircle } from 'lucide-react';
import { UserSession } from '../types';
import { syncUserToFirebase } from '../services/firebase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (session: UserSession, isNewRegistration?: boolean) => void;
  initialMode?: 'login' | 'register';
}

const GENRES = ['Afro House', 'Rap', 'Trap', 'Kuduro', 'Amapiano', 'Kizomba', 'Semba', 'R&B', 'Gospel', 'Outros'];

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
  initialMode = 'register',
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [genre, setGenre] = useState(GENRES[0]);
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMsg('Informe o seu nome ou nome artístico.');
      return;
    }
    if (password.trim().length < 4) {
      setErrorMsg('A palavra-passe deve ter pelo menos 4 caracteres.');
      return;
    }

    if (mode === 'register') {
      const session: UserSession = {
        id: `usr_${Date.now().toString(36)}`,
        name: trimmedName,
        role: 'artist',
        genre,
        whatsapp: whatsapp.trim() || undefined,
        registeredAt: new Date().toISOString(),
      };
      try {
        const listRaw = localStorage.getItem('nilson_accounts');
        const list: any[] = listRaw ? JSON.parse(listRaw) : [];
        list.push({ ...session, password: password.trim() });
        localStorage.setItem('nilson_accounts', JSON.stringify(list));
        localStorage.setItem('user_session', JSON.stringify(session));
      } catch {}
      syncUserToFirebase(session).catch(() => {});
      onAuthSuccess(session, true);
      onClose();
      return;
    }

    try {
      const listRaw = localStorage.getItem('nilson_accounts');
      const list: any[] = listRaw ? JSON.parse(listRaw) : [];
      const found = list.find(
        (u) => u.name?.toLowerCase() === trimmedName.toLowerCase() || u.whatsapp === trimmedName
      );
      if (found && found.password !== password.trim()) {
        setErrorMsg('Palavra-passe incorreta.');
        return;
      }
      const session: UserSession = found || {
        id: `usr_${Date.now().toString(36)}`,
        name: trimmedName,
        role: 'artist',
        registeredAt: new Date().toISOString(),
      };
      localStorage.setItem('user_session', JSON.stringify(session));
      onAuthSuccess(session, false);
      onClose();
    } catch {
      setErrorMsg('Não foi possível iniciar sessão.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#191919] border border-white/10 rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">NIL-SON MUSIC · Conta</h2>
            <p className="text-xs text-[#A1A1A1]">Cadastro simples para artistas e criadores</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 rounded-xl text-[#A1A1A1] hover:text-white hover:bg-[#202020]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 pt-4">
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#101010] rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
              }}
              className={`h-9 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'register' ? 'bg-[#FFD600] text-[#101010]' : 'text-[#A1A1A1] hover:text-white'
              }`}
            >
              Criar Conta
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={`h-9 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'login' ? 'bg-[#FFD600] text-[#101010]' : 'text-[#A1A1A1] hover:text-white'
              }`}
            >
              Entrar
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-950/50 border border-red-800/60 flex items-center gap-2 text-xs text-red-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-white mb-1.5">Nome Artístico</label>
            <div className="relative">
              <User className="w-4 h-4 text-[#A1A1A1] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Nilo Vibe"
                className="w-full h-11 bg-[#101010] border border-white/10 focus:border-[#FFD600] rounded-xl pl-10 pr-4 text-sm text-white outline-none"
              />
            </div>
          </div>

          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">WhatsApp (Opcional)</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#A1A1A1] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="+244 9XX XXX XXX"
                    className="w-full h-11 bg-[#101010] border border-white/10 focus:border-[#FFD600] rounded-xl pl-10 pr-4 text-sm text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">Género Musical</label>
                <div className="relative">
                  <Music className="w-4 h-4 text-[#A1A1A1] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <select
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    className="w-full h-11 bg-[#101010] border border-white/10 focus:border-[#FFD600] rounded-xl pl-10 pr-4 text-sm text-white outline-none"
                  >
                    {GENRES.map((g) => (
                      <option key={g} value={g} className="bg-[#191919]">
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-white mb-1.5">Palavra-passe</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#A1A1A1] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 4 caracteres"
                className="w-full h-11 bg-[#101010] border border-white/10 focus:border-[#FFD600] rounded-xl pl-10 pr-4 text-sm text-white outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-[#FFD600] hover:brightness-105 text-[#101010] font-semibold text-sm transition-all"
          >
            {mode === 'register' ? 'Criar Conta Simples' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  );
};
