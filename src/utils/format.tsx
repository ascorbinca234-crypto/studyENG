import React from 'react';

export function pluralizeRu(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs >= 11 && abs <= 19) return `${n} ${many}`;
  if (last === 1) return `${n} ${one}`;
  if (last >= 2 && last <= 4) return `${n} ${few}`;
  return `${n} ${many}`;
}

export function renderPattern(pattern: string): React.ReactNode {
  const parts = pattern.split(/(\[[^\]]+\])/g);
  return parts.map((part, idx) => {
    if (part.startsWith('[') && part.endsWith(']')) {
      const inner = part.slice(1, -1);
      const nextPart = parts[idx + 1] ?? '';
      const followedByPunct = /^[.,!?;:]/.test(nextPart);
      return (
        <span
          key={idx}
          className={`inline-block font-sans text-[0.78em] font-semibold tracking-normal bg-[var(--accent-soft)] text-[var(--accent-text)] border border-[var(--accent-border)]/70 px-2 py-0.5 rounded-lg align-baseline ${
            followedByPunct ? 'ml-0.5 mr-0' : 'mx-0.5'
          }`}
        >
          {inner}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}
