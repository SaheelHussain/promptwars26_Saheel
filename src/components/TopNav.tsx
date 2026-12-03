import React from 'react';
import { ArrowUpRight } from 'lucide-react';

export type WorkspaceView = 'discover' | 'experiments' | 'career_map' | 'evidence' | 'opportunities';
export type AppView = 'login' | WorkspaceView;

interface TopNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  hasAnyExperiment: boolean;
  onPrimaryAction: () => void;
}

const NAV_ITEMS: { id: WorkspaceView; label: string }[] = [
  { id: 'discover', label: 'Discover' },
  { id: 'experiments', label: 'Experiments' },
  { id: 'career_map', label: 'Career Map' },
  { id: 'evidence', label: 'Identity' },
  { id: 'opportunities', label: 'Opportunities' },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeView,
  onNavigate,
  hasAnyExperiment,
  onPrimaryAction,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#0B0B0B]/95 backdrop-blur-sm border-b border-white/10">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('discover')}
          aria-label="FORK, go to Discover"
          className="font-display text-2xl tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A0F532]"
        >
          FORK
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 h-16">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative h-full inline-flex items-center text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A0F532] ${
                  isActive ? 'text-[#A0F532]' : 'text-zinc-300 hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-[#A0F532]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold rounded-full transition-transform active:translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A0F532] ${
              activeView === 'discover' && !hasAnyExperiment
                ? 'text-white bg-[#1A1A1A] hover:bg-[#242424] border border-white/20'
                : 'text-[#0B0B0B] bg-[#A0F532] hover:bg-[#b1f952] border-2 border-[#0B0B0B] shadow-[2px_2px_0px_0px_#5A9414]'
            }`}
          >
            {hasAnyExperiment ? (
              <>
                <span>Open Career Map</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </>
            ) : (
              <>
                <span className="hidden sm:inline">Try your first career experiment</span>
                <span className="sm:hidden">First experiment</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Compact mobile nav row */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center justify-between gap-1.5 px-3 pb-2 overflow-x-auto border-t border-white/10"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`py-1.5 text-[11px] sm:text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                isActive ? 'border-[#A0F532] text-[#A0F532]' : 'border-transparent text-zinc-400'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
