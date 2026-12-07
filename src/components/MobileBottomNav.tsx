import React from 'react';
import { Home, Compass, Users, Library, User } from 'lucide-react';
import { ViewType } from '../types';

interface MobileBottomNavProps {
  currentView: ViewType;
  onNavigate: (view: ViewType) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ currentView, onNavigate }) => {
  const tabs: { id: ViewType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: 'Início', icon: Home },
    { id: 'artists-directory', label: 'Artistas', icon: Users },
    { id: 'discover', label: 'Descobrir', icon: Compass },
    { id: 'library', label: 'Biblioteca', icon: Library },
    { id: 'account', label: 'Conta', icon: User },
  ];

  return (
    <nav
      aria-label="Navegação Mobile"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#191919]/95 backdrop-blur-md border-t border-black/10 dark:border-white/10 h-14 grid grid-cols-5 items-center px-1 transition-colors"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive =
          currentView === tab.id ||
          (tab.id === 'artists-directory' && currentView === 'artist-detail') ||
          (tab.id === 'account' &&
            (currentView === 'admin-dashboard' ||
              currentView === 'auth-onboarding' ||
              currentView === 'listener-dashboard' ||
              currentView === 'artist-dashboard')) ||
          (tab.id === 'discover' && (currentView === 'blog' || currentView === 'blog-detail'));
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onNavigate(tab.id)}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
              isActive
                ? 'text-[#8A6500] dark:text-[#FFD600]'
                : 'text-[#575757] dark:text-[#A1A1A1] hover:text-[#121212] dark:hover:text-white'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] font-medium tracking-tight">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
