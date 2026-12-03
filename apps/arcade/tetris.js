// Tetris: portrait board with next/hold/score beside it; buttons below in portrait, on the sides in landscape.
(window.__games = window.__games || []).push({ id: "tet", order: 3, icon: "▦", title: "Tetris", blurb: "stack and clear lines", start(host, api) {
"use strict";
const LW = 214, LH = 290, CS = 14, BX = 6, BY = 5, NC = 10, NR = 20;
const BASE = { I: ["0000", "1111", "0000", "0000"], O: ["11", "11"], T: ["010", "111", "000"], S: ["011", "110", "000"], Z: ["110", "011", "000"], J: ["100", "111", "000"], L: ["001", "111", "000"] };
const COL = { I: "#31d7e8", O: "#f2d02b", T: "#b45ae6", S: "#4cd25a", Z: "#ee4b44", J: "#3f6df0", L: "#f08a2b" };
const rot = m => m[0].map((_, i) => m.map(r => r[i]).reverse());
const SH = {}; for (const k in BASE) { let m = BASE[k].map(r => r.split("").map(Number)); SH[k] = [m]; for (let i = 0; i < 3; i++) { m = rot(m); SH[k].push(m); } }
let cv, ctx, raf = 0, G = null, over = false;
const TOPN = 10; let top = api.store.get("tet.top", null);
if (!Array.isArray(top)) { top = []; const old = api.store.get("tet.hi", 0); if (old > 0) top.push({ n: "---", s: old, l: 0 }); }
let hi = top.length ? top[0].s : 0;
api.cloud.top("tet").then(t => { if (t && t.length) { top = t.map(e => ({ n: e.n, s: e.s, l: e.l })); hi = top[0].s; api.store.set("tet.top", top); } });
const st0 = document.createElement("style"); st0.textContent = ".tetp .pad button{min-width:0;font-size:14px}.tetp .pad button.rotb{background:#2a4a7a;border-color:#6aa0e8;font-size:15px}.tetp .pad button.dropb{background:#7a2a22;border-color:#b5483c}.tetp .hs{border-collapse:collapse;font:12px var(--mono);color:var(--ink);margin:2px 0}.tetp .hs td{padding:1px 10px}.tetp .hs tr.me{color:var(--brass);font-weight:bold}.tetp .over input{font:400 26px var(--disp);width:4.2em;text-align:center;text-transform:uppercase;background:#0c1520;color:var(--brass);border:2px solid var(--brass);border-radius:8px;padding:6px}@media (orientation:portrait){.tetp .pad{gap:4px;flex:0 0 calc(50% - 3px);width:calc(50% - 3px);min-width:0;box-sizing:border-box}.tetp .pad button{flex:1 1 0;min-width:0;min-height:72px;padding:0 2px;font-size:12px}.tetp .pad button.rotb{font-size:13px}}";

host.innerHTML = '<div class="play"><div class="mid"><canvas id="tc"></canvas></div></div>';
const play = host.querySelector(".play"), mid = host.querySelector(".mid"); host.appendChild(st0); host.classList.add("tetp"); cv = host.querySelector("#tc"); cv.width = LW; cv.height = LH; ctx = cv.getContext("2d");
let soft = 0;
const act = { l: () => move(-1), r: () => move(1), rot: () => rotate(1), drop: () => hard(), hold: () => holdP() };
const pL = api.pad(play, "l", [{ t: "◀", rep: 85, down: act.l }, { t: "▶", rep: 85, down: act.r }, { t: "▼", down: () => soft = 1, up: () => soft = 0 }]); play.insertBefore(pL, mid);
api.pad(play, "r", [{ t: "ROTATE", cls: "rotb", down: act.rot }, { t: "DROP", cls: "dropb", down: act.drop }, { t: "HOLD", down: act.hold }]);
const fit = () => api.fit(cv, mid, LW, LH); new ResizeObserver(fit).observe(mid); fit();

let bag = [];
const nextType = () => { if (!bag.length) { bag = Object.keys(SH); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } } return bag.pop(); };
function newGame() { G = { b: Array.from({ length: NR }, () => Array(NC).fill(0)), score: 0, lines: 0, level: 1, cur: null, next: nextType(), hold: null, canHold: true, gt: 0, lock: 0, locks: 0, clr: null }; bag = []; G.next = nextType(); over = false; host.querySelector(".over") && host.querySelector(".over").remove(); spawn(); api.say(api.pick(["STACK 'EM UP.", "MIND THE GAPS.", "ONE LONG ONE WOULD BE NICE."]), 3500); }
function fits(t, r, x, y) { const m = SH[t][r]; for (let j = 0; j < m.length; j++) for (let i = 0; i < m[j].length; i++) if (m[j][i]) { const X = x + i, Y = y + j; if (X < 0 || X >= NC || Y >= NR || (Y >= 0 && G.b[Y][X])) return false; } return true; }
function spawn(t) { const ty = t || G.next; if (!t) G.next = nextType(); const w = SH[ty][0].length; G.cur = { t: ty, r: 0, x: Math.floor((NC - w) / 2), y: ty === "I" ? -1 : 0 }; G.canHold = true; G.gt = 0; G.lock = 0; G.locks = 0; if (!fits(ty, 0, G.cur.x, G.cur.y)) endGame(); }
function move(d) { if (!G || over || G.clr || !G.cur) return; if (fits(G.cur.t, G.cur.r, G.cur.x + d, G.cur.y)) { G.cur.x += d; touch(); } }
function touch() { if (G.lock && G.locks < 14) { G.lock = 0; G.locks++; } }
function rotate(d) { if (!G || over || G.clr || !G.cur) return; const c = G.cur, nr = (c.r + d + 4) % 4; for (const k of [0, -1, 1, -2, 2]) { if (fits(c.t, nr, c.x + k, c.y)) { c.r = nr; c.x += k; touch(); api.beep(660, 30); return; } if (c.t === "I" && fits(c.t, nr, c.x + k, c.y - 1)) { c.r = nr; c.x += k; c.y--; touch(); return; } } }
function hard() { if (!G || over || G.clr || !G.cur) return; let n = 0; while (fits(G.cur.t, G.cur.r, G.cur.x, G.cur.y + 1)) { G.cur.y++; n++; } G.score += n * 2; lockPiece(); }
function holdP() { if (!G || over || G.clr || !G.cur || !G.canHold) return; const t = G.cur.t; if (G.hold) { const h = G.hold; G.hold = t; spawn(h); } else { G.hold = t; spawn(); } G.canHold = false; }
function ghostY() { let y = G.cur.y; while (fits(G.cur.t, G.cur.r, G.cur.x, y + 1)) y++; return y; }
function lockPiece() {
  const c = G.cur, m = SH[c.t][c.r]; for (let j = 0; j < m.length; j++) for (let i = 0; i < m[j].length; i++) if (m[j][i]) { const Y = c.y + j; if (Y < 0) return endGame(); G.b[Y][c.x + i] = c.t; }
  G.cur = null; const rows = []; for (let y = 0; y < NR; y++) if (G.b[y].every(Boolean)) rows.push(y);
  if (rows.length) { G.clr = { rows, t: 22 }; const pts = [0, 100, 300, 500, 800][rows.length] * G.level; G.score += pts; G.lines += rows.length; const lv = Math.floor(G.lines / 10) + 1; if (lv > G.level) { G.level = lv; api.say("LEVEL " + lv + ". THEY'RE SPEEDING UP.", 3000); } api.beep(rows.length === 4 ? 880 : 520, 160); if (rows.length === 4) api.say(api.pick(["TETRIS! SHOW OFF.", "FOUR AT ONCE. NOW WE'RE TALKING."]), 4000); }
  else spawn();
  if (G.score > hi) hi = G.score;
}
function hsTable(me) { return '<table class="hs">' + top.map((e, k) => '<tr' + (e === me ? ' class="me"' : '') + '><td>' + (k + 1) + '.</td><td>' + String(e.n).replace(/</g, "") + '</td><td style="text-align:right">' + e.s + '</td></tr>').join("") + '</table>'; }
function endGame() {
  over = true; const o = document.createElement("div"); o.className = "over"; host.appendChild(o);
  const again = () => { o.remove(); newGame(); };
  const show = me => { o.innerHTML = "GAME OVER<p>Score " + G.score + " · Lines " + G.lines + "</p><p>TOP 10</p>" + hsTable(me); const b = document.createElement("button"); b.className = "go"; b.textContent = "Play again"; b.onclick = again; o.appendChild(b); };
  const qual = G.score > 0 && (top.length < TOPN || G.score > top[top.length - 1].s);
  if (!qual) { show(null); api.say(api.pick(["TOP OF THE SCREEN. THAT'S THE END.", "NICE RUN. AGAIN?"]), 6000); return; }
  o.innerHTML = "NEW HIGH SCORE!<p>Score " + G.score + " · Lines " + G.lines + "</p><p>Enter your initials</p>";
  const inp = document.createElement("input"); inp.maxLength = 3; inp.placeholder = "AAA"; inp.autocapitalize = "characters"; inp.autocomplete = "off"; inp.spellcheck = false; inp.value = api.store.get("tet.ini", "");
  const b = document.createElement("button"); b.className = "go"; b.textContent = "Save";
  const save = () => { const n = (inp.value.replace(/[^A-Za-z0-9]/g, "").toUpperCase() || "AAA").slice(0, 3); api.store.set("tet.ini", n); const me = { n, s: G.score, l: G.lines }; top.push(me); top.sort((a, c) => c.s - a.s); top = top.slice(0, TOPN); api.store.set("tet.top", top); hi = top[0].s; show(top.includes(me) ? me : null); api.cloud.post("tet", n, G.score, G.lines).then(t => { if (t && t.length && o.isConnected) { top = t.map(e => ({ n: e.n, s: e.s, l: e.l })); hi = top[0].s; api.store.set("tet.top", top); const k = top.find(e => e.n === me.n && e.s === me.s); show(k || null); } }); };
  b.onclick = save; inp.onkeydown = e => { e.stopPropagation(); if (e.key === "Enter") save(); }; inp.onkeyup = e => e.stopPropagation();
  o.appendChild(inp); o.appendChild(b); setTimeout(() => { try { inp.focus(); inp.select(); } catch (e) {} }, 50);
  api.say("NEW HIGH SCORE. DON'T SPEND IT ALL IN ONE PLACE.", 6000);
}
const SPEED = [48, 43, 38, 33, 28, 23, 18, 13, 8, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2];
function tick() {
  if (!G || over) return;
  if (G.clr) { if (--G.clr.t <= 0) { for (const y of G.clr.rows) { G.b.splice(y, 1); G.b.unshift(Array(NC).fill(0)); } G.clr = null; spawn(); } return; }
  const c = G.cur; if (!c) return; const g = soft ? 2 : SPEED[Math.min(19, G.level - 1)];
  if (++G.gt >= g) { G.gt = 0; if (fits(c.t, c.r, c.x, c.y + 1)) { c.y++; if (soft) G.score++; G.lock = 0; } }
  if (!fits(c.t, c.r, c.x, c.y + 1)) { if (++G.lock > 28) lockPiece(); } else G.lock = 0;
}
function cell(x, y, col, a) { ctx.globalAlpha = a || 1; ctx.fillStyle = col; ctx.fillRect(x, y, CS - 1, CS - 1); ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(x, y, CS - 1, 2); ctx.fillRect(x, y, 2, CS - 1); ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.fillRect(x, y + CS - 3, CS - 1, 2); ctx.fillRect(x + CS - 3, y, 2, CS - 1); ctx.globalAlpha = 1; }
function mini(t, x, y) { if (!t) return; const m = SH[t][0]; const w = m[0].length * 8, ox = x + (40 - w) / 2; for (let j = 0; j < m.length; j++) for (let i = 0; i < m[j].length; i++) if (m[j][i]) { ctx.fillStyle = COL[t]; ctx.fillRect(ox + i * 8, y + j * 8, 7, 7); } }
function render() {
  ctx.fillStyle = "#070b10"; ctx.fillRect(0, 0, LW, LH); if (!G) return;
  ctx.fillStyle = "#0c1520"; ctx.fillRect(BX, BY, NC * CS, NR * CS); ctx.strokeStyle = "#3b5148"; ctx.strokeRect(BX - 1.5, BY - 1.5, NC * CS + 3, NR * CS + 3);
  ctx.fillStyle = "rgba(255,255,255,.05)"; for (let x = 1; x < NC; x++) ctx.fillRect(BX + x * CS - 1, BY, 1, NR * CS); for (let y = 1; y < NR; y++) ctx.fillRect(BX, BY + y * CS - 1, NC * CS, 1);
  for (let y = 0; y < NR; y++) for (let x = 0; x < NC; x++) if (G.b[y][x]) { const flash = G.clr && G.clr.rows.includes(y) && (G.clr.t >> 2) % 2; cell(BX + x * CS, BY + y * CS, flash ? "#fff" : COL[G.b[y][x]]); }
  if (G.cur) { const c = G.cur, m = SH[c.t][c.r], gy = ghostY(); for (let j = 0; j < m.length; j++) for (let i = 0; i < m[j].length; i++) if (m[j][i]) { if (gy + j >= 0) cell(BX + (c.x + i) * CS, BY + (gy + j) * CS, COL[c.t], .22); if (c.y + j >= 0) cell(BX + (c.x + i) * CS, BY + (c.y + j) * CS, COL[c.t]); } }
  ctx.font = "7px Silkscreen, monospace"; ctx.textBaseline = "top"; ctx.textAlign = "left"; const px = BX + NC * CS + 8; ctx.fillStyle = "#a9b8a6";
  ctx.fillText("NEXT", px, 6); ctx.strokeStyle = "#2c3b36"; ctx.strokeRect(px - 1, 15, 44, 36); mini(G.next, px + 2, 20);
  ctx.fillText("HOLD", px, 60); ctx.strokeRect(px - 1, 69, 44, 36); mini(G.hold, px + 2, 74);
  ctx.fillText("SCORE", px, 118); ctx.fillStyle = "#e8eefc"; ctx.fillText(String(G.score), px, 128); ctx.fillStyle = "#a9b8a6";
  ctx.fillText("LINES", px, 148); ctx.fillStyle = "#e8eefc"; ctx.fillText(String(G.lines), px, 158); ctx.fillStyle = "#a9b8a6";
  ctx.fillText("LEVEL", px, 178); ctx.fillStyle = "#e8eefc"; ctx.fillText(String(G.level), px, 188); ctx.fillStyle = "#a9b8a6";
  ctx.fillText("HIGH", px, 208); ctx.fillStyle = "#d6a94c"; ctx.fillText(String(hi), px, 218);
}
let acc = 0, last = performance.now();
function loop(t) { raf = requestAnimationFrame(loop); acc += Math.min(100, t - last); last = t; while (acc >= 16.67) { tick(); acc -= 16.67; } render(); }
const kd = e => { const k = e.key.toLowerCase(); if (k === "arrowleft" || k === "a") move(-1); else if (k === "arrowright" || k === "d") move(1); else if (k === "arrowup" || k === "w" || k === "x") rotate(1); else if (k === "z") rotate(-1); else if (k === "arrowdown" || k === "s") soft = 1; else if (k === " ") { e.preventDefault(); hard(); } else if (k === "c" || k === "shift") holdP(); else if (k === "enter" && over) newGame(); };
const ku = e => { const k = e.key.toLowerCase(); if (k === "arrowdown" || k === "s") soft = 0; };
addEventListener("keydown", kd); addEventListener("keyup", ku);
// swipe on the board too: left/right to move, down to drop, tap to turn
let sx = 0, sy = 0, st = 0, lx = 0;
cv.addEventListener("pointerdown", e => { sx = lx = e.clientX; sy = e.clientY; st = Date.now(); cv.setPointerCapture(e.pointerId); });
cv.addEventListener("pointermove", e => { if (!st) return; const step = cv.getBoundingClientRect().width / LW * CS; while (e.clientX - lx > step) { move(1); lx += step; } while (lx - e.clientX > step) { move(-1); lx -= step; } });
cv.addEventListener("pointerup", e => { if (!st) return; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && Date.now() - st < 300) rotate(1); else if (dy > 60 && Math.abs(dx) < dy) hard(); st = 0; });
this.stop = () => { cancelAnimationFrame(raf); removeEventListener("keydown", kd); removeEventListener("keyup", ku); };
newGame(); raf = requestAnimationFrame(loop);
} });
