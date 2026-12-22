// BotArena app: Arena live duel, Replay from seed, Leaderboard, Version compare, Developer.
import { runDuel, START_CAPACITY } from "./duel-engine-rules.js";
import { REFERENCE_BOTS, botById, BOT_INTERFACE_EXAMPLE } from "./reference-bots-interface.js";
import { roundRobinLeaderboard, compareBotVersions } from "./leaderboard-version-compare.js";
import { exportDuelLogJson, downloadDuelLog, importDuelLogJson } from "./developer-export-import.js";

const app = document.getElementById("app");
const q = new URLSearchParams(location.search);
const state = {
  screen: q.get("shot") || "arena",
  botA: q.get("a") || "zufall-fix", botB: q.get("b") || "marge",
  seed: q.get("seed") || "duel-7",
  step: Number(q.get("step") || 17), playing: false, timer: null,
  replayStep: Number(q.get("step") || 23), imported: null, importMsg: "",
  cmpX: "taktik-v1", cmpY: "taktik",
};
let arenaLog = runDuel(botById(state.botA), botById(state.botB), state.seed);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const botOptions = sel => REFERENCE_BOTS.map(b => `<option value="${b.id}" ${b.id === sel ? "selected" : ""}>${b.name}</option>`).join("");
const seedHash = log => `<div class="seedhash"><span><span class="lab">SEED</span><br><span class="val">${esc(log.seed)}</span></span>
  <span><span class="lab">DUEL-LOG HASH</span><br><span class="val">#${log.hash.slice(0, 10)}</span></span>
  <span class="pill">${botById(log.botX).name} ${log.totalX} — ${log.totalY} ${botById(log.botY).name}${log.winner ? " · " + botById(log.winner).name + " wins" : " · draw"}</span></div>`;

