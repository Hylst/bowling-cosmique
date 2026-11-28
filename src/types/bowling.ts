export type GameMode = 'classic' | 'splits' | 'rush' | 'practice';
export type DifficultyLevel = 'rookie' | 'amateur' | 'pro' | 'legendaire';

export interface BallSpec {
  id: string;
  name: string;
  weight: number; // en lbs (10 - 16)
  speedBonus: number;
  hookPotential: number; // 0.1 (plastique) à 1.0 (résine réactive)
  color: string;
  pattern: 'solid' | 'swirl' | 'glitter' | 'galaxy' | 'fire' | 'neon';
  color2?: string;
  price: number;
  unlocked: boolean;
}

export interface AlleyTheme {
  id: string;
  name: string;
  laneColor: string;
  gutterColor: string;
  pinDeckColor: string;
  lighting: 'classic' | 'cosmic' | 'neon' | 'luxury';
  wallColor: string;
  unlocked: boolean;
  price: number;
}

export interface Player {
  id: string;
  name: string;
  avatar: string;
  selectedBallId: string;
  score: number;
  frames: Frame[];
}

export interface Frame {
  frameIndex: number; // 1 à 10
  rolls: (number | 'X' | '/')[]; // Jusqu'à 2 lancers pour les frames 1-9, jusqu'à 3 pour la frame 10
  score: number;
  runningTotal: number;
  isSplit?: boolean;
}

export interface PinState {
  id: number; // 1 à 10
  x: number; // mètres du centre de la piste (-1.0 à 1.0)
  y: number; // mètres depuis la ligne de faute (0 à 20)
  vx: number;
  vy: number;
  rotX: number; // inclinaison avant/arrière en radians
  rotY: number; // inclinaison côté
  omegaX: number; // vitesse angulaire
  omegaY: number;
  omegaZ: number;
  isKnockedDown: boolean;
  isSwept: boolean;
}

export interface BallPhysicsState {
  x: number;
  y: number;
  z: number; // hauteur au-dessus de la piste
  vx: number;
  vy: number;
  vz: number;
  spin: number; // vitesse angulaire pour le hook
  radius: number;
  weightKg: number;
  isRolling: boolean;
}

export interface ShotParameters {
  startPosition: number; // -0.8 à 0.8 (gauche/droite sur la piste)
  aimAngle: number; // -15 à 15 degrés
  power: number; // 0 à 100
  spin: number; // -100 (hook gauche fort) à 100 (hook droit fort)
}

export interface SplitChallenge {
  id: string;
  name: string;
  description: string;
  difficulty: 'Facile' | 'Moyen' | 'Difficile' | 'Légendaire';
  activePins: number[]; // ex. [7, 10] pour le split 7-10
  pointsEarned: number;
  completed: boolean;
}

export interface GameStats {
  gamesPlayed: number;
  highestScore: number;
  totalStrikes: number;
  totalSpares: number;
  splitConversions: number;
  totalFrames: number;
  perfectGames: number;
  coins: number;
}

export type CameraView = 'bowler' | 'ball' | 'overhead' | 'side';

export interface ThrowRecord {
  ballState: BallPhysicsState;
  pins: PinState[];
}

// Configuration de difficulté progressive
export interface DifficultyConfig {
  level: DifficultyLevel;
  label: string;
  description: string;
  gutterWidthMultiplier: number; // >1 = gouttières plus larges
  oilPatternLength: number; // où commence la friction (mètres)
  pinWeightMultiplier: number; // >1 = quilles plus lourdes
  hookReduction: number; // 0 à 1 : réduction du hook
  powerLimit: number; // limite de puissance max
  coinsMultiplier: number; // multiplicateur de gains
}
