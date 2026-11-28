import { Frame } from '../types/bowling';

// Calcule le score standard sur 10 frames à partir d'une liste de lancers numériques
export function calculateScores(rawRolls: number[], splits: boolean[] = []): Frame[] {
  const frames: Frame[] = [];
  let rollIdx = 0;
  let runningTotal = 0;

  for (let f = 1; f <= 10; f++) {
    const frameRolls: (number | 'X' | '/')[] = [];
    let frameScore = 0;
    const isSplit = splits[f - 1] || false;

    if (f < 10) {
      if (rollIdx < rawRolls.length) {
        const r1 = rawRolls[rollIdx];
        if (r1 === 10) {
          // Strike
          frameRolls.push('X');
          frameScore = 10;
          // Bonus = 2 prochains lancers
          const b1 = rollIdx + 1 < rawRolls.length ? rawRolls[rollIdx + 1] : 0;
          const b2 = rollIdx + 2 < rawRolls.length ? rawRolls[rollIdx + 2] : 0;
          frameScore += b1 + b2;
          rollIdx += 1;
        } else {
          frameRolls.push(r1);
          if (rollIdx + 1 < rawRolls.length) {
            const r2 = rawRolls[rollIdx + 1];
            if (r1 + r2 === 10) {
              // Spare
              frameRolls.push('/');
              frameScore = 10;
              // Bonus = 1 prochain lancer
              const b1 = rollIdx + 2 < rawRolls.length ? rawRolls[rollIdx + 2] : 0;
              frameScore += b1;
            } else {
              // Ouvert
              frameRolls.push(r2);
              frameScore = r1 + r2;
            }
            rollIdx += 2;
          } else {
            // Seulement 1 lancer effectué dans cette frame ouverte
            frameScore = r1;
            rollIdx += 1;
          }
        }
      }
    } else {
      // Frame 10
      if (rollIdx < rawRolls.length) {
        const r1 = rawRolls[rollIdx];
        let f10Sum = r1;
        frameRolls.push(r1 === 10 ? 'X' : r1);

        if (rollIdx + 1 < rawRolls.length) {
          const r2 = rawRolls[rollIdx + 1];
          f10Sum += r2;
          if (r1 < 10 && r1 + r2 === 10) {
            frameRolls.push('/');
          } else if (r2 === 10) {
            frameRolls.push('X');
          } else {
            frameRolls.push(r2);
          }

          if ((r1 === 10 || r1 + r2 >= 10) && rollIdx + 2 < rawRolls.length) {
            const r3 = rawRolls[rollIdx + 2];
            f10Sum += r3;
            frameRolls.push(r3 === 10 ? 'X' : r3);
          }
        }
        frameScore = f10Sum;
        rollIdx = rawRolls.length; // Consomme tous les lancers restants pour la frame 10
      }
    }

    if (frameRolls.length > 0) {
      runningTotal += frameScore;
    }

    frames.push({
      frameIndex: f,
      rolls: frameRolls,
      score: frameScore,
      runningTotal: runningTotal,
      isSplit
    });
  }

  return frames;
}

// Texte d'annonce exaltant pour le dernier lancer
export function getThrowAnnouncement(
  pinsKnocked: number,
  isFirstRollInFrame: boolean,
  isSpare: boolean,
  consecutiveStrikes: number,
  isSplit: boolean
): { text: string; subtext: string; color: string } | null {
  if (isFirstRollInFrame && pinsKnocked === 10) {
    if (consecutiveStrikes === 1) return { text: 'STRIKE !', subtext: 'Impact parfait dans la poche !', color: 'from-amber-500 to-red-600' };
    if (consecutiveStrikes === 2) return { text: 'DOUBLE !!', subtext: 'Deux strikes consécutifs !', color: 'from-orange-500 to-rose-600' };
    if (consecutiveStrikes === 3) return { text: 'TURKEY !!!', subtext: 'Glou glou ! 3 strikes de suite !', color: 'from-yellow-400 via-amber-500 to-red-600' };
    if (consecutiveStrikes === 4) return { text: '4 DANS LA LIGNE !', subtext: 'Tu es en feu absolu !', color: 'from-rose-500 via-purple-500 to-indigo-600' };
    if (consecutiveStrikes === 5) return { text: '5 BULLSEYE !', subtext: 'Un joueur pro inarrêtable !', color: 'from-cyan-500 via-blue-500 to-purple-600' };
    if (consecutiveStrikes >= 6) return { text: `${consecutiveStrikes} STRIKES !`, subtext: 'Série légendaire !', color: 'from-emerald-400 via-cyan-500 to-blue-600' };
  }

  if (isSpare) {
    return { text: 'SPARE !', subtext: 'Récupération magnifique !', color: 'from-blue-500 to-indigo-600' };
  }

  if (isFirstRollInFrame && isSplit && pinsKnocked < 10) {
    return { text: 'SPLIT !', subtext: 'Aïe ! Des quilles difficiles à convertir.', color: 'from-purple-600 to-pink-600' };
  }

  if (pinsKnocked === 0) {
    return { text: 'GOUTTIÈRE !', subtext: 'La boule a glissé dans la rigole...', color: 'from-slate-600 to-slate-800' };
  }

  if (pinsKnocked === 9 && isFirstRollInFrame) {
    return { text: '9 QUILLES !', subtext: 'Si près du strike !', color: 'from-teal-500 to-emerald-600' };
  }

  return null;
}

// Vérifie si l'ensemble de quilles restantes constitue un Split
export function detectSplit(remainingPins: number[]): boolean {
  if (remainingPins.length < 2) return false;
  if (remainingPins.includes(1)) return false; // La quille de tête ne peut pas être dans un split

  const pinMap = new Set(remainingPins);

  // Combinaisons classiques de splits : tout écart entre quilles avec des quilles intermédiaires manquantes
  if (pinMap.has(7) && pinMap.has(10) && !pinMap.has(8) && !pinMap.has(9)) return true;
  if (pinMap.has(2) && pinMap.has(7) && !pinMap.has(4)) return true;
  if (pinMap.has(3) && pinMap.has(10) && !pinMap.has(6)) return true;
  if (pinMap.has(4) && pinMap.has(6) && !pinMap.has(5)) return true;
  if (pinMap.has(5) && pinMap.has(7) && !pinMap.has(4)) return true;
  if (pinMap.has(5) && pinMap.has(10) && !pinMap.has(6)) return true;
  if (pinMap.has(4) && pinMap.has(10)) return true;
  if (pinMap.has(6) && pinMap.has(7)) return true;

  return false;
}
