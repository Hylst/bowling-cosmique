import { BallSpec, AlleyTheme, SplitChallenge, DifficultyConfig } from '../types/bowling';

export const BOWLING_BALLS: BallSpec[] = [
  {
    id: 'house-blue',
    name: 'Boule Standard (Bleue)',
    weight: 12,
    speedBonus: 0,
    hookPotential: 0.1,
    color: '#2563EB',
    pattern: 'solid',
    price: 0,
    unlocked: true
  },
  {
    id: 'house-red',
    name: 'Boule Standard (Rouge)',
    weight: 10,
    speedBonus: 0.1,
    hookPotential: 0.1,
    color: '#DC2626',
    pattern: 'solid',
    price: 0,
    unlocked: true
  },
  {
    id: 'retro-swirl',
    name: 'Tempête Pourpre',
    weight: 14,
    speedBonus: 0.2,
    hookPotential: 0.6,
    color: '#7C3AED',
    color2: '#EC4899',
    pattern: 'swirl',
    price: 150,
    unlocked: false
  },
  {
    id: 'gold-roller',
    name: 'Rouleau d\'Or',
    weight: 16,
    speedBonus: 0.4,
    hookPotential: 0.4,
    color: '#EAB308',
    color2: '#CA8A04',
    pattern: 'glitter',
    price: 300,
    unlocked: false
  },
  {
    id: 'fire-blaster',
    name: 'Inferno Réactive',
    weight: 15,
    speedBonus: 0.5,
    hookPotential: 0.9,
    color: '#EA580C',
    color2: '#FDE047',
    pattern: 'fire',
    price: 500,
    unlocked: false
  },
  {
    id: 'cyber-neon',
    name: 'Cyberpunk Matrix',
    weight: 14,
    speedBonus: 0.6,
    hookPotential: 0.85,
    color: '#06B6D4',
    color2: '#10B981',
    pattern: 'neon',
    price: 750,
    unlocked: false
  },
  {
    id: 'galaxy-void',
    name: 'Nébuleuse Cosmique 300',
    weight: 16,
    speedBonus: 0.8,
    hookPotential: 1.0,
    color: '#0F172A',
    color2: '#A855F7',
    pattern: 'galaxy',
    price: 1200,
    unlocked: false
  }
];

export const ALLEY_THEMES: AlleyTheme[] = [
  {
    id: 'classic-wood',
    name: 'Chêne Massif Classique',
    laneColor: '#D97706',
    gutterColor: '#334155',
    pinDeckColor: '#1E293B',
    lighting: 'classic',
    wallColor: '#0F172A',
    unlocked: true,
    price: 0
  },
  {
    id: 'cosmic-neon',
    name: 'Cosmic Bowling 80\'s',
    laneColor: '#312E81',
    gutterColor: '#1E1B4B',
    pinDeckColor: '#06B6D4',
    lighting: 'cosmic',
    wallColor: '#09090B',
    unlocked: false,
    price: 400
  },
  {
    id: 'cyber-alley',
    name: 'Allée Cyberpunk Néon',
    laneColor: '#065F46',
    gutterColor: '#04052E',
    pinDeckColor: '#10B981',
    lighting: 'neon',
    wallColor: '#020617',
    unlocked: false,
    price: 800
  },
  {
    id: 'starlight-lounge',
    name: 'Salon VIP Starlight',
    laneColor: '#831843',
    gutterColor: '#18181B',
    pinDeckColor: '#F43F5E',
    lighting: 'luxury',
    wallColor: '#27272A',
    unlocked: false,
    price: 1500
  }
];

