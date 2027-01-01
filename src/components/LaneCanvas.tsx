import React, { useRef, useEffect, useState, useMemo } from 'react';
import { BallPhysicsState, BallSpec, PinState, AlleyTheme, ShotParameters } from '../types/bowling';
import { getActiveDifficulty } from '../utils/physics';

interface LaneCanvasProps {
  ball: BallPhysicsState;
  pins: PinState[];
  alleyTheme: AlleyTheme;
  ballSpec: BallSpec;
  shot: ShotParameters;
  isRolling: boolean;
  cameraView: string;
  announcement: { text: string; subtext: string; color: string } | null;
  graphicsQuality: 'bas' | 'moyen' | 'eleve';
  onUpdateShot: (newShot: ShotParameters) => void;
  onThrowBall: () => void;
}

export const LaneCanvas: React.FC<LaneCanvasProps> = ({
  ball, pins, alleyTheme, ballSpec, shot, isRolling, cameraView, announcement, graphicsQuality, onUpdateShot, onThrowBall
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [impactParticles, setImpactParticles] = useState<{ x: number; y: number; vx: number; vy: number; color: string; life: number; size: number }[]>([]);
  const [ballTrail, setBallTrail] = useState<{ x: number; y: number; age: number; speed: number }[]>([]);
  const timeRef = useRef<number>(0);
  const shakeRef = useRef<number>(0);
  const isPointerDownRef = useRef(false);
  const lastTapRef = useRef(0);

  const isHighQuality = graphicsQuality === 'eleve';
  const isMediumQuality = graphicsQuality !== 'bas';

  const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

  const updateShotFromPointer = (clientX: number, clientY: number) => {
    if (isRolling || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = clamp((clientX - rect.left) / rect.width, 0, 1);
    const y = clamp((clientY - rect.top) / rect.height, 0, 1);
    const relX = (x - 0.5) * 2;

    const nextShot: ShotParameters = { ...shot };

    // Zone basse : placement du joueur. Zone haute/milieu : cible + puissance.
    if (y > 0.68) {
      nextShot.startPosition = clamp(relX * 0.8, -0.8, 0.8);
    } else {
      nextShot.aimAngle = clamp(relX * 15, -15, 15);
      nextShot.power = clamp(100 - y * 76, 20, 100);
    }

    // Bande haute : réglage direct de l'effet, pratique au tactile.
    if (y < 0.18) {
      nextShot.spin = clamp(relX * 100, -100, 100);
    }

    onUpdateShot(nextShot);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isRolling) return;
    isPointerDownRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateShotFromPointer(e.clientX, e.clientY);

    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      onThrowBall();
    }
    lastTapRef.current = now;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPointerDownRef.current || isRolling) return;
    updateShotFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isPointerDownRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (isRolling) return;
    e.preventDefault();
    if (e.shiftKey) {
      onUpdateShot({ ...shot, spin: clamp(shot.spin + (e.deltaY < 0 ? 5 : -5), -100, 100) });
    } else {
      onUpdateShot({ ...shot, power: clamp(shot.power + (e.deltaY < 0 ? 3 : -3), 20, 100) });
    }
  };

  const trajectoryPoints = useMemo(() => {
    if (isRolling) return [];
    const points: { x: number; y: number }[] = [];
    let curX = shot.startPosition * 0.5;
    let curY = 0;
    const baseSpeed = 6.0 + (shot.power / 100) * 6.5 + ballSpec.speedBonus;
    const aimRad = (shot.aimAngle * Math.PI) / 180;
    let curVx = baseSpeed * Math.sin(aimRad);
    let curVy = baseSpeed * Math.cos(aimRad);
    const spin = shot.spin * ballSpec.hookPotential * (1 - (getActiveDifficulty()?.hookReduction ?? 0));
    const dt = 0.05;
    for (let t = 0; t < 60; t++) {
      points.push({ x: curX, y: curY });
      if (curY > 19.5) break;
      const oilEnd = getActiveDifficulty()?.oilPatternLength ?? 11.5;
      const isBackend = curY > oilEnd && curY < 19.5;
      const hookForce = isBackend ? 0.009 : 0.0014;
      const ax = spin * hookForce * (curVy / 8);
      curVx += ax * dt;
      curX += curVx * dt;
      curY += curVy * dt;
      curVy *= 1 - 0.008 * dt;
      curVx *= 1 - 0.008 * dt;
    }
    return points;
  }, [shot, ballSpec, isRolling]);

  // Ball trail + motion blur
  useEffect(() => {
    if (isRolling && isMediumQuality) {
      const ballSpeed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
      if (ballSpeed > 1.1) {
        setBallTrail((prev) => {
          const newTrail = [...prev, { x: ball.x, y: ball.y, age: 0, speed: ballSpeed }];
          return newTrail.slice(-16);
        });
      }
    } else if (!isRolling) {
      setBallTrail([]);
    }
  }, [ball.x, ball.y, isRolling, isMediumQuality]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const render = () => {
      timeRef.current += 0.016;
      const t = timeRef.current;

      const displayWidth = canvas.clientWidth;
      const displayHeight = canvas.clientHeight;
      const dpr = window.devicePixelRatio || 1;

      if (canvas.width !== displayWidth * dpr || canvas.height !== displayHeight * dpr) {
        canvas.width = displayWidth * dpr;
        canvas.height = displayHeight * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Camera shake (stronger on big impacts)
      let shakeX = 0, shakeY = 0;
      if (shakeRef.current > 0) {
        const intensity = Math.min(1, shakeRef.current / 5);
        shakeX = (Math.random() - 0.5) * shakeRef.current * intensity;
        shakeY = (Math.random() - 0.5) * shakeRef.current * intensity;
        shakeRef.current *= 0.88;
        if (shakeRef.current < 0.15) shakeRef.current = 0;
      }

      const w = displayWidth;
      const h = displayHeight;
      const cx = w / 2 + shakeX;
      const cy = h * 0.55 + shakeY;

      // Cinematic camera with slight parallax
      let camX = 0, camY = -3.0, camZ = 1.7, camPitch = 0.115;
      if (cameraView === 'ball' && isRolling) {
        camX = ball.x * 0.62;
        camY = Math.min(ball.y - 3.4, 13.5);
        camZ = ball.z + 0.82;
        camPitch = 0.065;
      } else if (cameraView === 'overhead') {
        camX = 0; camY = 9.8; camZ = 14.2; camPitch = 1.52;
      } else {
        camX = ball.x * 0.26;
        camY = isRolling ? Math.min(ball.y * 0.30 - 3.4, 3.0) : -3.0;
        camZ = 1.78;
        camPitch = 0.105;
      }

      const project = (xw: number, yw: number, zw: number) => {
        const dx = xw - camX, dy = yw - camY, dz = zw - camZ;
        const cosP = Math.cos(camPitch), sinP = Math.sin(camPitch);
        const rdy = dy * cosP - dz * sinP;
        const rdz = dy * sinP + dz * cosP;
        if (rdy < 0.1) return null;
        const fov = 620;
        const scale = fov / rdy;
        return { x: cx + dx * scale, y: cy - rdz * scale, scale, depth: rdy };
      };

      // Background + atmospheric depth fog
      ctx.fillStyle = alleyTheme.wallColor;
      ctx.fillRect(0, 0, w, h);

      // === ADVANCED BLOOM + LIGHTING ===
      if (isHighQuality) {
        ctx.globalCompositeOperation = 'lighter';
        const pinDeckCenterProjected = project(0, 19.5, 2.5);
        if (pinDeckCenterProjected) {
          const glowPulse = 0.5 + Math.sin(t * 0.65) * 0.2;
          const bgGradient = ctx.createRadialGradient(
            pinDeckCenterProjected.x, pinDeckCenterProjected.y, 6,
            pinDeckCenterProjected.x, pinDeckCenterProjected.y, w * 1.05
          );
          const glowColor = alleyTheme.lighting === 'cosmic'
            ? `rgba(167,139,250,${glowPulse * 0.6})`
            : alleyTheme.lighting === 'neon'
            ? `rgba(52,211,238,${glowPulse * 0.6})`
            : alleyTheme.lighting === 'luxury'
            ? `rgba(244,63,94,${glowPulse * 0.42})`
            : `rgba(71,85,105,${glowPulse * 0.32})`;
          bgGradient.addColorStop(0, glowColor);
          bgGradient.addColorStop(1, 'transparent');
          ctx.fillStyle = bgGradient;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.globalCompositeOperation = 'source-over';
      } else {
        const pinDeckCenterProjected = project(0, 19.5, 2.5);
        if (pinDeckCenterProjected) {
          const glowPulse = 0.5 + Math.sin(t * 0.65) * 0.2;
          const bgGradient = ctx.createRadialGradient(
            pinDeckCenterProjected.x, pinDeckCenterProjected.y, 6,
            pinDeckCenterProjected.x, pinDeckCenterProjected.y, w * 1.05
          );
          const glowColor = alleyTheme.lighting === 'cosmic'
            ? `rgba(124,58,237,${glowPulse})`
            : alleyTheme.lighting === 'neon'
            ? `rgba(6,182,212,${glowPulse})`
            : alleyTheme.lighting === 'luxury'
            ? `rgba(244,63,94,${glowPulse * 0.55})`
            : `rgba(51,65,85,${glowPulse * 0.35})`;
          bgGradient.addColorStop(0, glowColor);
          bgGradient.addColorStop(1, 'transparent');
          ctx.fillStyle = bgGradient;
          ctx.fillRect(0, 0, w, h);
        }
      }

      // === SPECTATORS (animated crowd) ===
      if (isHighQuality) {
        const spectatorRows = 3;
        for (let row = 0; row < spectatorRows; row++) {
          const ry = -3.4 - row * 1.1;
          const rz = 3.4 + row * 0.65;
          for (let col = -10; col <= 10; col++) {
            const colX = col * 0.16;
            const colProj = project(colX, ry, rz);
            if (!colProj) continue;
            const bobbing = Math.sin(t * 1.7 + col * 0.55 + row * 1.2) * 2.0;
            const isCheering = isRolling && Math.sin(t * 7 + col * 1.2 + row) > 0.6;
            ctx.fillStyle = isCheering
              ? ['#F59E0B', '#F97316', '#EF4444', '#A855F7', '#22D3EE'][Math.abs(col) % 5]
              : ['#1E293B', '#334155', '#475569'][Math.abs(col + row) % 3];
            ctx.fillRect(colProj.x - 2, colProj.y - 4.5 + bobbing, 4, 5.5);
            ctx.fillStyle = ['#FCD34D', '#F472B6', '#60A5FA', '#34D399'][Math.abs(col + row * 2) % 4];
            ctx.fillRect(colProj.x - 1.5, colProj.y - 7 + bobbing, 3, 2.4);
          }
        }
      }

      // Ambient dust + distant fog
      if (isMediumQuality) {
        ctx.globalAlpha = 0.18;
        for (let i = 0; i < 16; i++) {
          const px = (Math.sin(t * 0.5 + i * 1.1) * 0.8) + (i % 5) * 0.25 - 0.3;
          const py = 8 + Math.cos(t * 0.3 + i * 0.8) * 6.5;
          const proj = project(px, py, 1.8 + Math.sin(t + i) * 0.5);
          if (proj) {
            ctx.fillStyle = alleyTheme.lighting === 'cosmic' ? '#c4b5fd' : alleyTheme.lighting === 'neon' ? '#67e8f9' : '#64748b';
            ctx.beginPath();
            ctx.arc(proj.x, proj.y, Math.max(0.8, proj.scale * 0.018), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      }

      const drawPolygon = (pts: [number, number, number][], fillColor: string | CanvasGradient) => {
        const projPts = pts.map((p) => project(p[0], p[1], p[2]));
        if (projPts.some((p) => !p)) return;
        ctx.fillStyle = fillColor;
        ctx.beginPath();
        ctx.moveTo(projPts[0]!.x, projPts[0]!.y);
        for (let i = 1; i < projPts.length; i++) ctx.lineTo(projPts[i]!.x, projPts[i]!.y);
        ctx.closePath();
        ctx.fill();
      };

      const laneW = 0.54;
      const gutterW = 0.16;
      const laneLen = 20.5;

      // Gutters
      drawPolygon([[-(laneW + gutterW), 0, 0], [-laneW, 0, 0], [-laneW, laneLen, 0], [-(laneW + gutterW), laneLen, 0]], alleyTheme.gutterColor);
      drawPolygon([[laneW, 0, 0], [laneW + gutterW, 0, 0], [laneW + gutterW, laneLen, 0], [laneW, laneLen, 0]], alleyTheme.gutterColor);

      // Lane floor
      drawPolygon([[-laneW, 0, 0], [laneW, 0, 0], [laneW, laneLen, 0], [-laneW, laneLen, 0]], alleyTheme.laneColor);

      // Oil sheen / glossy reflection (animated)
      if (isMediumQuality) {
        const oilSheen = 0.12 + Math.sin(t * 1.3) * 0.06;
        const sheenPts: [number, number, number][] = [
          [-0.48, 0, 0.001], [0.48, 0, 0.001], [0.48, 19, 0.001], [-0.48, 19, 0.001]
        ];
        const sheenProj = sheenPts.map((p) => project(p[0], p[1], p[2]));
        if (sheenProj.every((p) => p)) {
          const grad = ctx.createLinearGradient(sheenProj[0]!.x, sheenProj[0]!.y, sheenProj[3]!.x, sheenProj[3]!.y);
          grad.addColorStop(0, `rgba(255,255,255,${oilSheen})`);
          grad.addColorStop(0.5, `rgba(255,255,255,${oilSheen * 0.3})`);
          grad.addColorStop(1, `rgba(255,255,255,${oilSheen})`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(sheenProj[0]!.x, sheenProj[0]!.y);
          for (let i = 1; i < sheenProj.length; i++) ctx.lineTo(sheenProj[i]!.x, sheenProj[i]!.y);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Neon bloom lines
      if (alleyTheme.lighting === 'cosmic' || alleyTheme.lighting === 'neon') {
        const neonColor = alleyTheme.lighting === 'cosmic' ? '#a855f7' : '#22d3ee';
        const neonGlow = 0.48 + Math.sin(t * 2.4) * 0.35;
        if (isHighQuality) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = neonColor;
          ctx.lineWidth = 8;
          ctx.globalAlpha = neonGlow * 0.32;
          [-laneW, laneW].forEach(sideX => {
            const p1 = project(sideX, 0, 0.005);
            const p2 = project(sideX, laneLen, 0.005);
            if (p1 && p2) {
              ctx.beginPath();
              ctx.moveTo(p1.x, p1.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.stroke();
            }
          });
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = neonColor;
        ctx.lineWidth = 3;
        ctx.shadowBlur = isHighQuality ? 18 : 0;
        ctx.shadowColor = neonColor;
        [-laneW, laneW].forEach(sideX => {
          const p1 = project(sideX, 0, 0.005);
          const p2 = project(sideX, laneLen, 0.005);
          if (p1 && p2) {
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
        });
        ctx.shadowBlur = 0;
      }

      // Wood planks
      if (alleyTheme.lighting === 'classic' || alleyTheme.lighting === 'luxury') {
        const stripCount = isHighQuality ? 26 : 18;
        const stripW = (laneW * 2) / stripCount;
        for (let s = 0; s < stripCount; s++) {
          if (s % 2 === 0) continue;
          const sx = -laneW + s * stripW;
          drawPolygon([[sx, 0, 0], [sx + stripW, 0, 0], [sx + stripW, laneLen, 0], [sx, laneLen, 0]], 'rgba(0,0,0,0.055)');
        }
      } else if (alleyTheme.lighting === 'neon' || alleyTheme.lighting === 'cosmic') {
        for (let yGrid = 2; yGrid < 20; yGrid += 2) {
          const pL = project(-laneW, yGrid, 0);
          const pR = project(laneW, yGrid, 0);
          if (pL && pR) {
            ctx.strokeStyle = alleyTheme.pinDeckColor;
            ctx.lineWidth = 1;
            ctx.globalAlpha = 0.16;
            ctx.beginPath();
            ctx.moveTo(pL.x, pL.y);
            ctx.lineTo(pR.x, pR.y);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        }
      }

      // Ball trail (glowing)
      if (ballTrail.length > 1 && isMediumQuality) {
        ctx.lineCap = 'round';
        for (let i = 1; i < ballTrail.length; i++) {
          const tp1 = project(ballTrail[i - 1].x, ballTrail[i - 1].y, 0.22);
          const tp2 = project(ballTrail[i].x, ballTrail[i].y, 0.22);
          if (tp1 && tp2) {
            const alpha = (i / ballTrail.length) * 0.55;
            ctx.strokeStyle = ballSpec.color2 || ballSpec.color;
            ctx.globalAlpha = alpha;
            ctx.lineWidth = (i / ballTrail.length) * 6.5;
            ctx.beginPath();
            ctx.moveTo(tp1.x, tp1.y);
            ctx.lineTo(tp2.x, tp2.y);
            ctx.stroke();
          }
        }
        ctx.globalAlpha = 1;
      }

      // Foul line
      drawPolygon([[-laneW, 0, 0], [laneW, 0, 0], [laneW, 0.08, 0], [-laneW, 0.08, 0]], '#DC2626');

      // Approach dots
      const dotX = [-0.36, -0.24, -0.12, 0, 0.12, 0.24, 0.36];
      dotX.forEach((dx) => {
        [4.5, 5.0, 5.5].forEach((dy) => {
          const p = project(dx, dy, 0);
          if (p) {
            ctx.fillStyle = 'rgba(255,255,255,0.65)';
            ctx.beginPath();
            ctx.arc(p.x, p.y, Math.max(1.5, p.scale * 0.018), 0, Math.PI * 2);
            ctx.fill();
          }
        });
      });

      // Aiming arrows
      const arrowXPos = [-0.36, -0.24, -0.12, 0, 0.12, 0.24, 0.36];
      arrowXPos.forEach((ax, aidx) => {
        const ay = 4.57 + (Math.abs(ax) === 0 ? 0.3 : Math.abs(ax) === 0.12 ? 0.15 : 0);
        const pTip = project(ax, ay + 0.3, 0);
        const pBL = project(ax - 0.03, ay, 0);
        const pBR = project(ax + 0.03, ay, 0);
        if (pTip && pBL && pBR) {
          ctx.fillStyle = aidx === 3 ? '#F59E0B' : 'rgba(255,255,255,0.85)';
          ctx.beginPath();
          ctx.moveTo(pTip.x, pTip.y);
          ctx.lineTo(pBL.x, pBL.y);
          ctx.lineTo(pBR.x, pBR.y);
          ctx.closePath();
          ctx.fill();
        }
      });

      // Pin deck
      drawPolygon([[-laneW, 18.0, 0], [laneW, 18.0, 0], [laneW, 20.5, 0], [-laneW, 20.5, 0]], alleyTheme.pinDeckColor);

      // Kickback walls
      const wallH = 0.8;
      drawPolygon([[-(laneW + gutterW), 17.5, 0], [-(laneW + gutterW), 21.0, 0], [-(laneW + gutterW), 21.0, wallH], [-(laneW + gutterW), 17.5, wallH]], '#1E293B');
      drawPolygon([[laneW + gutterW, 17.5, 0], [laneW + gutterW, 21.0, 0], [laneW + gutterW, 21.0, wallH], [laneW + gutterW, 17.5, wallH]], '#1E293B');

      // Overhead banner
      const drawOverheadBanner = () => {
        const pTL = project(-(laneW + gutterW + 0.2), 18.5, 1.8);
        const pTR = project(laneW + gutterW + 0.2, 18.5, 1.8);
        const pBL = project(-(laneW + gutterW + 0.2), 18.5, 1.1);
        const pBR = project(laneW + gutterW + 0.2, 18.5, 1.1);
        if (pTL && pTR && pBL && pBR) {
          ctx.fillStyle = '#0F172A';
          ctx.beginPath();
          ctx.moveTo(pTL.x, pTL.y);
          ctx.lineTo(pTR.x, pTR.y);
          ctx.lineTo(pBR.x, pBR.y);
          ctx.lineTo(pBL.x, pBL.y);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 3;
          ctx.stroke();
          const centerXBanner = (pTL.x + pTR.x) / 2;
          const centerYBanner = (pTL.y + pBL.y) / 2;
          const bannerScale = pTL.scale;
          ctx.fillStyle = '#38BDF8';
          ctx.font = `900 ${Math.round(0.2 * bannerScale)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText("BOWLING PRO 300", centerXBanner, centerYBanner);
        }
      };
      drawOverheadBanner();

      // Aiming trajectory
      if (!isRolling && trajectoryPoints.length > 1) {
        const firstProj = project(trajectoryPoints[0]!.x, trajectoryPoints[0]!.y, 0.02);
        if (firstProj) {
          ctx.beginPath();
          ctx.moveTo(firstProj.x, firstProj.y);
          for (let i = 1; i < trajectoryPoints.length; i++) {
            const tp = trajectoryPoints[i]!;
            const tpProj = project(tp.x, tp.y, 0.02);
            if (tpProj) ctx.lineTo(tpProj.x, tpProj.y);
          }
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 3;
          ctx.setLineDash([8, 6]);
          ctx.stroke();
          ctx.setLineDash([]);

          const lastPoint = trajectoryPoints[trajectoryPoints.length - 1]!;
          const lastProj = project(lastPoint.x, lastPoint.y, 0.02);
          if (lastProj) {
            const pulse = 1 + Math.sin(t * 4) * 0.18;
            ctx.strokeStyle = '#F43F5E';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(lastProj.x, lastProj.y, Math.max(5, lastProj.scale * 0.15) * pulse, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = 'rgba(244,63,94,0.4)';
            ctx.beginPath();
            ctx.arc(lastProj.x, lastProj.y, Math.max(3, lastProj.scale * 0.06), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Sort & render
      const renderables: { type: 'ball' | 'pin'; obj?: PinState; x: number; y: number; z: number; depth: number }[] = [];
      pins.forEach((p) => {
        if (p.isSwept) return;
        const proj = project(p.x, p.y, p.isKnockedDown ? 0.08 : 0);
        if (proj) renderables.push({ type: 'pin', obj: p, x: p.x, y: p.y, z: p.isKnockedDown ? 0.08 : 0, depth: proj.depth });
      });
      if (ball.isRolling || !isRolling) {
        const ballProj = project(ball.x, ball.y, ball.z);
        if (ballProj) renderables.push({ type: 'ball', x: ball.x, y: ball.y, z: ball.z, depth: ballProj.depth });
      }
      renderables.sort((a, b) => b.depth - a.depth);

      renderables.forEach((item) => {
        if (item.type === 'pin' && item.obj) {
          const pin = item.obj;
          const pBase = project(pin.x, pin.y, 0);
          if (!pBase) return;

          // Dynamic cast shadow (tilted when falling)
          const shadowScale = pin.isKnockedDown ? 1.7 : 1.0;
          const shadowY = pBase.y + (pin.isKnockedDown ? 3 : 2.5);
          ctx.fillStyle = 'rgba(0,0,0,0.5)';
          ctx.beginPath();
          ctx.ellipse(pBase.x, shadowY, Math.max(2.5, pBase.scale * 0.16 * shadowScale), Math.max(1.2, pBase.scale * 0.055 * shadowScale), 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          const pCenter = project(pin.x, pin.y, 0.2);
          if (pCenter) {
            ctx.translate(pCenter.x, pCenter.y);
            if (pin.isKnockedDown) {
              ctx.rotate(pin.rotX * 0.92);
              ctx.scale(1, 0.8);
            }

            const s = pCenter.scale * 0.42;
            const pinGrad = ctx.createLinearGradient(-0.14 * s, -0.55 * s, 0.14 * s, 0.55 * s);
            pinGrad.addColorStop(0, '#f8fafc');
            pinGrad.addColorStop(0.4, '#ffffff');
            pinGrad.addColorStop(0.72, '#f1f5f9');
            pinGrad.addColorStop(1, '#cbd5e1');
            ctx.fillStyle = pinGrad;

            ctx.beginPath();
            ctx.moveTo(-0.17 * s, 0.52 * s);
            ctx.bezierCurveTo(0.38 * s, 0.52 * s, 0.34 * s, 0.12 * s, 0.14 * s, -0.12 * s);
            ctx.bezierCurveTo(0.09 * s, -0.22 * s, 0.13 * s, -0.38 * s, 0.11 * s, -0.46 * s);
            ctx.arc(0, -0.48 * s, 0.105 * s, 0, Math.PI, true);
            ctx.bezierCurveTo(-0.13 * s, -0.38 * s, -0.09 * s, -0.22 * s, -0.14 * s, -0.12 * s);
            ctx.bezierCurveTo(-0.34 * s, 0.12 * s, -0.38 * s, 0.52 * s, -0.17 * s, 0.52 * s);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = 'rgba(0,0,0,0.1)';
            ctx.beginPath();
            ctx.ellipse(0.055 * s, 0, 0.08 * s, 0.38 * s, 0, 0, Math.PI * 2);
            ctx.fill();

            // Red neck bands + top ring
            ctx.fillStyle = alleyTheme.lighting === 'cosmic' ? '#22D3EE' : '#DC2626';
            ctx.fillRect(-0.095 * s, -0.34 * s, 0.19 * s, 0.045 * s);
            ctx.fillRect(-0.085 * s, -0.27 * s, 0.17 * s, 0.035 * s);
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(-0.07 * s, -0.51 * s, 0.14 * s, 0.025 * s);
          }
          ctx.restore();
        } else if (item.type === 'ball') {
          const bProj = project(ball.x, ball.y, ball.z);
          if (!bProj) return;

          const pShadow = project(ball.x, ball.y, 0);
          if (pShadow) {
            const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
            const shadowLen = Math.min(1.9, 0.85 + speed * 0.09);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
            ctx.beginPath();
            ctx.ellipse(pShadow.x, pShadow.y, Math.max(6, pShadow.scale * 0.27), Math.max(2.5, pShadow.scale * 0.085 * shadowLen), 0, 0, Math.PI * 2);
            ctx.fill();
          }

          const bRadiusPx = Math.max(8, bProj.scale * ball.radius);
          ctx.save();
          ctx.translate(bProj.x, bProj.y);

          const rollAngle = (ball.y * 5.8) + (ball.x * 2.3) + (ball.spin * 0.023);
          ctx.rotate(rollAngle);

          // Strong bloom glow
          if (isHighQuality) {
            ctx.globalCompositeOperation = 'lighter';
            const glowGrad = ctx.createRadialGradient(0, 0, bRadiusPx * 0.72, 0, 0, bRadiusPx * 1.7);
            glowGrad.addColorStop(0, ballSpec.color2 ? ballSpec.color2 + 'AA' : '#FFFFFF55');
            glowGrad.addColorStop(1, 'transparent');
            ctx.fillStyle = glowGrad;
            ctx.beginPath();
            ctx.arc(0, 0, bRadiusPx * 1.7, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalCompositeOperation = 'source-over';
          }

          const bGrad = ctx.createRadialGradient(-bRadiusPx * 0.32, -bRadiusPx * 0.32, bRadiusPx * 0.12, 0, 0, bRadiusPx);
          bGrad.addColorStop(0, ballSpec.color2 || '#60A5FA');
          bGrad.addColorStop(0.48, ballSpec.color);
          bGrad.addColorStop(1, '#09090B');
          ctx.fillStyle = bGrad;
          ctx.beginPath();
          ctx.arc(0, 0, bRadiusPx, 0, Math.PI * 2);
          ctx.fill();

          ctx.clip();

          // Patterns
          if (ballSpec.pattern === 'swirl') {
            ctx.fillStyle = ballSpec.color2 || '#FFFFFF';
            ctx.beginPath();
            ctx.ellipse(0, 0, bRadiusPx * 0.8, bRadiusPx * 0.18, Math.PI / 4, 0, Math.PI * 2);
            ctx.fill();
          } else if (ballSpec.pattern === 'fire') {
            ctx.fillStyle = '#FDE047';
            ctx.beginPath();
            ctx.moveTo(-bRadiusPx, 0);
            ctx.quadraticCurveTo(0, -bRadiusPx * 0.8, bRadiusPx, 0);
            ctx.quadraticCurveTo(0, bRadiusPx * 0.8, -bRadiusPx, 0);
            ctx.fill();
          } else if (ballSpec.pattern === 'glitter') {
            ctx.fillStyle = '#FEF3C7';
            for (let s = 0; s < 9; s++) {
              ctx.beginPath();
              ctx.arc((s - 4) * bRadiusPx * 0.2, Math.sin(s * 2.6) * bRadiusPx * 0.32, 1.9, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (ballSpec.pattern === 'galaxy') {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(-bRadiusPx * 0.42, -bRadiusPx * 0.32, 2.8, 2.8);
            ctx.fillRect(bRadiusPx * 0.28, bRadiusPx * 0.38, 4, 4);
            ctx.fillRect(bRadiusPx * 0.18, -bRadiusPx * 0.52, 2.8, 2.8);
            ctx.fillRect(-bRadiusPx * 0.18, bRadiusPx * 0.2, 2.2, 2.2);
          } else if (ballSpec.pattern === 'neon') {
            ctx.strokeStyle = ballSpec.color2 || '#10B981';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(0, 0, bRadiusPx * 0.58, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0, 0, bRadiusPx * 0.3, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Finger holes
          ctx.fillStyle = 'rgba(0,0,0,0.78)';
          ctx.beginPath();
          ctx.arc(-bRadiusPx * 0.2, -bRadiusPx * 0.16, bRadiusPx * 0.085, 0, Math.PI * 2);
          ctx.arc(bRadiusPx * 0.2, -bRadiusPx * 0.16, bRadiusPx * 0.085, 0, Math.PI * 2);
          ctx.arc(0, bRadiusPx * 0.18, bRadiusPx * 0.095, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();

          // Strong specular
          ctx.fillStyle = 'rgba(255,255,255,0.58)';
          ctx.beginPath();
          ctx.ellipse(bProj.x - bRadiusPx * 0.34, bProj.y - bRadiusPx * 0.34, bRadiusPx * 0.3, bRadiusPx * 0.15, -Math.PI / 4, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Impact particles + dust
      if (impactParticles.length > 0 && isMediumQuality) {
        setImpactParticles((prev) =>
          prev
            .map((sp) => {
              const spProj = project(sp.x, sp.y, 0.3);
              if (spProj) {
                ctx.fillStyle = sp.color;
                ctx.globalAlpha = sp.life;
                ctx.beginPath();
                ctx.arc(spProj.x, spProj.y, Math.max(1.5, spProj.scale * sp.size * sp.life), 0, Math.PI * 2);
                ctx.fill();
                if (isHighQuality) {
                  ctx.globalCompositeOperation = 'lighter';
                  ctx.globalAlpha = sp.life * 0.25;
                  ctx.beginPath();
                  ctx.arc(spProj.x, spProj.y, Math.max(3, spProj.scale * sp.size * sp.life * 1.95), 0, Math.PI * 2);
                  ctx.fill();
                  ctx.globalCompositeOperation = 'source-over';
                }
                ctx.globalAlpha = 1;
              }
              return { ...sp, x: sp.x + sp.vx * 0.016, y: sp.y + sp.vy * 0.016, vy: sp.vy + 0.55 * 0.016, life: sp.life - 0.028 };
            })
            .filter((sp) => sp.life > 0)
        );
      }

      if (impactParticles.length > 0 && shakeRef.current === 0 && isRolling) {
        const recentBig = impactParticles.some((p) => p.size > 0.03);
        if (recentBig) shakeRef.current = 5;
      }

      ctx.restore();
      animationFrameId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animationFrameId);
  }, [ball, pins, alleyTheme, ballSpec, isRolling, cameraView, impactParticles.length, trajectoryPoints, graphicsQuality, ballTrail.length]);

  useEffect(() => {
    (window as unknown as { __bowlingAddParticles?: (x: number, y: number, count: number, intensity?: number) => void }).__bowlingAddParticles = (x: number, y: number, count: number, intensity = 1) => {
      const newParticles = Array.from({ length: count }).map(() => ({
        x, y,
        vx: (Math.random() - 0.5) * 3.3 * intensity,
        vy: (Math.random() - 0.5) * 3.3 * intensity - 1.35,
        color: ['#F59E0B', '#F97316', '#EF4444', '#FBBF24', '#FFFFFF'][Math.floor(Math.random() * 5)],
        life: 0.88 + Math.random() * 0.6,
        size: 0.022 + Math.random() * 0.042 * intensity
      }));
      setImpactParticles((prev) => [...prev, ...newParticles].slice(-120));
    };
    return () => { delete (window as unknown as { __bowlingAddParticles?: (x: number, y: number, count: number, intensity?: number) => void }).__bowlingAddParticles; };
  }, []);

  return (
    <div className="relative w-full h-[50vh] sm:h-[62vh] rounded-3xl overflow-hidden shadow-2xl border-4 border-slate-800 bg-slate-950 flex items-center justify-center">
      <canvas
        ref={canvasRef}
        className="w-full h-full block cursor-crosshair touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        onDoubleClick={() => !isRolling && onThrowBall()}
      />

      {announcement && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/40 backdrop-blur-sm z-30 pointer-events-none animate-scale-up">
          <div className="text-center p-8 bg-slate-900/90 border-2 border-amber-400 rounded-3xl shadow-2xl max-w-xl mx-4 transform rotate-1">
            <h2 className={`text-5xl sm:text-7xl font-black uppercase tracking-tight bg-gradient-to-r ${announcement.color} bg-clip-text text-transparent drop-shadow-lg animate-bounce`}>
              {announcement.text}
            </h2>
            <p className="text-lg sm:text-xl font-bold text-slate-200 mt-2">{announcement.subtext}</p>
          </div>
        </div>
      )}

      {!isRolling && (
        <div className="absolute top-4 left-4 bg-slate-900/80 backdrop-blur-md p-3 rounded-2xl border border-slate-800 text-white text-xs font-mono space-y-1 z-20 pointer-events-none shadow">
          <div className="text-amber-400 font-bold uppercase mb-1">Radar de Visée Prêt</div>
          <div>Position : {shot.startPosition > 0 ? `Droite ${Math.round(shot.startPosition * 10)}` : shot.startPosition < 0 ? `Gauche ${Math.abs(Math.round(shot.startPosition * 10))}` : 'Centre'}</div>
          <div>Angle : {shot.aimAngle}°</div>
          <div>Effet : {Math.round(shot.spin)}%</div>
        </div>
      )}

      {!isRolling && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-slate-900/75 backdrop-blur-md px-4 py-2 rounded-2xl border border-slate-700 text-white text-[11px] font-semibold z-20 pointer-events-none shadow-xl text-center max-w-[90%]">
          <span className="hint-fine">Souris : glissez en bas pour la position, au centre pour viser, en haut pour l'effet. Double-clic pour lancer.</span>
          <span className="hint-coarse">Glissez pour viser et régler l'effet. Touchez deux fois pour lancer.</span>
        </div>
      )}
    </div>
  );
};
