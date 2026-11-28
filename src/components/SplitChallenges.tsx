import React from 'react';
import { SplitChallenge } from '../types/bowling';
import { SPLIT_CHALLENGES } from '../utils/constants';
import { Sparkles, Trophy, CheckCircle2, Play, AlertCircle } from 'lucide-react';

interface SplitChallengesProps {
  onSelectSplit: (split: SplitChallenge) => void;
  completedSplitIds: string[];
}

export const SplitChallenges: React.FC<SplitChallengesProps> = ({
  onSelectSplit,
  completedSplitIds
}) => {
  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 bg-slate-900 border border-slate-800 rounded-3xl text-white shadow-2xl animate-fade-in mb-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-800 mb-6">
        <div className="flex items-center space-x-4">
          <div className="p-3.5 bg-gradient-to-tr from-purple-600 to-pink-600 rounded-2xl shadow-lg shadow-purple-500/20">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-wide">DÉFIS DE SPLITS LÉGENDAIRES</h2>
            <p className="text-slate-400 text-sm mt-1">
              Testez votre précision et maîtrisez l'art des conversions en hook ! Renversez toutes les quilles restantes pour gagner.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3 bg-slate-850 px-4 py-2.5 rounded-2xl border border-slate-800">
          <Trophy className="w-5 h-5 text-amber-400" />
          <span className="font-bold text-sm">
            Réussis : <span className="text-amber-400">{completedSplitIds.length}</span> / {SPLIT_CHALLENGES.length}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {SPLIT_CHALLENGES.map((split) => {
          const isCompleted = completedSplitIds.includes(split.id);

          return (
            <div
              key={split.id}
              className={`bg-slate-850 border rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                isCompleted ? 'border-emerald-500/60 bg-slate-850/90' : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span
                    className={`px-3 py-1 rounded-full font-extrabold text-[10px] tracking-wider uppercase ${
                      split.difficulty === 'Facile'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        : split.difficulty === 'Moyen'
                        ? 'bg-blue-500/10 text-blue-400 border border-blue-500/30'
                        : split.difficulty === 'Difficile'
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/30 animate-pulse'
                    }`}
                  >
                    {split.difficulty}
                  </span>
                  {isCompleted && (
                    <span className="flex items-center space-x-1 text-emerald-400 font-bold text-xs">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Réussi !</span>
                    </span>
                  )}
                </div>

                <h3 className="text-xl font-black text-white mb-2">{split.name}</h3>
                <p className="text-xs text-slate-400 line-clamp-3 mb-4">{split.description}</p>
              </div>

              <div className="my-4 bg-slate-900 py-4 px-2 rounded-2xl border border-slate-800 flex flex-col items-center shadow-inner">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-2">Disposition</span>
                <div className="space-y-1 w-full max-w-[140px]">
                  <div className="flex justify-around">
                    {[7, 8, 9, 10].map((pid) => renderMiniPin(pid, split.activePins.includes(pid)))}
                  </div>
                  <div className="flex justify-around px-3">
                    {[4, 5, 6].map((pid) => renderMiniPin(pid, split.activePins.includes(pid)))}
                  </div>
                  <div className="flex justify-around px-6">
                    {[2, 3].map((pid) => renderMiniPin(pid, split.activePins.includes(pid)))}
                  </div>
                  <div className="flex justify-around px-12">
                    {renderMiniPin(1, split.activePins.includes(1))}
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => onSelectSplit(split)}
                  className={`w-full py-3 rounded-2xl font-black text-sm uppercase tracking-wider transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-lg ${
                    isCompleted
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                      : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white shadow-purple-500/25'
                  }`}
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{isCompleted ? 'Rejouer le Split' : `Tenter le Split (+🪙 ${split.pointsEarned})`}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 bg-purple-500/10 border border-purple-500/30 rounded-2xl p-4 flex items-center space-x-3 text-purple-300 text-xs sm:text-sm">
        <AlertCircle className="w-5 h-5 flex-shrink-0 text-purple-400" />
        <div>
          <span className="font-bold text-white">Conseil Pro : </span>
          En mode Split Challenge, utilisez votre contrôle de hook proactif et expérimentez avec le positionnement sur la piste pour faire glisser les quilles ou les faire rebondir contre les murs !
        </div>
      </div>
    </div>
  );
};

function renderMiniPin(id: number, isActive: boolean) {
  return (
    <div
      key={id}
      className={`w-3.5 h-3.5 rounded-full flex items-center justify-center font-mono font-black text-[8px] transition-all ${
        isActive
          ? 'bg-white text-slate-950 ring-2 ring-purple-400 scale-110 shadow-md'
          : 'bg-slate-800 text-slate-600 opacity-40'
      }`}
      title={`Quille ${id}`}
    >
      {id}
    </div>
  );
}
