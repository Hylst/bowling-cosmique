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
    <header className="bg-slate-900/95 backdrop-blur-md border-b border-slate-800 text-white sticky top-0 z-40 px-3 py-2.5 shadow-xl">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Marque + Crédits */}
        <div className="flex items-center space-x-3">
          <div className="bg-gradient-to-tr from-amber-500 to-red-600 p-2 rounded-xl shadow-lg shadow-red-500/20">
            <Target className="w-5 h-5 text-white animate-spin-slow" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-200 to-amber-400 leading-tight">
              BOWLING <span className="text-[10px] font-semibold px-1.5 py-0.5 bg-red-500/20 text-red-400 rounded-full border border-red-500/30 align-middle">COSMIQUE</span>
            </h1>
            <p className="text-[10px] text-slate-400 leading-tight">Créé par <span className="text-slate-400 font-semibold">Hylst - Geoffroy</span> avec l'aide d'une IA. <span className="block">Graphismes générés par IA.</span></p>
          </div>
        </div>

        {/* Sélecteur de mode de jeu */}
        <nav className="flex items-center bg-slate-800/80 p-1 rounded-xl border border-slate-700/50 space-x-0.5 overflow-x-auto">
          <ModeButton active={currentMode === 'classic'} onClick={() => onSelectMode('classic')} icon={<Trophy className="w-3.5 h-3.5" />} label="Classique" />
          <ModeButton active={currentMode === 'splits'} onClick={() => onSelectMode('splits')} icon={<Sparkles className="w-3.5 h-3.5" />} label="Splits" />
          <ModeButton active={currentMode === 'rush'} onClick={() => onSelectMode('rush')} icon={<Zap className="w-3.5 h-3.5" />} label="Rush" />
          <ModeButton active={currentMode === 'practice'} onClick={() => onSelectMode('practice')} icon={<Wrench className="w-3.5 h-3.5" />} label="Entraînement" />
        </nav>

        {/* Utilitaires */}
        <div className="flex flex-wrap items-center justify-end gap-1.5 max-w-full">
          {/* Niveau de difficulté */}
          <div className="flex items-center bg-slate-800/80 p-0.5 rounded-lg border border-slate-700/50">
            {(['rookie', 'amateur', 'pro', 'legendaire'] as DifficultyLevel[]).map((lvl) => (
              <button
                key={lvl}
                onClick={() => onSelectDifficulty(lvl)}
                className={`px-2 py-1 rounded-md text-[10px] font-extrabold uppercase tracking-wider transition-all ${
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

          {/* Pièces */}
          <div className="flex items-center space-x-1 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1.5 rounded-lg text-amber-400 font-bold text-xs shadow-sm">
            <span className="text-sm">🪙</span>
            <span>{coins.toLocaleString()}</span>
          </div>

          {/* Boutique */}
          <button onClick={onOpenShop} className="flex items-center space-x-1.5 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-bold px-3 py-1.5 rounded-lg shadow-lg shadow-yellow-500/20 text-xs transition-transform active:scale-95" title="Boutique Pro">
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Boutique</span>
          </button>

          {/* Stats */}
          <button onClick={onOpenStats} className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg border border-slate-700 transition-colors" title="Statistiques">
            <Trophy className="w-4 h-4" />
          </button>

          {/* Plein écran */}
          <button onClick={onToggleFullscreen} className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg border border-slate-700 transition-colors" title={isFullscreen ? 'Quitter plein écran' : 'Plein écran'}>
            {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
          </button>

          {/* Paramètres */}
          <button onClick={onOpenSettings} className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg border border-slate-700 transition-colors" title="Paramètres du jeu">
            <Settings className="w-4 h-4" />
          </button>

          {/* Audio */}
          <button
            onClick={onToggleMute}
            className={`p-1.5 rounded-lg border transition-colors ${
              isMuted ? 'bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20' : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
            title={isMuted ? 'Activer le son' : 'Couper le son'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
};

function ModeButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
        active
          ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-indigo-500/25'
          : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
      }`}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
