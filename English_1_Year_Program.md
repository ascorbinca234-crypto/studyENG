# ТЗ и контент-спецификация: Годовая программа обучения в Lumen English (A2–B1 → уверенный B2)

> **Статус документа:** готово к передаче в разработку и наполнение контентом.
> **Проект:** `Lumen English` (`two-min-english` — React 18 + TypeScript + Tailwind v4 + Vite, `localStorage`, клиентский ИИ Gemini/OpenAI).
> **Цель:** внедрить в существующий сайт системную программу на **12 месяцев (52 недели)** с минимальными правками архитектуры и достаточным объёмом материала на весь год: **180 конструкций (`PhraseItem`)**, **48 ролевых сценариев (`Scenario`)**, **48 практик для `ContentLabView`** и **12 ежемесячных чекпоинтов**.

---

## 1. Архитектурные ограничения (что НЕ нужно делать)

Чтобы сохранить лёгкость и спокойный UX Lumen English:
1. **Не добавлять новые вкладки** в `NAV_ITEMS` (`src/App.tsx`) — остаются текущие 6 (`home`, `grind`, `phrases`, `roleplay`, `lab`, `vault`).
2. **Не добавлять бэкенд, авторизацию и новые npm-зависимости** — всё продолжает жить в `localStorage`.
3. **Не делать жёстких блокировок («замков»)** — пользователь сам переключает текущий месяц (1–12), но по умолчанию сайт мягко держит фокус на выбранном месяце.
4. **Сохранить 100% обратную совместимость `localStorage`** — все **22 существующих `id`** в `src/data/phrases.ts` и **7 существующих `id`** в `src/data/scenarios.ts` должны остаться неизменными, чтобы не сломать `srsMap` (`lumen_english_srs_v1`) и `vault` (`lumen_english_vault_v1`).
5. **Не дублировать систему повторений** — использовать уже внедрённый SRS (`src/services/srs.ts`, `SRSCardState`, `SRSRating`).

---

## 2. Техническая спецификация изменений в коде

### 2.1. Типы (`src/types.ts`)
Добавить опциональные поля в существующие интерфейсы и описать `MonthPlan`:

```ts
export type LevelTag = 'A2-B1' | 'B1' | 'B1+' | 'B2';

// В PhraseItem добавить 2 опциональных поля:
export interface PhraseItem {
  // ...существующие поля без изменений
  month?: number; // 1..12 — принадлежность к месяцу программы
  level?: LevelTag;
}

// В Scenario добавить 2 опциональных поля:
export interface Scenario {
  // ...существующие поля без изменений
  month?: number; // 1..12
  level?: LevelTag;
}

export interface MonthPlan {
  month: number; // 1..12
  quarter: 1 | 2 | 3 | 4;
  title: string;
  subtitle: string;
  levelTarget: LevelTag;
  focusCategories: Category[];
  grammarFocusRu: string;
  weeklyGoalMinutes: number; // 300 (5 ч/нед) по умолчанию
  phraseIds: string[]; // 15 id из CURATED_PHRASES
  scenarioIds: string[]; // 4 id из SCENARIOS
  labTasksRu: string[]; // 4 конкретных задания (по 1 на неделю)
  livePracticeTaskRu: string; // 1 задача на живое общение вне сайта
  checkpointRu: string; // измеримый критерий закрытия месяца
}

export interface RoadmapProgress {
  currentMonth: number; // 1..12, default 1
  completedCheckpoints: number[]; // массив закрытых месяцев
}
```

### 2.2. Хранилище (`src/store/useAppStore.ts`)
Добавить 1 ключ в `KEYS`:
```ts
roadmap: 'lumen_english_roadmap_v1',
```
И 3 хелпера в `useAppStore()`:
- `roadmap: RoadmapProgress` (default: `{ currentMonth: 1, completedCheckpoints: [] }`)
- `setCurrentMonth(month: number): void`
- `toggleCheckpoint(month: number): void`
- `weeklyMinutes: number` — сумма `minutes` из `logs` за последние 7 дней (по `date` YYYY-MM-DD).

### 2.3. Структура файлов данных (разбиение по кварталам)
Чтобы файлы данных оставались читаемыми и их можно было наполнять поэтапно, разбить `phrases` и `scenarios` на 4 квартальных модуля, сохранив прежние экспорты:

```text
src/data/
├── roadmap.ts              # NEW: массив ROADMAP_MONTHS (12 объектов MonthPlan)
├── phrases.ts              # Реэкспорт CATEGORY_INFO + объединение Q1..Q4 в CURATED_PHRASES
├── phrases/
│   ├── q1.ts               # Месяцы 1–3 (45 конструкций, включая существующие ID)
│   ├── q2.ts               # Месяцы 4–6 (45 конструкций)
│   ├── q3.ts               # Месяцы 7–9 (45 конструкций)
│   └── q4.ts               # Месяцы 10–12 (45 конструкций)
├── scenarios.ts            # Объединение Q1..Q4 в SCENARIOS
├── scenarios/
│   ├── q1.ts               # Месяцы 1–3 (12 сценариев, включая существующие ID)
│   ├── q2.ts               # Месяцы 4–6 (12 сценариев)
│   ├── q3.ts               # Месяцы 7–9 (12 сценариев)
│   └── q4.ts               # Месяцы 10–12 (12 сценариев)
└── samples.ts              # Без изменений (опционально дополнять по кварталам)
```

### 2.4. Точечные изменения в UI (4 компонента)
1. **`src/components/HomeView.tsx`** — добавить компактную карточку **«План: Месяц X из 12»** между прогресс-баром SRS и Dual Hero:
   - Заголовок: `Месяц {month} • {title}` + бейдж уровня (`A2-B1` → `B2`) + компактный селектор `< 1..12 >`.
   - 2 индикатора из уже существующих данных:
     - *Конструкции месяца:* `X / 15` (считается по `srsMap[id]?.reps >= 1`).
     - *Время за 7 дней:* `{weeklyMinutes} / {weeklyGoalMinutes} мин`.
   - 2 быстрые кнопки:
     - **«Интенсив месяца»** → открывает `grind` с предвыбранным фильтром `month`.
     - **«Диалоги месяца (4)»** → открывает `roleplay` с фильтром `month`.
   - Сворачиваемый блок («Задания недели и чекпоинт месяца»): 4 пункта `labTasksRu`, задача `livePracticeTaskRu` и чекбокс `checkpointRu` (`toggleCheckpoint`).
2. **`src/components/PhrasesView.tsx`**:
   - В панель фильтров `TOPICS` добавить чип **`Месяц {currentMonth}`** (при активации фильтрует `CURATED_PHRASES` по `p.month === currentMonth`).
3. **`src/components/GrindView.tsx`**:
   - В `TOPICS` добавить первую опцию **`month`** («Текущий месяц: М{currentMonth}»).
   - При выборе `month` пул `pool` формируется из фраз `p.month === currentMonth` + `due`-карточек из `srsMap` за предыдущие месяцы (чтобы старый материал не забывался).
4. **`src/components/RoleplayView.tsx`**:
   - Добавить переключатель **`Месяц {currentMonth} (4)` / `Все ({SCENARIOS.length})`** и маленький бейдж `М{s.month}` на карточке сценария.

---

## 3. Контракт качества контента (для наполнения `q1..q4.ts`)

### Требования к каждому `PhraseItem`
- `id`: строго соответствует таблице ниже (уникальный kebab-case).
- `pattern`: обязательно содержит 1–2 интерактивных слота в квадратных скобках `[...]`, чтобы работала функция `renderPatternWithSlots()` в `PhrasesView.tsx`.
- `whenToUseRu`: 1 короткое предложение — в какой именно жизненной ситуации сказать.
- `insteadOf`: типичная «школьная» калька с русского уровня A2.
- `slotOptions`: **ровно 3** готовые живые подстановки для быстрой тренировки вслух.
- `quizSentence`: предложение с одним пропуском `___`, `quizAnswer` и **ровно 2** правдоподобных `distractors`.

### Требования к каждому `Scenario`
- `durationMin`: `2`–`5` минут.
- `steps`: **ровно 3 шага** диалога, каждый шаг содержит:
  - `partnerLine` + `partnerLineRu`,
  - 3 варианта `suggestions` с тегами `'Просто (A2)'`, `'Естественно (B1)'`, `'Как носитель'`,
  - `nativeUpgrade` (`nativeWay` + `whyRu`).
- `systemPrompt`: чёткая роль для Gemini/OpenAI (1–2 предложения на реплику, естественный темп, без перебивания на мелких ошибках, фокус на цели сценария).

---

## 4. Полная годовая контент-матрица (12 месяцев • 180 конструкций • 48 сценариев)

> **Обозначение `[существует]`** означает, что `id` уже есть в текущих `src/data/phrases.ts` или `src/data/scenarios.ts` — его нужно просто перенести в соответствующий квартальный файл и добавить поля `month` и `level`.

---

### КВАРТАЛ 1 (Месяцы 1–3): Снятие барьера и выход на уверенный B1
**Цель квартала:** убрать паузы и дословный перевод с русского, освоить 45 базовых живых конструкций и 12 ежедневных сценариев.

---

