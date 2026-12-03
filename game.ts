export const coats = ["ginger", "black-white", "otter"] as const;
export type Coat = typeof coats[number];

export const treasureIds = ["pebble", "keycap", "cap", "spring"] as const;
export type TreasureId = typeof treasureIds[number];
export const treasures: Record<TreasureId, { name: string; description: string }> = {
  pebble: { name: "Карманный булыжник", description: "Удобно носить за щекой. Неудобно мяукать." },
  keycap: { name: "Клавиша Esc", description: "Сбежала с клавиатуры. Всё по инструкции." },
  cap: { name: "Шляпа от жёлудя", description: "Сам жёлудь ушёл с непокрытой головой." },
  spring: { name: "Пружинка от ручки", description: "Была здесь. Теперь вон там." },
};

export type Kitten = {
  name: string;
  coat: Coat;
  fullness: number;
  mood: number;
  energy: number;
  sleeping: boolean;
  updatedAt: number;
  collection: TreasureId[];
  reaction: string;
};

export type Action = { kind: "feed" | "play" | "finish-window-game" | "pet" | "sleep" | "wake" | "dig" }
  | { kind: "play-with-treasure"; treasure: TreasureId }
  | { kind: "rename"; name: string }
  | { kind: "change-coat"; coat: Coat };

const careReplies = {
  cat: {
    feed: ["Хрум. А второй завтрак будет?", "Миску можно оставить. Вдруг ещё пригодится."],
    pet: ["Мурчу так, что в горшке дрожит земля.", "Вот тут за ухом. Нет, второе ухо тоже моё."],
    play: ["Хвост пойман. Кусать было лишним.", "Я почти догнал солнечного зайца. Он на стену залез!"],
    "finish-window-game": ["Три зайчика в лапах. Что значит «это свет»?", "Всех поймал. Один, кажется, опять на стене."],
  },
  otter: {
    feed: ["Обед на пузике. Столик тоже я.", "Крошка скатилась с пуза. Ныряю за десертом."],
    pet: ["Ещё за ушком. Камешек пока подержи.", "Лапы вверх. Так больше места для глажки."],
    play: ["Три кувырка и один непреднамеренный бульк.", "Поймал свой камешек! Кидал тоже я."],
    "finish-window-game": ["Три пузырька. Последний лопнул прямо на носу.", "Все пузыри лопнули. Кроме одного на выдохе!"],
  },
};

const treasurePlay: Record<TreasureId, { cat: string; otter: string }> = {
  pebble: { cat: "Скинул камешек. Проверил, что пол на месте.", otter: "Камешек, кувырок, камешек. Фокус удался!" },
  keycap: { cat: "Нажал Esc. Почему до сих пор хочется есть?", otter: "Esc выбрался из горшка. Из лужи ещё предстоит." },
  cap: { cat: "Примерил шапочку. Уши не согласились.", otter: "Жёлудевая шляпа стала лодочкой. Помещается один коготь." },
  spring: { cat: "Пружинка удрала. Я уже сторожу щель под шкафом.", otter: "Пружинка прыгнула, я нырнула. Обе промахнулись." },
};

const hour = 3_600_000;
const clamp = (value: number) => Math.max(0, Math.min(100, value));

export function initialKitten(now: number): Kitten {
  return {
    name: "Лох цветочный", coat: "ginger", fullness: 80, mood: 75, energy: 85,
    sleeping: false, updatedAt: now, collection: [], reaction: "",
  };
}

export function settle(kitten: Kitten, now: number): Kitten {
  const elapsed = Math.max(0, now - kitten.updatedAt) / hour;
  return {
    ...kitten, updatedAt: Math.max(now, kitten.updatedAt),
    fullness: clamp(kitten.fullness - elapsed * (kitten.sleeping ? 3 : 7)),
    mood: clamp(kitten.mood - elapsed * (kitten.sleeping ? 1 : 5)),
    energy: clamp(kitten.energy + elapsed * (kitten.sleeping ? 75 : -6)),
  };
}

export function act(kitten: Kitten, action: Action, now: number): Kitten {
  const next = settle(kitten, now);
  const otter = next.coat === "otter";
  if (action.kind === "rename") {
    const reply = otter ? "Бульк! Это я." : "Если к миске, то отзываюсь.";
    return { ...next, name: action.name, reaction: `${action.name}? ${reply}` };
  }
  if (action.kind === "change-coat") {
    const replies = { ginger: "Рыжина своя, честно.", "black-white": "Носки белые. В горшок пока не залезал.", otter: "Пузико на воду, камешек на пузико." };
    return { ...next, coat: action.coat, reaction: replies[action.coat] };
  }
  if (action.kind === "sleep") return { ...next, sleeping: true, reaction: otter ? "Держи лапу, а то уплыву во сне." : "Горшок тёплый. Я тут свернусь." };
  if (action.kind === "wake") return { ...next, sleeping: false, reaction: otter ? "Нос над водой. Что на завтрак?" : "Один глаз уже на работе." };
  if (next.sleeping) throw new Error("Питомец спит. Сначала разбуди его.");

  if (action.kind === "dig") {
    const buried = treasureIds.filter(id => !next.collection.includes(id));
    if (!buried.length) {
      return { ...next, reaction: otter ? "На дне только пузико. Ой, это моё." : "На дне была ещё одна лапа. Моя." };
    }
    const found = buried[Math.floor(Math.random() * buried.length)];
    const shout = otter ? "Бульк, смотри!" : "Мрр, гляди!";
    return { ...next, collection: [...next.collection, found], reaction: `${shout} ${treasures[found].name}!` };
  }
  const pet = otter ? "otter" : "cat";
  if (action.kind === "play-with-treasure" && !next.collection.includes(action.treasure)) {
    throw new Error("Сначала найди эту вещь в горшке.");
  }
  const replies = action.kind === "play-with-treasure"
    ? [treasurePlay[action.treasure][pet]]
    : careReplies[pet][action.kind];
  const reaction = next.reaction === replies[0] ? replies[1] ?? replies[0] : replies[0];
  if (action.kind === "feed") return { ...next, fullness: clamp(next.fullness + 26), reaction };
  if (action.kind === "pet") return { ...next, mood: clamp(next.mood + 12), reaction };
  if (next.energy < 15) throw new Error("Питомец устал. Дай ему поспать.");
  return { ...next, mood: clamp(next.mood + 24), fullness: clamp(next.fullness - 8), energy: clamp(next.energy - 15), reaction };
}
