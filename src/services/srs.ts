import { SRSCardState, SRSRating } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;
const MIN_EASE = 1.3;
const MAX_EASE = 2.8;
const MAX_INTERVAL_DAYS = 180;

export type MasteryLevel = 'new' | 'due' | 'learning' | 'mastered';

export function createInitialSRSState(itemId: string): SRSCardState {
  return {
    itemId,
    ease: 2.5,
    intervalDays: 0,
    reps: 0,
    lapses: 0,
    nextReviewAt: 0,
    lastReviewedAt: 0,
  };
}

/**
 * SM-2 inspired scheduling tuned for active spoken constructions.
 * Clean 3-button rating: 'again' | 'good' | 'easy'.
 */
export function computeNextSRSState(
  prev: SRSCardState | undefined,
  itemId: string,
  rating: SRSRating,
  now = Date.now()
): SRSCardState {
  const base = prev ?? createInitialSRSState(itemId);

  if (rating === 'again') {
    return {
      ...base,
      ease: Math.max(MIN_EASE, Number((base.ease - 0.2).toFixed(2))),
      intervalDays: 0,
      reps: 0,
      lapses: base.lapses + 1,
      lastReviewedAt: now,
      // Due again in 10 minutes (same session / today)
      nextReviewAt: now + 10 * 60 * 1000,
    };
  }

  let nextIntervalDays: number;
  let nextEase = base.ease;

  if (rating === 'good') {
    if (base.reps === 0) {
      nextIntervalDays = 1;
    } else if (base.reps === 1) {
      nextIntervalDays = 3;
    } else {
      nextIntervalDays = Math.min(
        MAX_INTERVAL_DAYS,
        Math.max(base.intervalDays + 1, Math.round(base.intervalDays * base.ease))
      );
    }
  } else {
    // 'easy'
    nextEase = Math.min(MAX_EASE, Number((base.ease + 0.15).toFixed(2)));
    if (base.reps === 0) {
      nextIntervalDays = 4;
    } else if (base.reps === 1) {
      nextIntervalDays = 7;
    } else {
      nextIntervalDays = Math.min(
        MAX_INTERVAL_DAYS,
        Math.max(base.intervalDays + 2, Math.round(base.intervalDays * nextEase * 1.3))
      );
    }
  }

  return {
    ...base,
    ease: nextEase,
    intervalDays: nextIntervalDays,
    reps: base.reps + 1,
    lastReviewedAt: now,
    nextReviewAt: now + nextIntervalDays * DAY_MS,
  };
}

export function isCardDue(state: SRSCardState | undefined, now = Date.now()): boolean {
  if (!state || state.lastReviewedAt === 0) return false;
  return state.nextReviewAt <= now;
}

export function getMasteryLevel(state: SRSCardState | undefined, now = Date.now()): MasteryLevel {
  if (!state || state.lastReviewedAt === 0) return 'new';
  if (state.nextReviewAt <= now) return 'due';
  if (state.intervalDays >= 14 && state.reps >= 3) return 'mastered';
  return 'learning';
}

export function formatRussianDays(days: number): string {
  if (days <= 0) return 'сегодня';
  if (days === 1) return '1 день';
  if (days >= 2 && days <= 4) return `${days} дня`;
  if (days >= 5 && days <= 20) return `${days} дн.`;
  const mod10 = days % 10;
  const mod100 = days % 100;
  if (mod10 === 1 && mod100 !== 11) return `${days} день`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${days} дня`;
  return `${days} дн.`;
}

export function previewIntervalLabel(
  state: SRSCardState | undefined,
  itemId: string,
  rating: SRSRating
): string {
  if (rating === 'again') return 'сегодня';
  const next = computeNextSRSState(state, itemId, rating, Date.now());
  return `через ${formatRussianDays(next.intervalDays)}`;
}

export function formatCardStatusBadge(
  state: SRSCardState | undefined,
  now = Date.now()
): { label: string; tone: 'muted' | 'amber' | 'sage' | 'indigo' } {
  const level = getMasteryLevel(state, now);
  if (level === 'new') {
    return { label: 'Новая', tone: 'muted' };
  }
  if (level === 'due') {
    return { label: 'Пора повторить', tone: 'amber' };
  }
  if (level === 'mastered') {
    const daysLeft = Math.max(1, Math.ceil(((state?.nextReviewAt ?? now) - now) / DAY_MS));
    return { label: `На автомате • ${formatRussianDays(daysLeft)}`, tone: 'sage' };
  }
  const daysLeft = Math.max(1, Math.ceil(((state?.nextReviewAt ?? now) - now) / DAY_MS));
  return { label: `Повтор через ${formatRussianDays(daysLeft)}`, tone: 'indigo' };
}

/**
 * Orders items for smart study:
 * 1. Due for review (most overdue first)
 * 2. New items (unseen)
 * 3. Upcoming items (soonest nextReviewAt first, so long grind sessions never run out)
 */
export function prioritizeItemsBySRS<T extends { id: string }>(
  items: T[],
  srsMap: Record<string, SRSCardState>,
  now = Date.now()
): T[] {
  const due: T[] = [];
  const unseen: T[] = [];
  const upcoming: T[] = [];

  for (const item of items) {
    const st = srsMap[item.id];
    if (!st || st.lastReviewedAt === 0) {
      unseen.push(item);
    } else if (st.nextReviewAt <= now) {
      due.push(item);
    } else {
      upcoming.push(item);
    }
  }

  due.sort((a, b) => (srsMap[a.id]?.nextReviewAt ?? 0) - (srsMap[b.id]?.nextReviewAt ?? 0));
  upcoming.sort((a, b) => (srsMap[a.id]?.nextReviewAt ?? 0) - (srsMap[b.id]?.nextReviewAt ?? 0));

  return [...due, ...unseen, ...upcoming];
}