#### МЕСЯЦ 1 — Естественный старт: реакции, паузы и базовые созвоны
* **Метаданные:** `quarter: 1`, `levelTarget: 'A2-B1'`, `focusCategories: ['work', 'life']`, `weeklyGoalMinutes: 300`
* **Грамматика внутри конструкций:** естественный порядок слов, Present Simple / Continuous, Past Simple в коротких рассказах, вежливые просьбы с `Could we`.
* **Живая практика вне сайта:** 2 раза в неделю по 15 мин голосовой ИИ-диалог + 1 короткий созвон/чат с коллегой или в языковом клубе.
* **Чекпоинт месяца:** 12+ из 15 конструкций месяца пройдены в SRS (`reps >= 2`), все 4 сценария пройдены голосом на уровне `Естественно (B1)`, записано стартовое 2-минутное аудио «Точка А».

**Конструкции Месяца 1 (15 шт.):**

| # | `id` | Кат. | `pattern` | `insteadOf` | `meaningRu` |
| :- | :--- | :--- | :--- | :--- | :--- |
| 1 | `p-makes-sense` `[существует]` | `work` | `Makes total sense — [подтверждение / следующий шаг].` | `Yes, it is very logical.` | Абсолютно логично / полностью понятно |
| 2 | `p-push-back` `[существует]` | `work` | `Could we push [встречу/задачу] back by [время]?` | `Can we move the meeting later?` | Можем сдвинуть [X] на [время]? |
| 3 | `p-didnt-catch` `[существует]` | `work` | `Sorry, I didn't quite catch [что именно] — could you repeat?` | `Repeat please, I didn't hear.` | Прости, не расслышал(а) [X] — повторишь? |
| 4 | `p-same-page` `[существует]` | `work` | `Let's make sure we're on the same page about [тема].` | `Let's check we understand the same.` | Давай убедимся, что мы одинаково понимаем [X] |
| 5 | `p-get-back` `[существует]` | `work` | `Let me check [деталь] and I'll get back to you [когда].` | `I will answer you later.` | Проверю [X] и вернусь к тебе с ответом [когда] |
| 6 | `p-no-worries` `[существует]` | `life` | `No worries at all — [успокоение / альтернатива].` | `It is not a problem.` | Вообще без проблем / не переживай |
| 7 | `p-im-down` `[существует]` | `life` | `Yeah, I'm down for [идея/активность]!` | `Yes, I want to do this.` | Да, я за / я в деле! |
| 8 | `l-been-meaning` `[существует]` | `life` | `I've been meaning to [действие] for [срок].` | `I wanted to do this long time.` | Всё собирался(ась) [сделать X] уже [срок] |
| 9 | `p-long-story` `[существует]` | `content` | `Long story short, [главный итог].` | `Shortly speaking...` | Короче говоря, [итог] |
| 10 | `m1-fair-enough` | `life` | `Fair enough — [принятие позиции / шаг].` | `Okay, I accept your point.` | Справедливо / резонно / ладно |
| 11 | `m1-sounds-like-plan` | `life` | `[План/время]? Sounds like a plan!` | `Good plan, I agree.` | Звучит как план / договорились! |
| 12 | `m1-thing-is` | `life` | `Well, the thing is, [главная причина/нюанс].` | `The problem is that...` | Ну, дело в том, что [причина] |
| 13 | `m1-let-me-think` | `life` | `Let me think for a second — [ответ/идея].` | `Wait, I think now...` | Дай подумать секунду — [ответ] |
| 14 | `m1-quick-heads-up` | `work` | `Quick heads-up: [короткая новость/изменение].` | `Attention, I have news...` | Короткое предупреждение / держу в курсе |
| 15 | `m1-to-be-honest` | `content` | `To be completely honest, [честное мнение].` | `Honestly speaking...` | Если совсем честно, [мнение] |

**Сценарии Месяца 1 (4 шт.):**
1. `slack-reschedule` `[существует]` (`work`) — Перенос созвона и согласование времени в команде.
2. `zoom-audio-freeze` `[существует]` (`work`) — Проблемы со связью на Zoom-звонке, просьба повторить и подытожить.
3. `m1-meetup-intro` (`life`) — Знакомство на митапе/мероприятии: кто ты, чем занимаешься, лёгкий small talk. *Партнёр:* Alex (Product Designer).
4. `m1-morning-sync` (`work`) — Короткий утренний стендап: что сделал вчера, над чем работаешь сегодня, где нужен фидбэк. *Партнёр:* Sam (Team Lead).

**Задания для `ContentLabView` (4 недели):**
- Неделя 1: Вставить встроенный `sample-slack` и вытащить 5 фраз в `Vault`.
- Неделя 2: Вставить 1 реальное рабочее сообщение или письмо (своё или из рабочей переписки) и разобрать естественные формулировки.
- Неделя 3: Вставить 2-минутный фрагмент субтитров любимого YouTube-ролика и сохранить 5 живых реакций.
- Неделя 4: Вставить короткое описание своего дня (5–6 предложений на английском) и попросить ИИ вытащить апгрейды.

---

#### МЕСЯЦ 2 — Поездки, быт, вежливые просьбы и пересказ впечатлений
* **Метаданные:** `quarter: 1`, `levelTarget: 'A2-B1'`, `focusCategories: ['life', 'content']`, `weeklyGoalMinutes: 300`
* **Грамматика внутри конструкций:** будущее время (`be going to`, `will`, Present Continuous для планов), вежливые просьбы (`Would you mind`, `Is there any chance`), прошедшее время в историях.
* **Живая практика вне сайта:** 1 разговорная сессия (20–30 мин) в Free4talk / Tandem / клубе на тему путешествий, кино или быта.
* **Чекпоинт месяца:** уверенно разруливаете бытовые и дорожные ситуации в `Roleplay` без показа русского перевода; в `Vault` 35+ активных фраз.

**Конструкции Месяца 2 (15 шт.):**

| # | `id` | Кат. | `pattern` | `insteadOf` | `meaningRu` |
| :- | :--- | :--- | :--- | :--- | :--- |
| 1 | `p-any-chance` `[существует]` | `life` | `Is there any chance we could [просьба/вариант]?` | `Can we maybe do this?` | Есть ли шанс, что мы сможем [X]? |
| 2 | `p-turns-out` `[существует]` | `content` | `It turns out (that) [неожиданный факт].` | `We learned that...` | Оказывается / выяснилось, что [X] |
| 3 | `c-stood-out` `[существует]` | `content` | `What stood out to me was [яркая деталь].` | `The most interesting part was...` | Что мне особенно запомнилось — это [X] |
| 4 | `p-to-be-fair` `[существует]` | `content` | `To be fair, [справедливое замечание].` | `To be honest...` | Справедливости ради, [X] |
| 5 | `m2-would-you-mind` | `life` | `Would you mind [V-ing / просьба]?` | `Can you please do...?` | Не возражаешь, если...? / Не мог(ла) бы ты...? |
| 6 | `m2-wondering-if` | `life` | `I was wondering if [вежливый вопрос/просьба].` | `I want to ask if...` | Я хотел(а) спросить, не [вопрос] |
| 7 | `m2-seems-issue` | `life` | `There seems to be an issue with [проблема].` | `There is a problem with...` | Похоже, есть проблема с [X] (мягко и вежливо) |
| 8 | `m2-worth-a-shot` | `content` | `It's definitely worth a shot if [условие].` | `It is good to try.` | Точно стоит попробовать, если [X] |
| 9 | `m2-how-about` | `life` | `How about [V-ing / альтернатива]?` | `Let's do [X]?` | Как насчёт того, чтобы [X]? |
| 10 | `m2-good-to-know` | `life` | `Oh, [факт]? Good to know, thanks!` | `Thanks for information.` | О, [факт]? Буду знать, спасибо! |
| 11 | `m2-end-up` | `life` | `We ended up [V-ing / неожиданный исход].` | `Finally we did...` | В итоге мы оказались/сделали [X] |
| 12 | `m2-speaking-of` | `content` | `Speaking of [тема], [связанный вопрос/мысль].` | `About [X], I want to ask...` | Кстати, раз уж заговорили о [X]... |
| 13 | `m2-reminds-me` | `life` | `That reminds me — I still need to [действие].` | `I just remembered...` | Кстати, это напомнило мне — мне ещё нужно [X] |
| 14 | `m2-before-forget` | `work` | `Before I forget, could you [просьба]?` | `Wait, one more thing...` | Пока не забыл(а), можешь [X]? |
| 15 | `m2-get-going` | `life` | `Anyway, I should probably get going — [причина].` | `I need to go now.` | Ладно, мне, пожалуй, пора — [причина] |

**Сценарии Месяца 2 (4 шт.):**
1. `coffee-wrong-order` `[существует]` (`life`) — В кафе перепутали заказ: вежливо попросить заменить без неловкости.
2. `hotel-noisy-room` `[существует]` (`life`) — Шумный номер в отеле: попросить переселить на ресепшене.
3. `youtube-series-chat` `[существует]` (`content`) — Обсуждение сериала/YouTube-видео с другом: что зацепило, стоит ли смотреть.
4. `m2-airport-delay` (`life`) — Перенос стыковочного рейса в аэропорту: уточнить альтернативу и ваучер у стойки. *Партнёр:* Gate Agent.

