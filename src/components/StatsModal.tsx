import React from 'react';
import { GameStats } from '../types/bowling';
import { Trophy, Flame, Target, Sparkles, X, Award } from 'lucide-react';

interface StatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: GameStats;
}

export const StatsModal: React.FC<StatsModalProps> = ({ isOpen, onClose, stats }) => {
  if (!isOpen) return null;

  const strikeRate = stats.totalFrames > 0 ? Math.round((stats.totalStrikes / stats.totalFrames) * 100) : 0;
  const spareRate = stats.totalFrames > 0 ? Math.round((stats.totalSpares / stats.totalFrames) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl p-4 sm:p-8 max-h-[90vh] overflow-y-auto flex flex-col shadow-2xl relative">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 sm:pb-6 border-b border-slate-800">
          <div className="flex min-w-0 items-center space-x-3">
            <div className="shrink-0 p-2.5 sm:p-3 bg-blue-500/20 text-blue-400 rounded-2xl"><Trophy className="w-5 h-5 sm:w-6 sm:h-6" /></div>
            <div className="min-w-0">
              <h3 className="text-lg sm:text-2xl font-black text-white break-words">STATISTIQUES DE CARRIÈRE</h3>
              <p className="text-xs text-slate-400">Vos records en ligue professionnelle</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer les statistiques" className="min-h-11 min-w-11 flex items-center justify-center p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-2xl transition-colors"><X className="w-6 h-6" /></button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 my-6">
          <StatCard icon={<Award className="w-4 h-4 text-yellow-500" />} label="Record Absolu" value={stats.highestScore.toString()} color="text-amber-400" />
          <StatCard icon={<Trophy className="w-4 h-4 text-blue-400" />} label="Matchs Joués" value={stats.gamesPlayed.toString()} color="text-white" />
          <StatCard icon={<Flame className="w-4 h-4 text-rose-500" />} label="Parties Parfaites (300)" value={stats.perfectGames.toString()} color="text-rose-400" />
          <StatCard icon={<Target className="w-4 h-4 text-amber-500" />} label="Strikes Totaux" value={stats.totalStrikes.toString()} color="text-amber-400" subtitle={`${strikeRate}% de strikes`} />
          <StatCard icon={<Sparkles className="w-4 h-4 text-cyan-400" />} label="Spares Totaux" value={stats.totalSpares.toString()} color="text-cyan-400" subtitle={`${spareRate}% de spares`} />
          <StatCard icon={<span className="text-purple-400">🎳</span>} label="Splits Convertis" value={stats.splitConversions.toString()} color="text-purple-400" />
        </div>

        <div className="bg-slate-850 border border-slate-800 p-4 rounded-2xl text-center text-xs text-slate-400">
          Total de manches jouées en carrière : <span className="font-bold font-mono text-white">{stats.totalFrames}</span> manches. Continuez à vous entraîner pour améliorer votre efficacité Strike et Spare !
        </div>
      </div>
    </div>
  );
};

function StatCard({ icon, label, value, color, subtitle }: { icon: React.ReactNode; label: string; value: string; color: string; subtitle?: string }) {
  return (
    <div className="bg-slate-850 p-4 rounded-2xl border border-slate-800 flex flex-col justify-between">
      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">{icon}<span>{label}</span></span>
      <span className={`text-3xl font-black font-mono mt-2 ${color}`}>{value}</span>
      {subtitle && <span className="text-xs text-slate-400 font-mono">{subtitle}</span>}
    </div>
  );
}
