import { useEffect, useRef, useState } from "react";
import { definePluginApp, useRealtime, useRpc } from "@get-bb/plugin-sdk/app";
import { coats, settle, type Action, type Coat, type Kitten } from "./game.ts";
import type { rpcContract } from "./server.ts";
import { walk } from "./walker.ts";
import "./walker.css";

const button = "rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50";
const overlayKey = "kitten-tamagotchi:overlay";
const coatLabels: Record<Coat, string> = { ginger: "Рыжий котёнок", "black-white": "Чёрно-белый котёнок", otter: "Выдра" };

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

function KittenPage() {
  const rpc = useRpc<typeof rpcContract>();
  const overlay = useOverlayVisibility();
  const [kitten, setKitten] = useState<Kitten>();
  const [now, setNow] = useState(Date.now);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [draftName, setDraftName] = useState<string>();
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    rpc.call("get").then((value) => {
      if (active) { setKitten(value); setNow(Date.now()); setError(""); }
    }, (cause) => { if (active) setError(String(cause)); });
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => { active = false; clearInterval(timer); };
  }, [rpc, reload]);

  async function care(action: Action) {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      setKitten(await rpc.call("care", action));
      setNow(Date.now());
      if (action.kind === "rename") setDraftName(undefined);
    } catch (cause) { setError(String(cause)); } finally { setPending(false); }
  }

  const current = kitten ? settle(kitten, now) : undefined;
  const status = current?.sleeping ? "Спит и набирается сил" : !current ? "" : current.fullness < 35 ? "Хочет есть" : current.energy < 25 ? "Хочет спать" : current.mood < 40 ? "Хочет внимания" : "Всё хорошо";

  return <div className="h-full overflow-auto px-4 py-8">
    <main className="mx-auto w-full max-w-lg">
      {!current ? <div role="status" className="space-y-2">
        <p>{error || "Питомец просыпается…"}</p>
        {error && <button className={button} onClick={() => { setError(""); setReload((count) => count + 1); }}>Попробовать снова</button>}
      </div> : <div className="space-y-4 overflow-hidden rounded-2xl border border-border bg-card p-4 sm:p-6">
        <div className="rounded-xl bg-[#fae3cb] p-3">
          <Portrait sleeping={current.sleeping} happy={current.mood >= 85} coat={current.coat} />
        </div>
        <fieldset className="space-y-1" disabled={pending}>
          <legend className="text-sm">Внешность</legend>
          <div className="flex flex-wrap gap-2">{coats.map((coat) => <button key={coat} type="button"
            className={`${button} aria-pressed:border-primary`} aria-pressed={current.coat === coat} disabled={current.coat === coat}
            onClick={() => void care({ kind: "change-coat", coat })}>{coatLabels[coat]}</button>)}</div>
        </fieldset>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0"><h2 className="break-words text-2xl font-semibold">{current.name}</h2><p aria-live="polite" className="text-sm text-muted-foreground">{status}</p></div>
          {draftName === undefined && <button className={button} onClick={() => setDraftName(current.name)}>Переименовать</button>}
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={overlay.visible} onChange={(event) => overlay.show(event.target.checked)} /> Показывать поверх BB</label>
        {draftName !== undefined && <form className="flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); void care({ kind: "rename", name: draftName }); }}>
          <input aria-label="Имя питомца" autoFocus className="min-w-24 flex-1 rounded-lg border border-border bg-background px-2" required maxLength={24} value={draftName} onChange={(event) => setDraftName(event.target.value)} />
          <button className={button} disabled={pending || !draftName.trim()}>Сохранить</button>
          <button type="button" className={button} disabled={pending} onClick={() => setDraftName(undefined)}>Отмена</button>
        </form>}
        <div className="space-y-2">
          {([["Сытость", current.fullness, "accent-[#d07d4f]"], ["Настроение", current.mood, "accent-[#ca698d]"], ["Энергия", current.energy, "accent-[#6c82d2]"]] as const).map(([label, amount, color]) => <label key={label} className="block text-sm">
            <span className="flex justify-between"><span>{label}</span><span className="tabular-nums text-muted-foreground">{Math.round(amount)}%</span></span>
            <progress className={`block h-2 w-full ${color}`} value={amount} max={100} />
          </label>)}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button className={button} disabled={pending || current.sleeping} onClick={() => void care({ kind: "feed" })}>Покормить</button>
          <button className={button} disabled={pending || current.sleeping || current.energy < 15} onClick={() => void care({ kind: "play" })}>Поиграть</button>
          <button className={button} disabled={pending || current.sleeping} onClick={() => void care({ kind: "pet" })}>Погладить</button>
          <button className={button} disabled={pending} onClick={() => void care({ kind: current.sleeping ? "wake" : "sleep" })}>{current.sleeping ? "Разбудить" : "Уложить спать"}</button>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <p className="text-xs text-muted-foreground">Показатели меняются со временем. Даже после долгого перерыва питомец будет тебя ждать.</p>
      </div>}
    </main>
  </div>;
}

