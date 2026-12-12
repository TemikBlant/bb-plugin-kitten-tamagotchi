import type { Species } from "./game.ts";

type Antic = { prop: string; motion: string; line: string };

export const antics = {
  cat: [
    { prop: "🧶", motion: "unwind", line: "Клубок распутал. Теперь распутай меня." },
    { prop: "📦", motion: "box", line: "Если уши влезли, я влез." },
    { prop: "🥛", motion: "push", line: "Стакан сам подошёл к краю." },
    { prop: "🧻", motion: "paper", line: "Рулон кончился. Коридор тоже." },
    { prop: "🐟", motion: "fish", line: "Поймал рыбку. Аквариум пока не заметил." },
    { prop: "🖱️", motion: "mouse", line: "Мышь поймана. Куда теперь нажимать?" },
  ],
  otter: [
    { prop: "🪨", motion: "juggle", line: "Камень в воздухе! Теперь где-то под столом." },
    { prop: "🐚", motion: "listen", line: "Алло, море? Тут по тебе скучают." },
    { prop: "🫧", motion: "bubble", line: "Выдохнула целую семью пузырей." },
    { prop: "🦀", motion: "crab", line: "У камешка выросли ноги. И два очень веских аргумента." },
    { prop: "🛟", motion: "ring", line: "Спасательный круг спасён. Тащу на берег." },
    { prop: "🦪", motion: "pearl", line: "Заказывала обед, а внутри бусина." },
  ],
  "red-panda": [
    { prop: "🎋", motion: "nibble", line: "Это был несущий бамбук?" },
    { prop: "🍂", motion: "balance", line: "Лист на носу. Чихать нельзя." },
    { prop: "🧣", motion: "wrap", line: "Шарф для хвоста. Хвост для меня." },
    { prop: "🪭", motion: "fan", line: "Хвост на проветривании. Пришлось взять веер." },
    { prop: "🍊", motion: "tangerine", line: "Притворилась мандарином. Этот меня раскусил." },
    { prop: "🪁", motion: "kite", line: "Держу за ниточку. А кто держит меня?" },
  ],
  frog: [
    { prop: "🪰", motion: "gulp", line: "Муха села на язык. Дальше всё как в тумане." },
    { prop: "🪷", motion: "float", line: "Кувшинка подана. Куда плывём?" },
    { prop: "🎵", motion: "chorus", line: "Ква-а-а! Соседи попросили на бис. Вроде." },
    { prop: "☔", motion: "umbrella", line: "Сверху дождь, снизу пруд. Зонтик для красоты." },
    { prop: "👑", motion: "crown", line: "Царевна на месте. С поцелуями по записи." },
    { prop: "🦟", motion: "mosquito", line: "Комар сделал круг почёта. Последний." },
  ],
  owl: [
    { prop: "✉️", motion: "mail", line: "Принёс письмо. Получатель — я. Странно." },
    { prop: "🌙", motion: "eclipse", line: "Луну выключил. Можно работать." },
    { prop: "👓", motion: "glasses", line: "Теперь вижу каждую запятую. И ту лишнюю." },
    { prop: "⏰", motion: "alarm", line: "Будильник на закат. Ещё пять часов." },
    { prop: "📖", motion: "book", line: "Дочитал до слова «сон». Дальше не помню." },
    { prop: "🪶", motion: "quill", line: "Перо своё. Почерк куриный." },
  ],
  hedgehog: [
    { prop: "🍄", motion: "sprout", line: "Присел на минуту. Вырос гриб." },
    { prop: "🍁", motion: "pin", line: "Осень зацепилась за спину." },
    { prop: "🧦", motion: "snag", line: "Нашёл пропавший носок. Осталось снять." },
    { prop: "🌰", motion: "chestnut", line: "Встретил каштан. С виду родственник." },
    { prop: "🧲", motion: "magnet", line: "Проверил. Иголки натуральные." },
    { prop: "🧵", motion: "sew", line: "Нитка одна. Какую из иголок выбрать?" },
  ],
  rabbit: [
    { prop: "🎩", motion: "magic", line: "А теперь из меня появится шляпа!" },
    { prop: "🥕", motion: "dig", line: "Потянул за ботву. Чуть не улетел." },
    { prop: "🥁", motion: "drum", line: "Барабанная дробь задними лапами!" },
    { prop: "🥬", motion: "lettuce", line: "Капуста была с ушами. А, это я за ней." },
    { prop: "🎈", motion: "balloon", line: "Лапы уже взлетели. Уши просят посадку." },
    { prop: "⌚", motion: "watch-check", line: "Опаздываю! Куда — вспомню по дороге." },
  ],
} satisfies Record<Species, [Antic, Antic, Antic, Antic, Antic, Antic]>;
