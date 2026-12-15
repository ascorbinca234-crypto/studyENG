import { Scenario } from '../../types';

// Preserved existing Q2 scenario (Month 6) for 100% compatibility.
// Full Q2 (Months 4-6: 12 scenarios) will be populated in Sprint 2.
export const SCENARIOS_Q2: Scenario[] = [
  {
    id: 'science-qa-tough-question',
    month: 6,
    level: 'B1+',
    title: 'Q&A после доклада на конференции',
    subtitle: 'Из зала задают каверзный вопрос про выборку и ограничения твоего исследования.',
    category: 'science',
    durationMin: 3,
    partnerName: 'Dr. Patel',
    partnerRole: 'Audience / Reviewer',
    contextRu:
      'Ты только что закончил(а) выступление на международной конференции. В зале поднимают руку и спрашивают про условие, которое вы ещё не тестировали.',
    systemPrompt:
      'You are Dr. Patel, an engaged researcher in the audience at an international scientific conference asking constructive but sharp Q&A questions after the user presentation. Keep replies concise (1-2 sentences), realistic, and academic-conversational.',
    steps: [
      {
        partnerLine:
          'Thanks for the clear talk! Quick question: did you test how your approach behaves on noisy real-world data, not just clean benchmarks?',
        partnerLineRu:
          'Спасибо за понятный доклад! Короткий вопрос: вы проверяли, как ваш подход ведёт себя на шумных реальных данных, а не только на чистых бенчмарках?',
        suggestions: [
          {
            text: 'Good question. We did not test noisy data yet, maybe we will do it later.',
            tag: 'Просто (A2)',
          },
          {
            text: "That's a great question — we haven't tested noisy field data yet, but our hypothesis is that the trend will hold.",
            tag: 'Естественно (B1)',
          },
          {
            text: "Great question! One limitation of our current study is clean data, so we're actually running a noisy benchmark next month.",
            tag: 'Как носитель',
          },
        ],
        nativeUpgrade: {
          nativeWay:
            "That's a great question — we haven't tested noisy field data yet, but our hypothesis is that the trend will hold.",
          whyRu:
            'Золотая конструкция для Q&A: признаёшь пробел без паники, сразу даёшь гипотезу и показываешь, что контролируешь тему.',
        },
      },
      {
        partnerLine:
          'Makes sense! And roughly how much faster is your pipeline compared to the standard baseline?',
        partnerLineRu:
          'Логично! А примерно насколько быстрее ваш пайплайн по сравнению со стандартным бейзлайном?',
        suggestions: [
          {
            text: 'It is much faster, about 5 times faster than the old method.',
            tag: 'Просто (A2)',
          },
          {
            text: 'To put this in perspective, our pipeline runs in 10 minutes instead of almost an hour.',
            tag: 'Естественно (B1)',
          },
          {
            text: 'What we found is a 5x speedup — to put this in perspective, a full run now fits inside a coffee break.',
            tag: 'Как носитель',
          },
        ],
        nativeUpgrade: {
          nativeWay: 'To put this in perspective, our pipeline runs in 10 minutes instead of almost an hour.',
          whyRu: '«To put this in perspective» мгновенно делает цифры понятными и запоминающимися для всей аудитории.',
        },
      },
      {
        partnerLine:
          'Very impressive. I have a few more specific questions about your loss function — do you have time to chat later?',
        partnerLineRu:
          'Очень впечатляет. У меня есть ещё пара детальных вопросов про вашу функцию потерь — будет время пообщаться позже?',
        suggestions: [
          {
            text: 'Yes, sure, we can talk after the session.',
            tag: 'Просто (A2)',
          },
          {
            text: "I'd love to dig into that — let's take it offline right after the session by the coffee stand!",
            tag: 'Естественно (B1)',
          },
          {
            text: "Absolutely, I'd love to dig into the details — feel free to find me at the poster hall during the break.",
            tag: 'Как носитель',
          },
        ],
        nativeUpgrade: {
          nativeWay: "I'd love to dig into that — let's catch up right after the session!",
          whyRu: '«Dig into» + «catch up» — идеальный живой академический нетворкинг.',
        },
      },
    ],
    closingLine: 'Awesome, see you by the coffee stand in 15 minutes!',
    closingLineRu: 'Супер, увидимся у кофе-стенда через 15 минут!',
  },
];
