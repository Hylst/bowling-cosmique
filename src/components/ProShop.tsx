import React, { useState } from 'react';
import { BallSpec, AlleyTheme } from '../types/bowling';
import { BOWLING_BALLS, ALLEY_THEMES } from '../utils/constants';
import { getUnlockedBalls, getUnlockedThemes, getSelectedBall, getSelectedTheme, setSelectedBall, setSelectedTheme, addCoins } from '../utils/storage';
import { soundEngine } from '../utils/audio';
import { ShoppingBag, Lock, Check, Zap, RotateCcw, X } from 'lucide-react';

interface ProShopProps {
  isOpen: boolean;
  onClose: () => void;
  coins: number;
  onUpdateCoins: (newCoins: number) => void;
  onEquipBall: (ball: BallSpec) => void;
  onEquipTheme: (theme: AlleyTheme) => void;
}

export const ProShop: React.FC<ProShopProps> = ({ isOpen, onClose, coins, onUpdateCoins, onEquipBall, onEquipTheme }) => {
  const [activeTab, setActiveTab] = useState<'balls' | 'themes'>('balls');
  const [unlockedBalls, setUnlockedBalls] = useState<string[]>(getUnlockedBalls());
  const [unlockedThemes, setUnlockedThemes] = useState<string[]>(getUnlockedThemes());
  const [currentBall, setCurrentBall] = useState<BallSpec>(getSelectedBall());
  const [currentTheme, setCurrentTheme] = useState<AlleyTheme>(getSelectedTheme());

  if (!isOpen) return null;

  const handleBuyBall = (ball: BallSpec) => {
    if (coins >= ball.price) {
      soundEngine.playCheer();
      const newStats = addCoins(-ball.price);
      onUpdateCoins(newStats.coins);
      const newUnlocked = [...unlockedBalls, ball.id];
      setUnlockedBalls(newUnlocked);
      localStorage.setItem('bowling_unlocked_balls_v1', JSON.stringify(newUnlocked));
      setSelectedBall(ball.id); setCurrentBall(ball); onEquipBall(ball);
    } else {
      soundEngine.playGroan();
      alert("Pas assez de pièces ! Jouez des matchs ou réussissez des défis de split pour en gagner plus 🪙.");
    }
  };

  const handleEquipBall = (ball: BallSpec) => {
    soundEngine.playClick(); setSelectedBall(ball.id); setCurrentBall(ball); onEquipBall(ball);
  };

  const handleBuyTheme = (theme: AlleyTheme) => {
    if (coins >= theme.price) {
      soundEngine.playCheer();
      const newStats = addCoins(-theme.price);
      onUpdateCoins(newStats.coins);
      const newUnlocked = [...unlockedThemes, theme.id];
      setUnlockedThemes(newUnlocked);
      localStorage.setItem('bowling_unlocked_themes_v1', JSON.stringify(newUnlocked));
      setSelectedTheme(theme.id); setCurrentTheme(theme); onEquipTheme(theme);
    } else {
      soundEngine.playGroan();
      alert("Pas assez de pièces ! Jouez des matchs ou réussissez des défis de split pour en gagner plus 🪙.");
    }
  };

  const handleEquipTheme = (theme: AlleyTheme) => {
    soundEngine.playClick(); setSelectedTheme(theme.id); setCurrentTheme(theme); onEquipTheme(theme);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6 border-b border-slate-800 bg-slate-850">
          <div className="flex min-w-0 items-center space-x-3">
            <div className="shrink-0 p-2.5 sm:p-3 bg-gradient-to-tr from-amber-500 to-yellow-500 rounded-2xl text-slate-950 shadow-lg shadow-amber-500/20"><ShoppingBag className="w-5 h-5 sm:w-6 sm:h-6" /></div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-2xl font-black text-white tracking-wide break-words">BOUTIQUE PRO BOWLING</h2>
              <p className="text-xs sm:text-sm text-slate-400">Débloquez des boules premium et des pistes d'élite !</p>
            </div>
          </div>
          <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end sm:gap-4">
            <div className="min-h-11 bg-amber-500/10 border border-amber-500/30 px-3 sm:px-4 py-2 rounded-2xl flex items-center space-x-2 text-amber-400 font-bold"><span>🪙</span><span>{coins.toLocaleString()}</span></div>
            <button type="button" onClick={onClose} aria-label="Fermer la boutique" className="min-h-11 min-w-11 flex items-center justify-center p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-2xl transition-colors"><X className="w-6 h-6" /></button>
          </div>
        </div>

        <div className="flex border-b border-slate-800 bg-slate-900 px-4 sm:px-6 pt-2 sm:pt-4 space-x-3 sm:space-x-4 overflow-x-auto">
          <button type="button" onClick={() => setActiveTab('balls')} aria-pressed={activeTab === 'balls'} className={`min-h-11 flex shrink-0 items-center space-x-1.5 sm:space-x-2 pb-3 sm:pb-4 font-bold text-sm sm:text-base border-b-2 transition-all ${activeTab === 'balls' ? 'border-amber-500 text-amber-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}><span>🎳</span><span>Boules Premium</span></button>
          <button type="button" onClick={() => setActiveTab('themes')} aria-pressed={activeTab === 'themes'} className={`min-h-11 flex shrink-0 items-center space-x-1.5 sm:space-x-2 pb-3 sm:pb-4 font-bold text-sm sm:text-base border-b-2 transition-all ${activeTab === 'themes' ? 'border-amber-500 text-amber-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}><span>✨</span><span>Thèmes & Éclairages</span></button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-950/50">
          {activeTab === 'balls' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {BOWLING_BALLS.map((ball) => {
                const isUnlocked = unlockedBalls.includes(ball.id);
                const isEquipped = currentBall.id === ball.id;
                return (
                  <div key={ball.id} className={`bg-slate-850 border rounded-3xl p-5 flex flex-col justify-between relative overflow-hidden transition-all ${isEquipped ? 'border-amber-500 shadow-xl shadow-amber-500/10 scale-[1.02]' : isUnlocked ? 'border-slate-800 hover:border-slate-700' : 'border-slate-850 opacity-80'}`}>
                    <div className="flex justify-center my-4">
                      <div className="w-24 h-24 rounded-full shadow-2xl relative flex items-center justify-center border border-white/20"
                        style={{ background: ball.color2 ? `radial-gradient(circle at 35% 35%, ${ball.color}, ${ball.color2})` : `radial-gradient(circle at 35% 35%, ${ball.color}, #09090b)`, boxShadow: isEquipped ? '0 10px 25px -5px rgba(245,158,11,0.4)' : '0 10px 15px -3px rgba(0,0,0,0.6)' }}>
                        <div className="absolute top-2 left-3 w-6 h-4 bg-white/40 rounded-full blur-[2px] transform -rotate-45" />
                        <div className="absolute top-8 left-8 w-3 h-3 bg-black/60 rounded-full" />
                        <div className="absolute top-8 right-8 w-3 h-3 bg-black/60 rounded-full" />
                        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-3.5 h-3.5 bg-black/60 rounded-full" />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-2"><h3 className="font-extrabold text-lg text-white">{ball.name}</h3><span className="text-xs bg-slate-800 text-slate-300 px-2 py-1 rounded-lg font-mono">{ball.weight} lbs</span></div>
                      <div className="space-y-2 my-4 text-xs">
                        <div>
                          <div className="flex justify-between text-slate-400 mb-1"><span className="flex items-center space-x-1"><Zap className="w-3 h-3 text-amber-400" /><span>Bonus Vitesse</span></span><span className="font-mono font-bold text-slate-200">+{ball.speedBonus} m/s</span></div>
                          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden"><div className="bg-gradient-to-r from-amber-500 to-yellow-400 h-full rounded-full" style={{ width: `${(ball.speedBonus/0.8)*100}%` }} /></div>
                        </div>
                        <div>
                          <div className="flex justify-between text-slate-400 mb-1"><span className="flex items-center space-x-1"><RotateCcw className="w-3 h-3 text-purple-400" /><span>Potentiel Effet/Hook</span></span><span className="font-mono font-bold text-slate-200">{Math.round(ball.hookPotential*100)}%</span></div>
                          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden"><div className="bg-gradient-to-r from-purple-500 to-pink-500 h-full rounded-full" style={{ width: `${ball.hookPotential*100}%` }} /></div>
                        </div>
                      </div>
                    </div>
                    <div className="pt-2">
                      {isEquipped ? (
                        <button type="button" disabled className="min-h-11 w-full bg-amber-500/20 text-amber-400 border border-amber-500/40 py-2.5 rounded-2xl font-bold flex items-center justify-center space-x-2 text-sm"><Check className="w-4 h-4" /><span>Équipée</span></button>
                      ) : isUnlocked ? (
                        <button type="button" onClick={() => handleEquipBall(ball)} className="min-h-11 w-full bg-slate-800 hover:bg-slate-700 text-white py-2.5 rounded-2xl font-bold transition-colors text-sm shadow">Équiper</button>
                      ) : (
                        <button type="button" onClick={() => handleBuyBall(ball)} className="min-h-11 w-full bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-extrabold py-2.5 rounded-2xl transition-all shadow-lg shadow-yellow-500/20 flex items-center justify-center space-x-2 text-sm"><Lock className="w-4 h-4" /><span>Débloquer - 🪙 {ball.price}</span></button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              {ALLEY_THEMES.map((theme) => {
                const isUnlocked = unlockedThemes.includes(theme.id);
                const isEquipped = currentTheme.id === theme.id;
                return (
                  <div key={theme.id} className={`bg-slate-850 border rounded-3xl p-4 sm:p-6 flex flex-col justify-between transition-all ${isEquipped ? 'border-amber-500 shadow-xl shadow-amber-500/10 scale-[1.02]' : isUnlocked ? 'border-slate-800 hover:border-slate-700' : 'border-slate-850 opacity-80'}`}>
                    <div>
                      <div className="flex items-center justify-between mb-4"><div><h3 className="font-black text-xl text-white">{theme.name}</h3><span className="text-xs uppercase font-bold tracking-wider text-amber-400">{theme.lighting === 'classic' ? 'Classique' : theme.lighting === 'cosmic' ? 'Cosmic' : theme.lighting === 'neon' ? 'Crépuscule' : 'Luxury'} Edition</span></div>{isEquipped && <div className="p-2 bg-amber-500 text-slate-950 rounded-xl shadow"><Check className="w-5 h-5" /></div>}</div>
                      <div className="w-full h-32 rounded-2xl border border-white/10 my-4 relative overflow-hidden flex flex-col justify-end shadow-inner" style={{ backgroundColor: theme.wallColor }}>
                        <div className="absolute inset-0 opacity-40" style={{ background: `radial-gradient(circle at top, ${theme.pinDeckColor}, transparent 70%)` }} />
                        <div className="absolute top-4 left-1/2 -translate-x-1/2 flex space-x-2">
                          <div className="w-2 h-5 bg-white rounded-t-full shadow" /><div className="w-2 h-5 bg-white rounded-t-full shadow" /><div className="w-2 h-5 bg-white rounded-t-full shadow" />
                        </div>
                        <div className="h-20 w-full relative flex justify-between" style={{ backgroundColor: theme.laneColor, borderTop: `2px solid ${theme.pinDeckColor}` }}>
                          <div className="w-12 h-full shadow-inner" style={{ backgroundColor: theme.gutterColor }} />
                          <div className="flex-1 flex justify-center items-center space-x-3 text-white/30 text-xs">▲ ▲ ▲</div>
                          <div className="w-12 h-full shadow-inner" style={{ backgroundColor: theme.gutterColor }} />
                        </div>
                      </div>
                    </div>
                    <div className="pt-4">
                      {isEquipped ? (
                        <button type="button" disabled className="min-h-11 w-full bg-amber-500/20 text-amber-400 border border-amber-500/40 py-3 rounded-2xl font-bold flex items-center justify-center space-x-2 text-sm"><Check className="w-4 h-4" /><span>Thème Équipé</span></button>
                      ) : isUnlocked ? (
                        <button type="button" onClick={() => handleEquipTheme(theme)} className="min-h-11 w-full bg-slate-800 hover:bg-slate-700 text-white py-3 rounded-2xl font-bold transition-colors text-sm shadow">Équiper le Thème</button>
                      ) : (
                        <button type="button" onClick={() => handleBuyTheme(theme)} className="min-h-11 w-full bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-extrabold py-3 rounded-2xl transition-all shadow-lg shadow-yellow-500/20 flex items-center justify-center space-x-2 text-sm"><Lock className="w-4 h-4" /><span>Débloquer - 🪙 {theme.price}</span></button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
