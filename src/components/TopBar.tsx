import React from 'react';
import { Search, User, ShieldCheck } from 'lucide-react';
import { ViewType, UserSession } from '../types';

interface TopBarProps {
  currentView: ViewType;
  searchTerm: string;
  onNavigate: (view: ViewType, slugOrId?: string) => void;
  onSearchChange: (q: string) => void;
  userSession: UserSession | null;
  isAdminAuthenticated: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentView,
  searchTerm,
  onNavigate,
  onSearchChange,
  userSession,
  isAdminAuthenticated,
}) => {
  const navItems: { id: ViewType; label: string }[] = [
    { id: 'home', label: 'Início' },
    { id: 'discover', label: 'Descobrir' },
    { id: 'blog', label: 'Blog' },
    { id: 'library', label: 'Biblioteca' },
    { id: 'submit-music', label: 'Enviar Música' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#101010]/90 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-display text-lg md:text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-[#FFD600]"
        >
          <span>NIL-SON</span>
          <span className="text-[#FFD600]">MUSIC</span>
        </button>

        {/* Zone 2: Clean Desktop Navigation Links */}
        <nav aria-label="Navegação Principal" className="hidden lg:flex items-center gap-6">
          {navItems.map((item) => {
            const isActive =
              currentView === item.id ||
              (item.id === 'blog' && currentView === 'blog-detail');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                  isActive
                    ? 'text-white border-[#FFD600]'
                    : 'text-[#A1A1A1] hover:text-white border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Search & Single Primary Account Action */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Desktop inline search */}
          <div className="hidden md:flex items-center relative w-56 lg:w-64">
            <Search className="w-4 h-4 text-[#A1A1A1] absolute left-3 pointer-events-none" />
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
              className="w-full h-9 bg-[#191919] border border-white/10 focus:border-[#FFD600] rounded-xl pl-9 pr-3 text-xs text-white placeholder-[#A1A1A1] outline-none transition-colors"
            />
          </div>

          {/* Mobile search icon */}
          <button
            type="button"
            onClick={() => onNavigate('search')}
            aria-label="Pesquisar"
            className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#A1A1A1] hover:text-white hover:bg-[#191919] transition-colors"
          >
            <Search className="w-5 h-5" />
          </button>

          {isAdminAuthenticated ? (
            <button
              type="button"
              onClick={() => onNavigate('admin-dashboard')}
              className="h-9 px-3.5 rounded-xl bg-[#FFD600] text-[#101010] font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:brightness-105 transition-all"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('account')}
              className="h-9 px-3.5 rounded-xl bg-[#191919] hover:bg-[#202020] border border-white/10 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <User className="w-4 h-4 text-[#FFD600]" />
              <span>{userSession ? userSession.name.split(' ')[0] : 'Conta'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
