import { Scenario } from '../types';

export const SCENARIOS: Scenario[] = [
  {
    id: 'slack-reschedule',
    title: 'Перенести созвон в Slack',
    subtitle: 'Коллега зовёт на звонок через 10 минут, а ты не успеваешь.',
    category: 'work',
    durationMin: 2,
    partnerName: 'Alex',
    partnerRole: 'Product Manager',
    contextRu: 'Ты заканчиваешь важную задачу и не успеваешь на созвон. Нужно вежливо попросить сдвинуть встречу и не звучать как робот.',
    systemPrompt:
      'You are Alex, a friendly product manager messaging the user on Slack about a quick sync in 10 minutes. Keep replies short (1-2 sentences), casual-professional, natural English at B1 level.',
    steps: [
      {
        partnerLine: 'Hey! Still good for our quick sync in 10 minutes?',
        partnerLineRu: 'Привет! У нас всё в силе по короткому созвону через 10 минут?',
        suggestions: [
          { text: 'Sorry, I am busy right now. Can we talk later?', tag: 'Просто (A2)' },
          { text: 'Hey! Could we push it back by 30 minutes? Wrapping something up.', tag: 'Естественно (B1)' },
          { text: 'Hey Alex, super tight right now — any chance we could move it to 3 PM?', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'Could we push it back by 30 minutes? I am just wrapping something up.',
          whyRu: '«Push back» и «wrap up» — два главных рабочих глагола для переноса встреч. Звучит в разы живее, чем «move later / finish my work».',
        },
      },
      {
        partnerLine: 'No worries at all! Does 3:30 PM work for you, or should we do tomorrow morning?',
        partnerLineRu: 'Вообще без проблем! Тебе удобно в 15:30 или лучше перенесём на завтра утром?',
        suggestions: [
          { text: '3:30 PM is good for me, thank you!', tag: 'Просто (A2)' },
          { text: '3:30 works great for me! Thanks for being flexible.', tag: 'Естественно (B1)' },
          { text: '3:30 is perfect — appreciate it! I will send over a quick update beforehand.', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: '3:30 works great for me — thanks for being flexible!',
          whyRu: '«Works for me» — естественный способ сказать «мне подходит», а «thanks for being flexible» — короткий и тёплый способ поблагодарить за перенос.',
        },
      },
      {
        partnerLine: 'Awesome, I will update the calendar invite. Anything specific you want me to look at before we hop on?',
        partnerLineRu: 'Супер, обновлю приглашение в календаре. Есть что-то конкретное, на что мне глянуть до созвона?',
        suggestions: [
          { text: 'No, nothing special. I will show everything on the call.', tag: 'Просто (A2)' },
          { text: 'Nothing urgent — I will share my screen and walk you through it.', tag: 'Естественно (B1)' },
          { text: 'All good for now, I will just drop the link in chat a few minutes before.', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'Nothing urgent — I will share my screen and walk you through it.',
          whyRu: '«Walk you through it» значит «быстро провести тебя по деталям / показать по шагам». На рабочих созвонах используется постоянно.',
        },
      },
    ],
    closingLine: 'Sounds like a plan! Talk at 3:30.',
    closingLineRu: 'Договорились! Услышимся в 15:30.',
  },
  {
    id: 'zoom-audio-freeze',
    title: 'Завис звук на созвоне',
    subtitle: 'Коллега пропадает, а тебе нужно переспросить и уточнить дедлайн.',
    category: 'work',
    durationMin: 2,
    partnerName: 'Maya',
    partnerRole: 'Design Lead',
    contextRu: 'Вы на созвоне. У Майи на секунду завис микрофон, ты не расслышал(а) ключевую деталь про сроки. Нужно спокойно переспросить.',
    systemPrompt:
      'You are Maya, a Design Lead on a Zoom call. Your audio briefly cut out while explaining a Friday deadline. Keep replies short (1-2 sentences), friendly and natural.',
    steps: [
      {
        partnerLine: '...so if we can get the updated copy by — [audio cuts out] — then we should be totally fine.',
        partnerLineRu: '...так что если мы получим обновлённый текст к — [звук пропал] — то всё будет отлично.',
        suggestions: [
          { text: 'Sorry, I did not hear you. Can you repeat?', tag: 'Просто (A2)' },
          { text: "Sorry Maya, you cut out for a second — I didn't catch the deadline.", tag: 'Естественно (B1)' },
          { text: 'Hold on, you broke up right at the key part — what day did you say?', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: "Sorry, you cut out for a second — I didn't catch that last part.",
          whyRu: '«You cut out» / «you broke up» — точные фразы про пропадающий звук. «I didn\'t catch that» звучит намного мягче, чем школьное «repeat please».',
        },
      },
      {
        partnerLine: 'Oh, my bad! I said by Thursday afternoon so the dev team has time to review it.',
        partnerLineRu: 'Ой, сорри! Я сказала — к дню четверга, чтобы у разработчиков было время посмотреть.',
        suggestions: [
          { text: 'Okay, I understand. Thursday afternoon is possible.', tag: 'Просто (A2)' },
          { text: 'Got it, makes total sense. Thursday afternoon works for me.', tag: 'Естественно (B1)' },
          { text: 'Ah, makes sense! Just to be on the same page — do you need the final version or a draft?', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'Got it, makes total sense. Just to be on the same page, do you need a draft or the final copy?',
          whyRu: 'Связка «Makes total sense + Just to be on the same page» сразу показывает уверенный рабочий английский.',
        },
      },
      {
        partnerLine: 'A rough draft is totally fine! We can polish the details together on Friday.',
        partnerLineRu: 'Черновика вполне хватит! Детали отполируем вместе в пятницу.',
        suggestions: [
          { text: 'Great, I will send it on Thursday.', tag: 'Просто (A2)' },
          { text: 'Awesome, I will send a rough draft over by Thursday afternoon.', tag: 'Естественно (B1)' },
          { text: 'Perfect, I will ping you in Slack as soon as it is ready.', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'Perfect, I will ping you in Slack as soon as the draft is ready.',
          whyRu: '«Ping you» — стандартное рабочее «напишу / маякну тебе».',
        },
      },
    ],
    closingLine: 'Amazing, thanks a ton! See you on Friday.',
    closingLineRu: 'Супер, огромное спасибо! Увидимся в пятницу.',
  },
  {
    id: 'coffee-wrong-order',
    title: 'Перепутали заказ в кофейне',
    subtitle: 'Принесли горячий латте на обычном молоке вместо айс-латте на овсяном.',
    category: 'life',
    durationMin: 2,
    partnerName: 'Sam',
    partnerRole: 'Barista',
    contextRu: 'Ты в кофейне за границей. Бариста по ошибке сделал горячий кофе вместо холодного на овсяном молоке. Нужно вежливо и без неловкости попросить переделать.',
    systemPrompt:
      'You are Sam, a friendly barista in a busy café who accidentally handed the user a hot regular latte instead of an iced oat latte. Keep replies short (1-2 sentences) and warm.',
    steps: [
      {
        partnerLine: 'Here you go! One hot latte for you. Enjoy!',
        partnerLineRu: 'Вот, держите! Один горячий латте. Приятного!',
        suggestions: [
          { text: 'Excuse me, this is wrong. I ordered iced oat latte.', tag: 'Просто (A2)' },
          { text: 'Oh, sorry to bother you — I think I actually ordered an iced oat latte.', tag: 'Естественно (B1)' },
          { text: 'Hey, super sorry, I think there was a tiny mix-up — mine was supposed to be iced with oat milk.', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'Oh, sorry — I think I actually ordered an iced oat latte.',
          whyRu: 'Слово «actually» смягчает поправку, и фраза звучит максимально дружелюбно, без резкого «this is wrong».',
        },
      },
      {
        partnerLine: 'Oh no, my mistake! Let me remake that for you right away. Did you want any syrup in it?',
        partnerLineRu: 'Ой, моя ошибка! Сейчас быстро переделаю. Сироп добавлять?',
        suggestions: [
          { text: 'No syrup, thank you.', tag: 'Просто (A2)' },
          { text: "No syrup, I'm good — thank you so much!", tag: 'Естественно (B1)' },
          { text: 'No worries at all! Just plain iced oat latte, no syrup needed.', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: "No worries at all! No syrup, I'm good — thanks!",
          whyRu: '«I\'m good» в кафе и магазинах значит «спасибо, больше ничего не нужно». Очень частая разговорная фраза.',
        },
      },
    ],
    closingLine: 'Coming right up! Give me just a minute.',
    closingLineRu: 'Сейчас будет! Буквально минутку.',
  },
  {
    id: 'hotel-noisy-room',
    title: 'Шумный номер в отеле',
    subtitle: 'Окна выходят на шумную улицу — просим поменять номер спокойно и вежливо.',
    category: 'life',
    durationMin: 2,
    partnerName: 'Claire',
    partnerRole: 'Front Desk',
    contextRu: 'Ты только заселился(ась) в отель, но за окном стройка. Идёшь на ресепшн, чтобы мягко попросить переселить в номер потише.',
    systemPrompt:
      'You are Claire, a helpful hotel front desk receptionist. The guest is asking to switch rooms because of street noise. Keep replies short (1-2 sentences), polite, and natural.',
    steps: [
      {
        partnerLine: 'Hi there! Welcome back. Is everything okay with your room?',
        partnerLineRu: 'Здравствуйте! С возвращением. Всё ли в порядке с вашим номером?',
        suggestions: [
          { text: 'Hi, my room is very noisy. Can I change it?', tag: 'Просто (A2)' },
          { text: 'Hi! The room is nice, but it is quite noisy outside. Is there any chance I could switch?', tag: 'Естественно (B1)' },
          { text: 'Hey! Everything looks great, except the street noise is pretty loud — any chance you have a quieter room?', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'Is there any chance we could switch to a quieter room?',
          whyRu: '«Is there any chance...» — золотой стандарт вежливой просьбы в поездках. Почти всегда располагает людей помочь.',
        },
      },
      {
        partnerLine: 'I completely understand — that street gets loud! Let me check... I have a courtyard room on the 4th floor. Would that work?',
        partnerLineRu: 'Полностью понимаю — эта улица шумная! Сейчас проверю... Есть номер с окнами во двор на 4-м этаже. Подойдёт?',
        suggestions: [
          { text: 'Yes, that is much better. Thank you!', tag: 'Просто (A2)' },
          { text: 'That sounds way better, thank you so much for checking!', tag: 'Естественно (B1)' },
          { text: 'Oh, a courtyard room would be a lifesaver! Really appreciate it.', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'That sounds way better — really appreciate it!',
          whyRu: '«Way better» (гораздо лучше) и «really appreciate it» (очень ценю) звучат тепло и естественно.',
        },
      },
    ],
    closingLine: 'My pleasure! Here are your new key cards — hope you get a great night of sleep.',
    closingLineRu: 'Пожалуйста! Вот новые ключ-карты — желаю отлично выспаться.',
  },
  {
    id: 'youtube-series-chat',
    title: 'Обсуждаем сериал / YouTube',
    subtitle: 'Знакомый спрашивает, что интересного ты смотрел(а) в последнее время.',
    category: 'content',
    durationMin: 2,
    partnerName: 'Jordan',
    partnerRole: 'New coworker',
    contextRu: 'Лёгкий small talk за кофе или после созвона. Джордан спрашивает, что посоветуешь посмотреть вечером.',
    systemPrompt:
      'You are Jordan, a chill coworker making small talk about shows, movies, or YouTube channels. Keep replies casual, warm, and short (1-2 sentences).',
    steps: [
      {
        partnerLine: 'Hey, I just finished my show and need something new to watch. Seen anything good lately?',
        partnerLineRu: 'Слушай, я только досмотрел свой сериал и ищу что-то новое. Смотрел(а) что-нибудь классное в последнее время?',
        suggestions: [
          { text: 'Yes, I watched a very good sci-fi show. You should watch it.', tag: 'Просто (A2)' },
          { text: 'Actually yes! I just got into a great sci-fi show — totally worth checking out.', tag: 'Естественно (B1)' },
          { text: 'To be fair, I mostly watch YouTube essays lately, but I did binge a killer thriller last weekend.', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'I just got into a great show — totally worth checking out.',
          whyRu: '«Get into [something]» — подсесть / втянуться во что-то. «Worth checking out» — точно стоит глянуть.',
        },
      },
      {
        partnerLine: 'Oh nice, I love a good recommendation! What is the vibe — dark and intense, or more chill?',
        partnerLineRu: 'О, класс, обожаю хорошие рекомендации! Какой там вайб — мрачно и напряжённо или более лайтово?',
        suggestions: [
          { text: 'It is a little dark, but the story is very interesting.', tag: 'Просто (A2)' },
          { text: 'A bit slow at first, but long story short, the plot twist hooked me.', tag: 'Естественно (B1)' },
          { text: 'Pretty intense, honestly — it turns out nothing is what it seems in episode one.', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'A bit slow at first, but long story short, the plot twist completely hooked me.',
          whyRu: '«Long story short» и «hooked me» (зацепило) — классика живых отзывов на фильмы, сериалы и видео.',
        },
      },
    ],
    closingLine: 'Sold! Adding it to my watchlist tonight.',
    closingLineRu: 'Продано! Добавляю в список на вечер.',
  },
];
