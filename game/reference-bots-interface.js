// Developer bot interface: a bot is { id, name, blurb, bid(state) } where
// bid(state) returns a whole-number bid or null to pass. The visible state is
// { orderIndex, ordersLeft, size, ceiling, cost, capacityLeft, myScore, seat, history }.
// Every reference bot below is deterministic: same state, same bid, every time.
import { seedToRng } from "./duel-engine-rules.js";

function clampBid(state, wanted) {
  if (state.capacityLeft < state.size) return null;
  const bid = Math.min(state.ceiling, Math.max(state.cost + 1, Math.round(wanted)));
  return bid > state.cost && bid <= state.ceiling ? bid : null;
}
function marginPerUnit(state) { return (state.ceiling - state.cost) / state.size; }

export const sprintBot = {
  id: "sprint", name: "Sprint", blurb: "Bids low to win volume early, skips fat low-margin orders.",
  bid(state) {
    if (state.ceiling <= state.cost) return null;
    if (state.size >= 5 && marginPerUnit(state) < 0.8) return null;
    return clampBid(state, state.cost + Math.max(2, (state.ceiling - state.cost) * 0.28));
  },
};
export const margeBot = {
  id: "marge", name: "Marge", blurb: "Bids for margin: keeps most of the ceiling, passes on thin orders.",
  bid(state) {
    if (marginPerUnit(state) < 1.2) return null;
    return clampBid(state, state.cost + (state.ceiling - state.cost) * 0.58);
  },
};
export const taktikBot = {
  id: "taktik", name: "Taktik v2", blurb: "Adapts to capacity vs orders left: scarce capacity demands rich margin per unit.",
  bid(state) {
    const scarcity = state.capacityLeft / Math.max(1, state.ordersLeft + 1);
    const needed = scarcity < 0.45 ? 2.6 : scarcity < 0.8 ? 1.7 : 0.8;
    if (marginPerUnit(state) < needed && state.ordersLeft > 3) return null;
    const shade = scarcity < 0.45 ? 0.62 : scarcity < 0.8 ? 0.48 : 0.3;
    return clampBid(state, state.cost + Math.max(1, (state.ceiling - state.cost) * shade));
  },
};
export const taktikV1Bot = {
  id: "taktik-v1", name: "Taktik v1", blurb: "Older Taktik: fixed shade, no scarcity gate — the version-compare baseline.",
  bid(state) {
    if (marginPerUnit(state) < 0.9) return null;
    return clampBid(state, state.cost + Math.max(1, (state.ceiling - state.cost) * 0.34));
  },
};
export const sniperBot = {
  id: "sniper", name: "Sniper", blurb: "Waits for fat orders only, then bids just under the ceiling crowd.",
  bid(state) {
    if (marginPerUnit(state) < 2.4 && state.ordersLeft > 2) return null;
    return clampBid(state, state.cost + Math.max(1, (state.ceiling - state.cost) * 0.45));
  },
};
export const zufallBot = {
  id: "zufall-fix", name: "Zufall-fix", blurb: "Seeded pseudo-random bids: wild, but replay-identical for a given seed.",
  bid(state) {
    if (state.ceiling <= state.cost || state.capacityLeft < state.size) return null;
    const rnd = seedToRng("zufall:" + state.seat + ":" + state.orderIndex + ":" + state.capacityLeft + ":" + state.myScore);
    if (rnd() < 0.18) return null;
    return clampBid(state, state.cost + 1 + rnd() * (state.ceiling - state.cost - 1));
  },
};
export const REFERENCE_BOTS = [sprintBot, margeBot, taktikBot, sniperBot, zufallBot, taktikV1Bot];
export function botById(id) { return REFERENCE_BOTS.find(b => b.id === id) || REFERENCE_BOTS[0]; }
export const BOT_INTERFACE_EXAMPLE =
  "export const myBot = {\n" +
  "  id: 'my-bot', name: 'My Bot',\n" +
  "  bid(state) { // state: size, ceiling, cost, capacityLeft, ordersLeft, seat\n" +
  "    if (state.capacityLeft < state.size) return null; // pass\n" +
  "    return Math.min(state.ceiling, state.cost + 2);   // whole-number bid\n" +
  "  }\n" +
  "};";
