export const coats = ["ginger", "black-white", "otter", "red-panda", "frog"] as const;
export type Coat = typeof coats[number];
export type Species = Exclude<Coat, "ginger" | "black-white"> | "cat";

export function speciesOf(coat: Coat): Species {
  return coat === "ginger" || coat === "black-white" ? "cat" : coat;
}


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
  "red-panda": {
    feed: ["Бамбук хрустит на всю комнату.", "Кажется, листик застрял в хвосте."],
    pet: ["Полосатый хвост тоже можно погладить.", "Вот тут за круглым ухом!"],
    play: ["Подоконник покорён. Теперь попробую залезть обратно.", "Хвост помогает держать равновесие. Почти."],
    "finish-window-game": ["Все три листика мои!", "Последний листик поймал прямо хвостом."],
  },
  frog: {
    feed: ["Комар был. Теперь его нет.", "Квак. Можно ещё одну мошку?"],
    pet: ["Осторожно, я скользкая. Квак!", "За ушком? Сейчас покажу, где."],
    play: ["Три прыжка, а горшок на месте.", "Прыгнула выше своего отражения!"],
    "finish-window-game": ["Три мошки за три прыжка!", "Мошки к подоконнику больше не подлетают."],
  },
};

const treasurePlay: Record<TreasureId, Record<Species, string>> = {
  pebble: { cat: "Скинул камешек. Проверил, что пол на месте.", otter: "Камешек, кувырок, камешек. Фокус удался!", "red-panda": "Камешек у меня теперь вместо ступеньки.", frog: "Как укромно за этим камнем. Квак!" },
  keycap: { cat: "Нажал Esc. Почему до сих пор хочется есть?", otter: "Esc выбрался из горшка. Из лужи ещё предстоит.", "red-panda": "Esc. Отменяю падение с подоконника.", frog: "Прыгнула на Esc и снова тут." },
  cap: { cat: "Примерил шапочку. Уши не согласились.", otter: "Жёлудевая шляпа стала лодочкой. Помещается один коготь.", "red-panda": "Пусть это будет миска для листиков.", frog: "Шляпка мелковата для лягушки. Зато под ней уютно." },
  spring: { cat: "Пружинка удрала. Я уже сторожу щель под шкафом.", otter: "Пружинка прыгнула, я нырнула. Обе промахнулись.", "red-panda": "Пружинка сворачивается, как мой хвост.", frog: "Пружинка прыгает хорошо, но я выше!" },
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
  const pet = speciesOf(next.coat);
  const otter = pet === "otter";
  if (action.kind === "rename") {
    const reply = otter ? "Бульк! Это я." : "Если к миске, то отзываюсь.";
    return { ...next, name: action.name, reaction: `${action.name}? ${reply}` };
  }
  if (action.kind === "change-coat") {
    const replies = { ginger: "Рыжина своя, честно.", "black-white": "Носки белые. В горшок пока не залезал.", otter: "Пузико на воду, камешек на пузико.",
      "red-panda": "На хвосте столько полосок, что сбилась со счёта.", frog: "Квак! Этот горшок годится за пруд." };
    return { ...next, coat: action.coat, reaction: replies[action.coat] };
  }
  if (action.kind === "sleep") {
    const reply = { cat: "Горшок тёплый. Я тут свернусь.", otter: "Держи лапу, а то уплыву во сне.",
      "red-panda": "Укрылась хвостом по самые уши.", frog: "Буду дремать, как на листе кувшинки." }[pet];
    return { ...next, sleeping: true, reaction: reply };
  }
  if (action.kind === "wake") {
    const reply = { cat: "Один глаз уже на работе.", otter: "Нос над водой. Что на завтрак?",
      "red-panda": "Хвост размотан. Где бамбук?", frog: "Квак. Готова к первому прыжку!" }[pet];
    return { ...next, sleeping: false, reaction: reply };
  }
  if (next.sleeping) throw new Error("Питомец спит. Сначала разбуди его.");

  if (action.kind === "dig") {
    const buried = treasureIds.filter(id => !next.collection.includes(id));
    if (!buried.length) {
      return { ...next, reaction: otter ? "На дне только пузико. Ой, это моё." : "На дне была ещё одна лапа. Моя." };
    }
    const found = buried[Math.floor(Math.random() * buried.length)];
    const shout = { cat: "Мрр, гляди!", otter: "Бульк, смотри!", "red-panda": "Глянь, что откопала!", frog: "Квак, смотри!" }[pet];
    return { ...next, collection: [...next.collection, found], reaction: `${shout} ${treasures[found].name}!` };
  }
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