**Задания для `ContentLabView` (4 недели):**
- Неделя 1: Встроенный `sample-youtube` → разобрать и сохранить фразы в `Vault`.
- Неделя 2: Субтитры 3-минутного трэвел- или техно-обзора на YouTube.
- Неделя 3: Короткий отзыв/пост на Reddit о фильме или поездке.
- Неделя 4: Встроенный `sample-series` → отработать вслух все связки.

---

#### МЕСЯЦ 3 — Опыт, наука, первые доклады и выход в живое общение
* **Метаданные:** `quarter: 1`, `levelTarget: 'B1'`, `focusCategories: ['science', 'life']`, `weeklyGoalMinutes: 300`
* **Грамматика внутри конструкций:** Present Perfect vs Past Simple (рассказ об опыте и сделанных результатах), Present Perfect Continuous (`for / since`), выражение мнения.
* **Живая практика вне сайта:** минимум 2 живых разговора (30+ мин) в разговорном клубе или с языковым партнёром.
* **Чекпоинт Q1:** записать 2-минутное аудио на ту же тему, что в День 0, и сравнить прогресс; 40+ из 45 конструкций Q1 в SRS (`reps >= 1`); 60+ фраз в `Vault` (`active`).

**Конструкции Месяца 3 (15 шт.):**

| # | `id` | Кат. | `pattern` | `insteadOf` | `meaningRu` |
| :- | :--- | :--- | :--- | :--- | :--- |
| 1 | `s-what-we-found` `[существует]` | `science` | `What we found is that [результат], which suggests that [вывод].` | `Our result is X. So we think Y.` | Мы обнаружили, что [X], а это указывает на [Y] |
| 2 | `s-enjoyed-your-talk` `[существует]` | `science` | `I really enjoyed your talk on [тема] — how did you handle [деталь]?` | `I liked your talk. Tell me about X.` | Очень понравился ваш доклад о [X] — как вы решили [Y]? |
| 3 | `s-building-on` `[существует]` | `science` | `Building on what [имя] said, [своё дополнение].` | `I want to add to what X said...` | Развивая мысль [имя], [дополнение] |
| 4 | `l-come-from` `[существует]` | `life` | `I see where you're coming from, though [своя мысль].` | `I understand you, but...` | Понимаю твою логику, однако [мысль] |
| 5 | `l-not-familiar` `[существует]` | `life` | `I'm not super familiar with [тема], could you give me the short version?` | `I don't know this topic.` | Я не глубоко в теме [X], расскажешь вкратце? |
| 6 | `m3-so-far-managed` | `science` | `So far, we've managed to [достижение], despite [сложность].` | `Until now we did [X].` | На данный момент нам удалось [X], несмотря на [Y] |
| 7 | `m3-working-on-for` | `science` | `I've been working on [проект] for [срок], focusing mainly on [фокус].` | `I work on X for two years.` | Я работаю над [X] уже [срок], в основном фокусируясь на [Y] |
| 8 | `m3-from-perspective` | `life` | `From my perspective, [позиция] makes more sense.` | `In my opinion...` | С моей точки зрения, [позиция] логичнее |
| 9 | `m3-way-i-see-it` | `life` | `The way I see it, we have [варианты/вывод].` | `How I think...` | Как я это вижу, у нас есть [X] |
| 10 | `m3-off-top-head` | `science` | `Off the top of my head, I'd say [примерная оценка].` | `I remember fast...` | Навскидку я бы сказал(а), [оценка] |
| 11 | `m3-what-i-mean` | `life` | `What I mean is, [пояснение проще].` | `I want to say...` | Я имею в виду, что [пояснение] |
| 12 | `m3-if-makes-sense` | `life` | `[Объяснение мысли] — if that makes sense.` | `Do you understand me?` | [Мысль] — если это звучит понятно |
| 13 | `m3-great-catching-up` | `life` | `It was really great catching up — let's stay in touch!` | `Nice to talk, write me.` | Было здорово пообщаться — будем на связи! |
| 14 | `m3-in-short` | `science` | `In short, we're trying to solve [проблема] by [метод].` | `Shortly, our goal is...` | Если вкратце, мы решаем [X] с помощью [Y] |
| 15 | `m3-whats-the-word` | `life` | `It's really... what's the word I'm looking for... [описание/слово].` | `I forgot the word...` | Это было... как же это слово... [X] |

**Сценарии Месяца 3 (4 шт.):**
1. `science-coffee-networking` `[существует]` (`science`) — Нетворкинг со спикером на кофе-брейке конференции.
2. `m3-explain-work-simple` (`science`) — Объяснить своё исследование/проект новому знакомому не из твоей сферы за 2 минуты. *Партнёр:* Maya (Friend at dinner).
3. `m3-poster-walkthrough` (`science`) — Короткий питч у постера: рассказать, что делали и что уже получилось. *Партнёр:* Dr. Lin (Conference attendee).
4. `m3-language-exchange-first` (`life`) — Первая встреча с языковым партнёром: рассказать об опыте, интересах и договориться о регулярных созвонах. *Партнёр:* Chris (Language partner).

**Задания для `ContentLabView` (4 недели):**
- Неделя 1: Встроенный `sample-science` → вытащить все научные связки.
- Неделя 2: Абстракт (Abstract) любой свежей статьи по вашей специальности.
- Неделя 3: Транскрипт 3-минутного вступления доклада на конференции / TED.
- Неделя 4: Ваш собственный короткий рассказ о себе и проекте (10 предложений) → апгрейд через ИИ.

---

### КВАРТАЛ 2 (Месяцы 4–6): Переезд, работа, созвоны и собеседования (B1 → B1+)
**Цель квартала:** закрыть 2 самые прикладные сферы — жизнь/переезд за границей и уверенная рабочая/научная коммуникация (созвоны, дедлайны, интервью, Q&A).

---

#### МЕСЯЦ 4 — Переезд и жизнь за границей (жильё, банк, врач, адаптация)
* **Метаданные:** `quarter: 2`, `levelTarget: 'B1'`, `focusCategories: ['life']`, `weeklyGoalMinutes: 300`
* **Грамматика внутри конструкций:** Zero/1st/2nd Conditionals (`If I were...`, `If we..., we could...`), `used to / get used to`, ключевые бытовые фразовые глаголы (`sort out`, `figure out`, `settle in`, `deal with`).
* **Живая практика вне сайта:** 1 разговор в неделю (30–40 мин) на темы жизни в другой стране, быта и привычек.
* **Чекпоинт месяца:** все 4 сценария переезда пройдены в ИИ-режиме без подглядывания в русский перевод; 15 новых конструкций в SRS.

**Конструкции Месяца 4 (15 шт.):**

| # | `id` | Кат. | `pattern` | `insteadOf` | `meaningRu` |
| :- | :--- | :--- | :--- | :--- | :--- |
| 1 | `m4-just-to-clarify` | `life` | `Just to clarify, does [услуга/цена] include [деталь]?` | `Question: is X included?` | Чисто для уточнения, [X] включает [Y]? |
| 2 | `m4-process-for` | `life` | `What's the usual process for [оформление/действие]?` | `How to do this document?` | Какая обычно процедура для [X]? |
| 3 | `m4-getting-used-to` | `life` | `I'm still getting used to [новая привычка/реалия].` | `I am not habit to X yet.` | Я всё ещё привыкаю к [X] |
| 4 | `m4-sort-out` | `life` | `I need to sort out [вопрос/бумаги] before [срок].` | `I need to solve X.` | Мне нужно уладить/разобраться с [X] до [срока] |
| 5 | `m4-figure-out` | `life` | `I'm trying to figure out how to [задача].` | `I try to understand how...` | Пытаюсь разобраться, как [сделать X] |
| 6 | `m4-settle-in` | `life` | `How are you settling in [город/новая работа]?` | `How is your new life?` | Как обустраиваешься / обживаешься в [X]? |
| 7 | `m4-if-were-you` | `life` | `If I were in your shoes, I'd [совет].` | `If I was you, I will...` | На твоём месте я бы [совет] |
| 8 | `m4-deal-with` | `life` | `Dealing with [бюрократия/проблема] takes way longer than expected.` | `Doing X is very long.` | Возня с [X] занимает куда больше времени, чем ожидалось |
| 9 | `m4-i-hear-you` | `life` | `I hear you — [поддержка], it's not easy.` | `I understand your problem.` | Понимаю тебя (с эмпатией) — это непросто |
| 10 | `m4-tell-me-about-it` | `life` | `Tell me about it — [похожий пример из жизни]!` | `Yes, I know it is hard.` | И не говори — [пример]! |
| 11 | `m4-feel-under-weather` | `life` | `I've been feeling a bit under the weather since [день].` | `I am a little sick.` | Я немного приболел(а) / неважно себя чувствую с [дня] |
| 12 | `m4-make-appointment` | `life` | `I'd like to book an appointment for [причина] sometime [когда].` | `I want to see doctor.` | Хотел(а) бы записаться на приём по поводу [X] |
| 13 | `m4-kind-of-like` | `life` | `It's kind of like [знакомый аналог], except [отличие].` | `It is similar to X, but...` | Это что-то вроде [X], только [отличие] |
| 14 | `m4-could-say-slower` | `life` | `Could you say that again a bit slower? I want to make sure I get it.` | `Speak slower please.` | Можете повторить чуть помедленнее? Хочу точно понять |
| 15 | `m4-keep-posted` | `life` | `Thanks, I'll keep you posted once [событие].` | `I will tell you news later.` | Спасибо, буду держать в курсе, как только [X] |

