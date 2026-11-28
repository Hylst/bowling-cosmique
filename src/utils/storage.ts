import { BallSpec, AlleyTheme, GameStats } from '../types/bowling';
import { BOWLING_BALLS, ALLEY_THEMES } from './constants';

const STATS_KEY = 'bowling_game_stats_v1';
const UNLOCKED_BALLS_KEY = 'bowling_unlocked_balls_v1';
const UNLOCKED_THEMES_KEY = 'bowling_unlocked_themes_v1';
const SELECTED_BALL_KEY = 'bowling_selected_ball_v1';
const SELECTED_THEME_KEY = 'bowling_selected_theme_v1';

export function getStats(): GameStats {
  if (typeof window === 'undefined') {
    return { gamesPlayed: 0, highestScore: 0, totalStrikes: 0, totalSpares: 0, splitConversions: 0, totalFrames: 0, perfectGames: 0, coins: 500 };
  }
  const raw = localStorage.getItem(STATS_KEY);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      // return default
    }
  }
  return {
    gamesPlayed: 0,
    highestScore: 0,
    totalStrikes: 0,
    totalSpares: 0,
    splitConversions: 0,
    totalFrames: 0,
    perfectGames: 0,
    coins: 500 // Start with 500 coins so user can unlock items right away!
  };
}

export function saveStats(stats: GameStats): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  }
}

export function addCoins(amount: number): GameStats {
  const stats = getStats();
  stats.coins += amount;
  saveStats(stats);
  return stats;
}

export function getUnlockedBalls(): string[] {
  if (typeof window === 'undefined') return ['house-blue', 'house-red'];
  const raw = localStorage.getItem(UNLOCKED_BALLS_KEY);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      // default
    }
  }
  return ['house-blue', 'house-red'];
}

export function unlockBall(ballId: string): void {
  const list = getUnlockedBalls();
  if (!list.includes(ballId)) {
    list.push(ballId);
    if (typeof window !== 'undefined') {
      localStorage.setItem(UNLOCKED_BALLS_KEY, JSON.stringify(list));
    }
  }
}

export function getUnlockedThemes(): string[] {
  if (typeof window === 'undefined') return ['classic-wood'];
  const raw = localStorage.getItem(UNLOCKED_THEMES_KEY);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      // default
    }
  }
  return ['classic-wood'];
}

export function unlockTheme(themeId: string): void {
  const list = getUnlockedThemes();
  if (!list.includes(themeId)) {
    list.push(themeId);
    if (typeof window !== 'undefined') {
      localStorage.setItem(UNLOCKED_THEMES_KEY, JSON.stringify(list));
    }
  }
}

export function getSelectedBall(): BallSpec {
  const id = typeof window !== 'undefined' ? localStorage.getItem(SELECTED_BALL_KEY) || 'house-blue' : 'house-blue';
  return BOWLING_BALLS.find((b) => b.id === id) || BOWLING_BALLS[0];
}

export function setSelectedBall(ballId: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(SELECTED_BALL_KEY, ballId);
  }
}

export function getSelectedTheme(): AlleyTheme {
  const id = typeof window !== 'undefined' ? localStorage.getItem(SELECTED_THEME_KEY) || 'classic-wood' : 'classic-wood';
  return ALLEY_THEMES.find((t) => t.id === id) || ALLEY_THEMES[0];
}

export function setSelectedTheme(themeId: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(SELECTED_THEME_KEY, themeId);
  }
}
