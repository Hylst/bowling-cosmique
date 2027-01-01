import React, { useState, useEffect } from 'react';
import { BallSpec, ShotParameters, DifficultyLevel } from '../types/bowling';
import { soundEngine } from '../utils/audio';
import { Target, Zap, RotateCcw, MoveHorizontal, Play, Check, Eye } from 'lucide-react';

interface ControlsHUDProps {
  shot: ShotParameters;
  onUpdateShot: (newShot: ShotParameters) => void;
  onThrowBall: () => void;
  isRolling: boolean;
  ballSpec: BallSpec;
  cameraView: string;
  onChangeCamera: () => void;
  onResetPins?: () => void;
  canReset?: boolean;
  difficultyLevel: DifficultyLevel;
}

export const ControlsHUD: React.FC<ControlsHUDProps> = ({
  shot,
  onUpdateShot,
  onThrowBall,
  isRolling,
  ballSpec,
  cameraView,
  onChangeCamera,
  onResetPins,
  canReset,
  difficultyLevel
}) => {
  const [controlMode, setControlMode] = useState<'manual' | 'timed'>('manual');
  const [timedState, setTimedState] = useState<'idle' | 'power' | 'spin' | 'ready'>('idle');
  const [powerDir, setPowerDir] = useState<number>(1);
  const [spinDir, setSpinDir] = useState<number>(1);

  const maxPower = difficultyLevel === 'legendaire' ? 85 : difficultyLevel === 'pro' ? 92 : 100;

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (timedState === 'power' && !isRolling) {
      timer = setInterval(() => {
        onUpdateShot({
          ...shot,
          power: (() => {
            let n = shot.power + powerDir * 3.5;
            if (n >= maxPower) { setPowerDir(-1); soundEngine.playClick(800, 0.02); return maxPower; }
            if (n <= 10) { setPowerDir(1); soundEngine.playClick(400, 0.02); return 10; }
            return n;
          })()
        });
      }, 16);
    } else if (timedState === 'spin' && !isRolling) {
      timer = setInterval(() => {
        onUpdateShot({
          ...shot,
          spin: (() => {
            let n = shot.spin + spinDir * 5.0;
            if (n >= 100) { setSpinDir(-1); soundEngine.playClick(900, 0.02); return 100; }
            if (n <= -100) { setSpinDir(1); soundEngine.playClick(300, 0.02); return -100; }
            return n;
          })()
        });
      }, 16);
    }
    return () => clearInterval(timer);
  }, [timedState, shot, powerDir, spinDir, isRolling, onUpdateShot, maxPower]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isRolling) {
        e.preventDefault();
        handleTimedStep();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [timedState, isRolling]);

  const handleTimedStep = () => {
    if (isRolling) return;
    if (timedState === 'idle') { soundEngine.playClick(600); setTimedState('power'); }
    else if (timedState === 'power') { soundEngine.playClick(750); setTimedState('spin'); }
    else if (timedState === 'spin') { soundEngine.playClick(1000); setTimedState('idle'); onThrowBall(); }
  };

  const cameraLabels: Record<string, string> = { bowler: 'Joueur', ball: 'Boule', overhead: 'Tactique' };

  const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
  const updateShot = (patch: Partial<ShotParameters>) => onUpdateShot({ ...shot, ...patch });
  const nudgePosition = (amount: number) => updateShot({ startPosition: clamp(shot.startPosition + amount, -0.8, 0.8) });
  const nudgeAim = (amount: number) => updateShot({ aimAngle: clamp(shot.aimAngle + amount, -15, 15) });
  const nudgePower = (amount: number) => updateShot({ power: clamp(shot.power + amount, 20, maxPower) });
  const nudgeSpin = (amount: number) => updateShot({ spin: clamp(shot.spin + amount, -100, 100) });

  return (
    <div className="bg-slate-900/95 border border-slate-800 backdrop-blur-xl rounded-3xl p-4 sm:p-5 shadow-2xl text-white max-w-4xl mx-auto w-full mb-6">
      <div className="flex flex-col items-start gap-3 pb-3 border-b border-slate-800 mb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center space-x-3">
          <div className="shrink-0 p-2 bg-gradient-to-tr from-amber-500 to-red-600 rounded-xl shadow-md">
            <Target className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <h3 className="font-black text-base sm:text-lg tracking-wide uppercase">Panneau de Visée & Puissance</h3>
            <p className="text-xs text-slate-400">
              Équipé : <span className="font-bold text-amber-400">{ballSpec.name}</span> ({ballSpec.weight} lbs)
            </p>
          </div>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {canReset && (
            <button type="button" onClick={onResetPins} className="min-h-11 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold border border-slate-700 transition-colors">
              ♻️ Réinitialiser
            </button>
          )}
          <button type="button" onClick={onChangeCamera} className="min-h-11 px-3 py-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 rounded-lg text-xs font-bold border border-blue-500/30 transition-all flex items-center space-x-1">
            <Eye className="w-3.5 h-3.5" />
            <span>Cam : {cameraLabels[cameraView] || cameraView}</span>
          </button>
          <div className="flex flex-1 items-center space-x-1 bg-slate-800 p-1 rounded-lg text-xs font-bold sm:flex-none">
            <button type="button" onClick={() => { setControlMode('manual'); setTimedState('idle'); }} aria-pressed={controlMode === 'manual'} className={`min-h-11 flex-1 sm:flex-none px-3 py-2 rounded-md transition-all ${controlMode === 'manual' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'}`}>
              Curseurs
            </button>
            <button type="button" onClick={() => { setControlMode('timed'); setTimedState('idle'); }} aria-pressed={controlMode === 'timed'} className={`min-h-11 flex-1 sm:flex-none px-3 py-2 rounded-md transition-all ${controlMode === 'timed' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'}`}>
              Jauge
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-center">
        <div className="lg:col-span-7 space-y-4">
          {/* Position de départ */}
          <div className="bg-slate-850 p-4 rounded-2xl border border-slate-800">
            <div className="flex flex-wrap justify-between items-center gap-1 mb-1">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
                <MoveHorizontal className="w-4 h-4 text-cyan-400" />
                <span>Étape 1 : Position sur la piste</span>
              </span>
              <span className="font-mono text-xs text-cyan-300 font-bold">
                {shot.startPosition < 0 ? `Gauche ${Math.abs(Math.round(shot.startPosition * 10))}` : shot.startPosition > 0 ? `Droite ${Math.round(shot.startPosition * 10)}` : 'Centre'}
              </span>
            </div>
            <input type="range" min="-0.8" max="0.8" step="0.05" disabled={isRolling} value={shot.startPosition} onChange={(e) => onUpdateShot({ ...shot, startPosition: parseFloat(e.target.value) })} className="touch-range w-full cursor-pointer" style={{ '--range-color': '#22d3ee' } as React.CSSProperties} aria-label="Position sur la piste" />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1 font-mono uppercase">
              <span>◄ Gouttière G</span><span>Centre</span><span>Gouttière D ►</span>
            </div>
          </div>

          {/* Angle de visée */}
          <div className="bg-slate-850 p-4 rounded-2xl border border-slate-800">
            <div className="flex flex-wrap justify-between items-center gap-1 mb-1">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
                <Target className="w-4 h-4 text-amber-400" />
                <span>Étape 2 : Angle de visée</span>
              </span>
              <span className="font-mono text-xs text-amber-300 font-bold">
                {shot.aimAngle < 0 ? `◄ ${Math.abs(shot.aimAngle)}°` : shot.aimAngle > 0 ? `${shot.aimAngle}° ►` : '0° Droit'}
              </span>
            </div>
            <input type="range" min="-15" max="15" step="0.5" disabled={isRolling} value={shot.aimAngle} onChange={(e) => onUpdateShot({ ...shot, aimAngle: parseFloat(e.target.value) })} className="touch-range w-full cursor-pointer" style={{ '--range-color': '#fbbf24' } as React.CSSProperties} aria-label="Angle de visée" />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1 font-mono uppercase">
              <span>◄ À gauche</span><span>Droit devant</span><span>À droite ►</span>
            </div>
          </div>

          {/* Contrôles rapides souris/tactile */}
          <div className="bg-slate-850 p-4 rounded-2xl border border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300">Contrôles rapides tactile / souris</span>
              <span className="text-[10px] text-slate-400 font-mono">Touchez deux fois la piste pour lancer</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button type="button" disabled={isRolling} onClick={() => updateShot({ startPosition: 0, aimAngle: 0, spin: 0 })} className="min-h-11 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-bold border border-slate-700">Coup droit</button>
              <button type="button" disabled={isRolling} onClick={() => updateShot({ startPosition: -0.45, aimAngle: 5, spin: 55 })} className="min-h-11 px-3 py-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 disabled:opacity-50 text-purple-300 text-xs font-bold border border-purple-500/30">Hook gauche</button>
              <button type="button" disabled={isRolling} onClick={() => updateShot({ startPosition: 0.45, aimAngle: -5, spin: -55 })} className="min-h-11 px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-50 text-cyan-300 text-xs font-bold border border-cyan-500/30">Hook droit</button>
              <button type="button" disabled={isRolling} onClick={() => updateShot({ power: maxPower })} className="min-h-11 px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 disabled:opacity-50 text-rose-300 text-xs font-bold border border-rose-500/30">Puissance max</button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
              <button type="button" disabled={isRolling} onClick={() => nudgePosition(-0.05)} className="min-h-11 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-bold">Pos -</button>
              <button type="button" disabled={isRolling} onClick={() => nudgeAim(-0.5)} className="min-h-11 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-bold">Angle -</button>
              <button type="button" disabled={isRolling} onClick={() => nudgePower(2)} className="min-h-11 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-bold">Puiss +</button>
              <button type="button" disabled={isRolling} onClick={() => nudgeSpin(-5)} className="min-h-11 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-bold">Effet G</button>
              <button type="button" disabled={isRolling} onClick={() => nudgePosition(0.05)} className="min-h-11 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-bold">Pos +</button>
              <button type="button" disabled={isRolling} onClick={() => nudgeAim(0.5)} className="min-h-11 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-bold">Angle +</button>
              <button type="button" disabled={isRolling} onClick={() => nudgePower(-2)} className="min-h-11 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-bold">Puiss -</button>
              <button type="button" disabled={isRolling} onClick={() => nudgeSpin(5)} className="min-h-11 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-bold">Effet D</button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between h-full space-y-4">
          {controlMode === 'manual' ? (
            <div className="space-y-4 bg-slate-850 p-4 rounded-2xl border border-slate-800 flex-1 flex flex-col justify-around">
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-xs font-extrabold uppercase flex items-center space-x-1.5 text-slate-300">
                    <Zap className="w-4 h-4 text-rose-500" />
                    <span>Puissance</span>
                  </span>
                  <span className="font-mono font-bold text-xs text-rose-400">{Math.round(shot.power)}%{maxPower < 100 ? ` (max ${maxPower}%)` : ''}</span>
                </div>
                <input type="range" min="20" max={maxPower} step="1" disabled={isRolling} value={Math.min(shot.power, maxPower)} onChange={(e) => onUpdateShot({ ...shot, power: parseFloat(e.target.value) })} className="touch-range w-full cursor-pointer" style={{ '--range-color': '#fb7185' } as React.CSSProperties} aria-label="Puissance" />
              </div>
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-xs font-extrabold uppercase flex items-center space-x-1.5 text-slate-300">
                    <RotateCcw className="w-4 h-4 text-purple-400" />
                    <span>Effet / Courbe</span>
                  </span>
                  <span className="font-mono font-bold text-xs text-purple-400">
                    {shot.spin < 0 ? `Courbe G ${Math.abs(Math.round(shot.spin))}%` : shot.spin > 0 ? `Courbe D ${Math.round(shot.spin)}%` : 'Sans effet'}
                  </span>
                </div>
                <input type="range" min="-100" max="100" step="2" disabled={isRolling} value={shot.spin} onChange={(e) => onUpdateShot({ ...shot, spin: parseFloat(e.target.value) })} className="touch-range w-full cursor-pointer" style={{ '--range-color': '#c084fc' } as React.CSSProperties} aria-label="Effet et courbe" />
              </div>
            </div>
          ) : (
            <div className="bg-slate-850 p-4 rounded-2xl border border-slate-800 flex-1 flex flex-col justify-center space-y-4">
              <div>
                <div className="flex justify-between items-center mb-1 text-xs font-bold">
                  <span className="text-rose-400 flex items-center space-x-1"><Zap className="w-3.5 h-3.5" /><span>Jauge de Puissance</span></span>
                  <span className="font-mono">{Math.round(shot.power)}%</span>
                </div>
                <div className="w-full bg-slate-800 h-3 rounded-full p-0.5 overflow-hidden border border-slate-700 relative">
                  <div className="bg-gradient-to-r from-amber-500 via-rose-500 to-red-600 h-full rounded-full transition-all duration-75" style={{ width: `${(shot.power / maxPower) * 100}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between items-center mb-1 text-xs font-bold">
                  <span className="text-purple-400 flex items-center space-x-1"><RotateCcw className="w-3.5 h-3.5" /><span>Jauge d'Effet</span></span>
                  <span className="font-mono">{Math.round(shot.spin)}%</span>
                </div>
                <div className="w-full bg-slate-800 h-3 rounded-full p-0.5 overflow-hidden border border-slate-700 relative flex items-center">
                  <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-white z-10" />
                  <div className="bg-gradient-to-r from-purple-500 to-pink-500 h-full rounded-full transition-all duration-75 absolute" style={{ left: shot.spin < 0 ? `${50 - Math.abs(shot.spin) / 2}%` : '50%', width: `${Math.abs(shot.spin) / 2}%` }} />
                </div>
              </div>
            </div>
          )}

          {isRolling ? (
            <button type="button" disabled className="min-h-14 w-full py-3.5 bg-slate-800 text-slate-400 rounded-2xl font-black uppercase tracking-wider flex items-center justify-center space-x-2 border border-slate-700 animate-pulse shadow-inner">
              <span className="animate-spin text-amber-400 font-mono">🎳</span>
              <span>Boule en mouvement...</span>
            </button>
          ) : controlMode === 'manual' ? (
            <button type="button" onClick={onThrowBall} className="min-h-14 w-full py-4 bg-gradient-to-r from-amber-500 via-red-500 to-rose-600 hover:from-amber-400 hover:via-red-400 hover:to-rose-500 text-white font-black text-lg rounded-2xl shadow-xl shadow-red-500/25 uppercase tracking-widest transition-all duration-200 active:scale-[0.98] flex items-center justify-center space-x-3 cursor-pointer border border-red-400/40">
              <span>🎳 LANCER !</span>
              <Play className="w-5 h-5 fill-current" />
            </button>
          ) : (
            <button type="button" onClick={handleTimedStep} className={`min-h-14 w-full py-4 text-white font-black text-base rounded-2xl shadow-xl uppercase tracking-wider transition-all duration-200 active:scale-[0.98] flex items-center justify-center space-x-2 cursor-pointer border ${
              timedState === 'idle' ? 'bg-gradient-to-r from-emerald-500 to-teal-600 shadow-emerald-500/25 border-emerald-400/40'
              : timedState === 'power' ? 'bg-gradient-to-r from-rose-500 to-red-600 shadow-rose-500/25 border-rose-400/40 animate-pulse'
              : 'bg-gradient-to-r from-purple-500 to-pink-600 shadow-purple-500/25 border-purple-400/40 animate-pulse'
            }`}>
              {timedState === 'idle' ? <><Play className="w-5 h-5 fill-current" /><span>Démarrer</span></>
              : timedState === 'power' ? <><Check className="w-5 h-5" /><span>Bloquer la puissance</span></>
              : <><Check className="w-5 h-5" /><span>Bloquer l'effet et lancer</span></>}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