**Сценарии Месяца 4 (4 шт.):**
1. `m4-apartment-viewing` (`life`) — Звонок/просмотр квартиры: уточнить коммуналку, депозит, сроки заезда и условия расторжения. *Партнёр:* David (Landlord).
2. `m4-doctor-visit` (`life`) — Приём у врача за границей: описать симптомы, длительность, аллергии и уточнить рецепт. *Партнёр:* Dr. Miller (GP).
3. `m4-bank-support` (`life`) — Звонок в поддержку банка: карта заблокировалась после переезда или завис перевод. *Партнёр:* Bank Support Agent.
4. `m4-city-registration` (`life`) — Визит в муниципалитет/миграционный офис: уточнить список документов и сроки оформления. *Партнёр:* Office Clerk.

**Задания для `ContentLabView` (4 недели):**
- Неделя 1: Реальное объявление об аренде квартиры на английском (вытащить термины и условия).
- Неделя 2: FAQ любого европейского/международного банка или страховки.
- Неделя 3: YouTube-видео экспата про переезд и адаптацию (субтитры 3 мин).
- Неделя 4: Переписка с арендодателем или поддержкой (написать свой черновик и прогнать через Lab).

---

#### МЕСЯЦ 5 — Работа: созвоны, Slack, апдейты и вежливая дипломатия
* **Метаданные:** `quarter: 2`, `levelTarget: 'B1+'`, `focusCategories: ['work']`, `weeklyGoalMinutes: 300`
* **Грамматика внутри конструкций:** пассивный залог для статусов и процессов (`is being reviewed`, `was deployed`), hedging (смягчение отказов и критики), косвенные вопросы.
* **Живая практика вне сайта:** 1 раз в неделю — рабочий или учебный созвон/клуб на профессиональную тему (40 мин).
* **Чекпоинт месяца:** можете вести 15-минутный рабочий созвон, мягко сдвигать сроки и аргументировать компромиссы; 100+ фраз в `Vault` (`active`).

**Конструкции Месяца 5 (15 шт.):**

| # | `id` | Кат. | `pattern` | `insteadOf` | `meaningRu` |
| :- | :--- | :--- | :--- | :--- | :--- |
| 1 | `s-take-offline` `[существует]` | `science` | `Let's take [детальный вопрос] offline so we don't derail the call.` | `Let's talk later after meeting.` | Давай обсудим [X] отдельно после созвона |
| 2 | `m5-loop-in` | `work` | `Let's loop [имя/команду] in so everyone is aligned.` | `Let's add [имя] to chat.` | Давай подключим [имя], чтобы все были в курсе |
| 3 | `m5-afraid-tight` | `work` | `I'm afraid [срок] is a bit tight — how about [новый срок]?` | `No, I cannot finish on time.` | Боюсь, [срок] слишком впритык — как насчёт [нового]? |
| 4 | `m5-might-be-worth` | `work` | `It might be worth [V-ing] before we [следующий шаг].` | `You should do [X] first.` | Возможно, стоит [сделать X] до того, как мы [Y] |
| 5 | `m5-trade-off` | `work` | `The main trade-off here is [плюс X] versus [минус Y].` | `There is a plus and a minus.` | Главный компромисс здесь между [X] и [Y] |
| 6 | `m5-just-to-recap` | `work` | `Just to recap, our next steps are [шаг 1] and [шаг 2].` | `To summarize, we do...` | Коротко подытожим: наши следующие шаги — [X] и [Y] |
| 7 | `m5-if-got-you-right` | `work` | `So, if I got you right, you want us to [действие]?` | `You mean we do [X]?` | То есть, если я правильно понял(а), нужно [X]? |
| 8 | `m5-wrapping-up` | `work` | `I'm currently wrapping up [задача] and should have it ready [когда].` | `I almost finish [X].` | Я сейчас доделываю [X], будет готово [когда] |
| 9 | `m5-blocked-on` | `work` | `I'm currently blocked on [задача] waiting for [зависимость].` | `I cannot work because of [X].` | Я сейчас заблокирован(а) по [X], жду [Y] |
| 10 | `m5-feels-like` | `work` | `It feels like we're overcomplicating [задача].` | `I think it is too complex.` | По ощущениям, мы переусложняем [X] |
| 11 | `m5-double-check` | `work` | `Let's double-check [риск/деталь] before we sign off.` | `Let's check again [X].` | Давай перепроверим [X] перед финальным аппрувом |
| 12 | `m5-meet-halfway` | `work` | `Let's meet halfway and [компромиссный вариант].` | `Let's make compromise.` | Давай пойдём навстречу друг другу и [компромисс] |
| 13 | `m5-would-appreciate` | `work` | `I'd really appreciate it if you could [просьба] by [срок].` | `Please do [X] fast.` | Был(а) бы очень признателен(на), если бы ты [X] к [сроку] |
| 14 | `m5-on-top-of-that` | `work` | `[Аргумент 1], and on top of that, [аргумент 2].` | `Also, [аргумент 2].` | [X], и вдобавок к этому [Y] |
| 15 | `m5-wont-keep-you` | `work` | `Thanks for syncing! I won't keep you any longer.` | `Okay, bye, finish call.` | Спасибо за созвон! Не буду тебя больше задерживать |

**Сценарии Месяца 5 (4 шт.):**
1. `m5-deadline-pushback` (`work`) — Заказчик/менеджер просит успеть к пятнице, но задача реально требует больше времени: мягко аргументировать перенос. *Партнёр:* Rachel (Product Manager).
2. `m5-design-disagreement` (`work`) — Коллега предлагает сложное решение; вы предлагаете более простой MVP и объясняете trade-off. *Партнёр:* Marcus (Senior Engineer).
3. `m5-status-blocker` (`work`) — Еженедельный статус-звонок: объяснить, что готово, где блокер и кого нужно подключить (`loop in`). *Партнёр:* Anna (Engineering Manager).
4. `m5-client-scope-creep` (`work`) — Клиент просит «ещё одну маленькую фичу» поверх договора: вежливо зафиксировать границы и предложить этап 2. *Партнёр:* Tom (Client).

**Задания для `ContentLabView` (4 недели):**
- Неделя 1: Разобрать реальный рабочий PR/Slack-тред или деловое письмо.
- Неделя 2: Написать письмо с мягким отказом / переносом сроков и прогнать через `Lab`.
- Неделя 3: Вставить транскрипт 3-минутного продуктового демо / рабочего митапа с YouTube.
- Неделя 4: Написать короткий еженедельный апдейт по своим реальным задачам (5–7 буллитов) на английском.

---

#### МЕСЯЦ 6 — Собеседования (STAR), научный Q&A и самопрезентация
* **Метаданные:** `quarter: 2`, `levelTarget: 'B1+'`, `focusCategories: ['work', 'science']`, `weeklyGoalMinutes: 330`
* **Грамматика внутри конструкций:** Relative Clauses (`which suggests`, `where we had to`), косвенная речь (пересказ фидбэка/рецензий), Past Perfect для контекста кейсов.
* **Живая практика вне сайта:** 2 полноценных mock-интервью или Q&A-сессии (с ИИ или знакомым) по 25–30 минут.
* **Чекпоинт Q2 (полугодие):** повторный тест уровня (ориентир — уверенный B1+ / переход к B2); 3-минутная спонтанная аудиозапись + сравнение с Днём 0 и Месяцем 3; 130+ фраз в `Vault` (`active`).

**Конструкции Месяца 6 (15 шт.):**

