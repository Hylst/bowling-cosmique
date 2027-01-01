import { useState, useRef, useCallback, useEffect } from 'react';
import { GameMode, Player, PinState, BallPhysicsState, ShotParameters, BallSpec, AlleyTheme, SplitChallenge, ThrowRecord, GameStats, DifficultyLevel } from './types/bowling';
import { initPins, initBall, stepSimulation, setActiveDifficulty, isSceneSettled } from './utils/physics';
import { calculateScores, getThrowAnnouncement, detectSplit } from './utils/scoring';
import { getStats, saveStats, getSelectedBall, getSelectedTheme } from './utils/storage';
import { soundEngine } from './utils/audio';
import { BOWLING_BALLS, DIFFICULTY_LEVELS } from './utils/constants';

import { Navbar } from './components/Navbar';
import { ProShop } from './components/ProShop';
import { Scoreboard } from './components/Scoreboard';
import { ControlsHUD } from './components/ControlsHUD';
import { LaneCanvas } from './components/LaneCanvas';
import { SplitChallenges } from './components/SplitChallenges';
import { RushMode } from './components/RushMode';
import { MatchSummary } from './components/MatchSummary';
import { StatsModal } from './components/StatsModal';
import { ReplayOverlay } from './components/ReplayOverlay';
import { Settings } from './components/Settings';
import { KeyboardHints } from './components/KeyboardHints';
import { UserPlus, Play, Users, Trash2, RefreshCw, Film } from 'lucide-react';

