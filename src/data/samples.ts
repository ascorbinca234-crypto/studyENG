export interface SampleText {
  id: string;
  label: string;
  sourceType: string;
  text: string;
}

export const SAMPLE_TEXTS: SampleText[] = [
  {
    id: 'sample-slack',
    label: 'Рабочий Slack',
    sourceType: 'Переписка в команде',
    text: `Hey team, quick heads-up: I'm still wrapping up the onboarding flow, so could we push our sync back by 20 minutes? Also, let's loop Sarah in so everyone is on the same page before we ship. Makes total sense to double-check the edge cases first.`,
  },
  {
    id: 'sample-youtube',
    label: 'YouTube-обзор',
    sourceType: 'Субтитры с YouTube',
    text: `Long story short, I tested this setup for 30 days and it turns out the cheapest option was actually a total game-changer. To be fair, it took me a couple of days to figure it out, but once it clicks, it's definitely worth a shot.`,
  },
  {
    id: 'sample-series',
    label: 'Диалог из сериала',
    sourceType: 'Разговорная речь',
    text: `Sorry I'm late — it completely slipped my mind that traffic gets crazy at six. No worries at all! Want to grab a quick bite before the movie? Yeah, I'm down, fair enough.`,
  },
];