| # | `id` | Кат. | `pattern` | `insteadOf` | `meaningRu` |
| :- | :--- | :--- | :--- | :--- | :--- |
| 1 | `s-great-question-untested` `[существует]` | `science` | `That's a great question — we haven't tested [X] yet, but our hypothesis is [Y].` | `I don't know, we didn't test it.` | Отличный вопрос — мы ещё не тестировали [X], но гипотеза в том, что [Y] |
| 2 | `s-put-in-perspective` `[существует]` | `science` | `To put this in perspective, [наглядное сравнение].` | `For comparison, it is fast.` | Чтобы был понятен масштаб, [сравнение] |
| 3 | `s-one-limitation` `[существует]` | `science` | `One limitation of our approach is [ограничение], so we're [как закрываем].` | `Our minus is [X].` | Одно из ограничений нашего подхода — [X], поэтому мы [Y] |
| 4 | `m6-main-challenge` | `work` | `The main challenge we faced was [проблема], which meant [последствие].` | `We had a big problem...` | Главный вызов, с которым мы столкнулись — [X], что означало [Y] |
| 5 | `m6-ended-up-doing` | `work` | `What I ended up doing was [конкретное действие].` | `Finally I did [X].` | В итоге я сделал(а) следующее: [действие] |
| 6 | `m6-as-a-result` | `work` | `As a result, we managed to cut [метрика] by [цифра].` | `Result was better by X.` | В результате нам удалось сократить [метрику] на [цифру] |
| 7 | `m6-key-takeaway` | `science` | `The key takeaway from [проект/опыт] is that [вывод].` | `Main lesson is...` | Главный вывод из [X] в том, что [вывод] |
| 8 | `m6-what-excites-me` | `work` | `What really excites me about [роль/лаборатория] is [причина].` | `I like this job because...` | Что меня по-настоящему вдохновляет в [X] — это [причина] |
| 9 | `m6-strength-in-action` | `work` | `One thing people usually rely on me for is [сильная сторона].` | `My strong side is...` | В чём люди обычно на меня полагаются — так это в [X] |
| 10 | `m6-learned-hard-way` | `work` | `Looking back, I learned the hard way that [урок].` | `I made mistake and learned...` | Оглядываясь назад, я на собственном опыте понял(а), что [урок] |
| 11 | `m6-they-pointed-out` | `science` | `The reviewers pointed out that [замечание], so we revised [что именно].` | `They said [X] was bad.` | Рецензенты указали на то, что [X], поэтому мы доработали [Y] |
| 12 | `m6-as-far-as-compensation` | `work` | `Based on my experience, I'm targeting somewhere around [диапазон].` | `I want salary [цифра].` | Исходя из моего опыта, я ориентируюсь примерно на [диапазон] |
| 13 | `m6-to-put-simply` | `science` | `To put it simply, [сложная идея простыми словами].` | `Simply speaking...` | Проще говоря, [объяснение] |
| 14 | `m6-fair-point-but` | `science` | `That's a fair point, though I'd argue that [контраргумент].` | `Good point, but I think...` | Резонное замечание, однако я бы возразил(а), что [X] |
| 15 | `m6-feel-free-reach` | `work` | `Thanks so much for your time — feel free to reach out if [вопрос].` | `Thank you, write me.` | Большое спасибо за время — пишите, если появятся вопросы |

**Сценарии Месяца 6 (4 шт.):**
1. `science-qa-tough-question` `[существует]` (`science`) — Каверзный вопрос на Q&A после доклада на конференции.
2. `m6-behavioral-interview` (`work`) — Поведенческое интервью: «Расскажите про сложный проект или конфликт в команде» (ответ по STAR). *Партнёр:* Claire (Hiring Manager).
3. `m6-offer-negotiation` (`work`) — Обсуждение оффера / гранта: вилка, формат работы, сроки старта и бонусы. *Партнёр:* Jordan (Recruiter).
4. `m6-phd-lab-interview` (`science`) — Интервью с научным руководителем / лидером R&D-команды о ваших методах и мотивации. *Партнёр:* Prof. Weber (PI).

**Задания для `ContentLabView` (4 недели):**
- Неделя 1: Разобрать 3–4 реальных описания вакансий или грантовых программ в вашей сфере.
- Неделя 2: Написать 2 своих кейса по методу STAR (150 слов каждый) и прогнать через `Lab`.
- Неделя 3: Фрагмент интервью с учёным или техлидом на YouTube (субтитры 3–4 мин).
- Неделя 4: Ответы на 3 самых сложных вопроса вашего будущего собеседования / защиты.

---

### КВАРТАЛ 3 (Месяцы 7–9): Глубина, живые носители, споры и презентации (B1+ → B2)
**Цель квартала:** научиться аргументировать, спорить, понимать быструю речь в YouTube/сериалах без субтитров и уверенно вести презентации и переговоры.

---

#### МЕСЯЦ 7 — Дискуссии, ретроспективы, гипотезы и работа с возражениями
* **Метаданные:** `quarter: 3`, `levelTarget: 'B1+'`, `focusCategories: ['content', 'science']`, `weeklyGoalMinutes: 330`
* **Грамматика внутри конструкций:** 3rd & Mixed Conditionals (`Had we known...`), модальные глаголы предположения в прошлом (`must have missed`, `should have checked`), `wish / if only`.
* **Живая практика вне сайта:** 1 дебатная или дискуссионная встреча в неделю (40–50 мин) в клубе уровня B2.
* **Чекпоинт месяца:** можете 10–15 минут спорить и приводить аргументы «за/против» в ИИ-диалоге на уровне `Как носитель`.

**Конструкции Месяца 7 (15 шт.):**

| # | `id` | Кат. | `pattern` | `insteadOf` | `meaningRu` |
| :- | :--- | :--- | :--- | :--- | :--- |
| 1 | `m7-get-appeal-catch` | `content` | `I get the appeal of [X], but the catch is [скрытый минус Y].` | `[X] is nice, but [Y] is bad.` | Понимаю, чем привлекает [X], но подвох в [Y] |
| 2 | `m7-in-hindsight` | `science` | `In hindsight, we definitely should have [V3 / действие в прошлом].` | `Now I think we needed to do...` | Задним умом мы точно должны были [сделать X] |
| 3 | `m7-not-necessarily` | `science` | `Not necessarily — [контрпример или нюанс].` | `Not always yes.` | Не обязательно — [контрпример] |
| 4 | `m7-not-convinced` | `science` | `I'm not entirely convinced that [тезис] holds up in practice.` | `I don't believe this works.` | Я не до конца убеждён(а), что [X] сработает на практике |
| 5 | `m7-on-one-hand` | `content` | `On the one hand [плюс], on the other hand [минус].` | `First [X], second [Y].` | С одной стороны [X], с другой стороны [Y] |
| 6 | `m7-depends-how-look` | `content` | `It depends on how you look at it — [два ракурса].` | `It depends.` | Смотря как на это посмотреть — [ракурсы] |
| 7 | `m7-must-have-missed` | `work` | `We must have missed [деталь] during [этап].` | `Probably we forgot [X].` | Мы, должно быть, упустили [X] на этапе [Y] |
| 8 | `m7-had-we-known` | `science` | `Had we known [факт] earlier, we would have [другое решение].` | `If we knew earlier...` | Знай мы [X] раньше, мы бы [сделали Y] |
| 9 | `m7-spot-on` | `content` | `You're spot on about [тема] — especially when it comes to [деталь].` | `You are completely right.` | Ты попал(а) в точку насчёт [X], особенно в плане [Y] |
| 10 | `m7-couldnt-agree-more` | `content` | `I couldn't agree more — [усиление мысли].` | `I very agree.` | Полностью согласен(на) — [усиление] |
| 11 | `m7-tend-to-think` | `content` | `I tend to think that [взвешенная позиция].` | `I usually think...` | Я склоняюсь к тому, что [позиция] |
| 12 | `m7-in-other-words` | `science` | `In other words, [переформулировка сути].` | `By other words...` | Другими словами, [суть] |
| 13 | `m7-let-me-rephrase` | `science` | `That came out wrong — let me rephrase that: [новая формулировка].` | `Sorry, I say again...` | Прозвучало не так — дай перефразирую: [X] |
| 14 | `m7-what-really-matters` | `content` | `What really matters here is [ключевой критерий], not [второстепенное].` | `Important thing is [X].` | Что здесь реально важно — это [X], а не [Y] |
| 15 | `m7-at-end-of-day` | `content` | `At the end of the day, [прагматичный итог].` | `In the final result...` | В конечном счёте / по большому счёту, [итог] |

**Сценарии Месяца 7 (4 шт.):**
1. `m7-postmortem-retro` (`work`) — Ретроспектива после срыва релиза/эксперимента: спокойно разобрать, что пошло не так, без поиска виноватых. *Партнёр:* Leo (Tech Lead).
2. `m7-ai-ethics-debate` (`content`) — Живой спор про влияние ИИ на науку и профессии: аргументы «за» и «против». *Партнёр:* Sophie (Journalist).
3. `m7-reviewer-rebuttal` (`science`) — Устное обсуждение жёстких правок рецензента: с чем согласиться, а что аргументированно отстоять. *Партнёр:* Co-author / Reviewer.
4. `m7-remote-vs-office` (`work`) — Дискуссия с руководством о гибридном/удалённом формате работы. *Партнёр:* Director.

**Задания для `ContentLabView` (4 недели):**
- Неделя 1: 4-минутный фрагмент TED Talk с сильной аргументацией.
- Неделя 2: Колонка мнений (Opinion piece) в The Economist / Nature News / TechCrunch.
- Неделя 3: Реальный комментарий рецензента (или дискуссия на Hacker News / Reddit).
- Неделя 4: Ваше короткое эссе-аргумент (150–200 слов) на спорную тему → разбор в `Lab`.

---

#### МЕСЯЦ 8 — Естественная речь носителей, подкасты и сериалы без субтитров
* **Метаданные:** `quarter: 3`, `levelTarget: 'B2'`, `focusCategories: ['content', 'life']`, `weeklyGoalMinutes: 330`
* **Грамматика внутри конструкций:** точные оттенки артиклей, каузатив (`have/get something done`), разговорные смягчители (softeners) и точные прилагательные вместо `very good / very bad`.
* **Живая практика вне сайта:** переход на режим «1-й просмотр YouTube/сериала без субтитров» + 1 неформальная беседа в неделю (45 мин).
* **Чекпоинт месяца:** понимаете 70–80% смысла в знакомых подкастах и сериалах без субтитров; речь в `Roleplay` звучит ритмично и естественно.