export function App() {
  // === ÉTAT GLOBAL ===
  const [stats, setStats] = useState<GameStats>(getStats());
  const [selectedBall, setSelectedBall] = useState<BallSpec>(getSelectedBall());
  const [selectedTheme, setSelectedTheme] = useState<AlleyTheme>(getSelectedTheme());
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [difficultyLevel, setDifficultyLevel] = useState<DifficultyLevel>('amateur');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Paramètres utilisateur
  const [musicVolume, setMusicVolume] = useState<number>(0.18);
  const [effectsVolume, setEffectsVolume] = useState<number>(0.65);
  const [graphicsQuality, setGraphicsQuality] = useState<'bas' | 'moyen' | 'eleve'>('eleve');
  const [showKeyboardHints, setShowKeyboardHints] = useState<boolean>(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  const [isShopOpen, setIsShopOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);

  const [currentMode, setCurrentMode] = useState<GameMode>('classic');
  const [isMatchSetup, setIsMatchSetup] = useState(true);
  const [players, setPlayers] = useState<Player[]>([
    { id: 'p1', name: 'Joueur 1', avatar: '🎳', selectedBallId: selectedBall.id, score: 0, frames: [] },
    { id: 'p2', name: 'Bot Bowling', avatar: '🤖', selectedBallId: 'fire-blaster', score: 0, frames: [] }
  ]);
  const [newPlayerName, setNewPlayerName] = useState('');

  const [activePlayerIndex, setActivePlayerIndex] = useState(0);
  const [currentFrameIndex, setCurrentFrameIndex] = useState(1);
  const [rawRollsHistory, setRawRollsHistory] = useState<{ [playerId: string]: number[] }>({ p1: [], p2: [] });
  const [frameSplits, setFrameSplits] = useState<{ [playerId: string]: boolean[] }>({ p1: [], p2: [] });
  const [currentRollInFrame, setCurrentRollInFrame] = useState(1);
  const [pinsKnockedSoFarInFrame, setPinsKnockedSoFarInFrame] = useState(0);

  const [pins, setPins] = useState<PinState[]>(() => initPins());
  const [ball, setBall] = useState<BallPhysicsState>({ x: 0, y: 0, z: 0.22, vx: 0, vy: 0, vz: 0, spin: 0, radius: 0.21, weightKg: 7, isRolling: false });
  const [isRolling, setIsRolling] = useState(false);
  const [shot, setShot] = useState<ShotParameters>({ startPosition: 0, aimAngle: 0, power: 75, spin: 0 });
  const [cameraView, setCameraView] = useState<'bowler' | 'ball' | 'overhead'>('bowler');

  const [announcement, setAnnouncement] = useState<{ text: string; subtext: string; color: string } | null>(null);
  const [showMatchSummary, setShowMatchSummary] = useState(false);
  const [matchSummaryCoins, setMatchSummaryCoins] = useState(0);

  const [replayBuffer, setReplayBuffer] = useState<ThrowRecord[]>([]);
  const [isReplayOpen, setIsReplayOpen] = useState(false);
  const [hasRecentThrow, setHasRecentThrow] = useState(false);

  const [completedSplitIds, setCompletedSplitIds] = useState<string[]>([]);
  const [activeSplit, setActiveSplit] = useState<SplitChallenge | null>(null);

  const [isRushActive, setIsRushActive] = useState(false);
  const [rushTimeLeft, setRushTimeLeft] = useState(120);
  const [rushTotalPins, setRushTotalPins] = useState(0);
  const [rushStrikes, setRushStrikes] = useState(0);
  const [rushCombo, setRushCombo] = useState(0);
  const [rushHighScore, setRushHighScore] = useState(() =>
    typeof window !== 'undefined' ? parseInt(localStorage.getItem('bowling_rush_highscore') || '0') : 0
  );

  const simTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Appliquer la difficulté
  useEffect(() => {
    const diffConfig = DIFFICULTY_LEVELS.find(d => d.level === difficultyLevel) || null;
    setActiveDifficulty(diffConfig);
  }, [difficultyLevel]);

  // Appliquer les volumes
  useEffect(() => {
    soundEngine.setVolume(effectsVolume);
    soundEngine.setMusicVolume(musicVolume);
  }, [musicVolume, effectsVolume]);

  // Musique d'ambiance
  useEffect(() => {
    const startMusic = () => {
      if (!soundEngine.getMuted()) soundEngine.startAmbientMusic();
    };
    startMusic();
    const resumeAudio = () => {
      startMusic();
      window.removeEventListener('click', resumeAudio);
      window.removeEventListener('keydown', resumeAudio);
    };
    window.addEventListener('click', resumeAudio);
    window.addEventListener('keydown', resumeAudio);
    return () => {
      soundEngine.stopAmbientMusic();
      window.removeEventListener('click', resumeAudio);
      window.removeEventListener('keydown', resumeAudio);
    };
  }, []);

  // Auto-clear des annonces après 3 secondes maximum
  useEffect(() => {
    if (announcement) {
      const timer = setTimeout(() => {
        setAnnouncement(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [announcement]);

  // Auto-clear des annonces après 3 secondes
  useEffect(() => {
    if (announcement) {
      const timer = setTimeout(() => {
        setAnnouncement(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [announcement]);

  // Plein écran
  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
    else document.exitFullscreen();
  };

  // Gestion clavier globale
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'Escape') {
        if (isSettingsOpen) { setIsSettingsOpen(false); return; }
        if (isShopOpen) { setIsShopOpen(false); return; }
        if (isStatsOpen) { setIsStatsOpen(false); return; }
        if (isReplayOpen) { setIsReplayOpen(false); return; }
      }
      switch (e.key.toLowerCase()) {
        case 'c': setCameraView((prev) => (prev === 'bowler' ? 'ball' : prev === 'ball' ? 'overhead' : 'bowler')); break;
        case 'f': handleToggleFullscreen(); break;
        case 'm': handleToggleMute(); break;
        case 'r':
          if (currentMode === 'practice') {
            setPins(initPins());
            setAnnouncement({ text: 'QUILLES RÉINITIALISÉES', subtext: 'Configuration 10 quilles fraîche', color: 'from-blue-400 to-cyan-500' });
          }
          break;
        case 'arrowleft': setShot((s) => ({ ...s, startPosition: Math.max(-0.8, s.startPosition - 0.1) })); break;
        case 'arrowright': setShot((s) => ({ ...s, startPosition: Math.min(0.8, s.startPosition + 0.1) })); break;
        case 'arrowup': setShot((s) => ({ ...s, aimAngle: Math.max(-15, s.aimAngle - 1) })); break;
        case 'arrowdown': setShot((s) => ({ ...s, aimAngle: Math.min(15, s.aimAngle + 1) })); break;
        case 'a': setShot((s) => ({ ...s, spin: Math.max(-100, s.spin - 5) })); break;
        case 'd': setShot((s) => ({ ...s, spin: Math.min(100, s.spin + 5) })); break;
        case 'w': setShot((s) => ({ ...s, power: Math.min(100, s.power + 3) })); break;
        case 's': setShot((s) => ({ ...s, power: Math.max(20, s.power - 3) })); break;
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isSettingsOpen, isShopOpen, isStatsOpen, isReplayOpen, currentMode]);

  const updateCoins = useCallback((newCoins: number) => {
    setStats((prev) => { const next = { ...prev, coins: newCoins }; saveStats(next); return next; });
  }, []);

  const handleToggleMute = () => {
    const m = !isMuted; setIsMuted(m); soundEngine.setMuted(m);
  };

  const handleChangeCamera = () => {
    setCameraView((prev) => (prev === 'bowler' ? 'ball' : prev === 'ball' ? 'overhead' : 'bowler'));
  };

  const handleSelectDifficulty = (level: DifficultyLevel) => {
    soundEngine.playClick();
    setDifficultyLevel(level);
  };

  const handleAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlayerName.trim() || players.length >= 4) return;
    const avatars = ['🎳', '🤖', '⚡', '✨', '🔥', '🌟', '🦄', '🎯'];
    const id = `p_${Date.now()}`;
    setPlayers((prev) => [...prev, { id, name: newPlayerName.trim(), avatar: avatars[players.length] || '😎', selectedBallId: selectedBall.id, score: 0, frames: [] }]);
    setRawRollsHistory((prev) => ({ ...prev, [id]: [] }));
    setFrameSplits((prev) => ({ ...prev, [id]: [] }));
    setNewPlayerName('');
  };

  const handleRemovePlayer = (id: string) => {
    if (players.length <= 1) return;
    setPlayers((prev) => prev.filter((p) => p.id !== id));
    setRawRollsHistory((prev) => { const next = { ...prev }; delete next[id]; return next; });
  };

  const handleStartClassicMatch = () => {
    window.scrollTo(0, 0);
    setIsMatchSetup(false);
    setActivePlayerIndex(0); setCurrentFrameIndex(1); setCurrentRollInFrame(1);
    setPinsKnockedSoFarInFrame(0); setAnnouncement(null); setShowMatchSummary(false); setHasRecentThrow(false);
    const initialRolls: { [key: string]: number[] } = {};
    const initialSplits: { [key: string]: boolean[] } = {};
    players.forEach((p) => { initialRolls[p.id] = []; initialSplits[p.id] = []; });
    setRawRollsHistory(initialRolls); setFrameSplits(initialSplits);
    setPlayers((prev) => prev.map((p) => ({ ...p, score: 0, frames: [] })));
    setPins(initPins());
  };

  const handleSelectMode = (mode: GameMode) => {
    soundEngine.playClick();
    window.scrollTo(0, 0);
    setCurrentMode(mode); setAnnouncement(null); setShowMatchSummary(false); setHasRecentThrow(false);
    if (simTimerRef.current) clearInterval(simTimerRef.current);
    setIsRolling(false);
    if (mode === 'classic') setIsMatchSetup(true);
    else if (mode === 'rush') { setIsRushActive(false); setRushTimeLeft(120); setRushTotalPins(0); setRushStrikes(0); setRushCombo(0); setPins(initPins()); }
    else if (mode === 'practice') setPins(initPins());
  };

  const handleStartRush = () => {
    soundEngine.playCheer(); setIsRushActive(true); setRushTimeLeft(120); setRushTotalPins(0); setRushStrikes(0); setRushCombo(0); setPins(initPins()); setShowMatchSummary(false);
  };

  const handleEndRush = useCallback(() => {
    setIsRushActive(false);
    soundEngine.playPinCrash(10);
    const comboBonus = rushCombo * 8;
    const coinsWon = rushTotalPins * 2 + rushStrikes * 15 + comboBonus;
    updateCoins(stats.coins + coinsWon);
    setMatchSummaryCoins(coinsWon);
    setStats((prev) => {
      const next = { ...prev, gamesPlayed: prev.gamesPlayed + 1, totalStrikes: prev.totalStrikes + rushStrikes, highestScore: Math.max(prev.highestScore, rushTotalPins) };
      saveStats(next); return next;
    });
    if (rushTotalPins > rushHighScore) { setRushHighScore(rushTotalPins); localStorage.setItem('bowling_rush_highscore', rushTotalPins.toString()); }
    setShowMatchSummary(true);
  }, [rushTotalPins, rushStrikes, rushCombo, stats.coins, rushHighScore, updateCoins]);

  const handleSelectSplit = (split: SplitChallenge) => {
    soundEngine.playClick(); setActiveSplit(split); setPins(initPins(split.activePins)); setAnnouncement(null); setHasRecentThrow(false);
  };

  // === LANCER DE LA BOULE ===
  const handleThrowBall = () => {
    if (isRolling) return;
    setIsRolling(true); setAnnouncement(null); setHasRecentThrow(false);
    soundEngine.startRolling(shot.power / 10);

    const activePlayer = players[activePlayerIndex] || players[0];
    const userBall = BOWLING_BALLS.find((b) => b.id === activePlayer.selectedBallId) || selectedBall;
    const initialBall = initBall(shot, userBall);
    setBall(initialBall);
    const recBuffer: ThrowRecord[] = [];

    const handleHitSound = (intensity: number) => soundEngine.playPinHit(intensity);

    let curBallState = { ...initialBall };
    let curPinsState = pins.map((p) => ({ ...p }));
    let tickCount = 0;

    if (simTimerRef.current) clearInterval(simTimerRef.current);

    simTimerRef.current = setInterval(() => {
      tickCount += 1;
      const stepRes = stepSimulation(curBallState, curPinsState, 0.016, handleHitSound);
      curBallState = stepRes.ball;
      curPinsState = stepRes.pins;

      setBall({ ...curBallState });
      setPins([...curPinsState]);
      recBuffer.push({ ballState: { ...curBallState }, pins: curPinsState.map((p) => ({ ...p })) });
      soundEngine.updateRolling(curBallState.vy, curBallState.y);

      if (stepRes.soundPlayed && curBallState.y > 17) {
        const addP = (window as unknown as { __bowlingAddParticles?: (x: number, y: number, count: number, intensity?: number) => void }).__bowlingAddParticles;
        if (addP) addP(curBallState.x, curBallState.y, 4, 0.9);
      }

      if (tickCount % 15 === 0) {
        const slidingPins = curPinsState.filter((p) => !p.isSwept && Math.sqrt(p.vx * p.vx + p.vy * p.vy) > 1.5);
        if (slidingPins.length > 0 && Math.random() > 0.5) soundEngine.playPinSlide();
      }

      const settled = isSceneSettled(curBallState, curPinsState);
      const maxTicksReached = tickCount > 250;

      if (settled || maxTicksReached) {
        if (simTimerRef.current) clearInterval(simTimerRef.current);
        setIsRolling(false);
        setReplayBuffer(recBuffer);
        setHasRecentThrow(true);
        soundEngine.stopRolling();
        setTimeout(() => handlePostThrowOutcome(curPinsState), 300);
      }
    }, 16);
  };

  const handlePostThrowOutcome = (finalPinsState: PinState[]) => {
    const newStandingPins = finalPinsState.filter((p) => !p.isSwept && !p.isKnockedDown).map((p) => p.id);
    const knockedThisThrow = finalPinsState.filter((p) => !p.isSwept && p.isKnockedDown);
    const pinsHitCount = knockedThisThrow.length;

    if (currentMode === 'practice') {
      const ann = getThrowAnnouncement(pinsHitCount, true, false, pinsHitCount === 10 ? 1 : 0, false);
      if (ann) setAnnouncement(ann);
      setPins((prev) => prev.map((p) => ({ ...p, isSwept: p.isKnockedDown || p.isSwept })));
      return;
    }

    if (currentMode === 'rush') {
      const isStrike = pinsHitCount === 10;
      if (isStrike) {
        soundEngine.playCheer();
        setRushStrikes((prev) => prev + 1);
        setRushTimeLeft((prev) => prev + 3);
        setRushCombo((prev) => prev + 1);
        const newCombo = rushCombo + 1;
        setAnnouncement({ text: 'RUSH STRIKE !', subtext: `+10 Quilles & +3s • Combo x${newCombo}`, color: 'from-amber-500 to-rose-600' });
      } else if (pinsHitCount === 0) {
        soundEngine.playGroan();
        setRushCombo(0);
        setAnnouncement({ text: 'GOUTTIÈRE !', subtext: 'Vite, relancez !', color: 'from-slate-600 to-slate-800' });
      } else {
        setRushCombo(0);
      }
      setRushTotalPins((prev) => prev + pinsHitCount);
      setTimeout(() => setPins(initPins()), 750);
      return;
    }

    if (currentMode === 'splits' && activeSplit) {
      const hasWon = newStandingPins.length === 0;
      if (hasWon) {
        soundEngine.playCheer();
        const coinReward = Math.round(activeSplit.pointsEarned * (DIFFICULTY_LEVELS.find(d => d.level === difficultyLevel)?.coinsMultiplier || 1));
        setAnnouncement({ text: 'SPLIT CONVERTI !!', subtext: `Incroyable ! +🪙 ${coinReward} pièces !`, color: 'from-purple-500 to-pink-600' });
        updateCoins(stats.coins + coinReward);
        if (!completedSplitIds.includes(activeSplit.id)) setCompletedSplitIds((prev) => [...prev, activeSplit.id]);
        setStats((prev) => { const next = { ...prev, splitConversions: prev.splitConversions + 1 }; saveStats(next); return next; });
      } else {
        soundEngine.playGroan();
        setAnnouncement({ text: 'SPLIT MANQUÉ', subtext: `${newStandingPins.length} quilles restantes. Utilisez le replay pour analyser !`, color: 'from-purple-900 to-rose-900' });
      }
      return;
    }

    if (currentMode === 'classic') {
      const curPlayer = players[activePlayerIndex] || players[0];
      const curRolls = rawRollsHistory[curPlayer.id] || [];
      const isFirstInFrame = currentRollInFrame === 1 || (currentFrameIndex === 10 && currentRollInFrame > 1 && pinsHitCount === 10);
      const isSpare = !isFirstInFrame && pinsKnockedSoFarInFrame + pinsHitCount === 10;
      const newTotalInFrame = pinsKnockedSoFarInFrame + pinsHitCount;
      const isSplitNow = isFirstInFrame && newTotalInFrame < 10 && detectSplit(newStandingPins);
      const newRolls = [...curRolls, pinsHitCount];
      setRawRollsHistory((prev) => ({ ...prev, [curPlayer.id]: newRolls }));

      if (isFirstInFrame && isSplitNow) {
        const nextSplits = [...(frameSplits[curPlayer.id] || [])];
        nextSplits[currentFrameIndex - 1] = true;
        setFrameSplits((prev) => ({ ...prev, [curPlayer.id]: nextSplits }));
      }

      const updatedFrames = calculateScores(newRolls, frameSplits[curPlayer.id] || []);
      const newOverallScore = updatedFrames.reduce((acc, f) => acc + f.score, 0);
      setPlayers((prev) => prev.map((p) => (p.id === curPlayer.id ? { ...p, score: newOverallScore, frames: updatedFrames } : p)));

      const consecutiveStrikes = newRolls.slice(-5).filter((r) => r === 10).length;
      const banner = getThrowAnnouncement(pinsHitCount, isFirstInFrame, isSpare, consecutiveStrikes, isSplitNow);
      if (banner) setAnnouncement(banner);

      if (pinsHitCount === 10 || isSpare) soundEngine.playCheer();
      else if (pinsHitCount === 0 || isSplitNow) soundEngine.playGroan();

      setTimeout(() => advanceClassicMatch(newTotalInFrame, newRolls), 1800);
    }
  };

  const advanceClassicMatch = (newTotalInFrame: number, newRolls: number[]) => {
    let nextRollInFrame = currentRollInFrame;
    let nextPlayerIndex = activePlayerIndex;
    let nextFrameIndex = currentFrameIndex;
    let resetPinsDeck = false;

    if (currentFrameIndex < 10) {
      if (currentRollInFrame === 1 && newTotalInFrame < 10) {
        nextRollInFrame = 2; setPinsKnockedSoFarInFrame(newTotalInFrame);
        setPins((prev) => prev.map((p) => ({ ...p, isSwept: p.isKnockedDown || p.isSwept })));
      } else {
        resetPinsDeck = true; nextRollInFrame = 1; setPinsKnockedSoFarInFrame(0);
        if (activePlayerIndex + 1 < players.length) nextPlayerIndex = activePlayerIndex + 1;
        else { nextPlayerIndex = 0; nextFrameIndex = currentFrameIndex + 1; }
      }
    } else {
      if (currentRollInFrame === 1) {
        if (newTotalInFrame === 10) { resetPinsDeck = true; nextRollInFrame = 2; setPinsKnockedSoFarInFrame(0); }
        else { nextRollInFrame = 2; setPinsKnockedSoFarInFrame(newTotalInFrame); setPins((prev) => prev.map((p) => ({ ...p, isSwept: p.isKnockedDown || p.isSwept }))); }
      } else if (currentRollInFrame === 2) {
        if (newOverallRoll2Frame10Qualifies(newRolls)) {
          nextRollInFrame = 3;
          if (newTotalInFrame >= 10) { resetPinsDeck = true; setPinsKnockedSoFarInFrame(0); }
          else { setPinsKnockedSoFarInFrame(newTotalInFrame); setPins((prev) => prev.map((p) => ({ ...p, isSwept: p.isKnockedDown || p.isSwept }))); }
        } else {
          resetPinsDeck = true; nextRollInFrame = 1; setPinsKnockedSoFarInFrame(0);
          if (activePlayerIndex + 1 < players.length) nextPlayerIndex = activePlayerIndex + 1;
          else { finalizeEntireClassicMatch(); return; }
        }
      } else {
        resetPinsDeck = true; nextRollInFrame = 1; setPinsKnockedSoFarInFrame(0);
        if (activePlayerIndex + 1 < players.length) nextPlayerIndex = activePlayerIndex + 1;
        else { finalizeEntireClassicMatch(); return; }
      }
    }

    if (resetPinsDeck) setPins(initPins());
    setActivePlayerIndex(nextPlayerIndex); setCurrentFrameIndex(nextFrameIndex); setCurrentRollInFrame(nextRollInFrame);
  };

  const newOverallRoll2Frame10Qualifies = (newRolls: number[]) => {
    const r1 = newRolls[newRolls.length - 2] || 0;
    const r2 = newRolls[newRolls.length - 1] || 0;
    return r1 === 10 || r1 + r2 >= 10;
  };

  const finalizeEntireClassicMatch = () => {
    soundEngine.playPinCrash(10);
    const topPlayer = [...players].sort((a, b) => b.score - a.score)[0];
    const highMatchScore = topPlayer?.score || 0;
    const isPerfect = highMatchScore === 300;
    const diffMultiplier = DIFFICULTY_LEVELS.find(d => d.level === difficultyLevel)?.coinsMultiplier || 1;
    const rewardCoins = Math.round((highMatchScore * 2 + (isPerfect ? 1000 : 0)) * diffMultiplier);

    updateCoins(stats.coins + rewardCoins);
    setMatchSummaryCoins(rewardCoins);

    let matchStrikes = 0; let matchSpares = 0;
    Object.values(rawRollsHistory).forEach((rlist) => { matchStrikes += rlist.filter((r) => r === 10).length; });

    setStats((prev) => {
      const next = { ...prev, gamesPlayed: prev.gamesPlayed + players.length, highestScore: Math.max(prev.highestScore, highMatchScore), totalStrikes: prev.totalStrikes + matchStrikes, totalSpares: prev.totalSpares + matchSpares, perfectGames: prev.perfectGames + (isPerfect ? 1 : 0), totalFrames: prev.totalFrames + players.length * 10 };
      saveStats(next); return next;
    });

    if (isPerfect) soundEngine.playVictoryFanfare();
    setShowMatchSummary(true);
  };

  return (
    <div className="min-h-screen bg-slate-950 font-sans selection:bg-amber-500 selection:text-slate-950 pb-12">
      <Navbar
        currentMode={currentMode} onSelectMode={handleSelectMode} coins={stats.coins}
        onOpenShop={() => setIsShopOpen(true)} onOpenStats={() => setIsStatsOpen(true)}
        isMuted={isMuted} onToggleMute={handleToggleMute}
        difficultyLevel={difficultyLevel} onSelectDifficulty={handleSelectDifficulty}
        isFullscreen={isFullscreen} onToggleFullscreen={handleToggleFullscreen}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <main className="max-w-7xl mx-auto px-3 sm:px-4 pt-4 sm:pt-6">
        {currentMode === 'classic' && isMatchSetup ? (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-10 max-w-2xl mx-auto text-white shadow-2xl animate-scale-up my-4 sm:my-8">
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:space-x-4 sm:gap-0 mb-6 pb-4 border-b border-slate-800">
              <div className="shrink-0 p-3 sm:p-4 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-2xl shadow-lg shadow-indigo-500/25"><Users className="w-7 h-7 sm:w-8 sm:h-8 text-white" /></div>
              <div className="min-w-0">
                <h2 className="text-xl sm:text-2xl md:text-3xl font-black tracking-wide uppercase break-words">Configuration du Tournoi</h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-0.5">Configurez votre équipe multijoueur (jusqu'à 4 joueurs)</p>
              </div>
            </div>
            <div className="space-y-3 mb-8">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 font-mono">Joueurs Inscrits</h3>
              {players.map((p, idx) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 bg-slate-850 p-3 sm:p-4 rounded-2xl border border-slate-800 shadow-sm">
                  <div className="flex min-w-0 items-center space-x-2 sm:space-x-3">
                    <span className="text-xl sm:text-2xl">{p.avatar}</span>
                    <span className="font-black text-base sm:text-lg text-slate-100 truncate">{p.name}</span>
                    <span className="text-[10px] sm:text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded-md font-mono">Joueur #{idx + 1}</span>
                  </div>
                  {players.length > 1 && (
                    <button type="button" onClick={() => handleRemovePlayer(p.id)} aria-label={`Retirer ${p.name}`} className="min-h-11 min-w-11 flex items-center justify-center text-slate-400 hover:text-rose-500 p-2 rounded-xl hover:bg-rose-500/10 transition-colors" title="Retirer"><Trash2 className="w-5 h-5" /></button>
                  )}
                </div>
              ))}
            </div>
            {players.length < 4 && (
              <form onSubmit={handleAddPlayer} className="flex flex-col gap-2 sm:flex-row sm:gap-3 mb-8 bg-slate-950/40 p-3 rounded-2xl border border-slate-800/80">
                <input type="text" placeholder="Nom du joueur..." value={newPlayerName} onChange={(e) => setNewPlayerName(e.target.value)} maxLength={16} className="min-h-11 bg-slate-850 text-white font-bold px-4 py-3 rounded-xl flex-1 min-w-0 border border-slate-700/80 focus:border-amber-500 outline-none text-sm" />
                <button type="submit" className="min-h-11 bg-blue-600 hover:bg-blue-500 text-white font-black px-5 py-3 rounded-xl transition-colors flex items-center justify-center space-x-2 text-sm cursor-pointer shadow"><UserPlus className="w-4 h-4" /><span>Ajouter</span></button>
              </form>
            )}
            <button type="button" onClick={handleStartClassicMatch} className="min-h-14 w-full py-4 sm:py-5 bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-base sm:text-xl rounded-2xl shadow-xl shadow-amber-500/20 uppercase tracking-wider sm:tracking-widest transition-transform active:scale-95 flex items-center justify-center space-x-2 sm:space-x-3 cursor-pointer border border-amber-300">
              <span>🎳 LANCER LE MATCH !</span>
              <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-current" />
            </button>
          </div>
        ) : (
          <div>
            {currentMode === 'splits' && <SplitChallenges onSelectSplit={handleSelectSplit} completedSplitIds={completedSplitIds} />}
            {currentMode === 'rush' && (
              <>
                <RushMode timeLeft={rushTimeLeft} totalPinsKnocked={rushTotalPins} strikesLanded={rushStrikes} onStartRush={handleStartRush} onEndRush={handleEndRush} isRushActive={isRushActive} highScore={rushHighScore} />
                {rushCombo > 1 && (
                  <div className="max-w-6xl mx-auto -mt-2 mb-4 text-center animate-bounce">
                    <div className="inline-block px-5 py-1.5 bg-gradient-to-r from-amber-500 to-rose-500 text-white font-black text-sm rounded-full shadow-lg shadow-amber-500/30">
                      🔥 COMBO x{rushCombo} ! — Bonus +{rushCombo * 8}🪙
                    </div>
                  </div>
                )}
              </>
            )}
            {currentMode === 'classic' && !isMatchSetup && <Scoreboard players={players} activePlayerId={players[activePlayerIndex]?.id || 'p1'} currentFrameIndex={currentFrameIndex} />}
            {currentMode === 'practice' && (
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-3xl mb-4 max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3 text-white shadow-lg">
                <div className="flex min-w-0 items-center space-x-3">
                  <span className="text-2xl">🛠️</span>
                  <div className="min-w-0"><h3 className="font-extrabold text-base">Piste d'Entraînement</h3><p className="text-xs text-slate-400">Expérimentez librement avec les revêtements et les vitesses</p></div>
                </div>
                <button type="button" onClick={() => { setPins(initPins()); setAnnouncement({ text: 'QUILLES RÉINITIALISÉES', subtext: 'Configuration 10 quilles fraîche', color: 'from-blue-400 to-cyan-500' }); }} className="min-h-11 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 font-black text-xs uppercase tracking-wider rounded-xl shadow flex items-center space-x-1.5 cursor-pointer">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin-slow" /><span>Restaurer</span>
                </button>
              </div>
            )}

            <div className="mb-6 max-w-5xl mx-auto relative">
              <LaneCanvas
                ball={ball}
                pins={pins}
                alleyTheme={selectedTheme}
                ballSpec={selectedBall}
                shot={shot}
                isRolling={isRolling}
                cameraView={cameraView}
                announcement={announcement}
                graphicsQuality={graphicsQuality}
                onUpdateShot={setShot}
                onThrowBall={handleThrowBall}
              />
              {hasRecentThrow && !isRolling && replayBuffer.length > 0 && (
                <div className="absolute top-4 right-4 z-20 animate-bounce">
                  <button type="button" onClick={() => setIsReplayOpen(true)} className="min-h-11 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-black px-4 py-2.5 rounded-2xl shadow-xl shadow-red-600/30 flex items-center space-x-2 text-xs uppercase tracking-wider border border-red-400 cursor-pointer">
                    <Film className="w-4 h-4" /><span>Replay Ralenti</span>
                  </button>
                </div>
              )}
            </div>

            {((currentMode === 'rush' && isRushActive) || currentMode !== 'rush') && (
              <ControlsHUD shot={shot} onUpdateShot={setShot} onThrowBall={handleThrowBall} isRolling={isRolling} ballSpec={selectedBall} cameraView={cameraView} onChangeCamera={handleChangeCamera} onResetPins={() => setPins(initPins())} canReset={currentMode === 'practice'} difficultyLevel={difficultyLevel} />
            )}
          </div>
        )}
      </main>

      <ProShop isOpen={isShopOpen} onClose={() => setIsShopOpen(false)} coins={stats.coins} onUpdateCoins={updateCoins} onEquipBall={(b) => setSelectedBall(b)} onEquipTheme={(t) => setSelectedTheme(t)} />
      <StatsModal isOpen={isStatsOpen} onClose={() => setIsStatsOpen(false)} stats={stats} />
      <Settings
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        musicVolume={musicVolume}
        onMusicVolumeChange={setMusicVolume}
        effectsVolume={effectsVolume}
        onEffectsVolumeChange={setEffectsVolume}
        graphicsQuality={graphicsQuality}
        onGraphicsQualityChange={setGraphicsQuality}
        showKeyboardHints={showKeyboardHints}
        onToggleKeyboardHints={() => setShowKeyboardHints(!showKeyboardHints)}
      />
      {isReplayOpen && <ReplayOverlay replayData={replayBuffer} alleyTheme={selectedTheme} ballSpec={selectedBall} onClose={() => setIsReplayOpen(false)} />}
      {showMatchSummary && (
        <MatchSummary players={players} onPlayAgain={() => { if (currentMode === 'classic') handleStartClassicMatch(); else if (currentMode === 'rush') handleStartRush(); }}
          onGoHome={() => { setShowMatchSummary(false); if (currentMode === 'classic') setIsMatchSetup(true); }}
          gameMode={currentMode === 'classic' ? 'Classique 10 Frames' : 'Rush 2 Minutes'} coinsEarned={matchSummaryCoins} />
      )}

      <KeyboardHints isVisible={showKeyboardHints} />
    </div>
  );
}

export default App;
