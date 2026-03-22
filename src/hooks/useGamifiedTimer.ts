import { useState, useEffect, useCallback } from 'react';
import { useSupabaseSync } from './useSupabaseSync';

export interface FocusSession {
  id: string;
  duration: number; // minutes
  timestamp: number;
  xpEarned: number;
  completed: boolean;
}

export interface UserStats {
  level: number;
  xp: number;
  totalFocusMinutes: number;
  sessions: FocusSession[];
  streak: number;
  lastSessionDate?: string;
}

const XP_PER_MINUTE = 10;
const XP_FOR_LEVEL_BASE = 1000;

const DEFAULT_STATS: UserStats = {
  level: 1,
  xp: 0,
  totalFocusMinutes: 0,
  sessions: [],
  streak: 0,
};

export const useGamifiedTimer = () => {
  const [stats, setStats, isLoaded] = useSupabaseSync<UserStats>('deep_work_stats', DEFAULT_STATS);

  const [timeLeft, setTimeLeft] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [currentSessionDuration, setCurrentSessionDuration] = useState(0);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (isActive && timeLeft === 0) {
      completeSession();
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  const startSession = (minutes: number) => {
    setTimeLeft(minutes * 60);
    setCurrentSessionDuration(minutes);
    setIsActive(true);
  };

  const pauseSession = () => setIsActive(false);
  const resumeSession = () => setIsActive(true);
  const cancelSession = () => {
    setIsActive(false);
    setTimeLeft(0);
  };

  const completeSession = useCallback(() => {
    setIsActive(false);
    const xpEarned = currentSessionDuration * XP_PER_MINUTE;
    
    const prev = stats;
    let newXp = prev.xp + xpEarned;
    let newLevel = prev.level;
    const xpNeeded = XP_FOR_LEVEL_BASE * newLevel;

    if (newXp >= xpNeeded) {
      newXp -= xpNeeded;
      newLevel += 1;
    }

    const today = new Date().toDateString();
    let newStreak = prev.streak;
    if (prev.lastSessionDate !== today) {
      if (prev.lastSessionDate === new Date(Date.now() - 86400000).toDateString()) {
        newStreak += 1;
      } else {
        newStreak = 1;
      }
    }

    const newSession: FocusSession = {
      id: crypto.randomUUID(),
      duration: currentSessionDuration,
      timestamp: Date.now(),
      xpEarned,
      completed: true,
    };

    setStats({
      ...prev,
      level: newLevel,
      xp: newXp,
      totalFocusMinutes: prev.totalFocusMinutes + currentSessionDuration,
      sessions: [newSession, ...prev.sessions].slice(0, 50),
      streak: newStreak,
      lastSessionDate: today,
    });
  }, [currentSessionDuration, stats, setStats]);

  const xpToNextLevel = stats.level * XP_FOR_LEVEL_BASE;

  return {
    stats,
    timeLeft,
    isActive,
    startSession,
    pauseSession,
    resumeSession,
    cancelSession,
    xpToNextLevel,
    currentSessionDuration,
    isLoaded,
  };
};
