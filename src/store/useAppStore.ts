import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  AppSettings,
  RoadmapProgress,
  SavedPhrase,
  SessionLog,
  SRSCardState,
  SRSRating,
} from '../types';
import { CURATED_PHRASES } from '../data/phrases';
import { computeNextSRSState, getMasteryLevel } from '../services/srs';

const KEYS = {
  vault: 'lumen_english_vault_v1',
  settings: 'lumen_english_settings_v1',
  logs: 'lumen_english_logs_v1',
  srs: 'lumen_english_srs_v1',
  roadmap: 'lumen_english_roadmap_v1',
};

const DEFAULT_ROADMAP: RoadmapProgress = {
  currentMonth: 1,
  completedCheckpoints: [],
};

const DEFAULT_SETTINGS: AppSettings = {
  aiProvider: 'none',
  apiKey: '',
  speechRate: 0.95,
  showHintsByDefault: false,
  theme: 'light',
};

const INITIAL_VAULT: SavedPhrase[] = [
  {
    id: 'starter-1',
    phrase: 'Could we push this back?',
    meaningRu: 'Можем перенести это на попозже?',
    insteadOf: 'Can we move the meeting later?',
    example: 'Could we push our sync back by 30 minutes?',
    exampleRu: 'Можем сдвинуть созвон на полчаса?',
    source: 'Стартовый набор',
    status: 'new',
    addedAt: Date.now() - 86400000,
  },
  {
    id: 'starter-2',
    phrase: 'Makes total sense',
    meaningRu: 'Абсолютно логично / полностью понятно',
    insteadOf: 'Yes, it is very logical',
    example: 'Got it, let us ship the MVP first. Makes total sense.',
    exampleRu: 'Понял, сначала запускаем MVP. Абсолютно логично.',
    source: 'Стартовый набор',
    status: 'active',
    addedAt: Date.now() - 43200000,
  },
];

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function useAppStore() {
  const [vault, setVault] = useState<SavedPhrase[]>(() => {
    try {
      const raw = localStorage.getItem(KEYS.vault);
      return raw ? (JSON.parse(raw) as SavedPhrase[]) : INITIAL_VAULT;
    } catch {
      return INITIAL_VAULT;
    }
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const raw = localStorage.getItem(KEYS.settings);
      return raw ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [logs, setLogs] = useState<SessionLog[]>(() => {
    try {
      const raw = localStorage.getItem(KEYS.logs);
      return raw ? (JSON.parse(raw) as SessionLog[]) : [];
    } catch {
      return [];
    }
  });

  const [srsMap, setSrsMap] = useState<Record<string, SRSCardState>>(() => {
    try {
      const raw = localStorage.getItem(KEYS.srs);
      return raw ? (JSON.parse(raw) as Record<string, SRSCardState>) : {};
    } catch {
      return {};
    }
  });

  const [roadmap, setRoadmap] = useState<RoadmapProgress>(() => {
    try {
      const raw = localStorage.getItem(KEYS.roadmap);
      return raw
        ? { ...DEFAULT_ROADMAP, ...(JSON.parse(raw) as Partial<RoadmapProgress>) }
        : DEFAULT_ROADMAP;
    } catch {
      return DEFAULT_ROADMAP;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.vault, JSON.stringify(vault));
    } catch {
      // ignore storage quota
    }
  }, [vault]);

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore
    }
    const isDark = settings.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0D1017' : '#F6F7F9');
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.logs, JSON.stringify(logs));
    } catch {
      // ignore
    }
  }, [logs]);

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.srs, JSON.stringify(srsMap));
    } catch {
      // ignore
    }
  }, [srsMap]);

  useEffect(() => {
    try {
      localStorage.setItem(KEYS.roadmap, JSON.stringify(roadmap));
    } catch {
      // ignore
    }
  }, [roadmap]);

  const setCurrentMonth = useCallback((month: number) => {
    const clamped = Math.max(1, Math.min(12, Math.round(month)));
    setRoadmap((prev) => ({ ...prev, currentMonth: clamped }));
  }, []);

  const toggleCheckpoint = useCallback((month: number) => {
    setRoadmap((prev) => {
      const exists = prev.completedCheckpoints.includes(month);
      return {
        ...prev,
        completedCheckpoints: exists
          ? prev.completedCheckpoints.filter((m) => m !== month)
          : [...prev.completedCheckpoints, month].sort((a, b) => a - b),
      };
    });
  }, []);

  const recordSRSReview = useCallback((itemId: string, rating: SRSRating) => {
    setSrsMap((prev) => ({
      ...prev,
      [itemId]: computeNextSRSState(prev[itemId], itemId, rating),
    }));
  }, []);

  const savePhrase = useCallback(
    (item: Omit<SavedPhrase, 'id' | 'addedAt' | 'status'>) => {
      setVault((prev) => {
        const exists = prev.some((p) => p.phrase.toLowerCase() === item.phrase.toLowerCase());
        if (exists) return prev;
        return [
          {
            ...item,
            id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            status: 'new',
            addedAt: Date.now(),
          },
          ...prev,
        ];
      });
    },
    []
  );

  const togglePhraseStatus = useCallback((id: string) => {
    setVault((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: p.status === 'active' ? 'new' : 'active' } : p))
    );
  }, []);

  const removePhrase = useCallback((id: string) => {
    setVault((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const isPhraseSaved = useCallback(
    (phrase: string) => vault.some((p) => p.phrase.toLowerCase() === phrase.toLowerCase()),
    [vault]
  );

  const logSession = useCallback((minutes = 2) => {
    const today = getTodayKey();
    setLogs((prev) => {
      const idx = prev.findIndex((l) => l.date === today);
      if (idx === -1) {
        return [{ date: today, minutes, sessionsCount: 1 }, ...prev].slice(0, 60);
      }
      const next = [...prev];
      next[idx] = {
        ...next[idx],
        minutes: next[idx].minutes + minutes,
        sessionsCount: next[idx].sessionsCount + 1,
      };
      return next;
    });
  }, []);

  const todayKey = getTodayKey();
  const todayLog = logs.find((l) => l.date === todayKey) ?? { date: todayKey, minutes: 0, sessionsCount: 0 };
  const totalMinutes = logs.reduce((acc, l) => acc + l.minutes, 0);
  const activePhrasesCount = vault.filter((p) => p.status === 'active').length;

  const weeklyMinutes = useMemo(() => {
    const now = new Date();
    const validDates = new Set<string>();
    for (let i = 0; i < 7; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      validDates.add(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      );
    }
    return logs.filter((l) => validDates.has(l.date)).reduce((acc, l) => acc + l.minutes, 0);
  }, [logs]);

  const srsStats = useMemo(() => {
    const now = Date.now();
    let due = 0;
    let learning = 0;
    let mastered = 0;
    let unseen = 0;

    for (const p of CURATED_PHRASES) {
      const level = getMasteryLevel(srsMap[p.id], now);
      if (level === 'due') due++;
      else if (level === 'mastered') mastered++;
      else if (level === 'learning') learning++;
      else unseen++;
    }

    return {
      due,
      learning,
      mastered,
      unseen,
      total: CURATED_PHRASES.length,
    };
  }, [srsMap]);

  return {
    vault,
    settings,
    setSettings,
    srsMap,
    srsStats,
    recordSRSReview,
    savePhrase,
    togglePhraseStatus,
    removePhrase,
    isPhraseSaved,
    logSession,
    todayLog,
    totalMinutes,
    weeklyMinutes,
    activePhrasesCount,
    roadmap,
    setCurrentMonth,
    toggleCheckpoint,
  };
}
