import AsyncStorage from '@react-native-async-storage/async-storage';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';

const STORAGE_KEY = 'MISSION_FOCUS_STATE_V3';
const DING_SOUND = require('./assets/sounds/ding.wav');

export type MissionType = 'focus' | 'life';
export type Mission = { id: string; type: MissionType; title: string; done: boolean };

export type ThemeKey = 'oat' | 'mint' | 'dusk';

export const THEMES: Record<ThemeKey, { bg: string; card: string; accent: string; text: string; sub: string }> = {
  oat: { bg: '#F8F6F2', card: '#FFFFFF', accent: '#5C6BC0', text: '#1D1D1F', sub: '#6B7280' },
  mint: { bg: '#EDF8F4', card: '#FFFFFF', accent: '#1FA67A', text: '#1D1D1F', sub: '#6B7280' },
  dusk: { bg: '#EEF0FF', card: '#FFFFFF', accent: '#6B63FF', text: '#1D1D1F', sub: '#6B7280' },
};

export const ALL_ANIMALS = ['🐰', '🐱', '🦊', '🐶', '🐻', '🐼', '🐯', '🦁', '🐵', '🐸', '🐨', '🐹'] as const;

const LIFE = [
  '물 한 컵 마시기',
  '심호흡 10번',
  '스트레칭 2분',
  '책상 위 5개 정리',
  '방 바닥 쓰레기 3개 줍기',
  '폰 뒤집고 10분 집중',
] as const;

