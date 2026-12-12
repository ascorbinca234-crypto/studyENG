export interface SampleText {
  id: string;
  label: string;
  sourceType: string;
  text: string;
}

export const SAMPLE_TEXTS: SampleText[] = [
  {
    id: 'sample-science',
    label: 'Доклад на конференции',
    sourceType: 'Наука и конференции',
    text: `What we found is that our lightweight model matches the baseline at a fraction of the cost. To put this in perspective, training takes 20 minutes instead of six hours. One limitation of our approach is small sample size, so we are currently running an external validation study. I'd love to dig into the details after the session!`,
  },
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
    label: 'Живое общение',
    sourceType: 'Разговорная речь',
    text: `I've been meaning to call you all week! Sorry I'm late — I see where you're coming from, though I think we should grab a quick bite first. No worries at all, yeah, I'm down!`,
  },
];
