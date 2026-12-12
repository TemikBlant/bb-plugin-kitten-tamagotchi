import { useEffect, useRef, useState } from "react";
import { definePluginApp, experimental_Icon as Icon, useRealtime, useRpc } from "@get-bb/plugin-sdk/app";
import { coats, settle, speciesOf, treasureIds, treasures, type Action, type Coat, type Kitten, type TreasureId } from "./game.ts";
import { antics } from "./antics.ts";
import { ForestAnimal, isForestCoat, RestingForestAnimal } from "./forest-pet.tsx";
import type { rpcContract } from "./server.ts";
import { callPetEvent, walk } from "./walker.ts";
import { composerShelfSelector } from "./surfaces.ts";
import "./walker.css";
import "./room.css";
import "./windowsill.css";

const button = "rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50";
const overlayKey = "kitten-tamagotchi:overlay";
const coatLabels: Record<Coat, string> = {
  ginger: "Рыжий котёнок", "black-white": "Чёрно-белый котёнок", otter: "Выдра",
  "red-panda": "Красная панда", frog: "Лягушка", owl: "Совёнок", hedgehog: "Ёж", rabbit: "Кролик",
};

const guestsKey = "kitten-tamagotchi:guests";

function useGuests() {
  function read() {
    const saved = localStorage.getItem(guestsKey)?.split(",") ?? [];
    return coats.filter(coat => saved.includes(coat));
  }
  const [guests, setGuests] = useState(read);
  useEffect(() => {
    const sync = () => setGuests(read());
    const changed = (event: StorageEvent) => { if (!event.key || event.key === guestsKey) sync(); };
    window.addEventListener(guestsKey, sync);
    window.addEventListener("storage", changed);
    return () => {
      window.removeEventListener(guestsKey, sync);
      window.removeEventListener("storage", changed);
    };
  }, []);
  function save(next: Coat[]) {
    localStorage.setItem(guestsKey, next.join(","));
    window.dispatchEvent(new Event(guestsKey));
  }
  return { guests, save };
}

function useOverlayVisibility() {
  const [visible, setVisible] = useState(() => localStorage.getItem(overlayKey) !== "hidden");
  useEffect(() => {
    const sync = () => setVisible(localStorage.getItem(overlayKey) !== "hidden");
    window.addEventListener(overlayKey, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(overlayKey, sync); window.removeEventListener("storage", sync); };
  }, []);
  function show(next: boolean) {
    localStorage.setItem(overlayKey, next ? "visible" : "hidden");
    window.dispatchEvent(new Event(overlayKey));
  }
  return { visible, show };
}

function Portrait({ sleeping, happy, coat }: { sleeping: boolean; happy: boolean; coat: Coat }) {
  const label = `${coatLabels[coat]}${sleeping ? " спит" : ""}`;
  const className = "mx-auto block w-full max-w-[300px]";
  if (isForestCoat(coat)) return <svg viewBox="0 0 120 84" role="img" aria-label={label} className={className}>
    <ellipse cx="60" cy="73" rx="35" ry="4" fill="#534731" opacity=".16" />
    <g transform="translate(10 19)"><ForestAnimal coat={coat} pose={sleeping ? "sleep" : "sit"} happy={happy} /></g>
    {sleeping && <path d="M82 34h4l-4 4h4m2-11h6l-6 6h6" fill="none" stroke="#718485" strokeWidth="1.3" strokeLinecap="round" />}
  </svg>;
  if (coat === "otter") return <svg viewBox="0 0 300 210" role="img" aria-label={label} className={className}>
    <ellipse cx="150" cy="183" rx="99" ry="13" fill="#805537" opacity=".15" />
    <path d="M183 150q33 28 68-2-4 28-34 34-24 4-47-10Z" fill="#79553e" />
    <ellipse cx="150" cy="143" rx="49" ry="43" fill="#94694e" />
    <ellipse cx="150" cy="143" rx="31" ry="34" fill="#dcb997" />
    <circle cx="101" cy="66" r="16" fill="#79553e" /><circle cx="199" cy="66" r="16" fill="#79553e" />
    <circle cx="101" cy="66" r="9" fill="#c7957b" /><circle cx="199" cy="66" r="9" fill="#c7957b" />
    <ellipse cx="150" cy="90" rx="58" ry="45" fill="#a67857" />
    <ellipse cx="150" cy="107" rx="39" ry="24" fill="#f0d7b6" />
    {sleeping || happy ? <path d={sleeping ? "M118 84q6 8 13 0m38 0q7 8 13 0" : "M118 87q6-10 13 0m38 0q7-10 13 0"} fill="none" stroke="#392820" strokeWidth="3" strokeLinecap="round" /> : <>
      <ellipse cx="125" cy="84" rx="4.5" ry="6" fill="#392820" /><ellipse cx="175" cy="84" rx="4.5" ry="6" fill="#392820" />
    </>}
    <path d="M141 96q9-6 18 0-3 9-9 9t-9-9Z" fill="#392820" />
    <path d="M150 103v6m-11 0q5 7 11 0 6 7 11 0m-34-4-22-5m21 12-22 2m69-9 22-5m-21 12 22 2" fill="none" stroke="#79553e" strokeWidth="2" strokeLinecap="round" />
    <ellipse cx="118" cy="171" rx="22" ry="12" fill="#79553e" /><ellipse cx="182" cy="171" rx="22" ry="12" fill="#79553e" />
    {sleeping && <text x="216" y="52" fill="#805537" fontSize="20" fontWeight="600">z Z</text>}
  </svg>;
  return <svg data-kitten-coat={coat} viewBox="0 0 300 210" role="img" aria-label={label} className={className}>
    <ellipse cx="150" cy="183" rx="99" ry="13" fill="#805537" opacity=".15" />
    <path d="M181 164c31 14 61-6 55-30" fill="none" stroke="var(--kitten-tail-color, #bd6a42)" strokeWidth="16" strokeLinecap="round" />
    <ellipse cx="150" cy="151" rx="66" ry="37" fill="var(--kitten-fur, #e9965d)" />
    {coat === "black-white" && <ellipse cx="150" cy="150" rx="26" ry="31" fill="#f7f6f1" />}
    <path d="M89 111 91 33q1-12 11-5l37 28m72 55-2-78q-1-12-11-5l-37 28" fill="var(--kitten-fur, #e9965d)" />
    <path d="m99 70 3-27 24 19m75 8-3-27-24 19" fill="#f7b7a4" />
    <ellipse cx="150" cy="103" rx="65" ry="54" fill="var(--kitten-face, #efa36a)" />
    {coat === "black-white" ? <path d="M145 70q5 12 13 43l-23 4Z" fill="#f7f6f1" /> : <path d="m140 53 5 18m10-20-2 17m-50 13 13 6m81-6-13 6" fill="none" stroke="#c77348" strokeWidth="5" strokeLinecap="round" />}
    <ellipse cx="150" cy="121" rx="28" ry="20" fill="var(--kitten-light, #ffdbc0)" />
    <ellipse cx="111" cy="117" rx="9" ry="4" fill="#e58b82" />
    <ellipse cx="189" cy="117" rx="9" ry="4" fill="#e58b82" />
    {sleeping || happy ? <path d={sleeping ? "M114 100q6 8 13 0m46 0q7 8 13 0" : "M114 104q6-10 13 0m46 0q7-10 13 0"} fill="none" stroke="var(--kitten-eyes, #593627)" strokeWidth="3" strokeLinecap="round" /> : <>
      <ellipse cx="121" cy="101" rx="4.5" ry="6" fill="var(--kitten-eyes, #593627)" /><ellipse cx="179" cy="101" rx="4.5" ry="6" fill="var(--kitten-eyes, #593627)" />
    </>}
    <path d="M145 113q5-3 10 0l-5 5Z" fill="#ae6b67" />
    <path d="M150 117v3q-5 8-11 3m11-3q5 8 11 3" fill="none" stroke="#593627" strokeWidth="2" strokeLinecap="round" />
    <path d="m94 115-19-4m19 11-20 1m132-8 19-4m-19 11 20 1" fill="none" stroke="#996b56" strokeWidth="2" strokeLinecap="round" />
    <ellipse cx="121" cy="177" rx="23" ry="11" fill="var(--kitten-light, #ffbc85)" /><ellipse cx="178" cy="177" rx="23" ry="11" fill="var(--kitten-light, #ffbc85)" />
    {sleeping && <text x="216" y="52" fill="#805537" fontSize="20" fontWeight="600">z Z</text>}
  </svg>;
}

