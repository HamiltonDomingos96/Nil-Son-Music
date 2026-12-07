import React from 'react';
import { Search, User, ShieldCheck, Sun, Moon } from 'lucide-react';
import { ViewType, UserSession } from '../types';

interface TopBarProps {
  currentView: ViewType;
  searchTerm: string;
  onNavigate: (view: ViewType, slugOrId?: string) => void;
  onSearchChange: (q: string) => void;
  userSession: UserSession | null;
  isAdminAuthenticated: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentView,
  searchTerm,
  onNavigate,
  onSearchChange,
  userSession,
  isAdminAuthenticated,
  theme,
  onToggleTheme,
}) => {
  const navItems: { id: ViewType; label: string }[] = [
    { id: 'home', label: 'Início' },
    { id: 'discover', label: 'Descobrir' },
    { id: 'artists-directory', label: 'Artistas' },
    { id: 'blog', label: 'Blog' },
    { id: 'library', label: 'Biblioteca' },
    { id: 'submit-music', label: 'Enviar Música' },
  ];

  const isDark = theme === 'dark';

  return (
    <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#101010]/90 backdrop-blur-md border-b border-black/10 dark:border-white/10 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-3 md:gap-6">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-display text-lg md:text-xl font-extrabold tracking-tight text-[#121212] dark:text-white whitespace-nowrap shrink-0 flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-[#FFD600]"
        >
          <span>NIL-SON</span>
          <span className="text-[#8A6500] dark:text-[#FFD600]">MUSIC</span>
        </button>

        {/* Zone 2: Clean Desktop Navigation Links */}
        <nav aria-label="Navegação Principal" className="hidden lg:flex items-center gap-5">
          {navItems.map((item) => {
            const isActive =
              currentView === item.id ||
              (item.id === 'blog' && currentView === 'blog-detail') ||
              (item.id === 'artists-directory' && currentView === 'artist-detail');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                  isActive
                    ? 'text-[#121212] dark:text-white border-[#C79A00] dark:border-[#FFD600]'
                    : 'text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-white border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Search, Theme Toggle & Single Primary Account Action */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Desktop inline search */}
          <div className="hidden md:flex items-center relative w-52 lg:w-60">
            <Search className="w-4 h-4 text-[#575757] dark:text-[#A1A1A1] absolute left-3 pointer-events-none" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => {
                onSearchChange(e.target.value);
                if (currentView !== 'search') onNavigate('search');
              }}
              onFocus={() => {
                if (currentView !== 'search') onNavigate('search');
              }}
              placeholder="Pesquisar músicas, artistas..."
              aria-label="Pesquisar na NIL-SON MUSIC"
              className="w-full h-9 bg-[#EFEFEA] dark:bg-[#191919] border border-black/10 dark:border-white/10 focus:border-[#C79A00] dark:focus:border-[#FFD600] rounded-xl pl-9 pr-3 text-xs text-[#121212] dark:text-white placeholder-[#575757] dark:placeholder-[#A1A1A1] outline-none transition-colors"
            />
          </div>

          {/* Mobile search icon */}
          <button
            type="button"
            onClick={() => onNavigate('search')}
            aria-label="Pesquisar"
            className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-white hover:bg-[#EFEFEA] dark:hover:bg-[#191919] transition-colors"
          >
            <Search className="w-5 h-5" />
          </button>

          {/* Light / Dark Theme Switcher */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
            title={isDark ? 'Modo Claro' : 'Modo Escuro'}
            className="min-h-[38px] min-w-[38px] h-9 px-2.5 rounded-xl bg-[#EFEFEA] hover:bg-[#E4E4DE] dark:bg-[#191919] dark:hover:bg-[#202020] border border-black/10 dark:border-white/10 text-[#121212] dark:text-white flex items-center justify-center gap-1.5 transition-colors shrink-0"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-[#FFD600]" />
            ) : (
              <Moon className="w-4 h-4 text-[#8A6500]" />
            )}
            <span className="hidden xl:inline text-xs font-semibold">
              {isDark ? 'Claro' : 'Escuro'}
            </span>
          </button>

          {isAdminAuthenticated ? (
            <button
              type="button"
              onClick={() => onNavigate('admin-dashboard')}
              className="h-9 px-3.5 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:brightness-95 dark:hover:brightness-105 transition-all"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('account')}
              className={`h-9 px-3.5 rounded-xl border text-[#121212] dark:text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                currentView === 'account' ||
                currentView === 'auth-onboarding' ||
                currentView === 'listener-dashboard' ||
                currentView === 'artist-dashboard'
                  ? 'bg-[#E4E4DE] dark:bg-[#202020] border-[#C79A00]/70 dark:border-[#FFD600]/60'
                  : 'bg-[#EFEFEA] hover:bg-[#E4E4DE] dark:bg-[#191919] dark:hover:bg-[#202020] border-black/10 dark:border-white/10'
              }`}
            >
              <User className="w-4 h-4 text-[#8A6500] dark:text-[#FFD600]" />
              <span>{userSession ? userSession.name.split(' ')[0] : 'Conta'}</span>
              {userSession?.role === 'artist' && (
                <span className="hidden sm:inline text-[10px] text-[#8A6500] dark:text-[#FFD600]">
                  · Artista
                </span>
              )}
              {userSession?.role === 'listener' && (
                <span className="hidden sm:inline text-[10px] text-[#575757] dark:text-[#A1A1A1]">
                  · Ouvinte
                </span>
              )}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
