export const coats = ["ginger", "black-white", "otter"] as const;
export type Coat = typeof coats[number];

export type Kitten = {
  name: string;
  coat: Coat;
  fullness: number;
  mood: number;
  energy: number;
  sleeping: boolean;
  updatedAt: number;
};

export type Action = { kind: "feed" | "play" | "pet" | "sleep" | "wake" }
  | { kind: "rename"; name: string }
  | { kind: "change-coat"; coat: Coat };

const hour = 3_600_000;
const clamp = (value: number) => Math.max(0, Math.min(100, value));

export function initialKitten(now: number): Kitten {
  return { name: "Лох цветочный", coat: "ginger", fullness: 80, mood: 75, energy: 85, sleeping: false, updatedAt: now };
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
  if (action.kind === "rename") return { ...next, name: action.name };
  if (action.kind === "change-coat") return { ...next, coat: action.coat };
  if (action.kind === "sleep") return { ...next, sleeping: true };
  if (action.kind === "wake") return { ...next, sleeping: false };
  if (next.sleeping) throw new Error("Питомец спит. Сначала разбуди его.");
  if (action.kind === "feed") return { ...next, fullness: clamp(next.fullness + 26) };
  if (action.kind === "pet") return { ...next, mood: clamp(next.mood + 12) };
  if (next.energy < 15) throw new Error("Питомец устал. Дай ему поспать.");
  return { ...next, mood: clamp(next.mood + 24), fullness: clamp(next.fullness - 8), energy: clamp(next.energy - 15) };
}