function TreasureIllustration({ treasure }: { treasure: TreasureId }) {
  const shape = {
    pebble: <>
      <path d="M7 25c-5-4-3-10 2-14 3-3 6-7 12-6 7 0 11 8 12 13 2 7-3 11-11 11-6 0-12-1-15-4Z" fill="#809e8c" stroke="#506e60" />
      <path d="M10 19q4-9 12-10" stroke="#d3e2be" strokeWidth="2" fill="none" />
    </>,
    keycap: <>
      <path d="M5 10 29 8l5 8-2 12-24 2-4-6Z" fill="#7c6b8d" stroke="#594963" />
      <path d="M8 9 28 7l4 15-24 2Z" fill="#e2cce7" stroke="#594963" />
      <text x="12" y="19" fontSize="9" fontFamily="system-ui, sans-serif" fontWeight="700" fill="#47354d">Esc</text>
    </>,
    cap: <>
      <path d="M5 21q4-13 12-13 9 0 16 13-14 10-28 0Z" fill="#bc8750" stroke="#775235" />
      <path d="M7 20q11 5 24 0M11 16l2 3m4-5 2 4m4-3 2 4M16 9l2-5 3-1" fill="none" stroke="#775235" />
    </>,
    spring: <path d="M5 27c6 0 13-3 13-7-1-5-12-4-10 1 1 5 17 2 17-5 0-5-9-5-9 0 0 6 16 2 16-5 0-5-7-5-8-1 0 3 6 2 10-3"
      stroke="#637d94" strokeWidth="3" fill="none" />,
  }[treasure];
  return <svg aria-hidden="true" focusable="false" viewBox="0 0 38 34" strokeLinejoin="round" strokeLinecap="round">{shape}</svg>;
}

const weatherKey = "kitten-tamagotchi:weather";
const windowWeather = { sun: "Солнце", rain: "Дождь", stars: "Звёзды", snow: "Снег" };
type WindowWeather = keyof typeof windowWeather;
const windowTargets = ["left", "right", "high"] as const;

const danceEvent = "kitten-tamagotchi:dance";
function useDance() {
  const [dance, setDance] = useState(0);
  useEffect(() => {
    let timer: number;
    function perform() {
      setDance(count => count + 1);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setDance(0), 1800);
    }
    window.addEventListener(danceEvent, perform);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(danceEvent, perform);
    };
  }, []);
  return dance;
}

const dreams = {
  cat: "море сметаны", otter: "камешек с икрой", "red-panda": "бамбуковый лес",
  frog: "мошкопад", owl: "луна в гнезде", hedgehog: "яблочный дождь", rabbit: "морковная грядка",
};

