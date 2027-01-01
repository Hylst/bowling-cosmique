import React from 'react';
import { GameMode, DifficultyLevel } from '../types/bowling';
import { Trophy, ShoppingBag, Volume2, VolumeX, Sparkles, Target, Zap, Wrench, Maximize, Minimize, Shield, Settings } from 'lucide-react';

interface NavbarProps {
  currentMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  coins: number;
  onOpenShop: () => void;
  onOpenStats: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  difficultyLevel: DifficultyLevel;
  onSelectDifficulty: (level: DifficultyLevel) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onOpenSettings: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentMode,
  onSelectMode,
  coins,
  onOpenShop,
  onOpenStats,
  isMuted,
  onToggleMute,
  difficultyLevel,
  onSelectDifficulty,
  isFullscreen,
  onToggleFullscreen,
  onOpenSettings
}) => {
  const diffLabels: Record<DifficultyLevel, string> = {
    rookie: 'Débutant',
    amateur: 'Amateur',
    pro: 'Pro',
    legendaire: 'Légendaire'
  };

  const diffColors: Record<DifficultyLevel, string> = {
    rookie: 'bg-emerald-600',
    amateur: 'bg-blue-600',
    pro: 'bg-amber-600',
    legendaire: 'bg-red-600'
  };

  return (
    <header className="bg-slate-900/95 backdrop-blur-md border-b border-slate-800 text-white static sm:sticky sm:top-0 z-40 px-3 py-2 shadow-xl">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        {/* Marque + Crédits */}
        <div className="flex min-w-0 items-center space-x-3">
          <div className="shrink-0 bg-gradient-to-tr from-amber-500 to-red-600 p-2 rounded-xl shadow-lg shadow-red-500/20">
            <Target className="w-5 h-5 text-white animate-spin-slow" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-extrabold tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-200 to-amber-400 leading-tight">
              BOWLING <span className="text-[10px] font-semibold px-1.5 py-0.5 bg-red-500/20 text-red-400 rounded-full border border-red-500/30 align-middle">COSMIQUE</span>
            </h1>
            <p className="text-[10px] text-slate-400 leading-tight">Créé par <span className="text-slate-400 font-semibold">Hylst - Geoffroy</span> avec l'aide d'une IA. <span className="block">Graphismes générés par IA.</span></p>
          </div>
        </div>

        {/* Sélecteur de mode de jeu */}
        <nav className="grid w-full grid-cols-4 gap-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700/50 sm:flex sm:w-auto sm:items-center sm:space-x-0.5">
          <ModeButton active={currentMode === 'classic'} onClick={() => onSelectMode('classic')} icon={<Trophy className="w-3.5 h-3.5" />} label="Classique" />
          <ModeButton active={currentMode === 'splits'} onClick={() => onSelectMode('splits')} icon={<Sparkles className="w-3.5 h-3.5" />} label="Splits" />
          <ModeButton active={currentMode === 'rush'} onClick={() => onSelectMode('rush')} icon={<Zap className="w-3.5 h-3.5" />} label="Rush" />
          <ModeButton active={currentMode === 'practice'} onClick={() => onSelectMode('practice')} icon={<Wrench className="w-3.5 h-3.5" />} label="Entraînement" />
        </nav>

        {/* Utilitaires */}
        <div className="flex w-full flex-wrap items-center justify-between gap-1 sm:w-auto sm:justify-end sm:gap-1.5">
          {/* Niveau de difficulté */}
          <div className="grid w-full grid-cols-4 gap-1 bg-slate-800/80 p-0.5 rounded-lg border border-slate-700/50 sm:flex sm:w-auto sm:items-center">
            {(['rookie', 'amateur', 'pro', 'legendaire'] as DifficultyLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => onSelectDifficulty(lvl)}
                aria-label={diffLabels[lvl]}
                aria-pressed={difficultyLevel === lvl}
                className={`min-h-11 min-w-11 flex items-center justify-center px-2 py-2 rounded-md text-[10px] font-extrabold uppercase tracking-wider transition-all ${
                  difficultyLevel === lvl
                    ? `${diffColors[lvl]} text-white shadow-md`
                    : 'text-slate-400 hover:text-white'
                }`}
                title={diffLabels[lvl]}
              >
                <Shield className="w-3 h-3 inline mr-0.5" />
                {lvl === 'rookie' ? 'Déb' : lvl === 'amateur' ? 'Ama' : lvl === 'pro' ? 'Pro' : 'Lég'}
              </button>
            ))}
          </div>

          <div className="flex w-full flex-wrap items-center justify-between gap-0.5 sm:w-auto sm:flex-none sm:justify-end sm:gap-1.5">
            {/* Pièces */}
            <div className="flex h-11 items-center gap-0.5 bg-amber-500/10 border border-amber-500/30 px-1 py-1.5 rounded-lg text-amber-400 font-bold text-[10px] shadow-sm">
              <span className="text-xs sm:text-sm">🪙</span>
              <span>{coins.toLocaleString()}</span>
            </div>

            {/* Boutique */}
            <button type="button" onClick={onOpenShop} aria-label="Boutique Pro" className="min-h-11 min-w-11 flex items-center justify-center space-x-1.5 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-bold px-3 py-2 rounded-lg shadow-lg shadow-yellow-500/20 text-xs transition-transform active:scale-95" title="Boutique Pro">
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Boutique</span>
            </button>

            {/* Stats */}
            <button type="button" onClick={onOpenStats} aria-label="Statistiques" className="min-h-11 min-w-11 flex items-center justify-center p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg border border-slate-700 transition-colors" title="Statistiques">
              <Trophy className="w-4 h-4" />
            </button>

            {/* Plein écran */}
            <button type="button" onClick={onToggleFullscreen} aria-label={isFullscreen ? 'Quitter plein écran' : 'Plein écran'} className="min-h-11 min-w-11 flex items-center justify-center p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg border border-slate-700 transition-colors" title={isFullscreen ? 'Quitter plein écran' : 'Plein écran'}>
              {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>

            {/* Paramètres */}
            <button type="button" onClick={onOpenSettings} aria-label="Paramètres du jeu" className="min-h-11 min-w-11 flex items-center justify-center p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg border border-slate-700 transition-colors" title="Paramètres du jeu">
              <Settings className="w-4 h-4" />
            </button>

            {/* Audio */}
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
              aria-pressed={isMuted}
              className={`min-h-11 min-w-11 flex items-center justify-center p-2 rounded-lg border transition-colors ${
                isMuted ? 'bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20' : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
              }`}
              title={isMuted ? 'Activer le son' : 'Couper le son'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

function ModeButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className={`min-h-11 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 px-1 sm:px-2 py-1 sm:py-2 rounded-lg text-[9px] sm:text-xs font-bold leading-none transition-all ${
        active
          ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-indigo-500/25'
          : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