function KittenOverlay() {
  const { visible } = useOverlayVisibility();
  const rpc = useRpc<typeof rpcContract>();
  const [kitten, setKitten] = useState<Kitten>();
  const [revision, setRevision] = useState(0);
  const walker = useRef<HTMLDivElement>(null);
  const awake = visible && kitten?.sleeping === false;
  useRealtime("kitten-changed", () => setRevision((value) => value + 1));

  useEffect(() => {
    if (awake && walker.current) return walk(walker.current);
  }, [awake]);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    void rpc.call("get").then((value) => { if (active) setKitten(value); }, () => { if (active) setKitten(undefined); });
    return () => { active = false; };
  }, [visible, revision, rpc]);

  if (!visible || !kitten) return null;
  if (kitten.sleeping) return <div aria-hidden="true" className="kitten-nap"><Portrait sleeping happy={false} coat={kitten.coat} /></div>;

  return <div ref={walker} aria-hidden="true" className="kitten-walk">
    {kitten.coat === "otter" ? <svg className="kitten-walk-sprite" viewBox="0 0 96 62" fill="none">
      <path className="kitten-tail" d="M32 34Q14 39 3 28q4 15 27 16Z" fill="#79553e" />
      <path className="kitten-leg kitten-leg-alt" d="M37 42 39 53h6m20-11 2 11h6" stroke="#79553e" strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="49" cy="37" rx="26" ry="12" fill="#94694e" />
      <path className="kitten-leg" d="M31 43 34 54h7m18-11 4 11h7" stroke="#a67857" strokeWidth="5" strokeLinecap="round" />
      <circle cx="66" cy="24" r="6" fill="#79553e" /><circle cx="66" cy="24" r="3" fill="#c7957b" />
      <ellipse cx="75" cy="33" rx="15" ry="12" fill="#a67857" />
      <ellipse cx="83" cy="37" rx="9" ry="6" fill="#f0d7b6" />
      <path d="M79 31v1m10 3h2" stroke="#392820" strokeWidth="2.5" strokeLinecap="round" />
      <path d="m84 38 7 1m-8 1 7 2" stroke="#79553e" strokeLinecap="round" />
    </svg> : <svg data-kitten-coat={kitten.coat} className="kitten-walk-sprite" viewBox="0 0 96 62" fill="none">
      <path className="kitten-tail" d="M25 35C8 36 7 22 13 14" stroke="var(--kitten-tail-color, #b45b35)" strokeWidth="6" strokeLinecap="round" />
      <path className="kitten-leg kitten-leg-alt" d="M35 42 39 53 46 53M63 42 67 53 74 53" stroke="var(--kitten-light, #bc6c43)" strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="47" cy="35" rx="25" ry="13" fill="var(--kitten-fur, #e9965d)" stroke="var(--kitten-outline, #884a32)" strokeWidth="1.5" />
      <path className="kitten-leg" d="M30 43 34 54 41 54M57 43 61 54 68 54" stroke="var(--kitten-light, #d78857)" strokeWidth="5" strokeLinecap="round" />
      <path d="M60 29V11l12 9 10-6 2 14q7 6 3 12c-4 9-27 8-32-1q-3-6 5-10Z" fill="var(--kitten-face, #f2a66f)" stroke="var(--kitten-outline, #884a32)" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="m63 22 1-7 6 6m8 2 4-6v8" fill="#f8bbad" />
      {kitten.coat === "black-white" ? <path d="M68 41q9 0 14-7l4 4q-3 9-18 7Z" fill="#f7f6f1" /> : <path d="m61 32 5 1m-28-9 4 7m3-8 5 8" stroke="#bd6a42" strokeWidth="2.5" strokeLinecap="round" />}
      <path d="M75 36v1m9 2h3" stroke="var(--kitten-eyes, #593627)" strokeWidth="2.5" strokeLinecap="round" />
      <path d="m82 41 3 1m-4 1 4 2" stroke="#996b56" strokeWidth="1" strokeLinecap="round" />
    </svg>}
  </div>;
}

function CodeFinding({ attributes, openWorkspaceFile }: {
  attributes: Readonly<Record<string, string>>;
  openWorkspaceFile: ((path: string) => boolean) | null;
}) {
  const [dismissed, setDismissed] = useState(false);
  const [openFailed, setOpenFailed] = useState(false);
  const { file, line, title, detail, fix } = attributes;
  const safeFile = file && file.length <= 512 && !/[:\\\x00-\x1f]/.test(file) && file.split("/").every((part) => part && part !== "." && part !== "..");
  const location = safeFile ? `${file}${/^\d{1,8}$/.test(line ?? "") ? `:${line}` : ""}` : "";
  if (!location || !title?.trim() || !detail?.trim()) return null;
  return <details className="kitten-finding" data-kitten-finding={dismissed ? undefined : ""}>
    <summary className="cursor-pointer rounded border border-border px-2 py-1 text-sm">
      <strong>{title.slice(0, 200)}</strong> <code>{location}</code>
    </summary>
    <div className="space-y-2 px-2 py-2 text-sm">
      <p>{detail.slice(0, 1500)}</p>
      {fix && <p><strong>Как исправить:</strong> {fix.slice(0, 1500)}</p>}
      <div className="flex flex-wrap gap-2">
        {openWorkspaceFile && <button type="button" className={button} onClick={() => setOpenFailed(!openWorkspaceFile(file))}>Открыть файл</button>}
        <button type="button" className={button} onClick={() => setDismissed(!dismissed)}>{dismissed ? "Вернуть метку" : "Убрать метку"}</button>
      </div>
      {openFailed && <p role="status">BB не смог открыть файл. Путь указан в замечании.</p>}
    </div>
  </details>;
}

export default definePluginApp((app) => {
  app.slots.navPanel({ id: "kitten", path: "kitten", title: "Лох цветочный", icon: "Heart", component: KittenPage });
  app.slots.experimental_appOverlay({ id: "kitten-overlay", component: KittenOverlay });
  app.slots.messageDirective({ id: "kitten-smell", component: CodeFinding });
});