function HiddenSnack({ found }: { found: () => void }) {
  const [winner] = useState(() => Math.floor(Math.random() * 3));
  const [empty, setEmpty] = useState<number[]>([]);
  return <div className="kitten-cups">
    <span role="status">{["Под каким горшком печенька?", "Тут только земля. Ещё попытка!", "Остался один. Подозрительно."][empty.length]}</span>
    <div>{["Левый", "Средний", "Правый"].map((name, index) =>
      <button type="button" key={name} aria-label={name + " горшок"} disabled={empty.includes(index)}
        onClick={() => index === winner ? found() : setEmpty([...empty, index])}>
        <svg viewBox="0 0 64 54" aria-hidden="true">
          <ellipse cx="32" cy="48" rx="29" ry="4" fill="#60422e" opacity=".18" />
          <g stroke="#82422f" strokeWidth="1.5" strokeLinejoin="round">
            <path d="M10 40L17 7Q32 4 47 7L54 40Z" fill="#d77d55" />
            <path d="M18 34l4-21" stroke="#f6b88a" strokeWidth="4" strokeLinecap="round" />
            <rect x="6" y="37" width="52" height="10" rx="3" fill="#eea173" />
          </g>
          <path d="M33 21c-6-9-15 0 0 9 15-9 6-18 0-9Z" fill="#ffdeb4" />
        </svg>
      </button>)}</div>
  </div>;
}

