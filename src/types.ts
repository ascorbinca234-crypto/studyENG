export type Category = 'core' | 'science' | 'work' | 'life' | 'content';

export type LevelTag = 'A2-B1' | 'B1' | 'B1+' | 'B2';

export type TabId = 'home' | 'learn' | 'practice' | 'vault';

export type LearnMode = 'grind' | 'phrases' | 'quiz';
export type PracticeMode = 'roleplay' | 'lab';

export type AIProvider = 'none' | 'gemini' | 'openai';

export interface AppSettings {
  aiProvider: AIProvider;
  apiKey: string;
  speechRate: number; // 0.82 or 0.95
  showHintsByDefault: boolean;
  theme?: 'light' | 'dark';
}

export interface NativeUpgrade {
  youSaid: string;
  nativeWay: string;
  whyRu: string;
}

export interface RoleplayStep {
  partnerLine: string;
  partnerLineRu: string;
  suggestions: {
    text: string;
    tag: 'Просто (A2)' | 'Естественно (B1)' | 'Как носитель';
  }[];
  nativeUpgrade: {
    nativeWay: string;
    whyRu: string;
  };
}

export interface Scenario {
  id: string;
  title: string;
  subtitle: string;
  category: Category;
  durationMin: number;
  partnerName: string;
  partnerRole: string;
  contextRu: string;
  systemPrompt: string;
  steps: RoleplayStep[];
  closingLine: string;
  closingLineRu: string;
  month?: number; // 1..12
  level?: LevelTag;
}

export interface PhraseItem {
  id: string;
  phrase: string; // Core phrase or construction title
  pattern: string; // Reusable sentence frame with [slots]
  whenToUseRu: string; // Exact real-life situation cue
  meaningRu: string;
  category: Category;
  group?: string; // Optional sub-section label (e.g. for Core Conversation 10 blocks)
  vibe: string;
  insteadOf: string;
  example: string;
  exampleRu: string;
  slotOptions?: string[]; // Quick drop-in fillers for interactive practice
  quizSentence: string; // Use ___ as blank
  quizAnswer: string;
  distractors: string[];
  month?: number; // 1..12
  level?: LevelTag;
}

export interface SavedPhrase {
  id: string;
  phrase: string;
  meaningRu: string;
  example: string;
  exampleRu?: string;
  insteadOf?: string;
  source: string;
  status: 'new' | 'active';
  addedAt: number;
}

export interface SessionLog {
  date: string; // YYYY-MM-DD
  minutes: number;
  sessionsCount: number;
}

export type SRSRating = 'again' | 'good' | 'easy';

export interface SRSCardState {
  itemId: string;
  ease: number;
  intervalDays: number;
  reps: number;
  lapses: number;
  nextReviewAt: number;
  lastReviewedAt: number;
}

export interface MonthPlan {
  month: number; // 1..12
  quarter: 1 | 2 | 3 | 4;
  title: string;
  subtitle: string;
  levelTarget: LevelTag;
  focusCategories: Category[];
  grammarFocusRu: string;
  weeklyGoalMinutes: number;
  phraseIds: string[];
  scenarioIds: string[];
  labTasksRu: string[];
  livePracticeTaskRu: string;
  checkpointRu: string;
}

export interface RoadmapProgress {
  currentMonth: number; // 1..12
  completedCheckpoints: number[];
}
