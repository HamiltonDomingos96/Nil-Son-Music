import React from 'react';
import { ViewType } from '../types';

interface FooterProps {
  onNavigate: (view: ViewType) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="mt-14 pt-10 pb-8 border-t border-white/10 text-sm text-[#A1A1A1]">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
        <div className="space-y-2.5">
          <p className="font-display text-lg font-extrabold text-white">
            NIL-SON <span className="text-[#FFD600]">MUSIC</span>
          </p>
          <p className="text-xs leading-relaxed text-[#A1A1A1] max-w-xs">
            A tua música, o teu espaço. Plataforma dedicada à divulgação musical, descoberta de talentos angolanos, notícias e downloads com assinatura sonora oficial.
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-white">Plataforma</h3>
          <ul className="space-y-1.5 text-xs">
            <li>
              <button type="button" onClick={() => onNavigate('discover')} className="hover:text-[#FFD600] transition-colors">
                Descobrir Músicas
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('blog')} className="hover:text-[#FFD600] transition-colors">
                Blog e Notícias
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('submit-music')} className="hover:text-[#FFD600] transition-colors">
                Enviar Música
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-white">Institucional</h3>
          <ul className="space-y-1.5 text-xs">
            <li>
              <button type="button" onClick={() => onNavigate('legal-about')} className="hover:text-[#FFD600] transition-colors">
                Sobre nós
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('legal-contact')} className="hover:text-[#FFD600] transition-colors">
                Contactos
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('legal-privacy')} className="hover:text-[#FFD600] transition-colors">
                Política de privacidade
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('legal-terms')} className="hover:text-[#FFD600] transition-colors">
                Termos de utilização
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-white">Redes Sociais & Contacto</h3>
          <ul className="space-y-1.5 text-xs">
            <li>
              <a
                href="https://wa.me/244948352425"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#FFD600] transition-colors"
              >
                WhatsApp: +244 948 352 425
              </a>
            </li>
            <li>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#FFD600] transition-colors"
              >
                Instagram
              </a>
            </li>
            <li>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#FFD600] transition-colors"
              >
                YouTube
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#A1A1A1]">
        <span>© {new Date().getFullYear()} NIL-SON MUSIC. Todos os direitos reservados.</span>
        <span>nilsonmusic.vercel.app · Angola & Lusofonia</span>
      </div>
    </footer>
  );
};
