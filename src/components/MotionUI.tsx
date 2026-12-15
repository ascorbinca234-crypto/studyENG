import React, { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { getSpeakingText, subscribeSpeaking } from '../services/speech';

export function useSpeakingText(): string | null {
  const [speaking, setSpeaking] = useState<string | null>(() => getSpeakingText());

  useEffect(() => {
    return subscribeSpeaking(setSpeaking);
  }, []);

  return speaking;
}

interface SpeakIconProps {
  text: string;
  className?: string;
}

export const SpeakIcon: React.FC<SpeakIconProps> = ({ text, className = 'w-4 h-4' }) => {
  const speaking = useSpeakingText();
  const isPlaying = Boolean(speaking && speaking === text.trim());

  if (isPlaying) {
    return (
      <span
        className={`inline-flex items-end justify-center gap-[2px] ${className}`}
        aria-hidden="true"
      >
        <span className="w-[2.5px] h-full rounded-full bg-current eq-bar" />
        <span className="w-[2.5px] h-full rounded-full bg-current eq-bar eq-bar-2" />
        <span className="w-[2.5px] h-full rounded-full bg-current eq-bar eq-bar-3" />
      </span>
    );
  }

  return <Volume2 className={className} />;
};

interface AnimatedCheckProps {
  className?: string;
}

export const AnimatedCheck: React.FC<AnimatedCheckProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9.5" opacity="0.25" />
    <path d="M8 12.5l2.7 2.7L16.5 9.5" className="animate-check-draw" />
  </svg>
);
