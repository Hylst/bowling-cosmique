import React from 'react';
import { Player } from '../types/bowling';
import { Trophy } from 'lucide-react';

interface ScoreboardProps {
  players: Player[];
  activePlayerId: string;
  currentFrameIndex: number;
}

export const Scoreboard: React.FC<ScoreboardProps> = ({
  players,
  activePlayerId,
  currentFrameIndex
}) => {
  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-6 shadow-2xl text-white overflow-hidden backdrop-blur-md mx-auto w-full max-w-7xl mb-4">
      <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-800">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-blue-500/20 text-blue-400 rounded-xl">
            <Trophy className="w-5 h-5" />
          </div>
          <h3 className="text-base sm:text-lg font-black uppercase tracking-wider text-slate-100">
            Tableau Officiel du Tournoi
          </h3>
        </div>
        <div className="flex items-center space-x-2 text-xs font-semibold text-slate-400">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>FRAME {currentFrameIndex} SUR 10</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="min-w-[760px] space-y-3">
          {players.map((player) => {
            const isActive = player.id === activePlayerId;
            return (
              <div key={player.id} className={`flex rounded-2xl border transition-all duration-300 overflow-hidden ${
                isActive ? 'border-blue-500 bg-gradient-to-r from-blue-950/40 via-slate-900 to-slate-900 shadow-lg shadow-blue-500/10' : 'border-slate-800/80 bg-slate-950/40 opacity-85'
              }`}>
                <div className="w-44 p-3 flex items-center justify-between bg-slate-850/60 border-r border-slate-800">
                  <div className="flex items-center space-x-2">
                    <span className="text-xl">{player.avatar}</span>
                    <span className="font-extrabold text-sm sm:text-base text-white truncate max-w-[100px]">{player.name}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-400 block font-mono">Total</span>
                    <span className="font-black text-lg text-amber-400 font-mono">{player.score}</span>
                  </div>
                </div>

                <div className="flex-1 flex">
                  {Array.from({ length: 10 }).map((_, idx) => {
                    const frameNum = idx + 1;
                    const frame = player.frames.find((f) => f.frameIndex === frameNum);
                    const isCurrentFrame = isActive && frameNum === currentFrameIndex;
                    return (
                      <div key={frameNum} className={`flex-1 flex flex-col border-r border-slate-800/80 relative transition-colors ${isCurrentFrame ? 'bg-blue-500/10' : ''}`}>
                        <div className="text-[10px] font-bold text-center py-1 bg-slate-800/40 border-b border-slate-800/80 text-slate-400 font-mono">{frameNum}</div>
                        <div className="flex justify-end border-b border-slate-800/80 h-7 text-xs font-mono font-bold">
                          {frameNum < 10 ? (
                            <>
                              <div className="flex-1 flex items-center justify-center border-r border-slate-800/80">{formatRoll(frame?.rolls?.[0], frame?.isSplit)}</div>
                              <div className="flex-1 flex items-center justify-center bg-slate-800/30">{formatRoll(frame?.rolls?.[1])}</div>
                            </>
                          ) : (
                            <>
                              <div className="flex-1 flex items-center justify-center border-r border-slate-800/80">{formatRoll(frame?.rolls?.[0], frame?.isSplit)}</div>
                              <div className="flex-1 flex items-center justify-center border-r border-slate-800/80 bg-slate-800/20">{formatRoll(frame?.rolls?.[1])}</div>
                              <div className="flex-1 flex items-center justify-center bg-slate-800/40">{formatRoll(frame?.rolls?.[2])}</div>
                            </>
                          )}
                        </div>
                        <div className="flex-1 flex items-center justify-center text-sm font-black font-mono py-1.5 text-slate-200">
                          {frame ? frame.runningTotal : '-'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

function formatRoll(roll?: number | 'X' | '/', isSplit?: boolean) {
  if (roll === undefined || roll === null) return '';
  if (roll === 'X') return <span className="text-amber-400 font-black text-sm drop-shadow">X</span>;
  if (roll === '/') return <span className="text-blue-400 font-black text-sm drop-shadow">/</span>;
  if (roll === 0) return <span className="text-slate-400">-</span>;
  if (isSplit && typeof roll === 'number') {
    return <span className="inline-flex items-center justify-center w-5 h-5 rounded-full border border-purple-500/80 bg-purple-500/10 text-purple-300 font-bold text-[10px]">{roll}</span>;
  }
  return <span>{roll}</span>;
}