function duelBoard(log, step) {
  const r = log.rows[Math.max(0, Math.min(59, step - 1))];
  const nameA = botById(r.seatA).name, nameB = botById(r.seatB).name;
  const card = (seat, name, bid, valid, reason, cap, score) => `
    <div class="botcard ${seat.toLowerCase()}">${r.winnerSeat === seat ? '<span class="winnerbadge">WINS ORDER +' + r.profit + '</span>' : ""}
      <div class="seat">SEAT ${seat}${seat === "A" ? " · tie priority" : ""}</div><h2>${name}</h2>
      <div class="sub">sealed bid</div><div class="big">${bid === null ? "PASS" : bid}</div>
      <div class="sub">${valid ? "valid · profit if wins " + (bid - r.cost) : esc(reason)}</div>
      <div class="capbar"><i style="width:${cap / START_CAPACITY * 100}%"></i></div>
      <div class="sub"><b>Capacity left ${cap} / 24</b> · running score <b>${score}</b></div></div>`;
  return `<div class="board">
    ${card("A", nameA, r.bidA, r.validA, r.reasonA, r.capacityA, r.scoreA)}
    <div class="ordercard"><div class="ord">PLAYING ${r.playing} OF 2 ${r.playing === 2 ? "· SEATS SWAPPED" : ""}</div>
      <div class="ord">ORDER ${r.order} / 30</div><div class="size">${r.size} units</div>
      <div class="ceil">ceiling ${r.ceiling} pts</div><div>cost ${r.cost} pts (3/unit) · bid must be &gt; ${r.cost} and ≤ ${r.ceiling}</div>
      <div class="why">Why: ${esc(r.why)}${r.winner ? " — " + botById(r.winner).name + " spends " + r.size + " capacity, earns " + r.profit : ""}.</div></div>
    ${card("B", nameB, r.bidB, r.validB, r.reasonB, r.capacityB, r.scoreB)}</div>`;
}
function logTable(log, step) {
  const rows = log.rows.slice(0, step).slice(-9).map(r => `<tr class="${r.playing * 100 + r.order === log.rows[step - 1].playing * 100 + log.rows[step - 1].order ? "hl" : ""}">
    <td>${r.playing}.${r.order}</td><td>${r.size}u ≤${r.ceiling}</td><td>${botById(r.seatA).name}: ${r.bidA ?? "pass"}</td>
    <td>${botById(r.seatB).name}: ${r.bidB ?? "pass"}</td><td>${r.winner ? botById(r.winner).name + " +" + r.profit : "nobody"}</td>
    <td>cap ${r.capacityA}/${r.capacityB}</td><td>score ${r.scoreA}–${r.scoreB}</td></tr>`).join("");
  return `<div class="logwrap"><table><tr><th>Order</th><th>Size/ceiling</th><th>Seat A bid</th><th>Seat B bid</th><th>Winner</th><th>Capacity</th><th>Score</th></tr>${rows}</table></div>`;
}
function transport(step, max, idp) {
  return `<div class="transport">
    <button class="btn" data-act="${idp}-back">◀ Step back</button>
    <button class="btn primary" data-act="${idp}-play">${state.playing && idp === "arena" ? "❚❚ Pause" : "▶ Play"}</button>
    <button class="btn" data-act="${idp}-fwd">Step forward ▶</button>
    <button class="btn" data-act="${idp}-end">Finish ⏭</button>
    <div class="prog"><i style="width:${step / max * 100}%"></i></div><b>Order ${step} / ${max}</b></div>`;
}
function renderArena() {
  app.innerHTML = `<section class="panel">${seedHash(arenaLog)}
    <div class="controls"><label>Bot A<select id="botA">${botOptions(state.botA)}</select></label>
    <label>Bot B<select id="botB">${botOptions(state.botB)}</select></label>
    <label>Seed<input id="seed" value="${esc(state.seed)}"></label>
    <button class="btn primary" data-act="new-duel">Start duel</button>
    <span>${botById(state.botA).blurb}</span></div>
    ${duelBoard(arenaLog, state.step)}${transport(state.step, 60, "arena")}${logTable(arenaLog, state.step)}</section>`;
}
function renderReplay() {
  const log = state.imported || arenaLog;
  app.innerHTML = `<section class="panel">${seedHash(log)}
    <div class="controls"><label>Open from seed<input id="rseed" value="${esc(log.seed)}"></label>
    <label>Bot A<select id="rbotA">${botOptions(log.botX)}</select></label>
    <label>Bot B<select id="rbotB">${botOptions(log.botY)}</select></label>
    <button class="btn primary" data-act="open-replay">Open replay</button>
    <span>Same seed + same bots = identical log, hash <b>#${log.hash.slice(0, 10)}</b> proves it.</span></div>
    ${duelBoard(log, state.replayStep)}${transport(state.replayStep, 60, "replay")}${logTable(log, state.replayStep)}</section>`;
}
function renderLeaderboard() {
  const { rows, fixtures } = roundRobinLeaderboard(REFERENCE_BOTS, ["league-1", "league-2", "league-3"]);
  app.innerHTML = `<section class="panel"><h2>Leaderboard — round-robin, every pair, both seat orders</h2>
    <p>${REFERENCE_BOTS.length} built-in bots · ${fixtures.length} duels (3 seeds × both seat orders per pair) · league points 3 win / 1 draw · each duel = 30 orders × 2 playings, seats swapped.</p>
    <table><tr><th>#</th><th>Bot</th><th>Played</th><th>W</th><th>D</th><th>L</th><th>League pts</th><th>Avg score</th><th>For–against</th><th>Style</th></tr>
    ${rows.map((r, i) => `<tr class="${i === 0 ? "hl" : ""}"><td>${i + 1}</td><td><b>${r.name}</b></td><td>${r.played}</td><td>${r.wins}</td><td>${r.draws}</td><td>${r.losses}</td><td><b>${r.leaguePoints}</b></td><td>${r.avgScore.toFixed(1)}</td><td>${r.scoreFor}–${r.scoreAgainst}</td><td>${botById(r.id).blurb}</td></tr>`).join("")}</table>
    <div class="grid3" style="margin-top:12px">${REFERENCE_BOTS.map(b=>`<div class="stat"><b>${b.name}</b><br>${b.blurb}</div>`).join("")}</div>
    <div class="why">Top of the league: ${rows[0].name} on ${rows[0].leaguePoints} points, averaging ${rows[0].avgScore.toFixed(1)} a duel. Re-run any fixture from its seed in Replay.</div></section>`;
}
function renderCompare() {
  const opps = ["sprint", "marge", "sniper"].map(botById);
  const cmp = compareBotVersions(botById(state.cmpX), botById(state.cmpY), opps, ["cmp-1", "cmp-2", "cmp-3", "cmp-4"]);
  app.innerHTML = `<section class="panel"><h2>Version comparison — same opponents, same seeds, only the version changes</h2>
    <div class="controls"><label>Version X<select id="cmpX">${botOptions(state.cmpX)}</select></label>
    <label>Version Y<select id="cmpY">${botOptions(state.cmpY)}</select></label>
    <button class="btn primary" data-act="run-compare">Run comparison</button>
    <span>Opponents: Sprint, Marge, Sniper · seeds cmp-1…cmp-4</span></div>
    <div class="grid3"><div class="stat">X total<div class="n">${cmp.totalX}</div>${botById(state.cmpX).name} · ${cmp.winsX} duel wins</div>
    <div class="stat">Y total<div class="n">${cmp.totalY}</div>${botById(state.cmpY).name} · ${cmp.winsY} duel wins</div>
    <div class="stat">Difference Y − X<div class="n">${cmp.diff >= 0 ? "+" : ""}${cmp.diff}</div>${cmp.changedOrders.length} orders changed</div></div>
    <table class="compact"><tr><th>Opponent</th><th>Seed</th><th>X score</th><th>Y score</th><th>Diff</th><th>Hashes X / Y</th></tr>
    ${cmp.matches.map(m => `<tr><td>${botById(m.opponent).name}</td><td>${m.seed}</td><td>${m.xScore}–${m.oppVsX}</td><td>${m.yScore}–${m.oppVsY}</td><td><b>${m.diff >= 0 ? "+" : ""}${m.diff}</b></td><td>#${m.hashX.slice(0, 8)} / #${m.hashY.slice(0, 8)}</td></tr>`).join("")}</table>
    <h3>Orders where the result changed (${cmp.changedOrders.length})</h3>
    <div class="logwrap" style="max-height:150px"><table class="compact"><tr><th>Vs</th><th>Seed</th><th>Order</th><th>Size/ceiling</th><th>X bid</th><th>Y bid</th><th>What changed</th></tr>
    ${cmp.changedOrders.slice(0, 14).map(c => `<tr><td>${botById(c.opponent).name}</td><td>${c.seed}</td><td>${c.playing}.${c.order}</td><td>${c.size}u ≤${c.ceiling}</td><td>${c.xBid ?? "pass"}</td><td>${c.yBid ?? "pass"}</td><td>${c.note}</td></tr>`).join("")}</table></div>
    <div class="why">Developer: a bot is <code>bid(state) → whole-number bid | null</code> — full interface, JSON export/import on the Developer tab. <button class="btn" data-act="goto-dev">Open developer page</button></div></section>`;
}
function renderDeveloper() {
  app.innerHTML = `<section class="panel"><h2>Developer — bot interface, JSON export &amp; import</h2>
    <div class="grid2"><div><h3>Add a bot in one function</h3><pre>${esc(BOT_INTERFACE_EXAMPLE)}</pre>
    <p>Visible state: <code>orderIndex, ordersLeft, size, ceiling, cost, capacityLeft</code> (your own only), <code>myScore, seat, history</code>. Return a whole-number bid above cost and at most the ceiling, or <code>null</code> to pass. Register it in <code>reference-bots-interface.js</code> and it joins Arena, Leaderboard and Compare.</p>
    <p>${REFERENCE_BOTS.map(b => `<span class="pill">${b.name}</span> ${b.blurb}`).join("<br>")}</p></div>
    <div><h3>Duel-log JSON</h3><p>Current duel seed <b>${esc(arenaLog.seed)}</b>, hash <b>#${arenaLog.hash.slice(0, 10)}</b>.</p>
    <div class="transport"><button class="btn primary" data-act="export">Export JSON</button>
    <button class="btn" data-act="copy">Copy JSON</button></div>
    <textarea id="importText" placeholder="Paste a botarena-duel/1 JSON log here, then import — its hash is verified before it opens in Replay."></textarea>
    <div class="transport"><button class="btn primary" data-act="import">Import &amp; verify hash</button><span>${esc(state.importMsg)}</span></div>
    <pre>${esc(exportDuelLogJson(arenaLog).slice(0, 900))}…</pre></div></div></section>`;
}
const RENDER = { arena: renderArena, replay: renderReplay, leaderboard: renderLeaderboard, compare: renderCompare, developer: renderDeveloper };
function render() {
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.screen === state.screen));
  (RENDER[state.screen] || renderArena)();
}
document.getElementById("tabs").addEventListener("click", e => {
  const s = e.target.dataset.screen; if (!s) return;
  state.screen = s; stopPlay(); render();
});
function stopPlay() { state.playing = false; if (state.timer) clearInterval(state.timer); state.timer = null; }
app.addEventListener("click", e => {
  const act = e.target.dataset.act; if (!act) return;
  if (act === "new-duel") {
    state.botA = document.getElementById("botA").value; state.botB = document.getElementById("botB").value;
    state.seed = document.getElementById("seed").value || "arena-42";
    arenaLog = runDuel(botById(state.botA), botById(state.botB), state.seed); state.step = 1; state.imported = null;
  } else if (act === "open-replay") {
    state.seed = document.getElementById("rseed").value || "arena-42";
    state.botA = document.getElementById("rbotA").value; state.botB = document.getElementById("rbotB").value;
    arenaLog = runDuel(botById(state.botA), botById(state.botB), state.seed); state.imported = null; state.replayStep = 1;
  } else if (act === "arena-fwd") state.step = Math.min(60, state.step + 1);
  else if (act === "arena-back") state.step = Math.max(1, state.step - 1);
  else if (act === "arena-end") state.step = 60;
  else if (act === "replay-fwd") state.replayStep = Math.min(60, state.replayStep + 1);
  else if (act === "replay-back") state.replayStep = Math.max(1, state.replayStep - 1);
  else if (act === "replay-end") state.replayStep = 60;
  else if (act === "arena-play" || act === "replay-play") {
    if (state.playing) stopPlay();
    else {
      state.playing = true;
      state.timer = setInterval(() => {
        if (state.screen === "replay") { state.replayStep = Math.min(60, state.replayStep + 1); if (state.replayStep >= 60) stopPlay(); }
        else { state.step = Math.min(60, state.step + 1); if (state.step >= 60) stopPlay(); }
        render();
      }, 650);
    }
  } else if (act === "run-compare") {
    state.cmpX = document.getElementById("cmpX").value; state.cmpY = document.getElementById("cmpY").value;
  } else if (act === "goto-dev") state.screen = "developer";
  else if (act === "export") downloadDuelLog(arenaLog);
  else if (act === "copy") navigator.clipboard && navigator.clipboard.writeText(exportDuelLogJson(arenaLog));
  else if (act === "import") {
    const res = importDuelLogJson(document.getElementById("importText").value);
    if (res.ok) { state.imported = res.log; state.replayStep = 1; state.screen = "replay"; state.importMsg = "Verified #" + res.verifiedHash.slice(0, 10); }
    else state.importMsg = res.error;
  }
  render();
});
if (state.screen === "replay") state.replayStep = Number(q.get("step") || 23);
render();