export const SPLIT_CHALLENGES: SplitChallenge[] = [
  {
    id: 'split-7-10',
    name: 'Le Split 7-10',
    description: 'Le split le plus redouté du bowling. Les deux quilles d\'angle sont extrêmement éloignées !',
    difficulty: 'Légendaire',
    activePins: [7, 10],
    pointsEarned: 500,
    completed: false
  },
  {
    id: 'split-big-four',
    name: 'Le Big Four (4-6-7-10)',
    description: 'Quatre quilles écartées sur les deux rangées arrière. Nécessite un tir de banque ultra-précis.',
    difficulty: 'Légendaire',
    activePins: [4, 6, 7, 10],
    pointsEarned: 600,
    completed: false
  },
  {
    id: 'split-baby',
    name: 'Baby Split (2-7)',
    description: 'Glissez la boule entre les deux ou faites ricocher la 2 dans la 7.',
    difficulty: 'Facile',
    activePins: [2, 7],
    pointsEarned: 100,
    completed: false
  },
  {
    id: 'split-3-10',
    name: 'Baby Split (3-10)',
    description: 'L\'équivalent droitier du split 2-7.',
    difficulty: 'Facile',
    activePins: [3, 10],
    pointsEarned: 100,
    completed: false
  },
  {
    id: 'split-5-7',
    name: 'Le Split 5-7',
    description: 'Frappez la quille centrale 5 sur le côté droit pour la faire glisser vers la 7.',
    difficulty: 'Moyen',
    activePins: [5, 7],
    pointsEarned: 200,
    completed: false
  },
  {
    id: 'split-greek-church',
    name: 'Église Grecque (4-6-7-8-10)',
    description: 'Trois quilles d\'un côté, deux de l\'autre. Un spectacle majestueux et terrifiant.',
    difficulty: 'Difficile',
    activePins: [4, 6, 7, 8, 10],
    pointsEarned: 400,
    completed: false
  },
  {
    id: 'split-sour-apple',
    name: 'Pomme Sure (5-7-10)',
    description: 'Le Lys. Frappez la 5 parfaitement de face pour la diviser à gauche ET à droite dans les deux coins !',
    difficulty: 'Légendaire',
    activePins: [5, 7, 10],
    pointsEarned: 750,
    completed: false
  },
  {
    id: 'split-bucket',
    name: 'Le Seau (2-4-5-8)',
    description: 'Un groupe en diamant sur le côté gauche.',
    difficulty: 'Moyen',
    activePins: [2, 4, 5, 8],
    pointsEarned: 150,
    completed: false
  }
];

export const PIN_POSITIONS: { id: number; x: number; y: number }[] = [
  { id: 1, x: 0, y: 18.5 },
  { id: 2, x: -0.16, y: 18.78 },
  { id: 3, x: 0.16, y: 18.78 },
  { id: 4, x: -0.32, y: 19.06 },
  { id: 5, x: 0, y: 19.06 },
  { id: 6, x: 0.32, y: 19.06 },
  { id: 7, x: -0.48, y: 19.34 },
  { id: 8, x: -0.16, y: 19.34 },
  { id: 9, x: 0.16, y: 19.34 },
  { id: 10, x: 0.48, y: 19.34 }
];

// Configuration des niveaux de difficulté progressive
export const DIFFICULTY_LEVELS: DifficultyConfig[] = [
  {
    level: 'rookie',
    label: 'Débutant',
    description: 'Gouttières réduites, friction précoce, quilles légères. Parfait pour apprendre.',
    gutterWidthMultiplier: 0.4,
    oilPatternLength: 8,
    pinWeightMultiplier: 0.7,
    hookReduction: 0,
    powerLimit: 100,
    coinsMultiplier: 0.6
  },
  {
    level: 'amateur',
    label: 'Amateur',
    description: 'Conditions standards de bowling. Équilibre parfait pour progresser.',
    gutterWidthMultiplier: 1.0,
    oilPatternLength: 11.5,
    pinWeightMultiplier: 1.0,
    hookReduction: 0,
    powerLimit: 100,
    coinsMultiplier: 1.0
  },
  {
    level: 'pro',
    label: 'Professionnel',
    description: 'Gouttières élargies, zone de friction réduite. Exige une précision redoutable.',
    gutterWidthMultiplier: 1.4,
    oilPatternLength: 13.5,
    pinWeightMultiplier: 1.3,
    hookReduction: 0.2,
    powerLimit: 92,
    coinsMultiplier: 2.0
  },
  {
    level: 'legendaire',
    label: 'Légendaire',
    description: 'Conditions extrêmes de tournoi mondial. Seuls les maîtres survivent.',
    gutterWidthMultiplier: 1.8,
    oilPatternLength: 15,
    pinWeightMultiplier: 1.7,
    hookReduction: 0.4,
    powerLimit: 85,
    coinsMultiplier: 3.5
  }
];