**Конструкции Месяца 8 (15 шт.):**

| # | `id` | Кат. | `pattern` | `insteadOf` | `meaningRu` |
| :- | :--- | :--- | :--- | :--- | :--- |
| 1 | `m8-as-far-as-tell` | `content` | `As far as I can tell, [наблюдение].` | `How I see it...` | Насколько я могу судить, [X] |
| 2 | `m8-game-changer` | `content` | `Switching to [X] was a total game-changer for [область].` | `[X] was very good.` | Переход на [X] полностью изменил правила игры |
| 3 | `m8-bit-of-stretch` | `content` | `Calling it [громкое слово] is a bit of a stretch.` | `It is exaggerated.` | Называть это [X] — немного перебор / натяжка |
| 4 | `m8-not-huge-fan` | `life` | `Personally, I'm not a huge fan of [X], I'd rather [Y].` | `I don't like [X].` | Лично я не большой фанат [X], я бы лучше [Y] |
| 5 | `m8-not-gonna-lie` | `life` | `Not gonna lie, [честная эмоциональная реакция].` | `Honestly, I tell you...` | Не буду врать / честно говоря, [реакция] |
| 6 | `m8-how-do-i-put` | `life` | `How do I put this — [деликатная мысль].` | `How to say this...` | Как бы это помягче сформулировать — [мысль] |
| 7 | `m8-way-more` | `content` | `It's way more [прилагательное] than I expected.` | `It is much more [X].` | Это куда более [X], чем я ожидал(а) |
| 8 | `m8-honestly-overrated` | `content` | `I think [X] is honestly a bit overrated.` | `[X] is not so good.` | По-моему, [X], честно говоря, немного переоценён |
| 9 | `m8-now-you-mention` | `life` | `Now that you mention it, [новая догадка/воспоминание].` | `Because you said it...` | Кстати, раз уж ты упомянул(а), [догадка] |
| 10 | `m8-get-it-done` | `life` | `I need to get [вещь/дело] [V3: fixed/checked/translated] this week.` | `Someone must fix my X.` | Мне нужно отдать [X] в [починку/проверку] на этой неделе |
| 11 | `m8-back-up-second` | `life` | `Wait, back up a second — [уточняющий вопрос]!` | `Stop, repeat please!` | Погоди, вернись на шаг назад — [вопрос]! |
| 12 | `m8-getting-back-to` | `content` | `Anyway, getting back to [предыдущая тема]...` | `Return to our topic...` | В общем, возвращаясь к [теме]... |
| 13 | `m8-you-get-idea` | `life` | `[Перечисление 2–3 примеров] — you get the idea.` | `And so on, you understand.` | [Примеры] — ну ты понял(а) идею |
| 14 | `m8-take-for-granted` | `content` | `We tend to take [X] for granted until [событие].` | `We don't appreciate [X].` | Мы привыкли воспринимать [X] как должное, пока не [Y] |
| 15 | `m8-have-good-one` | `life` | `Alright, talk soon — take care and have a good one!` | `Okay, goodbye!` | Ладно, на связи — береги себя, хорошего дня! |

**Сценарии Месяца 8 (4 шт.):**
1. `m8-dinner-new-friends` (`life`) — Неформальный ужин с новыми знакомыми за границей: переключение между темами, шутки, рекомендации мест. *Партнёр:* Hannah & Ben.
2. `m8-podcast-reaction` (`content`) — Обсуждение спорного выпуска подкаста/интервью с быстрым обменом мнениями. *Партнёр:* Jake (Friend).
3. `m8-service-repair` (`life`) — Сдать ноутбук/велосипед в сервис: объяснить плавающую проблему и уточнить сроки и цену (`get it fixed`). *Партнёр:* Technician.
4. `m8-book-movie-pitch` (`content`) — Порекомендовать любимый сериал/книгу так, чтобы собеседник захотел посмотреть, без спойлеров. *Партнёр:* Emma.

