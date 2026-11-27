import { PlayerMap } from "@aicore8/lib/server";

/**
 * Respawn holds: a script keeps a downed player from waking up at a hospital (a heist, a scene, an arrest) until it
 * releases them, with a label the player is shown. One hold per script per player; every hold of a script goes when
 * that script stops, and all of a player's when they get up or leave. Idea from WHIP's `HoldRespawn`
 * (`server/events_misc.lua`, LGPL-3.0).
 */
const holds = new PlayerMap<Map<string, string>>();

export const respawnHolds = {
  hold(source: number, owner: string, label: string): void {
    const list = holds.get(source) ?? new Map<string, string>();
    list.set(owner, label);
    holds.set(source, list);
  },
  release(source: number, owner: string): void {
    const list = holds.get(source);
    if (!list) return;
    list.delete(owner);
    if (list.size === 0) holds.delete(source);
  },
  clear(source: number): void {
    holds.delete(source);
  },
  /** The labels holding the player, newest last. */
  labels(source: number): string[] {
    return [...(holds.get(source)?.values() ?? [])];
  },
};

on("onResourceStop", (resource: string) => {
  for (const [source] of holds) respawnHolds.release(source, resource);
});
