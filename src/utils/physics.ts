import { BallPhysicsState, BallSpec, PinState, ShotParameters, DifficultyConfig } from '../types/bowling';
import { PIN_POSITIONS } from './constants';
import { soundEngine } from './audio';

const BALL_RADIUS = 0.21;
const PIN_RADIUS = 0.12;
const BALL_MASS = 7.0;
const PIN_MASS = 1.5;
const BASE_LANE_WIDTH_HALF = 0.54;

let activeDifficulty: DifficultyConfig | null = null;

export function setActiveDifficulty(config: DifficultyConfig | null) {
  activeDifficulty = config;
}

export function getActiveDifficulty(): DifficultyConfig | null {
  return activeDifficulty;
}

function getEffectiveGutterWidth(): number {
  if (!activeDifficulty) return 0.16;
  return 0.16 * activeDifficulty.gutterWidthMultiplier;
}

function getLaneWidthHalf(): number {
  return BASE_LANE_WIDTH_HALF;
}

function getGutterPosX(): number {
  return getLaneWidthHalf() + getEffectiveGutterWidth();
}

function getOilPatternEndY(): number {
  if (!activeDifficulty) return 11.5;
  return activeDifficulty.oilPatternLength;
}

function getEffectivePinMass(): number {
  if (!activeDifficulty) return PIN_MASS;
  return PIN_MASS * activeDifficulty.pinWeightMultiplier;
}

function getHookMultiplier(): number {
  if (!activeDifficulty) return 1.0;
  return 1.0 - activeDifficulty.hookReduction;
}

export function initPins(activePinIds: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]): PinState[] {
  return PIN_POSITIONS.map((p) => {
    const isActive = activePinIds.includes(p.id);
    return {
      id: p.id,
      x: p.x,
      y: p.y,
      vx: 0,
      vy: 0,
      rotX: 0,
      rotY: 0,
      omegaX: 0,
      omegaY: 0,
      omegaZ: 0,
      isKnockedDown: !isActive,
      isSwept: !isActive
    };
  });
}

export function initBall(shot: ShotParameters, ballSpec: BallSpec): BallPhysicsState {
  const maxPower = activeDifficulty?.powerLimit ?? 100;
  const effectivePower = Math.min(shot.power, maxPower);
  const baseSpeed = 6.0 + (effectivePower / 100) * 6.5 + ballSpec.speedBonus;
  const aimRad = (shot.aimAngle * Math.PI) / 180;

  return {
    x: shot.startPosition * 0.5,
    y: 0,
    z: BALL_RADIUS,
    vx: baseSpeed * Math.sin(aimRad),
    vy: baseSpeed * Math.cos(aimRad),
    vz: 0,
    spin: shot.spin * ballSpec.hookPotential * getHookMultiplier(),
    radius: BALL_RADIUS,
    weightKg: BALL_MASS + (ballSpec.weight - 14) * 0.3,
    isRolling: true
  };
}

