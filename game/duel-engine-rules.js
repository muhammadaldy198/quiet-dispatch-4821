// BotArena duel engine: 30 sealed-bid delivery orders, played twice with seats swapped.
// Rules fidelity: size 1-5, ceiling 8-28, cost 3/unit, start capacity 24 each playing,
// valid bid is an integer above cost, at most ceiling, with enough capacity left.
// Lowest valid bid wins; equal bids go to Seat A (fixed seat priority, shown in the UI).
// Winner spends the capacity and earns bid minus cost. No valid bid: nobody wins.
export const ORDERS_PER_PLAYING = 30;
export const START_CAPACITY = 24;
export const COST_PER_UNIT = 3;
export const TIE_SEAT = "A";

export function seedToRng(seedText) {
  let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
  const s = String(seedText);
  for (let i = 0; i < s.length; i++) {
    const k = s.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  let a = (h1 ^ h2 ^ h3 ^ h4) >>> 0, b = h2 >>> 0, c = h3 >>> 0, d = h4 >>> 0;
  return function nextRandom() {
    a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    let t = (a + b) | 0;
    a = b ^ (b >>> 9); b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11); d = (d + 1) | 0;
    t = (t + d) | 0; c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
}

export function ordersFromSeed(seed) {
  const rnd = seedToRng("botarena-orders:" + seed);
  const orders = [];
  for (let i = 0; i < ORDERS_PER_PLAYING; i++) {
    const size = 1 + Math.floor(rnd() * 5);
    const ceiling = 8 + Math.floor(rnd() * 21);
    orders.push({ index: i + 1, size, ceiling, cost: size * COST_PER_UNIT });
  }
  return orders;
}

export function judgeBid(rawBid, order, capacityLeft) {
  if (rawBid === null || rawBid === undefined) return { bid: null, valid: false, reason: "passed" };
  if (!Number.isInteger(rawBid)) return { bid: rawBid, valid: false, reason: "not a whole number" };
  if (capacityLeft < order.size) return { bid: rawBid, valid: false, reason: "not enough capacity left" };
  if (rawBid <= order.cost) return { bid: rawBid, valid: false, reason: "not above cost " + order.cost };
  if (rawBid > order.ceiling) return { bid: rawBid, valid: false, reason: "above ceiling " + order.ceiling };
  return { bid: rawBid, valid: true, reason: "valid" };
}

function visibleState(order, seat, capacityLeft, myScore, history) {
  // A bot sees the order, the ceiling and its OWN capacity (never the rival's).
  return Object.freeze({
    orderIndex: order.index, ordersLeft: ORDERS_PER_PLAYING - order.index,
    size: order.size, ceiling: order.ceiling, cost: order.cost,
    capacityLeft, myScore, seat, history: history.slice(),
  });
}

export function playPlaying(orders, seatABot, seatBBot, playing) {
  const cap = { A: START_CAPACITY, B: START_CAPACITY };
  const score = { A: 0, B: 0 };
  const hist = { A: [], B: [] };
  const rows = [];
  for (const order of orders) {
    const rawA = seatABot.bid(visibleState(order, "A", cap.A, score.A, hist.A));
    const rawB = seatBBot.bid(visibleState(order, "B", cap.B, score.B, hist.B));
    const a = judgeBid(rawA, order, cap.A);
    const b = judgeBid(rawB, order, cap.B);
    let winnerSeat = null, why = "";
    if (a.valid && b.valid) {
      if (a.bid < b.bid) { winnerSeat = "A"; why = "lower valid bid wins (" + a.bid + " < " + b.bid + ")"; }
      else if (b.bid < a.bid) { winnerSeat = "B"; why = "lower valid bid wins (" + b.bid + " < " + a.bid + ")"; }
      else { winnerSeat = TIE_SEAT; why = "equal bids " + a.bid + " — fixed Seat A priority decides"; }
    } else if (a.valid) { winnerSeat = "A"; why = "only valid bid (rival " + b.reason + ")"; }
    else if (b.valid) { winnerSeat = "B"; why = "only valid bid (rival " + a.reason + ")"; }
    else why = "no valid bid — order goes to nobody (A " + a.reason + ", B " + b.reason + ")";
    let profit = 0;
    if (winnerSeat) {
      const winBid = winnerSeat === "A" ? a.bid : b.bid;
      profit = winBid - order.cost;
      cap[winnerSeat] -= order.size;
      score[winnerSeat] += profit;
    }
    const row = {
      playing, order: order.index, size: order.size, ceiling: order.ceiling, cost: order.cost,
      seatA: seatABot.id, seatB: seatBBot.id,
      bidA: a.bid, bidB: b.bid, validA: a.valid, validB: b.valid,
      reasonA: a.reason, reasonB: b.reason,
      winnerSeat, winner: winnerSeat === "A" ? seatABot.id : winnerSeat === "B" ? seatBBot.id : null,
      profit, why,
      capacityA: cap.A, capacityB: cap.B, scoreA: score.A, scoreB: score.B,
    };
    rows.push(row);
    hist.A.push({ order: order.index, myBid: a.bid, won: winnerSeat === "A" });
    hist.B.push({ order: order.index, myBid: b.bid, won: winnerSeat === "B" });
  }
  return { rows, scoreA: score.A, scoreB: score.B, capacityA: cap.A, capacityB: cap.B };
}

export function runDuel(botX, botY, seed) {
  const orders = ordersFromSeed(seed);
  const first = playPlaying(orders, botX, botY, 1);   // X in Seat A
  const second = playPlaying(orders, botY, botX, 2);  // seats swapped, capacity reset to 24
  const totalX = first.scoreA + second.scoreB;
  const totalY = first.scoreB + second.scoreA;
  const log = {
    format: "botarena-duel/1", seed: String(seed),
    botX: botX.id, botY: botY.id, tieSeat: TIE_SEAT,
    orders, rows: first.rows.concat(second.rows),
    totalX, totalY,
    winner: totalX > totalY ? botX.id : totalY > totalX ? botY.id : null,
  };
  log.hash = hashDuelLog(log);
  return log;
}

export function hashDuelLog(log) {
  const core = JSON.stringify([log.seed, log.botX, log.botY,
    log.rows.map(r => [r.playing, r.order, r.bidA, r.bidB, r.winnerSeat, r.profit, r.capacityA, r.capacityB, r.scoreA, r.scoreB])]);
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < core.length; i++) {
    const ch = core.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
}
