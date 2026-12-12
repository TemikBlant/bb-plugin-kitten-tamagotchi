import { defineRpcContract, type BbPluginApi } from "@get-bb/plugin-sdk";
import { z } from "zod";
import { act, coats, initialKitten, settle, treasureIds } from "./game.ts";

const coat = z.enum(coats);
const treasure = z.enum(treasureIds);
const kitten = z.object({
  name: z.string().min(1).max(24), fullness: z.number().min(0).max(100),
  mood: z.number().min(0).max(100), energy: z.number().min(0).max(100),
  sleeping: z.boolean(), updatedAt: z.number(), coat: coat.default("ginger"),
  collection: z.array(treasure).max(treasureIds.length).default(() => []),
  reaction: z.string().default(""),
});
const action = z.discriminatedUnion("kind", [
  z.object({ kind: z.enum(["feed", "play", "finish-window-game", "pet", "sleep", "wake", "dig", "find-snack"]) }),
  z.object({ kind: z.literal("play-with-treasure"), treasure }),
  z.object({ kind: z.literal("rename"), name: z.string().trim().min(1).max(24) }),
  z.object({ kind: z.literal("change-coat"), coat }),
]);

export const rpcContract = defineRpcContract({
  get: { input: z.null(), output: kitten },
  care: { input: action, output: kitten },
});

export default function plugin(bb: BbPluginApi) {
  let queue: Promise<unknown> = Promise.resolve();
  const load = async () => kitten.safeParse(await bb.storage.kv.get("kitten")).data;

  bb.rpc.register(rpcContract, {
    get: async () => {
      await queue;
      const current = await load();
      return current ? settle(current, Date.now()) : initialKitten(Date.now());
    },
    care: (action) => {
      const operation = queue.then(async () => {
        const current = await load();
        const now = Date.now();
        const next = act(current ?? initialKitten(now), action, now);
        await bb.storage.kv.set("kitten", next);
        bb.realtime.publish("kitten-changed", null);
        return next;
      });
      queue = operation.catch(() => undefined);
      return operation;
    },
  });
}