export function stepSimulation(
  ball: BallPhysicsState,
  pins: PinState[],
  dt: number,
  onHit: (intensity: number) => void
): { ball: BallPhysicsState; pins: PinState[]; soundPlayed: boolean } {
  let soundPlayed = false;
  const laneHalf = getLaneWidthHalf();
  const gutterPos = getGutterPosX();
  const oilEndY = getOilPatternEndY();
  const effPinMass = getEffectivePinMass();

  // 1. Physique de la boule
  if (ball.isRolling) {
    const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);

    // Si la boule est très lente ou a dépassé la fosse, elle s'arrête
    if (ball.y > 21.5 || speed < 0.35) {
      ball.isRolling = false;
    } else if (Math.abs(ball.x) > laneHalf && ball.y < 20) {
      // Gouttière : la boule tombe et freine fort
      const side = ball.x < 0 ? -1 : 1;
      ball.x = side * gutterPos;
      ball.vx *= 0.7;
      ball.vy *= 0.985; // friction de gouttière
      ball.spin *= 0.9;
      if (ball.z >= BALL_RADIUS) {
        ball.z = BALL_RADIUS - 0.08;
        soundEngine.playGutter();
      }
      // Arrêt forcé en gouttière après un moment
      if (ball.y > 16 || speed < 1.2) {
        ball.isRolling = false;
      }
    } else {
      // Sur la piste : hook selon le pattern d'huile
      const isBackend = ball.y > oilEndY && ball.y < 19.5;
      const hookForce = isBackend ? 0.009 : 0.0014;
      const ax = ball.spin * hookForce * (ball.vy / 8);
      ball.vx += ax * dt;
      ball.vy *= 1 - 0.008 * dt; // friction de roulis
      ball.vx *= 1 - 0.008 * dt;
    }

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.z += ball.vz * dt;
  }

  // 2. Collisions Boule <-> Quilles
  if (ball.isRolling && Math.abs(ball.x) <= laneHalf + 0.1) {
    for (let i = 0; i < pins.length; i++) {
      const pin = pins[i];
      if (pin.isSwept) continue;

      const dx = pin.x - ball.x;
      const dy = pin.y - ball.y;
      const distSq = dx * dx + dy * dy;
      const minDist = ball.radius + PIN_RADIUS;

      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq) || 0.001;
        const nx = dx / dist;
        const ny = dy / dist;

        const rvx = pin.vx - ball.vx;
        const rvy = pin.vy - ball.vy;
        const velAlongNormal = rvx * nx + rvy * ny;

        if (velAlongNormal < 0) {
          const restitution = 0.82;
          const impulse = (-(1 + restitution) * velAlongNormal) / (1 / ball.weightKg + 1 / effPinMass);

          const impX = (impulse * nx) / effPinMass;
          const impY = (impulse * ny) / effPinMass;

          pin.vx += impX;
          pin.vy += impY;

          ball.vx -= (impulse * nx) / ball.weightKg;
          ball.vy -= (impulse * ny) / ball.weightKg;

          // Rotation spectaculaire de la quille
          pin.omegaX += impY * 22;
          pin.omegaY += impX * 22;
          pin.omegaZ += (Math.random() - 0.5) * 30;

          pin.isKnockedDown = true;

          const hitIntensity = Math.sqrt(impX * impX + impY * impY);
          onHit(hitIntensity);
          soundPlayed = true;
        }
      }
    }
  }

  // 3. Collisions Quille <-> Quille
  for (let i = 0; i < pins.length; i++) {
    const p1 = pins[i];
    if (p1.isSwept) continue;

    for (let j = i + 1; j < pins.length; j++) {
      const p2 = pins[j];
      if (p2.isSwept) continue;

      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const distSq = dx * dx + dy * dy;
      const minDist = PIN_RADIUS * 2;

      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq) || 0.001;
        const nx = dx / dist;
        const ny = dy / dist;

        const rvx = p2.vx - p1.vx;
        const rvy = p2.vy - p1.vy;
        const velAlongNormal = rvx * nx + rvy * ny;

        if (velAlongNormal < 0) {
          const restitution = 0.8;
          const impulse = (-(1 + restitution) * velAlongNormal) / (1 / effPinMass + 1 / effPinMass);

          const impX = impulse * nx;
          const impY = impulse * ny;

          p1.vx -= impX;
          p1.vy -= impY;
          p2.vx += impX;
          p2.vy += impY;

          p1.omegaX -= impY * 14;
          p1.omegaY -= impX * 14;
          p2.omegaX += impY * 14;
          p2.omegaY += impX * 14;

          p1.isKnockedDown = true;
          p2.isKnockedDown = true;

          if (Math.random() < 0.45) {
            onHit(impulse * 2.2);
          }
        }
      }
    }
  }

  // 4. Mouvement des quilles et limites
  for (let i = 0; i < pins.length; i++) {
    const pin = pins[i];
    if (pin.isSwept) continue;

    pin.x += pin.vx * dt;
    pin.y += pin.vy * dt;
    pin.rotX += pin.omegaX * dt;
    pin.rotY += pin.omegaY * dt;

    // Friction plus forte pour éviter les micro-mouvements infinis
    pin.vx *= 1 - 4.2 * dt;
    pin.vy *= 1 - 4.2 * dt;
    pin.omegaX *= 1 - 3.0 * dt;
    pin.omegaY *= 1 - 3.0 * dt;
    pin.omegaZ *= 1 - 3.0 * dt;

    const speedSq = pin.vx * pin.vx + pin.vy * pin.vy;
    if (speedSq > 0.05) {
      pin.isKnockedDown = true;
      pin.rotX += pin.vy * 0.9 * dt;
      pin.rotY += pin.vx * 0.9 * dt;
    }

    if (Math.abs(pin.rotX) > 1.0 || Math.abs(pin.rotY) > 1.0) {
      pin.isKnockedDown = true;
    }

    // Rebond contre les murs du pin deck
    if (pin.y > 17.5 && Math.abs(pin.x) > laneHalf + 0.05) {
      pin.x = pin.x < 0 ? -(laneHalf + 0.05) : laneHalf + 0.05;
      pin.vx *= -0.65;
      pin.omegaY += pin.vx * 12;
      onHit(Math.abs(pin.vx));
    }

    // Quilles tombant dans la fosse
    if (pin.y > 20.3) {
      pin.vy *= 0.7;
      pin.rotX = Math.PI / 2;
    }
  }

  return { ball, pins, soundPlayed };
}

// Vérifie si la scène est stabilisée (pour arrêter la simulation)
export function isSceneSettled(ball: BallPhysicsState, pins: PinState[]): boolean {
  if (ball.isRolling) return false;

  const flyingPins = pins.filter((p) => !p.isSwept);
  if (flyingPins.length === 0) return true;

  return flyingPins.every((p) => {
    const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
    const spin = Math.sqrt(p.omegaX * p.omegaX + p.omegaY * p.omegaY + p.omegaZ * p.omegaZ);
    return speed < 0.18 && spin < 0.5;
  });
}
