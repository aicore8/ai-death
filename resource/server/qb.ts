import {
  aiLog,
  coordsOf,
  inventory,
  isNear,
  isOnline,
  notify,
  onClientEvent,
} from "@aicore8/lib/server";
import { oneArg, readId } from "@aicore8/lib/shared";
import { EVENTS } from "common/death";
import { downed } from "./downed";
import { isEms } from "./ems";
import { Locale } from "common";
import { billRevive } from "./medikit";

/**
 * qb-ambulancejob server events from its client side and from scripts written for it: an on-duty medic within 3 m
 * revives (`RevivePlayer`) or heals (`TreatWounds`) a player, using up one `medikit` like the item does (a revive is
 * billed the same way). The client's word is never taken for the medic's own
 * state (`SetDeathStatus` / `SetLaststandStatus` are ignored: ai-core's death event is the truth). Event list from
 * Kora's kora_ambulance compat (GPL-3.0).
 */
function medicNear(source: number, target: number): boolean {
  return (
    target !== source &&
    isOnline(target) &&
    isEms(source) &&
    isNear(source, coordsOf(target), 3)
  );
}

/** One medikit (the usable item of `medikit.ts`) from the medic; false, and told, when they carry none. */
function useKit(source: number): boolean {
  if (
    inventory.hasItem(source, "medikit") &&
    inventory.removeItem(source, "medikit", 1)
  )
    return true;
  notify(source, Locale("DEATH_ERR_NO_KIT"), "error");
  return false;
}

onClientEvent(
  "hospital:server:RevivePlayer",
  { args: oneArg(readId), rate: { count: 2, windowMs: 1000 } },
  (source, target) => {
    if (!medicNear(source, target) || !downed.isDown(target)) return;
    if (!useKit(source)) return;
    downed.up(target, null);
    aiLog("revives", "revived a player (qb-ambulancejob event)", {
      source,
      target,
    });
    billRevive(source, target);
  },
);

onClientEvent(
  "hospital:server:TreatWounds",
  { args: oneArg(readId), rate: { count: 2, windowMs: 1000 } },
  (source, target) => {
    if (!medicNear(source, target) || downed.isDown(target)) return;
    if (!useKit(source)) return;
    emitNet(EVENTS.revive, target, null);
  },
);
