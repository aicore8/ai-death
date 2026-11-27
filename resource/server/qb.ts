import {
  aiLog,
  isOnline,
  isNear,
  coordsOf,
  onClientEvent,
} from "@aicore8/lib/server";
import { oneArg, readId } from "@aicore8/lib/shared";
import { EVENTS } from "common/death";
import { downed } from "./downed";
import { isEms } from "./ems";

/**
 * qb-ambulancejob server events from its client side and from scripts written for it: an on-duty medic within 3 m
 * revives (`RevivePlayer`) or heals (`TreatWounds`) a player. The client's word is never taken for the medic's own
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

onClientEvent(
  "hospital:server:RevivePlayer",
  { args: oneArg(readId), rate: { count: 2, windowMs: 1000 } },
  (source, target) => {
    if (!medicNear(source, target) || !downed.isDown(target)) return;
    downed.up(target, null);
    aiLog("revives", "revived a player (qb-ambulancejob event)", {
      source,
      target,
    });
  },
);

onClientEvent(
  "hospital:server:TreatWounds",
  { args: oneArg(readId), rate: { count: 2, windowMs: 1000 } },
  (source, target) => {
    if (!medicNear(source, target) || downed.isDown(target)) return;
    emitNet(EVENTS.revive, target, null);
  },
);
