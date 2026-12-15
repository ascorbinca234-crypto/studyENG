import { Category, PhraseItem } from '../types';
import { CORE_CONVERSATION_PHRASES } from './corePhrases';
import { PHRASES_Q1 } from './phrases/q1';
import { PHRASES_Q2 } from './phrases/q2';
import { PHRASES_Q3 } from './phrases/q3';
import { PHRASES_Q4 } from './phrases/q4';

export const CATEGORY_INFO: Record<
  Category,
  { label: string; shortLabel: string; description: string; badgeClass: string }
> = {
  core: {
    label: 'Разговорный клей',
    shortLabel: 'Клей (90)',
    description: '90 универсальных фраз в 10 блоках: паузы, реакции, мнение, спор, просьбы и прощание',
    badgeClass: 'text-[#1F4233] bg-[#E6F1EC]',
  },
  science: {
    label: 'Наука и конференции',
    shortLabel: 'Наука',
    description: 'Доклады, Q&A, нетворкинг на кофе-брейках, обсуждение статей и методов',
    badgeClass: 'text-[#3B4B7C] bg-[#EEF1FA]',
  },
  life: {
    label: 'Живое общение',
    shortLabel: 'Общение',
    description: 'Повседневные разговоры, знакомства, поездки, кафе, выражение мнения',
    badgeClass: 'text-[#7D5A1C] bg-[#FDF8EE]',
  },
  work: {
    label: 'Работа и созвоны',
    shortLabel: 'Работа',
    description: 'Slack, Zoom, переносы дедлайнов, синки, интервью',
    badgeClass: 'text-[#2F5D4A] bg-[#EDF4F0]',
  },
  content: {
    label: 'YouTube и статьи',
    shortLabel: 'Контент',
    description: 'Подкасты, обзоры, сериалы, сторителлинг и дискуссии',
    badgeClass: 'text-[#6A456D] bg-[#F6EEF7]',
  },
};

export const CURATED_PHRASES: PhraseItem[] = [
  ...PHRASES_Q1,
  ...PHRASES_Q2,
  ...PHRASES_Q3,
  ...PHRASES_Q4,
  ...CORE_CONVERSATION_PHRASES,
];