export function formatTime(totalSeconds: number) {
  const m = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const s = String(totalSeconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function getDayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function xpNeeded(level: number) {
  return level * 30;
}

function pickThreeRandom() {
  const list = [...LIFE];
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list.slice(0, 3);
}

export function defaultMissions(minutes: 15 | 25 | 45): Mission[] {
  const [a, b, c] = pickThreeRandom();
  return [
    { id: 'focus1', type: 'focus', title: `${minutes}분 집중 1회`, done: false },
    { id: 'focus2', type: 'focus', title: `${minutes}분 집중 1회 (총 2회)`, done: false },
    { id: 'life1', type: 'life', title: a, done: false },
    { id: 'life2', type: 'life', title: b, done: false },
    { id: 'life3', type: 'life', title: c, done: false },
  ];
}

function nextLockedAnimal(unlocked: string[]) {
  return ALL_ANIMALS.find((a) => !unlocked.includes(a));
}

function nextLockedTheme(unlocked: ThemeKey[]) {
  const keys = Object.keys(THEMES) as ThemeKey[];
  return keys.find((k) => !unlocked.includes(k));
}

export type AppState = {
  level: number;
  xp: number;
  focusPresetMinutes: 15 | 25 | 45;
  selectedTheme: ThemeKey;
  unlockedThemes: ThemeKey[];
  selectedAnimal: string;
  unlockedAnimals: string[];
  missions: Mission[];
  focusSessionsToday: number;
  streak: number;
  lastDayKey: string;
  lastStreakDayKey: string;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  rerollsLeft: number;
  timerEndAtMs: number | null;
};

function createDefaultState(): AppState {
  const today = getDayKey();
  return {
    level: 1,
    xp: 0,
    focusPresetMinutes: 25,
    selectedTheme: 'oat',
    unlockedThemes: ['oat'],
    selectedAnimal: '🐰',
    unlockedAnimals: ['🐰'],
    missions: defaultMissions(25),
    focusSessionsToday: 0,
    streak: 0,
    lastDayKey: today,
    lastStreakDayKey: '',
    soundEnabled: true,
    hapticsEnabled: true,
    rerollsLeft: 1,
    timerEndAtMs: null,
  };
}

type Store = {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  isLoaded: boolean;
  isRunning: boolean;
  secondsLeft: number;
  startTimer: () => void;
  pauseTimer: () => void;
  stopTimer: (message?: string) => void;
  toggleLifeMission: (id: string) => void;
  rerollLifeMissions: () => void;
  claimReward: () => void;
  setTheme: (t: ThemeKey) => void;
  setAnimal: (a: string) => void;
};

const StoreContext = createContext<Store | null>(null);

export function useAppStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useAppStore must be used within AppStoreProvider');
  return ctx;
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(createDefaultState());
  const [isLoaded, setIsLoaded] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);

  const soundRef = useRef<Audio.Sound | null>(null);
  const completingRef = useRef(false);

  useEffect(() => {
    (async () => {
      try {
        const { sound } = await Audio.Sound.createAsync(DING_SOUND, { volume: 1 });
        soundRef.current = sound;
      } catch {}
    })();

    return () => {
      soundRef.current?.unloadAsync().catch(() => {});
    };
  }, []);

  async function playDing() {
    if (!state.soundEnabled) return;
    try {
      await soundRef.current?.replayAsync();
    } catch {}
  }

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        const today = getDayKey();
        if (!raw) return;

        const merged = { ...createDefaultState(), ...(JSON.parse(raw) as Partial<AppState>) };

        if (merged.lastDayKey !== today) {
          merged.lastDayKey = today;
          merged.focusSessionsToday = 0;
          merged.rerollsLeft = 1;
          merged.missions = defaultMissions(merged.focusPresetMinutes);
        }

        if (merged.timerEndAtMs) {
          const remain = Math.ceil((merged.timerEndAtMs - Date.now()) / 1000);
          if (remain > 0) {
            setSecondsLeft(remain);
            setIsRunning(true);
          } else {
            merged.timerEndAtMs = null;
          }
        }

        setState(merged);
        if (!merged.timerEndAtMs) setSecondsLeft(merged.focusPresetMinutes * 60);
      } finally {
        setIsLoaded(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, isLoaded]);

  useEffect(() => {
    setIsRunning(false);
    setSecondsLeft(state.focusPresetMinutes * 60);
    setState((s) => ({ ...s, timerEndAtMs: null }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.focusPresetMinutes]);

  useEffect(() => {
    if (!isRunning) return;

    const id = setInterval(() => {
      setState((s) => {
        if (!s.timerEndAtMs) return s;

        const remain = Math.ceil((s.timerEndAtMs - Date.now()) / 1000);

        if (remain <= 0) {
          if (!completingRef.current) {
            completingRef.current = true;
            setIsRunning(false);
            setSecondsLeft(s.focusPresetMinutes * 60);

            setTimeout(() => {
              completeFocusMission();
              completingRef.current = false;
            }, 0);
          }
          return { ...s, timerEndAtMs: null };
        }

        setSecondsLeft(remain);
        return s;
      });
    }, 250);

    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning]);

  function startTimer() {
    setIsRunning(true);
    setState((s) => ({ ...s, timerEndAtMs: s.timerEndAtMs ?? (Date.now() + secondsLeft * 1000) }));
  }

  function pauseTimer() {
    setState((s) => {
      if (!s.timerEndAtMs) return s;
      const remain = Math.max(0, Math.ceil((s.timerEndAtMs - Date.now()) / 1000));
      setSecondsLeft(remain);
      return { ...s, timerEndAtMs: null };
    });
    setIsRunning(false);
  }

  function stopTimer(message?: string) {
    setIsRunning(false);
    setSecondsLeft(state.focusPresetMinutes * 60);
    setState((s) => ({ ...s, timerEndAtMs: null }));
    if (message && state.hapticsEnabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  }

  function completeFocusMission() {
    playDing();
    if (state.hapticsEnabled) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }

    setState((s) => {
      const idx = s.missions.findIndex((m) => m.type === 'focus' && !m.done);
      const missions = [...s.missions];
      if (idx >= 0) missions[idx] = { ...missions[idx], done: true };

      let xp = s.xp + 10;
      let level = s.level;
      while (xp >= xpNeeded(level)) {
        xp -= xpNeeded(level);
        level += 1;
      }

      const today = getDayKey();
      let streak = s.streak;
      let lastStreakDayKey = s.lastStreakDayKey;

      if (s.focusSessionsToday === 0 && lastStreakDayKey !== today) {
        const isConsecutive =
          lastStreakDayKey &&
          Math.round((new Date(today).getTime() - new Date(lastStreakDayKey).getTime()) / (1000 * 60 * 60 * 24)) === 1;
        streak = isConsecutive ? s.streak + 1 : 1;
        lastStreakDayKey = today;
      }

      return { ...s, missions, xp, level, focusSessionsToday: s.focusSessionsToday + 1, streak, lastStreakDayKey };
    });
  }

  function toggleLifeMission(id: string) {
    if (state.hapticsEnabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setState((s) => ({
      ...s,
      missions: s.missions.map((m) => (m.id === id && m.type === 'life' ? { ...m, done: !m.done } : m)),
    }));
  }

  function rerollLifeMissions() {
    setState((s) => {
      if (s.rerollsLeft <= 0) return s;
      const [a, b, c] = pickThreeRandom();
      const nextMissions = s.missions.map((m) => {
        if (m.type === 'focus') return m;
        if (m.id === 'life1') return { ...m, title: a, done: false };
        if (m.id === 'life2') return { ...m, title: b, done: false };
        if (m.id === 'life3') return { ...m, title: c, done: false };
        return m;
      });
      return { ...s, missions: nextMissions, rerollsLeft: s.rerollsLeft - 1 };
    });
  }

  function claimReward() {
    setState((s) => {
      const a = nextLockedAnimal(s.unlockedAnimals);
      const t = nextLockedTheme(s.unlockedThemes);

      let unlockedAnimals = s.unlockedAnimals;
      let unlockedThemes = s.unlockedThemes;
      let xp = s.xp;
      let level = s.level;

      if (a) unlockedAnimals = [...s.unlockedAnimals, a];
      if (t) unlockedThemes = [...s.unlockedThemes, t];

      if (!a && !t) {
        xp += 20;
        while (xp >= xpNeeded(level)) {
          xp -= xpNeeded(level);
          level += 1;
        }
      }

      return {
        ...s,
        xp,
        level,
        unlockedAnimals,
        unlockedThemes,
        missions: defaultMissions(s.focusPresetMinutes),
        rerollsLeft: 1,
      };
    });
  }

  function setTheme(t: ThemeKey) {
    setState((s) => (s.unlockedThemes.includes(t) ? { ...s, selectedTheme: t } : s));
  }

  function setAnimal(a: string) {
    setState((s) => (s.unlockedAnimals.includes(a) ? { ...s, selectedAnimal: a } : s));
  }

  const value = useMemo<Store>(
    () => ({
      state,
      setState,
      isLoaded,
      isRunning,
      secondsLeft,
      startTimer,
      pauseTimer,
      stopTimer,
      toggleLifeMission,
      rerollLifeMissions,
      claimReward,
      setTheme,
      setAnimal,
    }),
    [state, isLoaded, isRunning, secondsLeft],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
