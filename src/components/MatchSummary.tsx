import React, { useEffect } from 'react';
import { Player } from '../types/bowling';
import confetti from 'canvas-confetti';
import { Trophy, Sparkles, Coins, RotateCcw, Home } from 'lucide-react';
import { soundEngine } from '../utils/audio';

interface MatchSummaryProps {
  players: Player[];
  onPlayAgain: () => void;
  onGoHome: () => void;
  gameMode: string;
  coinsEarned: number;
}

export const MatchSummary: React.FC<MatchSummaryProps> = ({
  players,
  onPlayAgain,
  onGoHome,
  gameMode,
  coinsEarned
}) => {
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
  const winner = sortedPlayers[0] || players[0];

  useEffect(() => {
    soundEngine.playCheer();
    soundEngine.playVictoryFanfare();

    const end = Date.now() + 3 * 1000;
    const colors = ['#f59e0b', '#ec4899', '#3b82f6', '#10b981', '#a855f7', '#f97316'];
    (function frame() {
      confetti({ particleCount: 6, angle: 60, spread: 55, origin: { x: 0 }, colors });
      confetti({ particleCount: 6, angle: 120, spread: 55, origin: { x: 1 }, colors });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 animate-scale-up">
      <div className="bg-slate-900 border-2 border-amber-500/60 rounded-3xl w-full max-w-2xl p-6 sm:p-10 flex flex-col items-center shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-48 bg-gradient-to-b from-amber-500/20 via-red-500/10 to-transparent pointer-events-none" />

        <div className="relative mb-6">
          <div className="absolute -inset-4 bg-amber-500/20 rounded-full blur-xl animate-pulse" />
          <div className="p-6 bg-gradient-to-tr from-amber-500 via-yellow-400 to-amber-600 rounded-3xl text-slate-950 shadow-2xl shadow-amber-500/40 relative transform rotate-3">
            <Trophy className="w-16 h-16" />
          </div>
        </div>

        <h2 className="text-3xl sm:text-4xl font-black text-white tracking-wider uppercase text-center">
          Partie Terminée !
        </h2>
        <p className="text-sm sm:text-base font-bold text-amber-400 mt-1 uppercase tracking-widest flex items-center space-x-1.5">
          <Sparkles className="w-4 h-4" />
          <span>Champion du Tournoi {gameMode}</span>
        </p>

        <div className="my-8 bg-slate-850 border border-slate-800 p-6 rounded-3xl w-full flex items-center justify-between shadow-inner">
          <div className="flex items-center space-x-4">
            <span className="text-4xl sm:text-5xl">{winner?.avatar}</span>
            <div>
              <span className="text-xs uppercase font-extrabold tracking-wider text-slate-400 block">1ère Place - Vainqueur</span>
              <h3 className="text-2xl sm:text-3xl font-black text-white">{winner?.name}</h3>
            </div>
          </div>
          <div className="text-right">
            <span className="text-xs uppercase font-extrabold tracking-wider text-slate-400 block">Score Final</span>
            <span className="text-3xl sm:text-4xl font-black font-mono text-amber-400">{winner?.score}</span>
          </div>
        </div>

        {sortedPlayers.length > 1 && (
          <div className="w-full mb-8 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400 font-mono mb-2">Classement Final</h4>
            {sortedPlayers.slice(1).map((p, idx) => (
              <div key={p.id} className="flex items-center justify-between p-3 bg-slate-950/50 rounded-2xl border border-slate-800/80 text-sm">
                <div className="flex items-center space-x-3 text-slate-300 font-bold">
                  <span className="text-slate-400 font-mono w-4">{idx + 2}.</span>
                  <span className="text-lg">{p.avatar}</span>
                  <span>{p.name}</span>
                </div>
                <span className="font-mono font-bold text-slate-400">{p.score} pts</span>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center space-x-3 bg-gradient-to-r from-amber-500/10 via-yellow-500/10 to-amber-500/10 border border-amber-500/40 px-6 py-3 rounded-2xl mb-8 shadow-md">
          <Coins className="w-6 h-6 text-amber-400" />
          <div>
            <span className="text-xs font-bold text-amber-200 block">Récompense du Tournoi</span>
            <span className="text-xl font-black text-amber-400 font-mono">+🪙 {coinsEarned.toLocaleString()} PIÈCES</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 w-full justify-center">
          <button onClick={onPlayAgain} className="flex-1 min-w-[180px] py-4 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-black text-base rounded-2xl shadow-xl shadow-amber-500/20 flex items-center justify-center space-x-2 transition-transform active:scale-95 cursor-pointer">
            <RotateCcw className="w-5 h-5" />
            <span>Revanche</span>
          </button>
          <button onClick={onGoHome} className="px-6 py-4 bg-slate-800 hover:bg-slate-700 text-white font-bold text-base rounded-2xl border border-slate-700 flex items-center justify-center space-x-2 transition-colors cursor-pointer">
            <Home className="w-5 h-5" />
            <span>Menu Principal</span>
          </button>
        </div>
      </div>
    </div>
  );
};
