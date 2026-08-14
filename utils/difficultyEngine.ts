
import { WorkoutSession } from './authStorage';

const DIFFICULTIES: ('EASY' | 'NORMAL' | 'HARD')[] = ['EASY', 'NORMAL', 'HARD'];

export const calculateNextDifficulty = (
  current: 'EASY' | 'NORMAL' | 'HARD',
  lastSession: WorkoutSession
): 'EASY' | 'NORMAL' | 'HARD' => {
  const currentIndex = DIFFICULTIES.indexOf(current);

  // Success + Good Posture (> 75%) -> Step Up
  if (lastSession.success && lastSession.postureScore >= 75) {
    return DIFFICULTIES[Math.min(currentIndex + 1, DIFFICULTIES.length - 1)];
  }

  // Failure or Very Poor Posture (< 40%) -> Step Down
  if (!lastSession.success || lastSession.postureScore < 40) {
    return DIFFICULTIES[Math.max(currentIndex - 1, 0)];
  }

  // Otherwise stay the same
  return current;
};

export const getDifficultyModifier = (difficulty: 'EASY' | 'NORMAL' | 'HARD') => {
  switch (difficulty) {
    case 'EASY':
      return { speedMultiplier: 0.8, obstacleDensity: 0.7, xpTargetMultiplier: 0.7 };
    case 'HARD':
      return { speedMultiplier: 1.25, obstacleDensity: 1.3, xpTargetMultiplier: 1.5 };
    default:
      return { speedMultiplier: 1.0, obstacleDensity: 1.0, xpTargetMultiplier: 1.0 };
  }
};