function KittenPage() {
  const rpc = useRpc<typeof rpcContract>();
  const overlay = useOverlayVisibility();
  const { guests, save } = useGuests();
  const [kitten, setKitten] = useState<Kitten>();
  const [now, setNow] = useState(Date.now);
  const [pending, setPending] = useState(false);
  const inFlight = useRef(false);
  const [error, setError] = useState("");
  const [draftName, setDraftName] = useState<string>();
  const [revision, setRevision] = useState(0);
  const [weather, setWeather] = useState<WindowWeather>(() => {
    const saved = localStorage.getItem(weatherKey);
    return saved === "rain" || saved === "stars" || saved === "snow" ? saved : "sun";
  });
  const [round, setRound] = useState<{ coat: Coat; caught: number }>();
  const [show, setShow] = useState<{ coat: Coat; turn: number }>();
  const [hiding, setHiding] = useState<Coat>();
  const dance = useDance();
  const targetButton = useRef<HTMLButtonElement>(null);
  const speech = useRef<HTMLParagraphElement>(null);
  const [gesture, setGesture] = useState<{ kind: Action["kind"]; sequence: number; treasure?: TreasureId; toyReply?: string }>();
  useRealtime("kitten-changed", () => setRevision((value) => value + 1));

  useEffect(() => {
    let active = true;
    rpc.call("get").then((value) => {
      if (!active) return;
      setKitten((old) => old && old.updatedAt > value.updatedAt ? old : value);
      setNow(Date.now());
      setError("");
    }, (cause) => { if (active) setError(cause instanceof Error ? cause.message : String(cause)); });
    return () => { active = false; };
  }, [rpc, revision]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);

  async function care(action: Action) {
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    setShow(undefined);
    setHiding(undefined);
    setRound(undefined);
    setError("");
    try {
      const value = await rpc.call("care", action);
      setKitten((old) => old && old.updatedAt > value.updatedAt ? old : value);
      setNow(Date.now());
      const treasure = action.kind === "play-with-treasure" ? action.treasure
        : action.kind === "dig" && value.collection.length > (kitten?.collection.length ?? 0) ? value.collection.at(-1) : undefined;
      setGesture((last) => ({
        kind: action.kind, sequence: (last?.sequence ?? 0) + 1, treasure,
        toyReply: action.kind === "play-with-treasure" ? value.reaction : undefined,
      }));
      if (action.kind === "rename") setDraftName(undefined);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  const current = kitten && settle(kitten, now);
  useEffect(() => {
    if (kitten?.sleeping || kitten?.coat !== hiding) setHiding(undefined);
  }, [kitten?.sleeping, kitten?.coat, hiding]);
  const canPlay = Boolean(current && !current.sleeping && current.energy >= 15);
  const activeRound = canPlay && round?.coat === current?.coat ? round : undefined;
  useEffect(() => {
    if (activeRound?.caught === 0) targetButton.current?.focus();
    if (!activeRound) setRound(undefined);
  }, [activeRound]);

  if (!current) return <div className="kitten-room"><main className="kitten-room-inner" role="status">
    <p>{error || "Ищем хозяина подоконника…"}</p>
    {error && <button className="kitten-tool" onClick={() => { setError(""); setRevision((count) => count + 1); }}>Попробовать снова</button>}
  </main></div>;

  const status = current.sleeping ? "Спит и набирается сил" : current.energy < 15 ? "Устал играть. Пора поспать."
    : current.fullness < 35 ? "Проверяет, что там в миске" : current.mood < 40 ? "Подставляет ухо для поглаживаний" : "Греет пузико на подоконнике";
  const actions = [
    { kind: "feed", label: "Покормить", icon: "Fish" },
    { kind: "pet", label: "Погладить", icon: "Hand" },
    { kind: "play", label: "Поиграть", icon: "Volleyball" },
    { kind: current.sleeping ? "wake" : "sleep", label: current.sleeping ? "Разбудить" : "Уложить спать", icon: current.sleeping ? "Sun" : "Moon" },
  ] as const;
  const stats = [["Сытость", current.fullness], ["Настроение", current.mood], ["Энергия", current.energy]] as const;
  const fullPot = current.collection.length === treasureIds.length;
  const species = speciesOf(current.coat);
  const trick = show?.coat === current.coat && !current.sleeping ? antics[species][show.turn % antics[species].length] : undefined;
  const windowGame = {
    cat: ["Ловить зайчиков", "Поймать зайчика", "Цветы политы. Землю я тоже проверил."],
    otter: ["Лопать пузырьки", "Лопнуть пузырёк", "Камешек со мной. Можно начинать день."],
    "red-panda": ["Ловить листики", "Поймать листик", "Подоконник узкий. Хорошо, что есть хвост."],
    owl: ["Собирать звёзды", "Поймать звезду", "Вижу всё. Даже крошки за монитором."],
    hedgehog: ["Катать яблоки", "Подкатить яблоко", "Проверяю осень на спелость."],
    rabbit: ["Ловить морковки", "Поймать морковку", "Ушами ловлю сигнал с грядки."],
    frog: ["Ловить мошек", "Поймать мошку", "Тут такой вид, что хочется квакать."],
  }[species];

  function catchTarget() {
    if (!activeRound || pending) return;
    if (activeRound.caught + 1 < windowTargets.length) {
      setRound({ coat: activeRound.coat, caught: activeRound.caught + 1 });
    } else {
      speech.current?.focus({ preventScroll: true });
      void care({ kind: "finish-window-game" });
    }
  }

  return <div className="kitten-room">
    <main className="kitten-room-inner">
      <header className="kitten-heading">
        <h1>{current.name}</h1>
        <p>{status}</p>
      </header>

      <div className="kitten-stage" data-sleeping={current.sleeping}>
        <div className="kitten-scene" data-portrait-coat={current.coat} data-weather={weather}>
          {current.sleeping && <span className="kitten-dream">Снится {dreams[species]}…</span>}
          <button type="button" className="kitten-portrait-button" disabled={pending}
            aria-label={current.sleeping ? "Разбудить питомца" : "Погладить питомца"}
            onClick={() => void care({ kind: current.sleeping ? "wake" : "pet" })}>
            <span key={gesture?.sequence} data-gesture={gesture?.kind}>
              <span className="kitten-performer" key={dance} data-dancing={dance > 0 && !current.sleeping ? "" : undefined}>
                <span key={show?.turn} className="kitten-act" data-act={trick?.motion}>
                  <Portrait sleeping={current.sleeping} happy={current.mood >= 85} coat={current.coat} />
                  {trick && <span aria-hidden="true" className="kitten-prop" data-motion-name={trick.motion}>{trick.prop}</span>}
                </span>
              </span>
            </span>
          </button>
          {activeRound && <button ref={targetButton} className="kitten-window-target" type="button"
            data-target={windowTargets[activeRound.caught]} data-bubble={species === "otter"} data-game-pet={species}
            aria-label={windowGame[1]}
            onClick={catchTarget}>
            <span aria-hidden="true" />
          </button>}
          {gesture?.treasure && !activeRound && !current.sleeping && <span className="kitten-floor-treasure" key={gesture.sequence}
            data-treasure={gesture.treasure} data-gesture={gesture.kind}>
            <TreasureIllustration treasure={gesture.treasure} />
          </span>}
        </div>
        <p className="kitten-speech" ref={speech} tabIndex={-1} role="status"><Icon name="MessageCircle" aria-hidden="true" />
          <span>{activeRound ? `Поймано ${activeRound.caught} из ${windowTargets.length}`
            : trick?.line || current.reaction || (current.sleeping ? "Ещё пять минуточек…" : windowGame[2])}</span>
        </p>
      </div>

      <div className="kitten-actions" role="group" aria-label="Уход за питомцем">
        {actions.map(({ kind, label, icon }) => <button key={kind} type="button" className="kitten-tool"
          disabled={pending || (current.sleeping && kind !== "wake") || (kind === "play" && current.energy < 15)}
          onClick={() => void care({ kind })}><Icon name={icon} aria-hidden="true" />{label}</button>)}
      </div>
      {error && <p role="alert" className="kitten-error">{error}</p>}
      <div className="kitten-stats">
        {stats.map(([label, amount]) => <label key={label}>
          <span>{label} <small>{Math.round(amount)}%</small></span><progress value={amount} max={100} />
        </label>)}
      </div>

      <div className="kitten-window-tools">
        <label>За окном
          <select value={weather} onChange={(event) => {
            const next = event.target.value as WindowWeather;
            setWeather(next);
            localStorage.setItem(weatherKey, next);
          }}>
            {Object.entries(windowWeather).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </label>
        <button className="kitten-tool" type="button" disabled={pending || !canPlay}
          onClick={() => {
            setShow(undefined);
            setHiding(undefined);
            if (activeRound) {
              setRound(undefined);
            } else {
              setRound({ coat: current.coat, caught: 0 });
            }
          }}>{activeRound ? "Выйти из игры" : windowGame[0]}</button>
        <button type="button" className="kitten-tool" disabled={pending || current.sleeping}
          onClick={() => {
            setShow(undefined);
            setRound(undefined);
            setHiding(hiding ? undefined : current.coat);
          }}>{hiding ? "Закончить поиски" : "Найти печеньку"}</button>
        <button type="button" className="kitten-tool" disabled={pending || current.sleeping}
          onClick={() => { setShow(undefined); window.dispatchEvent(new Event(danceEvent)); }}>Танцуй!</button>
        <button type="button" className="kitten-tool" disabled={pending || current.sleeping}
          onClick={() => {
            setHiding(undefined);
            setRound(undefined);
            setShow(last => ({ coat: current.coat, turn: last?.coat === current.coat ? last.turn + 1 : 0 }));
          }}>Что вытворит?</button>
      </div>
      {hiding === current.coat && !current.sleeping && <HiddenSnack found={() => void care({ kind: "find-snack" })} />}

      <section className="kitten-pot" aria-label="Тайник в горшке">
        <div className="kitten-pot-heading">
          <div><h2>Тайник в горшке</h2><p>{fullPot ? "Вся добыча на месте." : current.collection.length ? "На дне ещё что-то шуршит." : "Тут явно что-то закопано."}</p></div>
          <button className="kitten-dig" type="button" disabled={pending || current.sleeping}
            onClick={() => void care({ kind: "dig" })}><Icon name="Shovel" aria-hidden="true" />Пошарить в горшке</button>
        </div>
        {current.collection.length > 0 && <details className="kitten-collection">
          <summary>Находки <span>{current.collection.length} из {treasureIds.length}</span></summary>
          <ul>{current.collection.map((id) => <li key={id}>
            <TreasureIllustration treasure={id} />
            <div><b>{treasures[id].name}</b><span>{treasures[id].description}</span>
              <button type="button" className="kitten-toy-button" disabled={pending || current.sleeping || current.energy < 15}
                aria-label={`Поиграть с находкой «${treasures[id].name}»`}
                onClick={() => void care({ kind: "play-with-treasure", treasure: id })}>Поиграть</button>
            </div>
          </li>)}</ul>
          {gesture?.toyReply && !current.sleeping && <p className="kitten-toy-reply">{gesture.toyReply}</p>}
        </details>}
      </section>

      <details className="kitten-settings">
        <summary>Внешность и повадки</summary>
        <div className="kitten-settings-body">
          <fieldset disabled={pending} className="kitten-coats">
            <legend>Внешность</legend>
            {coats.map((coat) => <button key={coat} type="button" className="kitten-tool" aria-pressed={current.coat === coat}
              onClick={() => { if (coat !== current.coat) void care({ kind: "change-coat", coat }); }}>
              <span aria-hidden="true"><Portrait sleeping={false} happy={false} coat={coat} /></span>
              {coatLabels[coat]}</button>)}
          </fieldset>
          <button type="button" className="kitten-tool" disabled={pending} onClick={() => {
            const others = coats.filter(coat => speciesOf(coat) !== species);
            void care({ kind: "change-coat", coat: others[Math.floor(Math.random() * others.length)] });
          }}>Кто сегодня?</button>
          {draftName === undefined ? <button className="kitten-tool" onClick={() => setDraftName(current.name)}>Переименовать</button>
          : <form className="kitten-rename" onSubmit={(event) => { event.preventDefault(); void care({ kind: "rename", name: draftName }); }}>
              <label>Имя питомца<input autoFocus required maxLength={24} value={draftName} onChange={(event) => setDraftName(event.target.value)} /></label>
              <button className="kitten-tool" disabled={pending || !draftName.trim()}>Сохранить</button>
              <button type="button" className="kitten-tool" disabled={pending} onClick={() => setDraftName(undefined)}>Отмена</button>
            </form>}
          <label className="kitten-visibility"><input type="checkbox" checked={overlay.visible} onChange={(event) => overlay.show(event.target.checked)} /> Показывать поверх BB</label>
          {overlay.visible && <fieldset className="kitten-guests">
            <legend>Кого взять на прогулку?</legend>
            {coats.filter(coat => coat !== current.coat).map(coat =>
              <label key={coat}><input type="checkbox" checked={guests.includes(coat)}
                onChange={event => save(event.target.checked ? [...guests, coat] : guests.filter(item => item !== coat))} />
                {coatLabels[coat]}</label>)}
            <button type="button" className="kitten-tool" onClick={() => save([])}>Гулять одному</button>
            <button type="button" className="kitten-tool" onClick={() => save([...coats])}>Позвать всех</button>
          </fieldset>}
        </div>
      </details>
    </main>
  </div>;
}

function RestingPet({ coat }: { coat: Coat }) {
  const otter = coat === "otter";
  const fur = otter ? "#9b6042" : "var(--kitten-fur, #e9965d)";
  const light = otter ? "#ffe0b0" : "var(--kitten-light, #ffdbad)";
  const paw = otter ? "#714532" : "var(--kitten-tail-color, #b45b35)";
  const ink = otter ? "#352921" : "var(--kitten-eyes, #593627)";

  function face(asleep = false) {
    if (otter) return <g>
      <path d="M-15-1c-4-1-3-7 0-8 2-1 4 1 4 3m22 0c1-3 3-4 5-2 2 2 2 5-1 7" fill={paw} />
      <path d="M-15-.5c0-7 6-10 15-10s15 3 15 10c0 6-5 12-15 12S-15 6-15-.5Z" fill={fur} />
      <path d="M-13 0q5-4 12 0l1 2 1-2q8-4 12 0 2 6-5 9-9 5-17-1-4-3-4-8Z" fill="#efc795" />
      {asleep ? <path d="M-10-2q2.5 3.5 5 0m10 0q2.5 3.5 5 0" fill="none" stroke={ink} strokeWidth="1.8" /> : <>
        <path d="M-9-3q3-4 5 0m8 0q3-4 5 0" fill="none" stroke="#67412e" strokeWidth="1.4" />
        <ellipse cx="-6.6" cy="-2" rx="1.8" ry="2.1" fill={ink} /><ellipse cx="6.6" cy="-2" rx="1.8" ry="2.1" fill={ink} />
        <path d="M-6.1-2.8h.1m13.1 0h.1" stroke="#fff5df" strokeWidth="1.2" />
      </>}
      <path d="M-9 4q4-3 9-1 5-2 9 1-1 6-9 7-8-1-9-7Z" fill={light} />
      <path d="M-3.8 1.8q3.8-2 7.6 0 .4 2-3.8 4.1-4.1-2.1-3.8-4.1Z" fill={ink} />
      <path d="m-.7 1.8 1.7-.1" stroke="#dfc6a9" strokeWidth=".85" />
      <path d="M0 5.3v1.1m-3.5.8q1.7 1.8 3.5-.8 1.8 2.6 3.5.8m-11-3.5-6-.9m7.1 3-6.1 1m20-3.1 5.9-.9m-6.5 3 6.1 1" stroke="#835d43" strokeWidth=".9" />
    </g>;
    return <g>
      <path d="M-13-5l-1-12 9 6q6-2 11 0l9-6-1 13q4 13-13 15Q-16 11-13-5Z" fill="var(--kitten-face, #f2a66f)" />
      <path d="m-11-8-1-5 5 4m15 0 5-4-1 5" fill="#efb6aa" />
      {coat === "ginger" && <path d="m-4-10 2 4m5-4-1 4" stroke={paw} strokeWidth="1.7" />}
      <ellipse cx="0" cy="5" rx="8" ry="5.6" fill={light} />
      <path d={asleep ? "M-10-2q3 4 6 0m7 0q3 4 6 0" : "M-7-3v1.5M7-3v1.5"} stroke={ink} strokeWidth="2" fill="none" />
      <path d="M-3.1 3q3-1.6 6.2 0L0 6Z" fill="#bd807b" />
      <path d="M0 6v1m-4 0q2 2 4 0 2 2 4 0" stroke="#795747" strokeWidth="1.1" fill="none" />
    </g>;
  }

  return <svg className="kitten-rest" data-kitten-coat={coat} viewBox="0 0 96 114" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <g className="kitten-rest-sit">
      {otter && <path d="M43 37C34 44 26 51 13 44 15 52 33 58 45 49Z" fill={paw} />}
      <path d={otter ? "M41 23c2 6-6 11-9 18-3 9 2 13 12 13h11c11 0 12-6 8-13-4-6-8-11-7-18Z" : "M42 21q-4 8-10 19-6 15 14 14h10q13 0 6-14l-7-18Z"} fill={fur} />
      <path d="M42 26q6 4 13 0-2 6 2 12 5 12-8 14-13-2-9-13 4-7 2-13Z" fill={light} />
      <g transform="translate(49 21)"><g className="kitten-rest-face">{face()}</g></g>
      <path d="M35 51q3-4 9 0m9 0q4-4 8 0" stroke={otter ? paw : light} strokeWidth="5" />
      {otter ? <g className="kitten-pocket-stone">
        <path d="M42 41q-2-5 4-7 6-4 10 2 4 4-1 7-9 7-13-2Z" fill="#8ca79b" stroke="#536f65" strokeWidth="1.3" />
        <path d="m46 38 5-2" stroke="#d3dfc5" strokeWidth="1.6" />
        <path d="m38 37q1 5 6 5m16-6q-1 5-6 5" stroke={paw} strokeWidth="4.8" />
        <path d="m41 41 1.8.8m14.8-1.5-1.7.7" stroke="#c68e65" strokeWidth="1" />
      </g> : <g className="kitten-curl-tail">
        <path d="M34 38q-13 11 2 13 12 3 22-2" stroke={paw} strokeWidth="6" />
        <path d="m55 50 4-1" stroke={light} strokeWidth="5" />
      </g>}
    </g>
    <g className="kitten-rest-doze">
      <g className="kitten-rest-breath">
        {otter ? <>
          <path d="M36 41Q20 51 8 44q8 13 28 5Z" fill={paw} />
          <path d="M25 42q5-8 16-6 13 3 23-5 7 11 1 18-8 7-25 5-19-.5-15-12Z" fill={fur} />
          <path d="M30 40q7-6 18-2 8 2 14-3 4 7-7 11-14 3-25-6Z" fill={light} />
          <path d="M28 45q-6-5-6-10m11 7q-4-4-4-9" stroke={paw} strokeWidth="5" />
          <g transform="translate(66 37) rotate(16) scale(.93)">
            <g className="kitten-otter-sleep-face">{face(true)}</g>
            <g className="kitten-otter-tickle-face">{face()}</g>
          </g>
          <path d="m44 39 5 3m5-4-4 4" stroke={paw} strokeWidth="4.7" />
        </> : <>
          <ellipse cx="47" cy="40" rx="26" ry="14" fill={fur} />
          <g transform="translate(61 39) rotate(-17) scale(.85)">{face(true)}</g>
          <path d="M26 37q-8 15 13 14 10 0 18-6" stroke={paw} strokeWidth="7" />
          <path d="m52 48 5-3" stroke={light} strokeWidth="6" />
        </>}
      </g>
      <path className="kitten-sleep-sign" d="M72 22h4l-4 4h4m2-13h6l-6 6h6" stroke="#718485" strokeWidth="1.8" />
    </g>
    <g className="kitten-rest-hang">
      <g className="kitten-rest-swing">
        <path d={otter ? "M51 93q5 14 18 11-7 12-23-4Z" : "M47 94q13 11 18 1"} fill={otter ? paw : "none"} stroke={paw} strokeWidth={otter ? 1 : 5} />
        <path d="m44 94-2 9m11-10 4 8" stroke={paw} strokeWidth="5" />
        <ellipse cx="48" cy="88" rx="12" ry="14" fill={fur} />
        <ellipse cx="48" cy="89" rx="7" ry="10" fill={light} />
        <path d={otter ? "M40 82q-4-13 4-27m12 25q4-11-4-25" : "M40 82q-5-13 8-27m9 29q6 6 9 1"} stroke={fur} strokeWidth="6.5" />
        <g transform={otter ? "translate(48 74) scale(.87)" : "translate(51 75) rotate(8) scale(.83)"}>{face()}</g>
      </g>
      <path d={otter ? "M41.5 54q2-4 4 0m4.5 0q2-4 4 0" : "M45 54q3-4 6 0"} stroke={otter ? paw : light} strokeWidth="4.5" />
    </g>
  </svg>;
}

function KittenOverlay() {
  const { visible } = useOverlayVisibility();
  const rpc = useRpc<typeof rpcContract>();
  const [kitten, setKitten] = useState<Kitten>();
  const [revision, setRevision] = useState(0);
  const { guests } = useGuests();
  useRealtime("kitten-changed", () => setRevision((value) => value + 1));

  useEffect(() => {
    if (!visible) return;
    let active = true;
    void rpc.call("get").then((value) => { if (active) setKitten(value); }, () => { if (active) setKitten(undefined); });
    return () => { active = false; };
  }, [visible, revision, rpc]);

  if (!visible || !kitten) return null;
  const party = [kitten.coat, ...guests.filter(coat => coat !== kitten.coat)];
  return <>{party.map((coat, index) =>
    <WalkingPet key={index === 0 ? "main" : coat} coat={coat} sleeping={index === 0 && kitten.sleeping}
      index={index} count={party.length} />)}</>;
}

function WalkingPet({ coat, sleeping, index, count }: { coat: Coat; sleeping: boolean; index: number; count: number }) {
  const dance = useDance();
  const walker = useRef<HTMLDivElement>(null);
  const landingTrace = useRef<SVGSVGElement>(null);
  const walkerKind = speciesOf(coat);
  const [slot, setSlot] = useState(0);
  const act = antics[walkerKind][slot];
  useEffect(() => {
    if (walker.current && landingTrace.current) {
      return walk(walker.current, landingTrace.current, walkerKind, setSlot, sleeping, index, count);
    }
  }, [walkerKind, sleeping, index, count]);

  const sounds = { cat: ["мур?", "мр-р!"], otter: ["буль?", "буль!"], "red-panda": ["фыр?", "фыр!"], frog: ["квак?", "квак!"],
    owl: ["у-у?", "ух!"], hedgehog: ["пых?", "пых-пых!"], rabbit: ["шурш?", "скок!"] }[walkerKind];
  const forestCoat = isForestCoat(coat) ? coat : undefined;

  return <>
    <svg ref={landingTrace} className="kitten-landing-trace" viewBox="0 0 42 17" aria-hidden="true" focusable="false">
      {walkerKind === "otter" ? <>
        <path d="M5 10q8-5 16 0q-8 4-16 0zm16 4q8-4 16 0q-8 4-16 0z" fill="#8ad6ec66" stroke="#387f97" />
        <path d="M11 5q2-6 4 0a2 2 0 0 1-4 0zm14 3q2-6 4 0a2 2 0 0 1-4 0z" fill="#6ba6bd" />
      </> : <>
        <path d="M9 10c2-4 5-4 7 0 2 3-1 5-3 3-3 2-6 0-4-3zm16-4c2-4 5-4 7 0s-1 5-4 3c-3 2-5 0-3-3z" fill="currentColor" />
        <path d="M8 7h.1m3-2h.1m3-1h.1m3 2h.1m7-3h.1m3-2h.1m3 0h.1m3 2h.1" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      </>}
    </svg>
    <div ref={walker} aria-hidden="true" className="kitten-walk" data-awake={sleeping || index ? undefined : ""} data-coat={coat} data-pet={walkerKind} data-sniff={sounds[0]}
    data-hello={sounds[1]}>
      <span key={dance} className="kitten-performer" data-dancing={dance > 0 && !sleeping ? "" : undefined}>
        <span className="kitten-walk-body">
        {forestCoat ? <svg className="kitten-walk-sprite" viewBox="0 0 96 62">
          <ForestAnimal coat={forestCoat} pose="walk" />
        </svg> : coat === "otter" ? <svg data-kitten-coat="otter" className="kitten-walk-sprite" viewBox="0 0 96 62" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path className="kitten-leg kitten-leg-alt" d="M39 40q-4 9 2 11l4 1m16-13q-2 7 4 11l4 .5" stroke="#754632" strokeWidth="4.8" />
          <path className="kitten-tail" d="M39 32c-10 2-17 6-25 5-6-.2-9-2-12-5 3 8 11 12 19 12 9 .5 17-2 22-7Z" fill="#915538" stroke="#794832" strokeWidth=".9" />
          <path d="M23 37c0-9 11-14 23-12 9 2 14 2 20-4 6-5 15-5 20 .5 2 3 3 3 6 4 5 3 3 8-3 11-5 2-10 0-15 4-5 5-14 7-26 5-9-1-16 1-21-2-3-1-4-3-4-6Z" fill="#9b6042" stroke="#794832" strokeWidth="1.1" />
          <path d="M29 32q6-9 19-6c8 2 14 1 19-3-5 7-11 8-19 6-7-2-14 .5-19 3Z" fill="#b87953" />
          <path d="M42 42c8 .5 15-.8 21-7 3-4 7-8 13-8l13 7c-8 3-13 2-18 7-7 6-19 6-29 1Z" fill="#d39869" />
          <path d="M72 30q6-6 12-4 4-2 8 0 5 4-1 8-10 4-19-1Z" fill="#efc795" />
          <path d="M66 38q5-6 13-5 8 2 14-2-2 5-10 6-9 0-14 6-4 2-7 2Z" fill="#ffe0b0" />
          <path className="kitten-leg" d="M32 39q6-1 8 1-2 5-4 8 0 2 4 2 4 0 4 3h-8q-5 0-5-4l1-5m29-5q4-4 8-2l-1 9q-.2 3 4 4 3 .3 3 3h-7q-4 0-5-4Z" fill="#995d3f" stroke="#7d4e36" strokeWidth="1" />
          <path d="M70 20q3-5 6-3l1 2" fill="#885139" />
          <path d="M65 24q-2-5 2-7 4-.5 5 4-.7 4-5 4" fill="#925638" stroke="#794832" strokeWidth="1.2" />
          <path d="M66.5 21q1-2.8 3-.8" stroke="#d29871" strokeWidth="1.4" />
          <path d="M77 23q3-3 6-.7" stroke="#754630" strokeWidth="1.1" />
          <ellipse cx="80.3" cy="24.8" rx="2.4" ry="2.5" fill="#382922" />
          <circle cx="81" cy="24" r=".9" fill="#fff5df" />
          <path d="M88.6 25.7q3.8-2 6.1.4.4 2.4-3.1 4-3.1-.7-3-4.4Z" fill="#392923" />
          <path d="m91.4 26.1 1.7.1" stroke="#ead1ae" strokeWidth=".95" />
          <path d="M91.5 30.1q-.8 2.7-5.3 2.3m-2.7-3.5-5.5-1.2m5.3 3.6-6 .1" stroke="#936448" strokeWidth="1" />
        </svg> : <svg data-kitten-coat={coat} className="kitten-walk-sprite" viewBox="0 0 96 62" fill="none">
          <path className="kitten-tail" d="M25 35C8 36 7 22 13 14" stroke="var(--kitten-tail-color, #b45b35)" strokeWidth="6" strokeLinecap="round" />
          <path className="kitten-leg kitten-leg-alt" d="M35 42 39 53 46 53M63 42 67 53 74 53" stroke="var(--kitten-light, #bc6c43)" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="47" cy="35" rx="25" ry="13" fill="var(--kitten-fur, #e9965d)" stroke="var(--kitten-outline, #884a32)" strokeWidth="1.5" />
          <path className="kitten-leg" d="M30 43 34 54 41 54M57 43 61 54 68 54" stroke="var(--kitten-light, #d78857)" strokeWidth="5" strokeLinecap="round" />
          <path d="M60 29V11l12 9 10-6 2 14q7 6 3 12c-4 9-27 8-32-1q-3-6 5-10Z" fill="var(--kitten-face, #f2a66f)" stroke="var(--kitten-outline, #884a32)" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="m63 22 1-7 6 6m8 2 4-6v8" fill="#f8bbad" />
          {coat === "black-white" ? <path d="M68 41q9 0 14-7l4 4q-3 9-18 7Z" fill="#f7f6f1" /> : <path d="m61 32 5 1m-28-9 4 7m3-8 5 8" stroke="#bd6a42" strokeWidth="2.5" strokeLinecap="round" />}
          <path d="M75 36v1m9 2h3" stroke="var(--kitten-eyes, #593627)" strokeWidth="2.5" strokeLinecap="round" />
          <path d="m82 41 3 1m-4 1 4 2" stroke="#996b56" strokeWidth="1" strokeLinecap="round" />
        </svg>}
        </span>
        {coat === "otter" && <span className="kitten-walk-water" />}
        {forestCoat ? <RestingForestAnimal coat={forestCoat} /> : <RestingPet coat={coat} />}
      </span>
      <span key={act.motion} className="kitten-prop" data-motion-name={act.motion}>{act.prop}</span>
      <span className="kitten-walk-dream">{dreams[walkerKind]}…</span>
    </div>
  </>;
}

function CodeFinding({ attributes, message, openWorkspaceFile }: import("@get-bb/plugin-sdk/app").PluginMessageDirectiveProps) {
  const finding = useRef<HTMLDetailsElement>(null);
  const [openFailed, setOpenFailed] = useState(false);
  const { file, line, title, detail, fix } = attributes;
  const safeFile = file && file.length <= 512 && file.trim() === file &&
    !/[:\\\x00-\x1f\x7f]/.test(file) && !file.startsWith("~/") &&
    file.split("/").every((part) => part && part !== "." && part !== "..");
  const location = safeFile ? file + (/^[1-9]\d{0,7}$/.test(line ?? "") ? `:${line}` : "") : "";
  let fingerprint = 2166136261;
  for (const char of `${location}\n${title?.slice(0, 200) ?? ""}`) {
    fingerprint = Math.imul(fingerprint ^ char.codePointAt(0)!, 16777619);
  }
  const markerKey = `kitten-tamagotchi:skip:${message.threadId}:${message.id}:${fingerprint >>> 0}`;
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const dismissed = dismissedKey === markerKey;

  useEffect(() => {
    finding.current?.removeAttribute("data-kitten-marked");
    try { setDismissedKey(sessionStorage.getItem(markerKey) === "1" ? markerKey : null); }
    catch { setDismissedKey(null); }
    setOpenFailed(false);
  }, [markerKey]);

  function toggleMarker() {
    finding.current?.removeAttribute("data-kitten-marked");
    setDismissedKey(dismissed ? null : markerKey);
    try {
      if (dismissed) sessionStorage.removeItem(markerKey);
      else sessionStorage.setItem(markerKey, "1");
    } catch { /* Метку можно убрать и при недоступном хранилище вкладки. */ }
  }

  if (!title?.trim() || !detail?.trim()) return null;
  return <details ref={finding} className="kitten-finding" data-kitten-finding={dismissed ? undefined : ""} style={{ overflowWrap: "anywhere" }}>
    <summary className="cursor-pointer rounded border border-border px-2 py-1 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
      <strong>{title.slice(0, 200)}</strong>{location && <> <code>{location}</code></>}
    </summary>
    <div className="space-y-2 px-2 py-2 text-sm">
      <p>{detail.slice(0, 1500)}</p>
      {fix?.trim() && <p><strong>Как исправить:</strong> {fix.slice(0, 1500)}</p>}
      <div className="flex flex-wrap gap-2">
        {safeFile && openWorkspaceFile && <button type="button" className={button} onClick={() => setOpenFailed(!openWorkspaceFile(file))}>Открыть файл</button>}
        <button type="button" className={button} onClick={toggleMarker}>{dismissed ? "Подозвать обратно" : "Убрать метку"}</button>
      </div>
      {dismissed && <p role="status">Совочек сделал своё дело. Замечание на месте.</p>}
      {openFailed && <p role="status">BB не смог открыть файл. Путь указан в замечании.</p>}
    </div>
  </details>;
}

export default definePluginApp((app) => {
  app.commands.register({
    id: "call-pet",
    title: "Лох цветочный: подозвать к полю сообщения",
    isAvailable: () => !matchMedia("(prefers-reduced-motion: reduce)").matches &&
      Boolean(document.querySelector(".kitten-walk[data-awake]") && document.querySelector(composerShelfSelector)),
    run: () => { window.dispatchEvent(new Event(callPetEvent)); },
  });
  app.slots.navPanel({ id: "kitten", path: "kitten", title: "Лох цветочный", icon: "Heart", component: KittenPage });
  app.slots.experimental_appOverlay({ id: "kitten-overlay", component: KittenOverlay });
  app.slots.messageDirective({ id: "kitten-smell", component: CodeFinding });
});
