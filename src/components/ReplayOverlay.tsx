import React, { useState, useEffect } from 'react';
import { AlleyTheme, BallSpec, PinState, ThrowRecord } from '../types/bowling';
import { Eye, Play, Pause, RotateCcw, X, Sparkles } from 'lucide-react';

interface ReplayOverlayProps {
  replayData: ThrowRecord[];
  alleyTheme: AlleyTheme;
  ballSpec: BallSpec;
  onClose: () => void;
}

export const ReplayOverlay: React.FC<ReplayOverlayProps> = ({ replayData, alleyTheme, ballSpec, onClose }) => {
  const [frameIdx, setFrameIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [camMode, setCamMode] = useState<'ball' | 'cinematic' | 'overhead'>('cinematic');

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isPlaying && replayData.length > 0) {
      timer = setInterval(() => {
        setFrameIdx((prev) => {
          if (prev + 1 >= replayData.length) { setIsPlaying(false); return prev; }
          return prev + 1;
        });
      }, 32);
    }
    return () => clearInterval(timer);
  }, [isPlaying, replayData.length]);

  const currentSnapshot = replayData[frameIdx] || replayData[replayData.length - 1];
  const replayCanvasRef = React.useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = replayCanvasRef.current;
    if (!canvas || !currentSnapshot) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const displayWidth = canvas.clientWidth;
    const displayHeight = canvas.clientHeight;
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== displayWidth * dpr || canvas.height !== displayHeight * dpr) {
      canvas.width = displayWidth * dpr;
      canvas.height = displayHeight * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    const w = displayWidth, h = displayHeight, cx = w / 2, cy = h * 0.55;
    const ball = currentSnapshot.ballState;
    const pins = currentSnapshot.pins;

    let camX = 0, camY = -3.0, camZ = 1.7, camPitch = 0.12;
    if (camMode === 'ball') { camX = ball.x * 0.7; camY = Math.min(ball.y - 2.5, 15); camZ = ball.z + 0.9; camPitch = 0.08; }
    else if (camMode === 'overhead') { camX = 0; camY = 10; camZ = 14; camPitch = 1.5; }
    else { camX = ball.x * 0.4; camY = Math.min(ball.y * 0.4 - 3.0, 4.0); camZ = 1.6; camPitch = 0.12; }

    const project = (xw: number, yw: number, zw: number) => {
      const dx = xw - camX, dy = yw - camY, dz = zw - camZ;
      const cosP = Math.cos(camPitch), sinP = Math.sin(camPitch);
      const rdy = dy * cosP - dz * sinP;
      const rdz = dy * sinP + dz * cosP;
      if (rdy < 0.1) return null;
      const fov = 600, scale = fov / rdy;
      return { x: cx + dx * scale, y: cy - rdz * scale, scale, depth: rdy };
    };

    ctx.fillStyle = alleyTheme.wallColor;
    ctx.fillRect(0, 0, w, h);

    const laneW = 0.54, gutterW = 0.16, laneLen = 20.5;
    const drawPolygon = (pts: [number, number, number][], fillColor: string) => {
      const projPts = pts.map((p) => project(p[0], p[1], p[2]));
      if (projPts.some((p) => !p)) return;
      ctx.fillStyle = fillColor;
      ctx.beginPath();
      ctx.moveTo(projPts[0]!.x, projPts[0]!.y);
      for (let i = 1; i < projPts.length; i++) ctx.lineTo(projPts[i]!.x, projPts[i]!.y);
      ctx.closePath();
      ctx.fill();
    };

    drawPolygon([[-(laneW + gutterW), 0, 0], [-laneW, 0, 0], [-laneW, laneLen, 0], [-(laneW + gutterW), laneLen, 0]], alleyTheme.gutterColor);
    drawPolygon([[laneW, 0, 0], [laneW + gutterW, 0, 0], [laneW + gutterW, laneLen, 0], [laneW, laneLen, 0]], alleyTheme.gutterColor);
    drawPolygon([[-laneW, 0, 0], [laneW, 0, 0], [laneW, laneLen, 0], [-laneW, laneLen, 0]], alleyTheme.laneColor);
    drawPolygon([[-laneW, 18.0, 0], [laneW, 18.0, 0], [laneW, 20.5, 0], [-laneW, 20.5, 0]], alleyTheme.pinDeckColor);

    const renderables: { type: 'ball' | 'pin'; obj?: PinState; x: number; y: number; z: number; depth: number }[] = [];
    pins.forEach((p) => {
      if (p.isSwept) return;
      const proj = project(p.x, p.y, p.isKnockedDown ? 0.08 : 0);
      if (proj) renderables.push({ type: 'pin', obj: p, x: p.x, y: p.y, z: p.isKnockedDown ? 0.08 : 0, depth: proj.depth });
    });
    const bProj = project(ball.x, ball.y, ball.z);
    if (bProj) renderables.push({ type: 'ball', x: ball.x, y: ball.y, z: ball.z, depth: bProj.depth });
    renderables.sort((a, b) => b.depth - a.depth);

    renderables.forEach((item) => {
      if (item.type === 'pin' && item.obj) {
        const pin = item.obj;
        const pBase = project(pin.x, pin.y, 0);
        if (!pBase) return;
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        ctx.ellipse(pBase.x, pBase.y + 2, Math.max(2, pBase.scale * 0.12), Math.max(1, pBase.scale * 0.05), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        const pCenter = project(pin.x, pin.y, 0.19);
        if (pCenter) {
          ctx.translate(pCenter.x, pCenter.y);
          if (pin.isKnockedDown) ctx.rotate(pin.rotX);
          const pinScale = pCenter.scale * 0.38;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.moveTo(-0.15 * pinScale, 0.5 * pinScale);
          ctx.bezierCurveTo(0.35 * pinScale, 0.5 * pinScale, 0.3 * pinScale, 0.1 * pinScale, 0.12 * pinScale, -0.15 * pinScale);
          ctx.bezierCurveTo(0.08 * pinScale, -0.25 * pinScale, 0.12 * pinScale, -0.4 * pinScale, 0.1 * pinScale, -0.48 * pinScale);
          ctx.arc(0, -0.48 * pinScale, 0.1 * pinScale, 0, Math.PI, true);
          ctx.bezierCurveTo(-0.12 * pinScale, -0.4 * pinScale, -0.08 * pinScale, -0.25 * pinScale, -0.12 * pinScale, -0.15 * pinScale);
          ctx.bezierCurveTo(-0.3 * pinScale, 0.1 * pinScale, -0.35 * pinScale, 0.5 * pinScale, -0.15 * pinScale, 0.5 * pinScale);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#DC2626';
          ctx.fillRect(-0.09 * pinScale, -0.32 * pinScale, 0.18 * pinScale, 0.04 * pinScale);
        }
        ctx.restore();
      } else if (item.type === 'ball') {
        const pShadow = project(ball.x, ball.y, 0);
        if (pShadow) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(pShadow.x, pShadow.y, Math.max(5, pShadow.scale * 0.22), Math.max(2, pShadow.scale * 0.08), 0, 0, Math.PI * 2); ctx.fill(); }
        const ballProj = project(ball.x, ball.y, ball.z);
        if (ballProj) {
          const bRadiusPx = Math.max(6, ballProj.scale * ball.radius);
          ctx.save(); ctx.translate(ballProj.x, ballProj.y);
          ctx.fillStyle = ballSpec.color;
          ctx.beginPath(); ctx.arc(0, 0, bRadiusPx, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          ctx.fillStyle = 'rgba(255,255,255,0.4)';
          ctx.beginPath();
          ctx.ellipse(ballProj.x - bRadiusPx * 0.35, ballProj.y - bRadiusPx * 0.35, bRadiusPx * 0.3, bRadiusPx * 0.15, -Math.PI / 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    ctx.restore();
  }, [currentSnapshot, alleyTheme, ballSpec, camMode]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-fade-in">
      <div className="absolute top-6 max-w-4xl w-full px-4 flex items-center justify-between z-10">
        <div className="flex items-center space-x-3 bg-red-600 px-4 py-2 rounded-2xl text-white font-black text-sm uppercase tracking-widest shadow-lg animate-pulse">
          <Sparkles className="w-4 h-4" /><span>Replay Cinématique Ralenti</span>
        </div>
        <button onClick={onClose} className="p-3 bg-slate-800 hover:bg-slate-700 text-white rounded-2xl transition-colors shadow"><X className="w-6 h-6" /></button>
      </div>
      <div className="relative w-full max-w-5xl h-[65vh] rounded-3xl overflow-hidden border-4 border-slate-800 bg-slate-900 shadow-2xl">
        <canvas ref={replayCanvasRef} className="w-full h-full block" />
      </div>
      <div className="mt-6 max-w-3xl w-full bg-slate-900/90 border border-slate-800 p-4 rounded-3xl flex flex-wrap items-center justify-between gap-4 text-white shadow-xl">
        <div className="flex items-center space-x-3">
          <button onClick={() => setIsPlaying(!isPlaying)} className="p-3 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-2xl font-bold transition-transform active:scale-95 shadow">
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current" />}
          </button>
          <button onClick={() => { setFrameIdx(0); setIsPlaying(true); }} className="p-3 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-2xl transition-colors"><RotateCcw className="w-5 h-5" /></button>
        </div>
        <div className="flex-1 min-w-[200px] px-4">
          <input type="range" min={0} max={replayData.length - 1} value={frameIdx} onChange={(e) => { setIsPlaying(false); setFrameIdx(parseInt(e.target.value)); }} className="w-full accent-amber-500 bg-slate-800 h-2 rounded-lg cursor-pointer" />
        </div>
        <div className="flex items-center space-x-1 bg-slate-800 p-1 rounded-2xl text-xs font-bold">
          {(['cinematic', 'ball', 'overhead'] as const).map((m) => (
            <button key={m} onClick={() => setCamMode(m)} className={`px-3 py-2 rounded-xl transition-all capitalize ${camMode === m ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}>
              <Eye className="w-3.5 h-3.5 inline mr-1" />{m === 'cinematic' ? 'Cinéma' : m === 'ball' ? 'Boule' : 'Tactique'}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