**Задания для `ContentLabView` (4 недели):**
- Неделя 1: 3-минутный фрагмент современного сериала (*Ted Lasso / The Office / Suits*) — сначала посмотреть без субтитров, потом прогнать текст через `Lab`.
- Неделя 2: Фрагмент живого подкаста (*Luke's English Podcast / Huberman Lab / Lex Fridman*).
- Неделя 3: Видео-эссе с YouTube по вашему хобби.
- Неделя 4: Разговорное интервью актёра/предпринимателя (быстрый темп, много связок).

---

#### МЕСЯЦ 9 — Презентации, учёба за границей и переговоры
* **Метаданные:** `quarter: 3`, `levelTarget: 'B2'`, `focusCategories: ['science', 'work']`, `weeklyGoalMinutes: 360`
* **Грамматика внутри конструкций:** продвинутые союзы (`despite / in spite of`, `whereas`, `provided that`, `unless`, `in case`), Future Continuous / Future Perfect для планирования.
* **Живая практика вне сайта:** провести 5–7-минутную мини-презентацию на английском (запись на видео/аудио или выступление в клубе/команде) + Q&A.
* **Чекпоинт Q3 (9 месяцев):** уверенный 30–40-минутный разговор с носителем/продвинутым спикером без сбоев понимания; 220+ фраз в `Vault` (`active`).

**Конструкции Месяца 9 (15 шт.):**

| # | `id` | Кат. | `pattern` | `insteadOf` | `meaningRu` |
| :- | :--- | :--- | :--- | :--- | :--- |
| 1 | `m9-walk-you-through` | `science` | `Let me quickly walk you through [слайд/процесс].` | `I will show you [X].` | Позвольте коротко провести вас по [X] |
| 2 | `m9-brings-me-to` | `science` | `Which brings me to my next point: [переход].` | `Now next slide is...` | И это подводит меня к следующему пункту: [X] |
| 3 | `m9-before-wrap-up` | `science` | `Before we wrap up, I want to highlight [главный тезис].` | `In the end, remember...` | Прежде чем закончить, хочу подчеркнуть [X] |
| 4 | `m9-provided-that` | `work` | `I'm happy to [уступка], provided that we [условие].` | `I agree if we do [X].` | Готов(а) на [X], при условии что мы [Y] |
| 5 | `m9-whereas` | `science` | `Method A optimizes [X], whereas Method B focuses on [Y].` | `A does X, but B does Y.` | Метод А оптимизирует [X], в то время как Метод Б — [Y] |
| 6 | `m9-in-spite-of` | `science` | `Despite [ограничение], the model still achieves [результат].` | `Even with problem X...` | Несмотря на [ограничение], модель всё равно даёт [Y] |
| 7 | `m9-unless` | `work` | `We won't hit the deadline unless we [критическое действие].` | `If we don't do X...` | Мы не успеем в срок, если только не [сделаем X] |
| 8 | `m9-by-the-time` | `work` | `By the time [событие], we'll have completed [веха].` | `When X comes, we finish Y.` | К тому моменту, как [X], мы уже завершим [Y] |
| 9 | `m9-bear-in-mind` | `science` | `One thing to bear in mind is that [важное ограничение].` | `Remember that [X].` | Важно иметь в виду, что [X] |
| 10 | `m9-dig-into` | `science` | `I'd love to dig into [деталь] during the Q&A.` | `We can talk more about X.` | С удовольствием углублюсь в [X] на сессии вопросов |
| 11 | `m9-on-condition-that` | `work` | `That works for us, as long as [граница/условие].` | `Okay if [X].` | Нам это подходит, пока соблюдается [X] |
| 12 | `m9-put-on-hold` | `work` | `Let's put [второстепенная задача] on hold until [условие].` | `Let's stop [X] for now.` | Давай поставим [X] на паузу, пока не [Y] |
| 13 | `m9-raise-concern` | `work` | `I want to flag a potential risk regarding [область].` | `I see a problem in [X].` | Хочу подсветить потенциальный риск по поводу [X] |
| 14 | `m9-open-to-suggestions` | `science` | `We're definitely open to feedback on [часть работы].` | `Tell us your ideas.` | Мы полностью открыты к обратной связи по [X] |
| 15 | `m9-bottom-line` | `work` | `The bottom line is that [жёсткий деловой итог].` | `Main result is...` | Суть / сухой остаток в том, что [итог] |

**Сценарии Месяца 9 (4 шт.):**
1. `m9-5min-pitch` (`science`) — Короткий питч вашего проекта/исследования перед комиссией или инвесторами с перебиваниями. *Партнёр:* Panel Member.
2. `m9-partnership-negotiation` (`work`) — Переговоры о совместном проекте: деление ответственности, дедлайны, условия (`provided that`, `as long as`). *Партнёр:* External Partner.
3. `m9-advisor-meeting` (`science`) — Встреча с научруком/профессором: защита выбранного направления и обсуждение слабых мест. *Партнёр:* Prof. Adams.
4. `m9-conflict-resolution` (`work`) — Разрешение напряжения между двумя командами из-за общих ресурсов. *Партнёр:* Ops Lead.

**Задания для `ContentLabView` (4 недели):**
- Неделя 1: Вступление и финал любой сильной англоязычной презентации (Keynote / научный доклад).
- Неделя 2: Фрагмент университетской лекции (MIT OpenCourseWare / Stanford на YouTube).
- Неделя 3: Ваш сценарий 5-минутной презентации → полировка в `Lab`.
- Неделя 4: Деловое предложение или мотивационное письмо (250 слов) → проверка естественности.

---

### КВАРТАЛ 4 (Месяцы 10–12): Автоматизм, импровизация и закрепление уверенного B2
**Цель квартала:** довести речь до свободного автоматизма, освоить выразительный сторителлинг и закрыть личные «застывшие» ошибки.

---

#### МЕСЯЦ 10 — Сторителлинг, выразительность, юмор и импровизация
* **Метаданные:** `quarter: 4`, `levelTarget: 'B2'`, `focusCategories: ['life', 'content']`, `weeklyGoalMinutes: 330`
* **Грамматика внутри конструкций:** эмфатические конструкции (`What I really appreciate is...`, `It's not so much X as Y`), инверсия для выразительности (`Little did I know...`), причастные обороты.
* **Живая практика вне сайта:** 2 импровизационные беседы в клубе уровня B2/C1 на случайные темы без подготовки.
* **Чекпоинт месяца:** можете 3 минуты импровизировать на незнакомую тему, рассказывая историю с эмоциями и перефразируя забытые слова.

**Конструкции Месяца 10 (15 шт.):**

| # | `id` | Кат. | `pattern` | `insteadOf` | `meaningRu` |
| :- | :--- | :--- | :--- | :--- | :--- |
| 1 | `m10-not-so-much` | `content` | `It's not so much [X] as [истинная причина Y].` | `It is not X, it is Y.` | Дело не столько в [X], сколько в [Y] |
| 2 | `m10-what-appreciate` | `life` | `What I really appreciate about [человек/место] is [качество].` | `I really like [X] about...` | Что я особенно ценю в [X] — так это [качество] |
| 3 | `m10-out-of-nowhere` | `life` | `And then, completely out of nowhere, [неожиданное событие]!` | `Suddenly happened [X].` | И тут, вообще из ниоткуда, [событие]! |
| 4 | `m10-funny-thing-is` | `life` | `The funny thing is, [ироничный поворот истории].` | `Funny moment is...` | Самое смешное, что [поворот] |
| 5 | `m10-little-did-i-know` | `content` | `Little did I know that [что оказалось на самом деле].` | `I didn't know then that...` | Откуда же мне было знать, что [X] |
| 6 | `m10-believe-it-or-not` | `life` | `Believe it or not, [удивительный факт].` | `It is hard to believe...` | Веришь или нет, но [факт] |
| 7 | `m10-long-way-from` | `content` | `We're still a long way from [идеал], but [прогресс].` | `We are far from [X].` | Нам ещё далеко до [X], но [прогресс] |
| 8 | `m10-cant-help-thinking` | `content` | `I can't help thinking that [навязчивая мысль].` | `I always think that...` | Не могу отделаться от мысли, что [X] |
| 9 | `m10-all-things-considered` | `content` | `All things considered, it turned out pretty well.` | `Thinking about all, it is good.` | Учитывая все обстоятельства, всё вышло довольно неплохо |
| 10 | `m10-silver-lining` | `life` | `The silver lining is that [плюс в плохой ситуации].` | `Good thing in bad situation...` | Нет худа без добра: плюс в том, что [X] |
| 11 | `m10-rings-a-bell` | `life` | `That name rings a bell, though I can't quite place it.` | `I heard this name before.` | Это имя звучит знакомо, но не могу точно вспомнить |
| 12 | `m10-lose-track-of-time` | `life` | `I completely lost track of time while [V-ing].` | `I forgot about time.` | Я совершенно потерял(а) счёт времени, пока [делал X] |
| 13 | `m10-safe-to-say` | `content` | `It's safe to say that [уверенный вывод].` | `We can surely say...` | Можно с уверенностью сказать, что [вывод] |
| 14 | `m10-come-to-think` | `life` | `Come to think of it, [внезапное осознание].` | `When I think about it...` | Если подумать / кстати говоря, [осознание] |
| 15 | `m10-blown-away` | `content` | `I was honestly blown away by [впечатляющий факт].` | `I was very surprised.` | Я был(а) честно потрясён(а) [фактом] |

**Сценарии Месяца 10 (4 шт.):**
1. `m10-travel-disaster-story` (`life`) — Рассказать смешную историю о том, как в поездке всё пошло не по плану, но закончилось хорошо. *Партнёр:* Friends at a bar.
2. `m10-improv-random-topic` (`content`) — Импровизация: собеседник задаёт 3 неожиданных вопроса подряд на разные темы, нужно держать живой диалог. *Партнёр:* Podcast Host.
3. `m10-cultural-shock-chat` (`life`) — Обсуждение забавных культурных отличий и привычек разных стран с экспатами. *Партнёр:* Marco (Expat friend).
4. `m10-movie-ending-debate` (`content`) — Спонтанный разбор неоднозначного финала фильма или книги с нюансами эмоций. *Партнёр:* Olivia.

**Задания для `ContentLabView` (4 недели):**
- Неделя 1: 3-минутный фрагмент стендапа или сторителлинга (*The Moth*).
- Неделя 2: Личное эссе / блог-пост носителя на Medium или Substack.
- Неделя 3: Ваш рассказ о ярком событии из жизни (200 слов) → апгрейд выразительности в `Lab`.
- Неделя 4: Неформальное интервью в стиле *Hot Ones* или *SmartLess* (субтитры 3 мин).

---

#### МЕСЯЦ 11 — Тематические «недели реальной жизни» (стресс-тест всех 4 сфер)
* **Метаданные:** `quarter: 4`, `levelTarget: 'B2'`, `focusCategories: ['science', 'work', 'life', 'content']`, `weeklyGoalMinutes: 360`
* **Грамматика внутри конструкций:** свободное комбинирование всех времён, условных и модальных конструкций под давлением реального темпа речи.
* **Структура месяца:** Неделя 1 = `science`, Неделя 2 = `work`, Неделя 3 = `life`, Неделя 4 = `content`.
* **Чекпоинт месяца:** пройдены все 4 стресс-тест сценария в ИИ-режиме без подсказок; составлен личный список из 5–10 «застывших» ошибок на финальный месяц.

**Конструкции Месяца 11 (15 шт. — продвинутые универсалы для всех 4 сфер):**

| # | `id` | Кат. | `pattern` | `insteadOf` | `meaningRu` |
| :- | :--- | :--- | :--- | :--- | :--- |
| 1 | `m11-shed-light-on` | `science` | `These findings shed light on [сложное явление].` | `This explains [X].` | Эти результаты проливают свет на [X] |
| 2 | `m11-devil-advocate` | `work` | `Just to play devil's advocate, what if [рисковый сценарий]?` | `Let me argue against...` | Если побыть адвокатом дьявола — что, если [X]? |
| 3 | `m11-ballpark-figure` | `work` | `Could you give me a rough ballpark figure for [бюджет/срок]?` | `Say approximate number.` | Можешь дать примерную прикидку по [X]? |
| 4 | `m11-slip-my-mind` | `life` | `I'm so sorry — it completely slipped my mind!` | `I totally forgot it.` | Прости, пожалуйста — совсем вылетело из головы! |
| 5 | `m11-get-hang-of` | `life` | `It takes a few days to get the hang of [новый инструмент/процесс].` | `It is hard to learn first.` | Нужно пару дней, чтобы набить руку / освоиться с [X] |
| 6 | `m11-boils-down-to` | `content` | `Ultimately, it all boils down to [одна главная суть].` | `In the end, main thing is...` | В конечном итоге всё сводится к [X] |
| 7 | `m11-take-with-grain` | `science` | `I'd take [данные/слухи] with a grain of salt because [причина].` | `Don't fully trust [X].` | Я бы отнёсся к [X] со скепсисом, потому что [Y] |
| 8 | `m11-weigh-pros-cons` | `work` | `Before committing, let's weigh the pros and cons of [решение].` | `Let's think plus and minus.` | Прежде чем фиксироваться, давай взвесим все «за» и «против» |
| 9 | `m11-cut-long-short` | `life` | `To cut a long story short, we managed to [итог].` | `Shortly, we did [X].` | Если покороче, нам удалось [итог] |
| 10 | `m11-up-in-the-air` | `life` | `Our plans for [событие] are still a bit up in the air.` | `We didn't decide yet.` | Наши планы насчёт [X] пока ещё в подвешенном состоянии |
| 11 | `m11-read-between-lines` | `work` | `Reading between the lines, they're hesitant about [тема].` | `I think they really mean...` | Читая между строк, они сомневаются насчёт [X] |
| 12 | `m11-hold-off-on` | `work` | `Let's hold off on [действие] until we see [данные].` | `Let's wait before doing X.` | Давай повременим с [X], пока не увидим [Y] |
| 13 | `m11-aligns-with` | `science` | `That aligns closely with [предыдущее исследование/гипотеза].` | `This is same as [X].` | Это тесно согласуется с [X] |
| 14 | `m11-draw-the-line` | `life` | `I'm flexible, but I draw the line at [неприемлемое условие].` | `I will never accept [X].` | Я гибкий человек, но [X] — это уже перебор / моя граница |
| 15 | `m11-give-benefit-doubt` | `content` | `Let's give [человек/идея] the benefit of the doubt for now.` | `Let's trust them first.` | Давай пока исходить из лучших побуждений / дадим шанс |

**Сценарии Месяца 11 (4 стресс-теста — по 1 на каждую сферу):**
1. `m11-science-panel` (`science`) — Участие в панельной дискуссии на конференции с двумя другими спикерами и вопросами из зала. *Партнёр:* Moderator.
2. `m11-exec-review` (`work`) — Защита квартальных итогов и бюджета перед топ-менеджментом (жёсткие вопросы про ROI и риски). *Партнёр:* VP of Product.
3. `m11-landlord-dispute` (`life`) — Спор при выезде из квартиры: арендодатель хочет удержать часть депозита — спокойно и аргументированно отстоять свои права. *Партнёр:* Landlord.
4. `m11-live-podcast-guest` (`content`) — Вы гость на англоязычном подкасте: 15-минутное интервью о вашем пути, взглядах и советах. *Партнёр:* Podcast Host.

**Задания для `ContentLabView` (4 недели):**
- Неделя 1 (`science`): Разбор раздела *Discussion* свежей научной статьи.
- Неделя 2 (`work`): Разбор англоязычного кейса / бизнес-мемо (например, пост из блога Stripe / Linear / Vercel).
- Неделя 3 (`life`): Реальный договор аренды или официальное письмо — вытащить полезные формулировки.
- Неделя 4 (`content`): Просмотр 2 полных фильмов без субтитров + разбор 1 любимой сцены в `Lab`.

---

#### МЕСЯЦ 12 — Финальная полировка, аттестация и выход на поддерживающий режим
* **Метаданные:** `quarter: 4`, `levelTarget: 'B2'`, `focusCategories: ['science', 'work', 'life', 'content']`, `weeklyGoalMinutes: 300`
* **Фокус месяца:** закрытие индивидуальных пробелов (самые трудные карточки SRS с наибольшим числом `lapses`), разговорный спринт, финальная аттестация и переход на комфортный ритм поддержания (3 ч/нед).
* **Живая практика вне сайта:** разговорный спринт — 4–5 живых бесед за месяц на разные темы (клуб, языковой обмен, коллеги).
* **Финальный чекпоинт года:**
  1. Сравнение финального 3–5-минутного аудио с записью из Дня 0.
  2. Повторный тест уровня (цель: **уверенный B2**).
  3. Ревизия `Vault`: 280–350 живых фраз в `active`, `due`-долг в SRS разобран.

**Конструкции Месяца 12 (15 шт. — полировка стиля и уверенный B2/C1-мостик):**

| # | `id` | Кат. | `pattern` | `insteadOf` | `meaningRu` |
| :- | :--- | :--- | :--- | :--- | :--- |
| 1 | `m12-needless-to-say` | `content` | `Needless to say, [очевидный вывод].` | `Of course, [X].` | Само собой разумеется, [X] |
| 2 | `m12-for-what-worth` | `work` | `For what it's worth, I think [скромный, но ценный совет].` | `Maybe it helps, I think...` | Не знаю, насколько это полезно, но по-моему [X] |
| 3 | `m12-in-grand-scheme` | `content` | `In the grand scheme of things, [мелочь] doesn't really matter.` | `In big picture, it's small.` | В масштабе всей картины [X] не так уж и важно |
| 4 | `m12-stand-corrected` | `science` | `I stand corrected — thanks for pointing that out!` | `Sorry, I was wrong.` | Признаю, был(а) неправ(а) — спасибо, что поправил(а)! |
| 5 | `m12-without-further-ado` | `science` | `Without further ado, let's dive into [тема доклада].` | `Let's start now.` | Без лишних предисловий давайте перейдём к [X] |
| 6 | `m12-to-some-extent` | `science` | `That's true to some extent, though [ограничение].` | `It is partly true, but...` | В какой-то степени это верно, однако [X] |
| 7 | `m12-come-to-terms` | `life` | `It took a while to come to terms with [перемена].` | `It was hard to accept [X].` | Потребовалось время, чтобы смириться с [X] |
| 8 | `m12-second-nature` | `life` | `After a few months, [навык] becomes second nature.` | `Later it becomes very easy.` | Через пару месяцев [X] входит в привычку / становится второй натурой |
| 9 | `m12-keep-in-perspective` | `life` | `It helps to keep [трудность] in perspective.` | `Don't worry too much.` | Полезно смотреть на [X] в масштабе / не драматизировать |
| 10 | `m12-on-the-same-wavelength` | `life` | `We were immediately on the same wavelength.` | `We understood each other fast.` | Мы сразу оказались на одной волне |
| 11 | `m12-touch-base` | `work` | `Just wanted to touch base on [тема] before the end of the week.` | `I write to check status.` | Хотел(а) коротко свериться по [X] до конца недели |
| 12 | `m12-move-the-needle` | `work` | `Focusing on [X] is what actually moves the needle.` | `[X] gives the real result.` | Фокус на [X] — это то, что реально двигает результат |
| 13 | `m12-bridge-the-gap` | `science` | `Our work aims to bridge the gap between [область A] and [область B].` | `We connect A and B.` | Наша работа нацелена на то, чтобы связать [A] и [B] |
| 14 | `m12-food-for-thought` | `content` | `That's definitely food for thought — thanks for sharing.` | `Good idea to think about.` | Это точно пища для размышлений — спасибо, что поделился(ась) |
| 15 | `m12-here-for-long-haul` | `life` | `We're in it for the long haul, so pacing matters.` | `It is a long process.` | Мы здесь надолго, поэтому важен комфортный темп |

**Сценарии Месяца 12 (4 финальных аттестационных сценария):**
1. `m12-final-interview-full` (`work`) — Итоговое комплексное собеседование (рассказ о себе + кейс STAR + технические/рабочие вопросы + переговоры). *Партнёр:* Hiring Panel.
2. `m12-final-conference-full` (`science`) — Итоговая защита идеи/исследования + жёсткий Q&A + нетворкинг после доклада. *Партнёр:* Conference Chair.
3. `m12-final-free-chat` (`life`) — Свободный 15-минутный разговор на сменяющиеся жизненные темы без подсказок. *Партнёр:* Native Friend.
4. `m12-final-debate-complex` (`content`) — Глубокая дискуссия на сложную тему (будущее образования / науки / городов) с контраргументами. *Партнёр:* Debate Partner.

**Задания для `ContentLabView` (4 недели):**
- Неделя 1: Разбор ваших собственных «застывших» ошибок (вставить 10 своих типичных фраз и получить естественные B2/C1-замены).
- Неделя 2: Любая сложная статья из *Nature / Wired / The Atlantic* (1–2 абзаца).
- Неделя 3: 5-минутное видео/подкаст с быстрым британским или австралийским акцентом.
- Неделя 4: Финальная рефлексия года на английском (250 слов: чему научился, что сработало, план на следующий год).

---

## 5. План внедрения и чек-лист приёмки (Definition of Done)

### Этапы разработки
1. **Спринт 1 (Код + Q1, 1–2 дня):**
   - Обновить `src/types.ts` и `src/store/useAppStore.ts` (`roadmap` + `weeklyMinutes`).
   - Создать `src/data/roadmap.ts` (все 12 месяцев метаданных сразу).
   - Разбить `phrases.ts` / `scenarios.ts` на `q1..q4.ts`, полностью наполнить `q1.ts` (Месяцы 1–3: 45 фраз, 12 сценариев).
   - Добавить компактный блок «План: Месяц X из 12» на `HomeView.tsx` и фильтры текущего месяца в `PhrasesView.tsx`, `GrindView.tsx`, `RoleplayView.tsx`.
2. **Спринт 2 (Наполнение Q2–Q4):**
   - Заполнить `q2.ts`, `q3.ts`, `q4.ts` строго по таблицам из Раздела 4 и контракту из Раздела 3 (изменений в UI больше не требуется).

### Чек-лист приёмки (QA)
- [ ] `npm run build` (`tsc && vite build`) проходит с 0 ошибок TypeScript и сборки.
- [ ] Все 22 старых `PhraseItem.id` и 7 старых `Scenario.id` сохранены без изменений; существующий `localStorage` открывается без сброса прогресса.
- [ ] Нет дублирующихся `id` среди всех 180 фраз и 48 сценариев; все `phraseIds` и `scenarioIds` в `roadmap.ts` резолвятся в реальные элементы.
- [ ] В `GrindView` режим «Текущий месяц» корректно подмешивает `due`-карточки из `srsMap` и логирует минуты в `weeklyMinutes`.
- [ ] Переключение месяца на `HomeView` мгновенно обновляет фильтры и не блокирует доступ к другим месяцам.
- [ ] Мобильная вёрстка (375px) на `HomeView` и в фильтрах остаётся чистой, без горизонтального скролла.
