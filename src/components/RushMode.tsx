import React, { useEffect } from 'react';
import { Zap, Trophy, Timer, Flame, RotateCcw } from 'lucide-react';

interface RushModeProps {
  timeLeft: number;
  totalPinsKnocked: number;
  strikesLanded: number;
  onStartRush: () => void;
  onEndRush: () => void;
  isRushActive: boolean;
  highScore: number;
}

export const RushMode: React.FC<RushModeProps> = ({
  timeLeft,
  totalPinsKnocked,
  strikesLanded,
  onStartRush,
  onEndRush,
  isRushActive,
  highScore
}) => {
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isRushActive && timeLeft > 0) {
      timer = setTimeout(() => {
        if (timeLeft <= 1) onEndRush();
      }, 1000);
    }
    return () => clearTimeout(timer);
  }, [isRushActive, timeLeft, onEndRush]);

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 bg-slate-900 border border-slate-800 rounded-3xl text-white shadow-2xl mb-8 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-6 pb-6 border-b border-slate-800">
        <div className="flex items-center space-x-4">
          <div className="p-3.5 bg-gradient-to-tr from-amber-500 to-orange-600 rounded-2xl shadow-lg shadow-amber-500/20">
            <Zap className="w-8 h-8 text-white" />
          </div>
          <div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-wide uppercase">Rush Bowling - 2 Minutes</h2>
            <p className="text-slate-400 text-sm mt-1">
              Blitz Arcade ! Les quilles se réinitialisent après chaque lancer. Un Strike donne +3 secondes !
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-3 bg-slate-850 px-5 py-3 rounded-2xl border border-slate-800">
          <Trophy className="w-6 h-6 text-yellow-500" />
          <div>
            <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Record Rush</div>
            <div className="text-xl font-black text-amber-400 font-mono">{highScore} QUILLES</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 my-6">
        <div className={`p-6 rounded-3xl border flex items-center justify-between transition-colors ${
          timeLeft < 15 && isRushActive ? 'bg-red-500/10 border-red-500 animate-pulse text-red-400' : isRushActive ? 'bg-slate-850 border-amber-500/50 text-white' : 'bg-slate-850 border-slate-800 text-slate-400'
        }`}>
          <div>
            <span className="text-xs font-black uppercase tracking-widest text-slate-400 block mb-1">Temps Restant</span>
            <span className="text-4xl sm:text-5xl font-black font-mono">{Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}</span>
          </div>
          <Timer className={`w-12 h-12 ${timeLeft < 15 && isRushActive ? 'text-red-400 animate-spin-slow' : 'text-amber-500'}`} />
        </div>
        <div className="bg-slate-850 p-6 rounded-3xl border border-slate-800 flex items-center justify-between text-white">
          <div>
            <span className="text-xs font-black uppercase tracking-widest text-slate-400 block mb-1">Quilles Renversées</span>
            <span className="text-4xl sm:text-5xl font-black font-mono text-cyan-400">{totalPinsKnocked}</span>
          </div>
          <Flame className="w-12 h-12 text-cyan-400" />
        </div>
        <div className="bg-slate-850 p-6 rounded-3xl border border-slate-800 flex items-center justify-between text-white">
          <div>
            <span className="text-xs font-black uppercase tracking-widest text-slate-400 block mb-1">Strikes (+3s)</span>
            <span className="text-4xl sm:text-5xl font-black font-mono text-rose-500">{strikesLanded}</span>
          </div>
          <span className="text-4xl">💥</span>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        {!isRushActive ? (
          <button onClick={onStartRush} className="px-8 py-4 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-black text-lg rounded-2xl shadow-xl shadow-orange-500/25 uppercase tracking-widest transition-transform active:scale-95 flex items-center space-x-3 cursor-pointer">
            <Zap className="w-6 h-6" />
            <span>{timeLeft === 0 ? 'Rejouer le Rush' : 'Lancer le Rush !'}</span>
          </button>
        ) : (
          <button onClick={onEndRush} className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-rose-400 rounded-xl font-bold text-sm border border-slate-700 transition-colors flex items-center space-x-2">
            <RotateCcw className="w-4 h-4" />
            <span>Abandonner le Rush</span>
          </button>
        )}
      </div>
    </div>
  );
};
