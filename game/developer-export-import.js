// Developer JSON export / import of a full duel log, with hash verification on import.
import { hashDuelLog } from "./duel-engine-rules.js";

export function exportDuelLogJson(log) {
  return JSON.stringify(log, null, 2);
}
export function downloadDuelLog(log) {
  const blob = new Blob([exportDuelLogJson(log)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "botarena-" + log.botX + "-vs-" + log.botY + "-seed-" + log.seed + ".json";
  a.click();
  URL.revokeObjectURL(url);
}
export function importDuelLogJson(text) {
  let log;
  try { log = JSON.parse(text); } catch { return { ok: false, error: "Not valid JSON." }; }
  if (!log || log.format !== "botarena-duel/1") return { ok: false, error: "Missing format botarena-duel/1." };
  if (!Array.isArray(log.rows) || log.rows.length !== 60) return { ok: false, error: "A duel log holds exactly 60 orders (30 x 2 playings)." };
  if (!Array.isArray(log.orders) || log.orders.length !== 30) return { ok: false, error: "A duel log holds exactly 30 orders." };
  const recomputed = hashDuelLog(log);
  if (recomputed !== log.hash) return { ok: false, error: "Hash mismatch: log says " + log.hash + ", rows hash to " + recomputed + "." };
  return { ok: true, log, verifiedHash: recomputed };
}
