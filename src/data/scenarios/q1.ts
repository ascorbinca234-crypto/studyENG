import { Scenario } from '../../types';

export const SCENARIOS_Q1: Scenario[] = [
  // ==================== MONTH 1 (4) ====================
  {
    id: 'slack-reschedule',
    month: 1,
    level: 'A2-B1',
    title: 'Перенести созвон в Slack',
    subtitle: 'Коллега зовёт на звонок через 10 минут, а ты не успеваешь.',
    category: 'work',
    durationMin: 2,
    partnerName: 'Alex',
    partnerRole: 'Product Manager',
    contextRu:
      'Ты заканчиваешь важную задачу и не успеваешь на созвон. Нужно вежливо попросить сдвинуть встречу и не звучать как робот.',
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
          whyRu: '«Push back» и «wrap up» — два главных рабочих глагола для переноса встреч.',
        },
      },
      {
        partnerLine: 'No worries at all! Does 3:30 PM work for you, or should we do tomorrow morning?',
        partnerLineRu: 'Вообще без проблем! Тебе удобно в 15:30 или лучше перенесём на завтра утром?',
        suggestions: [
          { text: '3:30 PM is good for me, thank you!', tag: 'Просто (A2)' },
          { text: '3:30 works great for me! Thanks for being flexible.', tag: 'Естественно (B1)' },
          { text: '3:30 is perfect — sounds like a plan! Appreciate it.', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: '3:30 works great for me — thanks for being flexible!',
          whyRu: '«Works for me» — естественный способ сказать «мне подходит».',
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
          whyRu: '«Walk you through it» значит «быстро провести по деталям / показать по шагам».',
        },
      },
    ],
    closingLine: 'Sounds like a plan! Talk at 3:30.',
    closingLineRu: 'Договорились! Услышимся в 15:30.',
  },
  {
    id: 'zoom-audio-freeze',
    month: 1,
    level: 'A2-B1',
    title: 'Завис звук на созвоне',
    subtitle: 'Коллега пропадает, а тебе нужно переспросить и уточнить дедлайн.',
    category: 'work',
    durationMin: 2,
    partnerName: 'Maya',
    partnerRole: 'Design Lead',
    contextRu:
      'Вы на созвоне. У Майи на секунду завис микрофон, ты не расслышал(а) ключевую деталь про сроки. Нужно спокойно переспросить.',
    systemPrompt:
      'You are Maya, a Design Lead on a Zoom call. Your audio briefly cut out while explaining a Friday deadline. Keep replies short (1-2 sentences), friendly and natural.',
    steps: [
      {
        partnerLine: '...so if we can get the updated copy by — [audio cuts out] — then we should be totally fine.',
        partnerLineRu: '...так что если мы получим обновлённый текст к — [звук пропал] — то всё будет отлично.',
        suggestions: [
          { text: 'Sorry, I did not hear you. Can you repeat?', tag: 'Просто (A2)' },
          { text: "Sorry Maya, you cut out for a second — I didn't quite catch the deadline.", tag: 'Естественно (B1)' },
          { text: 'Hold on, you broke up right at the key part — what day did you say?', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: "Sorry, you cut out for a second — I didn't quite catch that last part.",
          whyRu: '«You cut out» — точная фраза про пропадающий звук. «I didn\'t quite catch that» звучит мягко и живо.',
        },
      },
      {
        partnerLine: 'Oh, my bad! I said by Thursday afternoon so the dev team has time to review it.',
        partnerLineRu: 'Ой, сорри! Я сказала — к дню четверга, чтобы у разработчиков было время посмотреть.',
        suggestions: [
          { text: 'Okay, I understand. Thursday afternoon is possible.', tag: 'Просто (A2)' },
          { text: 'Got it, makes total sense. Thursday afternoon works for me.', tag: 'Естественно (B1)' },
          { text: "Ah, makes total sense! Just to make sure we're on the same page — draft or final?", tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: "Got it, makes total sense. Let's make sure we're on the same page — draft or final copy?",
          whyRu: 'Связка «Makes total sense + on the same page» сразу звучит как уверенный рабочий английский.',
        },
      },
      {
        partnerLine: 'A rough draft is totally fine! We can polish the details together on Friday.',
        partnerLineRu: 'Черновика вполне хватит! Детали отполируем вместе в пятницу.',
        suggestions: [
          { text: 'Great, I will send it on Thursday.', tag: 'Просто (A2)' },
          { text: 'Awesome, I will send a rough draft over by Thursday afternoon.', tag: 'Естественно (B1)' },
          { text: 'Sounds like a plan — I will drop the link in Slack as soon as it is ready.', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'Sounds like a plan — I will drop the link in Slack as soon as it is ready.',
          whyRu: '«Drop the link in Slack» — естественное рабочее «скину ссылку в Slack».',
        },
      },
    ],
    closingLine: 'Amazing, thanks a ton! See you on Friday.',
    closingLineRu: 'Супер, огромное спасибо! Увидимся в пятницу.',
  },
  {
    id: 'm1-meetup-intro',
    month: 1,
    level: 'A2-B1',
    title: 'Знакомство на митапе',
    subtitle: 'Кто ты, чем занимаешься и лёгкий small talk без неловких пауз.',
    category: 'life',
    durationMin: 2,
    partnerName: 'Alex',
    partnerRole: 'Product Designer',
    contextRu:
      'Ты пришёл(шла) на вечерний митап. Рядом у кофе-бара с тобой завязывает разговор дизайнер Алекс.',
    systemPrompt:
      'You are Alex, a friendly product designer at a casual evening tech/science meetup. Keep replies warm, concise (1-2 sentences), and natural at A2-B1 level.',
    steps: [
      {
        partnerLine: 'Hey! First time at this meetup? I am Alex — I do product design at a small startup.',
        partnerLineRu: 'Привет! Первый раз на этом митапе? Я Алекс — делаю продуктовый дизайн в небольшом стартапе.',
        suggestions: [
          { text: 'Hi Alex! Yes, my first time. I work in tech and science.', tag: 'Просто (A2)' },
          { text: "Hey! Yeah, first time here — I've been meaning to come for weeks.", tag: 'Естественно (B1)' },
          { text: "Nice to meet you, Alex! Yeah, first time — long story short, a friend dragged me here and I'm glad I came.", tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: "Nice to meet you! Yeah, first time — I've been meaning to check this meetup out for weeks.",
          whyRu: '«I\'ve been meaning to...» сразу задаёт живой, естественный тон знакомства.',
        },
      },
      {
        partnerLine: 'Awesome! What kind of projects are you working on these days?',
        partnerLineRu: 'Круто! А над какими проектами ты сейчас работаешь?',
        suggestions: [
          { text: 'I work on data and research. It is very interesting.', tag: 'Просто (A2)' },
          { text: 'Let me think for a second — mostly research and building practical tools.', tag: 'Естественно (B1)' },
          { text: 'To be completely honest, it is a mix of research and coding — keeps things interesting.', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'To be completely honest, it is a mix of research and coding — keeps things interesting.',
          whyRu: '«Keeps things interesting» — отличная разговорная фраза «не даёт заскучать».',
        },
      },
      {
        partnerLine: 'Sounds super cool! A few of us are grabbing pizza after the talks — want to join?',
        partnerLineRu: 'Звучит супер! Пара ребят и я собираемся на пиццу после докладов — пойдёшь с нами?',
        suggestions: [
          { text: 'Yes, I want to go! Thank you.', tag: 'Просто (A2)' },
          { text: "Yeah, I'm down for that! Sounds like a plan.", tag: 'Естественно (B1)' },
          { text: "Count me in, I'm definitely down — I'm starving anyway!", tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: "Yeah, I'm down for that! Sounds like a plan.",
          whyRu: '«I\'m down for that + Sounds like a plan» — идеальная пара для неформальных приглашений.',
        },
      },
    ],
    closingLine: 'Awesome! Let us grab seats before the first talk starts.',
    closingLineRu: 'Супер! Пошли займём места до начала первого доклада.',
  },
  {
    id: 'm1-morning-sync',
    month: 1,
    level: 'A2-B1',
    title: 'Короткий утренний стендап',
    subtitle: 'Что сделал вчера, планы на сегодня и где нужен короткий фидбэк.',
    category: 'work',
    durationMin: 2,
    partnerName: 'Sam',
    partnerRole: 'Team Lead',
    contextRu:
      'Утренний 5-минутный синк команды. Тимлид Сэм спрашивает твой статус на сегодня и есть ли блокеры.',
    systemPrompt:
      'You are Sam, a supportive team lead running a quick 5-minute morning standup. Keep replies concise (1-2 sentences), encouraging, and natural.',
    steps: [
      {
        partnerLine: 'Morning! Ready for a quick update — how did yesterday go, and what is on your plate today?',
        partnerLineRu: 'Доброе утро! Готов(а) к короткому апдейту — как прошёл вчерашний день и что в планах на сегодня?',
        suggestions: [
          { text: 'Morning! Yesterday I finished the tests. Today I will do the report.', tag: 'Просто (A2)' },
          { text: 'Morning! Quick heads-up: I finished the tests yesterday, and today I am wrapping up the report.', tag: 'Естественно (B1)' },
          { text: 'Morning Sam! Long story short, tests are green — today I am diving into the report.', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'Quick heads-up: I finished the tests yesterday, and today I am wrapping up the report.',
          whyRu: '«Quick heads-up» и «wrapping up» делают стендап чётким и живым.',
        },
      },
      {
        partnerLine: 'Nice! Anything blocking you, or do you need another pair of eyes on anything?',
        partnerLineRu: 'Класс! Тебя что-нибудь блокирует или нужен свежий взгляд на какую-то часть?',
        suggestions: [
          { text: 'Yes, one part is unclear. Can you check it later?', tag: 'Просто (A2)' },
          { text: 'Well, the thing is, one metric looks off — could you take a quick look after lunch?', tag: 'Естественно (B1)' },
          { text: 'To be completely honest, one edge case is tripping me up — would love a 5-minute sanity check.', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'Well, the thing is, one metric looks off — could you take a quick look after lunch?',
          whyRu: '«Looks off» (выглядит странно/не так) — естественный способ указать на проблему без драмы.',
        },
      },
      {
        partnerLine: 'For sure! Let us hop on a quick call at 2 PM and check it together. Does that work?',
        partnerLineRu: 'Конечно! Давай созвонимся ненадолго в 14:00 и глянем вместе. Подойдёт?',
        suggestions: [
          { text: 'Yes, 2 PM is good. Thank you!', tag: 'Просто (A2)' },
          { text: '2 PM? Sounds like a plan — I will send you the link beforehand.', tag: 'Естественно (B1)' },
          { text: 'Makes total sense — 2 PM works great, see you then!', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: '2 PM? Sounds like a plan — I will send you the link beforehand.',
          whyRu: '«Beforehand» (заранее) отлично дополняет рабочие договорённости.',
        },
      },
    ],
    closingLine: 'Perfect! Have a productive morning, talk at 2.',
    closingLineRu: 'Отлично! Продуктивного утра, созвонимся в 2.',
  },

  // ==================== MONTH 2 (4) ====================
  {
    id: 'coffee-wrong-order',
    month: 2,
    level: 'A2-B1',
    title: 'Перепутали заказ в кофейне',
    subtitle: 'Принесли горячий латте на обычном молоке вместо айс-латте на овсяном.',
    category: 'life',
    durationMin: 2,
    partnerName: 'Sam',
    partnerRole: 'Barista',
    contextRu:
      'Ты в кофейне за границей. Бариста по ошибке сделал горячий кофе вместо холодного на овсяном молоке. Нужно вежливо попросить переделать.',
    systemPrompt:
      'You are Sam, a friendly barista in a busy café who accidentally handed the user a hot regular latte instead of an iced oat latte. Keep replies short (1-2 sentences) and warm.',
    steps: [
      {
        partnerLine: 'Here you go! One hot latte for you. Enjoy!',
        partnerLineRu: 'Вот, держите! Один горячий латте. Приятного!',
        suggestions: [
          { text: 'Excuse me, this is wrong. I ordered iced oat latte.', tag: 'Просто (A2)' },
          { text: 'Oh, sorry to bother you — I think I actually ordered an iced oat latte.', tag: 'Естественно (B1)' },
          { text: 'Hey, super sorry, there seems to be a tiny mix-up — mine was supposed to be iced with oat milk.', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'Oh, sorry — I think I actually ordered an iced oat latte.',
          whyRu: 'Слово «actually» смягчает поправку, и фраза звучит дружелюбно.',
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
          whyRu: '«I\'m good» в кафе и магазинах значит «спасибо, больше ничего не нужно».',
        },
      },
      {
        partnerLine: 'Here is your iced oat latte! Sorry again about the wait — anything else I can get you?',
        partnerLineRu: 'Вот ваш айс-латте на овсяном! Ещё раз сорри за ожидание — что-нибудь ещё?',
        suggestions: [
          { text: 'No, that is all. Thank you!', tag: 'Просто (A2)' },
          { text: 'All good, thanks so much! Have a great day.', tag: 'Естественно (B1)' },
          { text: 'Looks awesome, really appreciate it — have a good one!', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'Looks awesome, really appreciate it — have a good one!',
          whyRu: '«Have a good one!» — самый естественный способ тепло попрощаться в кофейне.',
        },
      },
    ],
    closingLine: 'You too! Enjoy your coffee!',
    closingLineRu: 'И вам! Приятного кофе!',
  },
  {
    id: 'hotel-noisy-room',
    month: 2,
    level: 'A2-B1',
    title: 'Шумный номер в отеле',
    subtitle: 'Окна выходят на шумную улицу — просим поменять номер спокойно и вежливо.',
    category: 'life',
    durationMin: 2,
    partnerName: 'Claire',
    partnerRole: 'Front Desk',
    contextRu:
      'Ты только заселился(ась) в отель, но за окном стройка. Идёшь на ресепшн, чтобы мягко попросить переселить в номер потише.',
    systemPrompt:
      'You are Claire, a helpful hotel front desk receptionist. The guest is asking to switch rooms because of street noise. Keep replies short (1-2 sentences), polite, and natural.',
    steps: [
      {
        partnerLine: 'Hi there! Welcome back. Is everything okay with your room?',
        partnerLineRu: 'Здравствуйте! С возвращением. Всё ли в порядке с вашим номером?',
        suggestions: [
          { text: 'Hi, my room is very noisy. Can I change it?', tag: 'Просто (A2)' },
          { text: 'Hi! There seems to be an issue with street noise — is there any chance I could switch rooms?', tag: 'Естественно (B1)' },
          { text: 'Hey! The room is lovely, though the street noise is pretty loud — I was wondering if you have a quieter one?', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'Is there any chance we could switch to a quieter room?',
          whyRu: '«Is there any chance...» — золотой стандарт вежливой просьбы в поездках.',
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
          whyRu: '«Way better» (гораздо лучше) и «really appreciate it» звучат тепло и естественно.',
        },
      },
      {
        partnerLine: 'Here are your new keys! Oh, and breakfast starts at 7 AM tomorrow if you need it.',
        partnerLineRu: 'Вот ваши новые ключи! О, и завтрак завтра с 7 утра, если понадобится.',
        suggestions: [
          { text: 'Okay, thank you for telling me!', tag: 'Просто (A2)' },
          { text: 'Oh, 7 AM? Good to know, thanks!', tag: 'Естественно (B1)' },
          { text: 'Good to know, thanks! Before I forget, is the Wi-Fi password the same?', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'Good to know, thanks! Before I forget, is the Wi-Fi password the same?',
          whyRu: 'Комбинация «Good to know + Before I forget» звучит как речь опытного путешественника.',
        },
      },
    ],
    closingLine: 'Yes, same password! Hope you get a great night of sleep.',
    closingLineRu: 'Да, пароль тот же! Желаю отлично выспаться.',
  },
  {
    id: 'youtube-series-chat',
    month: 2,
    level: 'A2-B1',
    title: 'Обсуждаем сериал / YouTube',
    subtitle: 'Знакомый спрашивает, что интересного ты смотрел(а) в последнее время.',
    category: 'content',
    durationMin: 2,
    partnerName: 'Jordan',
    partnerRole: 'Friend',
    contextRu:
      'Лёгкий small talk за кофе или после созвона. Джордан спрашивает, что посоветуешь посмотреть вечером.',
    systemPrompt:
      'You are Jordan, a chill friend making small talk about shows, movies, or YouTube channels. Keep replies casual, warm, and short (1-2 sentences).',
    steps: [
      {
        partnerLine: 'Hey, I just finished my show and need something new to watch. Seen anything good lately?',
        partnerLineRu: 'Слушай, я только досмотрел свой сериал и ищу что-то новое. Смотрел(а) что-нибудь классное в последнее время?',
        suggestions: [
          { text: 'Yes, I watched a very good sci-fi show. You should watch it.', tag: 'Просто (A2)' },
          { text: 'Actually yes! What stood out to me was a new sci-fi thriller — definitely worth a shot.', tag: 'Естественно (B1)' },
          { text: 'To be fair, I mostly watch YouTube essays lately, though I did binge a killer thriller last weekend.', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: "What stood out to me was a new sci-fi thriller — it's definitely worth a shot.",
          whyRu: '«What stood out to me was...» + «worth a shot» — готовая формула для рекомендаций.',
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
          nativeWay: 'A bit slow at first, but it turns out nothing is what it seems by episode two.',
          whyRu: '«It turns out...» идеально держит интригу в пересказе без спойлеров.',
        },
      },
      {
        partnerLine: 'Sold! Adding it to my watchlist tonight. Want to grab coffee again next week and talk about it?',
        partnerLineRu: 'Продано! Добавляю в список на вечер. Выпьем ещё кофе на следующей неделе и обсудим?',
        suggestions: [
          { text: 'Yes, sure! See you next week.', tag: 'Просто (A2)' },
          { text: "Yeah, I'm down! Anyway, I should probably get going — talk soon!", tag: 'Естественно (B1)' },
          { text: 'Sounds like a plan! No spoilers until then — have a good one!', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: "Sounds like a plan! Anyway, I should probably get going — talk soon!",
          whyRu: 'Мягкое, естественное завершение дружеской встречи.',
        },
      },
    ],
    closingLine: 'Deal! No spoilers — see you next week!',
    closingLineRu: 'Договорились! Без спойлеров — увидимся на следующей неделе!',
  },
  {
    id: 'm2-airport-delay',
    month: 2,
    level: 'A2-B1',
    title: 'Перенос стыковочного рейса в аэропорту',
    subtitle: 'Рейс задержали — уточняешь альтернативу и ваучер у стойки гейта.',
    category: 'life',
    durationMin: 3,
    partnerName: 'Gate Agent',
    partnerRole: 'Airline Desk',
    contextRu:
      'Твой первый рейс задержался, и ты не успеваешь на стыковку. Подходишь к стойке авиакомпании, чтобы спокойно выяснить следующий рейс и получить ваучер.',
    systemPrompt:
      'You are a helpful airline gate agent assisting a traveler whose connecting flight was missed due to a delay. Keep replies polite, clear, and 1-2 sentences.',
    steps: [
      {
        partnerLine: 'Hi! How can I help you today? Did you just come in from the delayed flight?',
        partnerLineRu: 'Здравствуйте! Чем могу помочь? Вы как раз с задержанного рейса?',
        suggestions: [
          { text: 'Yes, I missed my next flight. What can I do?', tag: 'Просто (A2)' },
          { text: 'Hi! Yes, there seems to be an issue with my connection — I was wondering if there is a later flight today.', tag: 'Естественно (B1)' },
          { text: 'Hey! Yeah, we landed late and I missed my connection — any chance you can rebook me on the next flight out?', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'I missed my connection — is there any chance you can rebook me on the next flight out?',
          whyRu: '«Rebook me on the next flight out» — точная фраза, которую понимают в любом аэропорту мира.',
        },
      },
      {
        partnerLine: 'Let me check... Yes! I can put you on the 6:40 PM flight, and your checked bag will transfer automatically.',
        partnerLineRu: 'Сейчас проверю... Да! Могу посадить вас на рейс в 18:40, а багаж перегрузят автоматически.',
        suggestions: [
          { text: 'Thank you! Can I get a food voucher because of the wait?', tag: 'Просто (A2)' },
          { text: 'Oh, good to know, thanks! Would you mind checking if a meal voucher is included?', tag: 'Естественно (B1)' },
          { text: 'That is a huge relief, thanks! Before I forget, is there any chance a meal voucher is available for the layover?', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'That is a huge relief, thanks! Would you mind checking if a meal voucher is available?',
          whyRu: '«A huge relief» (огромное облегчение) + вежливое «Would you mind checking...» работают безотказно.',
        },
      },
      {
        partnerLine: 'Of course! Here is your new boarding pass and a 20-euro meal voucher. Boarding starts at Gate B12 at 6:10.',
        partnerLineRu: 'Конечно! Вот ваш новый посадочный и ваучер на еду на 20 евро. Посадка на гейте B12 в 18:10.',
        suggestions: [
          { text: 'Thank you very much! Goodbye.', tag: 'Просто (A2)' },
          { text: 'Gate B12 at 6:10 — got it, thank you so much for your help!', tag: 'Естественно (B1)' },
          { text: 'You are a lifesaver — really appreciate it, have a great shift!', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'You are a lifesaver — really appreciate your help!',
          whyRu: '«You are a lifesaver» (вы меня просто спасли) — очень тёплая благодарность.',
        },
      },
    ],
    closingLine: 'My pleasure! Have a much smoother rest of your trip.',
    closingLineRu: 'Пожалуйста! Пусть оставшаяся часть поездки пройдёт спокойнее.',
  },

  // ==================== MONTH 3 (4) ====================
  {
    id: 'science-coffee-networking',
    month: 3,
    level: 'B1',
    title: 'Нетворкинг на кофе-брейке конференции',
    subtitle: 'Подходишь к спикеру после интересного доклада, чтобы познакомиться и обменяться контактами.',
    category: 'science',
    durationMin: 3,
    partnerName: 'Elena',
    partnerRole: 'Senior Researcher',
    contextRu:
      'Перерыв на кофе на конференции. Ты видишь спикера, чей доклад тебе реально понравился, и хочешь завязать живой разговор без неловкости.',
    systemPrompt:
      'You are Elena, a warm senior researcher getting coffee during a conference break. The user approaches you about your talk. Keep replies natural, friendly, 1-2 sentences.',
    steps: [
      {
        partnerLine: 'Oh, hi there! Finally grabbing some coffee — how are you finding the conference so far?',
        partnerLineRu: 'О, привет! Наконец-то добралась до кофе — как тебе конференция пока что?',
        suggestions: [
          { text: 'Hi! It is very good. I liked your talk very much.', tag: 'Просто (A2)' },
          { text: 'Hi! Loving it so far — I really enjoyed your talk on data efficiency. How did you handle the smallest datasets?', tag: 'Естественно (B1)' },
          { text: 'Hey! Really enjoying it. What stood out to me in your talk was the ablation study — how did you set that up?', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'I really enjoyed your talk on data efficiency — how did you handle the smallest datasets?',
          whyRu: 'Комплимент + один конкретный вопрос сразу переводят разговор в живую профессиональную беседу.',
        },
      },
      {
        partnerLine:
          'Thanks so much! We actually used heavy augmentation for the small subsets. What kind of research are you working on?',
        partnerLineRu:
          'Спасибо большое! Мы использовали сильную аугментацию для малых подвыборок. А над каким исследованием ты работаешь?',
        suggestions: [
          { text: 'I work on machine learning for biology. It is similar to your work.', tag: 'Просто (A2)' },
          { text: "In short, we're trying to solve noisy biological data — what we found is that simpler models generalize better.", tag: 'Естественно (B1)' },
          { text: "I've been working on low-resource scientific data for two years — so far, we've managed to cut error rates in half.", tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: "In short, we're trying to solve noisy data — what we found is that simpler models generalize better.",
          whyRu: 'Короткий «elevator pitch» за 1 фразу: сразу понятно, чем ты занимаешься и что уже нашёл.',
        },
      },
      {
        partnerLine: 'That sounds super relevant to our lab! Do you have a paper or poster here I can check out?',
        partnerLineRu: 'Это звучит супер релевантно для нашей лабы! У тебя тут есть статья или постер, который можно глянуть?',
        suggestions: [
          { text: 'Yes, I can send you the link by email.', tag: 'Просто (A2)' },
          { text: "Yeah, I'd love to send you the preprint! It was really great catching up — let's stay in touch.", tag: 'Естественно (B1)' },
          { text: "I'm presenting a poster tomorrow at 2, and I'll happily email you the preprint — let's swap LinkedIn!", tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: "I'll happily send you the preprint! It was really great catching up — let's stay in touch.",
          whyRu: 'Естественное закрытие научного знакомства с реальным поводом написать.',
        },
      },
    ],
    closingLine: 'Awesome, just added you! See you at your poster tomorrow.',
    closingLineRu: 'Супер, уже добавила тебя! Увидимся завтра у твоего постера.',
  },
  {
    id: 'm3-explain-work-simple',
    month: 3,
    level: 'B1',
    title: 'Объяснить проект просто (за ужином)',
    subtitle: 'Новый знакомый не из твоей сферы спрашивает, чем ты занимаешься.',
    category: 'science',
    durationMin: 3,
    partnerName: 'Maya',
    partnerRole: 'Friend at dinner',
    contextRu:
      'Ужин в компании друзей. Майя (она не из твоей области) искренне интересуется твоей работой или исследованием — нужно объяснить просто и живо, без сухого жаргона.',
    systemPrompt:
      'You are Maya, a curious friend at a casual dinner who is not in the user technical/scientific field. Ask friendly follow-up questions in 1-2 sentences.',
    steps: [
      {
        partnerLine: 'So, I heard you do something pretty cool with research and tech — what do you actually work on?',
        partnerLineRu: 'Слушай, я слышала, ты занимаешься чем-то крутым в науке и технологиях — над чем ты вообще работаешь?',
        suggestions: [
          { text: 'I do data analysis and research models. It is a bit complicated.', tag: 'Просто (A2)' },
          { text: "In short, we're trying to solve slow diagnostics by training smarter algorithms — if that makes sense.", tag: 'Естественно (B1)' },
          { text: "I've been working on medical data for two years — what I mean is, we help doctors spot patterns much faster.", tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: "In short, we're trying to help doctors spot patterns faster — if that makes sense.",
          whyRu: 'Перевод сложной работы в человеческую пользу + «if that makes sense» сразу цепляют собеседника.',
        },
      },
      {
        partnerLine: 'Oh, that actually makes a ton of sense! Is it hard to test whether the system really works?',
        partnerLineRu: 'О, вот теперь реально понятно! А сложно проверить, правда ли система работает?',
        suggestions: [
          { text: 'Yes, it is hard because real data is messy.', tag: 'Просто (A2)' },
          { text: "From my perspective, clean data is the hardest part — so far, we've managed to test it on three clinics.", tag: 'Естественно (B1)' },
          { text: 'The way I see it, the real challenge is messy real-world cases — off the top of my head, that takes 70% of our time.', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: "From my perspective, messy real-world data is the hardest part — so far, we've managed to test it on three clinics.",
          whyRu: 'Present Perfect («we\'ve managed to») отлично показывает реальный прогресс без хвастовства.',
        },
      },
      {
        partnerLine: 'Super fascinating! Honestly, I am not super familiar with AI tools, so thanks for explaining it so clearly.',
        partnerLineRu: 'Очень круто! Честно, я не особо разбираюсь в ИИ-инструментах, так что спасибо, что так понятно объяснил(а).',
        suggestions: [
          { text: 'You are welcome! What about your work?', tag: 'Просто (A2)' },
          { text: "No worries at all! Speaking of work, I'm not super familiar with architecture — what have you been working on?", tag: 'Естественно (B1)' },
          { text: 'Anytime! Actually, I would love to hear about your projects too — what has been keeping you busy lately?', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: "Anytime! I'm not super familiar with your field either — what have you been working on lately?",
          whyRu: 'Красивый пас обратно собеседнику поддерживает живой баланс в диалоге.',
        },
      },
    ],
    closingLine: 'Oh, I am designing a small public library right now — totally different world, haha!',
    closingLineRu: 'О, я сейчас проектирую небольшую публичную библиотеку — совсем другой мир, ха-ха!',
  },
  {
    id: 'm3-poster-walkthrough',
    month: 3,
    level: 'B1',
    title: 'Короткий питч у постера на конференции',
    subtitle: 'Участник подходит к твоему постеру и просит за 2 минуты рассказать суть.',
    category: 'science',
    durationMin: 3,
    partnerName: 'Dr. Lin',
    partnerRole: 'Conference Attendee',
    contextRu:
      'Постерная сессия на конференции. К твоему стенду подходит доктор Лин и просит коротко провести по результатам.',
    systemPrompt:
      'You are Dr. Lin, a friendly fellow researcher visiting the user poster at a scientific conference. Ask concise, interested questions (1-2 sentences).',
    steps: [
      {
        partnerLine: 'Hi! Cool poster — could you give me the 60-second version of what you did here?',
        partnerLineRu: 'Привет! Классный постер — можешь дать 60-секундную версию того, что вы тут сделали?',
        suggestions: [
          { text: 'Sure! We tested a new method and got better speed.', tag: 'Просто (A2)' },
          { text: "Sure! In short, we're trying to solve noisy signals by adding a lightweight filter — what we found is a 30% speedup.", tag: 'Естественно (B1)' },
          { text: "Happy to! So far, we've managed to cut errors by 25%, which suggests that preprocessing matters more than model depth.", tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: "In short, we're trying to solve noisy signals — what we found is a 30% speedup without losing accuracy.",
          whyRu: 'Формула «проблема → что нашли» — лучший 60-секундный питч на постерной сессии.',
        },
      },
      {
        partnerLine: 'Interesting! Off the top of your head, how large was your validation set?',
        partnerLineRu: 'Интересно! Навскидку, насколько большой была ваша валидационная выборка?',
        suggestions: [
          { text: 'I think around five thousand samples.', tag: 'Просто (A2)' },
          { text: "Off the top of my head, I'd say around 5,000 samples across four labs.", tag: 'Естественно (B1)' },
          { text: "Off the top of my head, roughly 5,000 samples — and what we found is that the pattern holds across all four labs.", tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: "Off the top of my head, I'd say around 5,000 samples across four labs.",
          whyRu: '«Off the top of my head, I\'d say...» звучит уверенно и честно на любом научном вопросе.',
        },
      },
      {
        partnerLine: 'That is really solid! Building on what you showed, have you thought about testing it on mobile devices?',
        partnerLineRu: 'Очень крепко! Развивая то, что ты показал(а) — не думали протестировать это на мобильных устройствах?',
        suggestions: [
          { text: 'Yes, good idea! We want to try that next.', tag: 'Просто (A2)' },
          { text: "That's a great point — the way I see it, mobile is our natural next step.", tag: 'Естественно (B1)' },
          { text: 'Building on that, we are actually starting a mobile prototype next month — happy to stay in touch and share updates!', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'That is a great point — the way I see it, mobile is our natural next step.',
          whyRu: 'Показываешь, что услышал(а) идею и видишь стратегическое развитие работы.',
        },
      },
    ],
    closingLine: 'Love it! I just scanned your QR code — looking forward to reading the full paper.',
    closingLineRu: 'Класс! Я уже отсканировал твой QR-код — с удовольствием почитаю полную статью.',
  },
  {
    id: 'm3-language-exchange-first',
    month: 3,
    level: 'B1',
    title: 'Первая встреча с языковым партнёром',
    subtitle: 'Знакомишься, рассказываешь о целях и договариваешься о регулярных созвонах.',
    category: 'life',
    durationMin: 3,
    partnerName: 'Chris',
    partnerRole: 'Language Partner',
    contextRu:
      'Твой первый созвон с языковым партнёром Крисом (он учит русский, ты — английский). Нужно рассказать о себе, опыте и договориться о комфортном формате.',
    systemPrompt:
      'You are Chris, a friendly language exchange partner meeting the user on Zoom for the first time. Keep replies relaxed, supportive, and 1-2 sentences.',
    steps: [
      {
        partnerLine: 'Hey! So nice to finally meet you! How long have you been practicing English?',
        partnerLineRu: 'Привет! Так рад наконец познакомиться! Как давно ты практикуешь английский?',
        suggestions: [
          { text: 'Hi Chris! I learned at school, and now I practice every day.', tag: 'Просто (A2)' },
          { text: "Nice to meet you! I've been working on my speaking for a few months, focusing mainly on real-life phrases.", tag: 'Естественно (B1)' },
          { text: "Hey Chris! Honestly, I studied grammar for years, but I've only been actively speaking for a few months.", tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: "I've been working on my speaking for a few months, focusing mainly on real-life phrases.",
          whyRu: 'Present Perfect Continuous («I\'ve been working on...») — идеальное время для рассказа о процессе.',
        },
      },
      {
        partnerLine: 'Makes total sense — textbooks never teach how people actually talk! How should we split our calls?',
        partnerLineRu: 'Абсолютно логично — учебники никогда не учат тому, как люди реально говорят! Как разделим наши созвоны?',
        suggestions: [
          { text: 'Maybe 15 minutes English and 15 minutes Russian?', tag: 'Просто (A2)' },
          { text: 'From my perspective, 20 minutes in English and 20 in Russian works great — if that makes sense.', tag: 'Естественно (B1)' },
          { text: 'The way I see it, 20/20 is the sweet spot, and feel free to interrupt me if I say something unnatural!', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: 'From my perspective, 20 minutes each way is the sweet spot — if that makes sense.',
          whyRu: '«The sweet spot» (золотая середина) — отличное разговорное выражение.',
        },
      },
      {
        partnerLine: 'Love that! Does Thursday evening work for you to do this weekly?',
        partnerLineRu: 'Обожаю этот формат! Тебе удобно по четвергам вечером созваниваться раз в неделю?',
        suggestions: [
          { text: 'Yes, Thursday evening is great. See you then!', tag: 'Просто (A2)' },
          { text: "Thursday evening sounds like a plan! It was really great catching up — let's stay in touch.", tag: 'Естественно (B1)' },
          { text: 'Thursday works great for me! Super excited for this — see you next week!', tag: 'Как носитель' },
        ],
        nativeUpgrade: {
          nativeWay: "Thursday evening sounds like a plan! Really glad we connected — see you next week!",
          whyRu: '«Really glad we connected» — тёплая, живая фраза после первого знакомства.',
        },
      },
    ],
    closingLine: 'Awesome! I will send a recurring calendar invite. See you Thursday!',
    closingLineRu: 'Супер! Кину повторяющееся приглашение в календарь. До четверга!',
  },
];
