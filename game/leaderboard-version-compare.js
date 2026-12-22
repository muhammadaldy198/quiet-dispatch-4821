// Leaderboard round-robin and version comparison, both driven by runDuel on identical seeds.
import { runDuel } from "./duel-engine-rules.js";

export function roundRobinLeaderboard(bots, seeds) {
  const table = new Map(bots.map(b => [b.id, {
    id: b.id, name: b.name, played: 0, wins: 0, draws: 0, losses: 0,
    leaguePoints: 0, scoreFor: 0, scoreAgainst: 0,
  }]));
  const fixtures = [];
  for (let i = 0; i < bots.length; i++) for (let j = i + 1; j < bots.length; j++) {
    for (const seed of seeds) {
      // Each pair, both seat orders: duel(X,Y) and duel(Y,X) on the same seed.
      for (const [x, y] of [[bots[i], bots[j]], [bots[j], bots[i]]]) {
        const log = runDuel(x, y, seed);
        fixtures.push({ x: x.id, y: y.id, seed, totalX: log.totalX, totalY: log.totalY, hash: log.hash });
        const tx = table.get(x.id), ty = table.get(y.id);
        tx.played++; ty.played++;
        tx.scoreFor += log.totalX; tx.scoreAgainst += log.totalY;
        ty.scoreFor += log.totalY; ty.scoreAgainst += log.totalX;
        if (log.totalX > log.totalY) { tx.wins++; ty.losses++; tx.leaguePoints += 3; }
        else if (log.totalY > log.totalX) { ty.wins++; tx.losses++; ty.leaguePoints += 3; }
        else { tx.draws++; ty.draws++; tx.leaguePoints += 1; ty.leaguePoints += 1; }
      }
    }
  }
  const rows = [...table.values()].map(r => ({ ...r, avgScore: r.scoreFor / r.played }))
    .sort((a, b) => b.leaguePoints - a.leaguePoints || b.avgScore - a.avgScore);
  return { rows, fixtures };
}

export function compareBotVersions(botX, botY, opponents, seeds) {
  const matches = [], changedOrders = [];
  let totalX = 0, totalY = 0, winsX = 0, winsY = 0, draws = 0;
  for (const opp of opponents) for (const seed of seeds) {
    const logX = runDuel(botX, opp, seed);   // same opponent, same seed…
    const logY = runDuel(botY, opp, seed);   // …only the bot version changes
    totalX += logX.totalX; totalY += logY.totalX;
    const xWon = logX.totalX > logX.totalY, yWon = logY.totalX > logY.totalY;
    if (xWon) winsX++; if (yWon) winsY++; if (!xWon && !yWon) draws++;
    matches.push({
      opponent: opp.id, seed,
      xScore: logX.totalX, oppVsX: logX.totalY, hashX: logX.hash,
      yScore: logY.totalX, oppVsY: logY.totalY, hashY: logY.hash,
      diff: logY.totalX - logX.totalX,
    });
    for (let k = 0; k < logX.rows.length; k++) {
      const rx = logX.rows[k], ry = logY.rows[k];
      const xTook = rx.winner === botX.id, yTook = ry.winner === botY.id;
      const xBid = rx.playing === 1 ? rx.bidA : rx.bidB;
      const yBid = ry.playing === 1 ? ry.bidA : ry.bidB;
      if (xTook !== yTook || xBid !== yBid) {
        changedOrders.push({
          opponent: opp.id, seed, playing: rx.playing, order: rx.order,
          size: rx.size, ceiling: rx.ceiling,
          xBid, yBid, xTook, yTook,
          note: xTook === yTook ? "same winner, different bid/profit"
            : yTook ? "Y takes an order X lost" : "X took an order Y loses",
        });
      }
    }
  }
  return { matches, changedOrders, totalX, totalY, diff: totalY - totalX, winsX, winsY, draws };
}
