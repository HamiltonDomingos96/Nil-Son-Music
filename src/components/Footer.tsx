import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { ViewType } from '../types';

interface FooterProps {
  onNavigate: (view: ViewType) => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, theme = 'dark', onToggleTheme }) => {
  const isDark = theme === 'dark';

  return (
    <footer className="mt-14 pt-10 pb-8 border-t border-black/10 dark:border-white/10 text-sm text-[#575757] dark:text-[#A1A1A1]">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
        <div className="space-y-2.5">
          <p className="font-display text-lg font-extrabold text-[#121212] dark:text-white">
            NIL-SON <span className="text-[#8A6500] dark:text-[#FFD600]">MUSIC</span>
          </p>
          <p className="text-xs leading-relaxed text-[#575757] dark:text-[#A1A1A1] max-w-xs">
            A tua música, o teu espaço. Plataforma dedicada à divulgação musical, descoberta de talentos angolanos, notícias e downloads com assinatura sonora oficial.
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-[#121212] dark:text-white">Plataforma</h3>
          <ul className="space-y-1.5 text-xs">
            <li>
              <button type="button" onClick={() => onNavigate('discover')} className="hover:text-[#8A6500] dark:hover:text-[#FFD600] transition-colors">
                Descobrir Músicas
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('blog')} className="hover:text-[#8A6500] dark:hover:text-[#FFD600] transition-colors">
                Blog e Notícias
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('submit-music')} className="hover:text-[#8A6500] dark:hover:text-[#FFD600] transition-colors">
                Enviar Música
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-[#121212] dark:text-white">Institucional</h3>
          <ul className="space-y-1.5 text-xs">
            <li>
              <button type="button" onClick={() => onNavigate('legal-about')} className="hover:text-[#8A6500] dark:hover:text-[#FFD600] transition-colors">
                Sobre nós
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('legal-contact')} className="hover:text-[#8A6500] dark:hover:text-[#FFD600] transition-colors">
                Contactos
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('legal-privacy')} className="hover:text-[#8A6500] dark:hover:text-[#FFD600] transition-colors">
                Política de privacidade
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('legal-terms')} className="hover:text-[#8A6500] dark:hover:text-[#FFD600] transition-colors">
                Termos de utilização
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-[#121212] dark:text-white">Redes Sociais & Contacto</h3>
          <ul className="space-y-1.5 text-xs">
            <li>
              <a
                href="https://wa.me/244948352425"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#8A6500] dark:hover:text-[#FFD600] transition-colors"
              >
                WhatsApp: +244 948 352 425
              </a>
            </li>
            <li>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#8A6500] dark:hover:text-[#FFD600] transition-colors"
              >
                Instagram
              </a>
            </li>
            <li>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#8A6500] dark:hover:text-[#FFD600] transition-colors"
              >
                YouTube
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="pt-6 border-t border-black/10 dark:border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#575757] dark:text-[#A1A1A1]">
        <span>© {new Date().getFullYear()} NIL-SON MUSIC. Todos os direitos reservados.</span>
        <div className="flex flex-wrap items-center gap-3">
          <span>nilsonmusic.vercel.app · Angola & Lusofonia</span>
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              className="h-8 px-3 rounded-lg bg-[#EFEFEA] hover:bg-[#E4E4DE] dark:bg-[#191919] dark:hover:bg-[#202020] border border-black/10 dark:border-white/10 text-[#121212] dark:text-white font-semibold text-xs inline-flex items-center gap-1.5 transition-colors"
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#FFD600]" />
                  <span>Modo Claro</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#8A6500]" />
                  <span>Modo Escuro</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </footer>
  );
};
