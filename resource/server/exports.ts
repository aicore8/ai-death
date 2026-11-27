import { provideExport, registerExport } from "@aicore8/lib/server";
import { EVENTS } from "common/death";
import { downed } from "./downed";
import { respawnHolds } from "./holds";

/** Exports (own and qbx_medical names) for admin tools and jobs. */
const api: Record<string, (...args: unknown[]) => unknown> = {
  Revive: (source) => {
    if (typeof source !== "number" || !downed.isDown(source)) return false;
    downed.up(source, null);
    return true;
  },
  IsDead: (source) => typeof source === "number" && downed.isDown(source),
  Heal: (source) => {
    if (typeof source === "number") emitNet(EVENTS.revive, source, null);
  },
  /** (source, label) keeps a downed player from respawning at a hospital until `ReleaseRespawn` from the same script. */
  HoldRespawn: (source, label) => {
    if (typeof source !== "number" || !downed.isDown(source)) return false;
    respawnHolds.hold(
      source,
      GetInvokingResource() ?? "unknown",
      typeof label === "string" ? label.slice(0, 64) : "",
    );
    return true;
  },
  ReleaseRespawn: (source) => {
    if (typeof source === "number")
      respawnHolds.release(source, GetInvokingResource() ?? "unknown");
  },
  /** { dead, downSeconds, holds } of a player (holds: the labels of scripts holding the respawn). */
  GetPatientStatus: (source) =>
    typeof source === "number"
      ? {
          dead: downed.isDown(source),
          downSeconds: downed.downFor(source),
          holds: respawnHolds.labels(source),
        }
      : null,
};
for (const [name, fn] of Object.entries(api)) registerExport(name, fn);
provideExport("qbx_medical", "Revive", api.Revive ?? (() => false));
provideExport("qbx_medical", "IsDead", api.IsDead ?? (() => false));
