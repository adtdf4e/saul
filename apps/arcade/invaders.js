// Space Invaders: landscape playfield with the buttons on the sides (below the field in portrait).
(window.__games = window.__games || []).push({ id: "inv", order: 2, icon: "👾", title: "Space Invaders", blurb: "left / right / fire", start(host, api) {
"use strict";
const LW = 336, LH = 232;
const B = s => s.trim().split(/\s+/).map(r => r.split("").map(Number));
const SPR = {
  a: [B("00011000 00111100 01111110 11011011 11111111 00100100 01011010 10100101"), B("00011000 00111100 01111110 11011011 11111111 01011010 10000001 01000010")],
  b: [B("00100000100 00010001000 00111111100 01101110110 11111111111 10111111101 10100000101 00011011000"), B("00100000100 10010001001 10111111101 11101110111 11111111111 01111111110 00100000100 01000000010")],
  c: [B("000011110000 011111111110 111111111111 111001100111 111111111111 000110011000 001101101100 110000000011"), B("000011110000 011111111110 111111111111 111001100111 111111111111 001110011100 011001100110 001100001100")],
  ship: [B("0000001000000 0000011100000 0000011100000 0111111111110 1111111111111 1111111111111 1111111111111 1111111111111")],
  ufo: [B("0000011111100000 0001111111111000 0011111111111100 0110110110110110 1111111111111111 0011100110011100 0001000000001000")],
};
const COLS = 11, ROWS = 5, GX = 20, GY = 15;
let cv, ctx, raf = 0, keys = { l: 0, r: 0, f: 0 }, G = null, hi = api.store.get("inv.hi", 0), over = null;
host.innerHTML = '<div class="play"><div class="mid"><canvas id="ic"></canvas></div></div>';
const play = host.querySelector(".play"), mid = host.querySelector(".mid"); cv = host.querySelector("#ic"); cv.width = LW; cv.height = LH; ctx = cv.getContext("2d"); ctx.imageSmoothingEnabled = false;
const pL = api.pad(play, "l", [{ t: "◀", down: () => keys.l = 1, up: () => keys.l = 0 }, { t: "▶", down: () => keys.r = 1, up: () => keys.r = 0 }]); play.insertBefore(pL, mid);
api.pad(play, "r", [{ t: "FIRE", cls: "fire", down: () => keys.f = 1, up: () => keys.f = 0 }]);
const fit = () => api.fit(cv, mid, LW, LH); new ResizeObserver(fit).observe(mid); fit();

function shields() { const out = []; for (let i = 0; i < 4; i++) { const g = new Uint8Array(22 * 16); for (let y = 0; y < 16; y++) for (let x = 0; x < 22; x++) { let on = 1; if (y < 4 && (x < 4 - y || x > 17 + y)) on = 0; if (y > 10 && x > 6 && x < 15) on = 0; g[y * 22 + x] = on; } out.push({ x: 36 + i * 76, y: LH - 62, g }); } return out; }
function wave(level) { const al = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) al.push({ r, c, x: 30 + c * GX, y: 34 + r * GY + Math.min(5, level - 1) * 8, alive: 1, t: r === 0 ? "a" : r < 3 ? "b" : "c" }); return al; }
function newGame() {
  G = { score: 0, lives: 3, level: 1, al: wave(1), dir: 1, step: 0, frame: 0, timer: 0, ship: { x: LW / 2 - 6, cd: 0, dead: 0 }, pb: null, ab: [], sh: shields(), ufo: null, ufoT: 600 + Math.random() * 600, fx: [], extra: false, shootT: 40 };
  over = null; host.querySelector(".over") && host.querySelector(".over").remove(); api.say(api.pick(["EARTH IS COUNTING ON YOU.", "SHOOT THE THINGS. DON'T GET SHOT.", "THEY'RE COMING IN FROM THE LEFT."]), 4000);
}
const aliveN = () => G.al.reduce((n, a) => n + a.alive, 0);
function sprDraw(m, x, y, col) { ctx.fillStyle = col; for (let j = 0; j < m.length; j++) for (let i = 0; i < m[j].length; i++) if (m[j][i]) ctx.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1); }
const aw = t => t === "a" ? 8 : t === "b" ? 11 : 12;
function hitShield(x, y) { for (const s of G.sh) { const lx = Math.floor(x - s.x), ly = Math.floor(y - s.y); if (lx >= 0 && ly >= 0 && lx < 22 && ly < 16 && s.g[ly * 22 + lx]) { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const px = lx + i, py = ly + j; if (px >= 0 && py >= 0 && px < 22 && py < 16 && (Math.abs(i) + Math.abs(j) < 4 || Math.random() < .4)) s.g[py * 22 + px] = 0; } return true; } } return false; }
function tick() {
  if (!G || over) return; const sh = G.ship;
  if (sh.dead) { if (--sh.dead === 0) { if (G.lives <= 0) return gameOver(); sh.x = LW / 2 - 6; G.ab = []; } return; }
  if (keys.l) sh.x -= 2; if (keys.r) sh.x += 2; sh.x = Math.max(8, Math.min(LW - 21, sh.x));
  if (sh.cd > 0) sh.cd--; if (keys.f && !G.pb && sh.cd <= 0) { G.pb = { x: sh.x + 6, y: LH - 30 }; sh.cd = 8; api.beep(880, 60); }
  // aliens march: faster as fewer are left
  const n = aliveN(), iv = Math.max(2, Math.round(n * .62 * Math.max(.45, 1 - (G.level - 1) * .08) + 2)); if (++G.timer >= iv) { G.timer = 0; G.frame ^= 1; let edge = false;
    for (const a of G.al) if (a.alive) { const nx = a.x + G.dir * 3; if (nx < 6 || nx + aw(a.t) > LW - 6) edge = true; }
    if (edge) { G.dir *= -1; for (const a of G.al) a.y += 8; } else for (const a of G.al) a.x += G.dir * 3; api.beep(120 + (G.step++ % 4) * 30, 40, "square"); }
  if (G.al.some(a => a.alive && a.y + 8 >= LH - 34)) { G.lives = 0; sh.dead = 40; boom(sh.x + 6, LH - 24); }
  // alien fire
  if (--G.shootT <= 0 && G.ab.length < 2 + Math.min(3, G.level)) { G.shootT = Math.max(14, 55 - G.level * 5 - (55 - n) * .3 | 0) + Math.random() * 20; const cols = {}; for (const a of G.al) if (a.alive && (!cols[a.c] || a.r > cols[a.c].r)) cols[a.c] = a; const ks = Object.values(cols); if (ks.length) { const a = ks[Math.floor(Math.random() * ks.length)]; G.ab.push({ x: a.x + aw(a.t) / 2, y: a.y + 8, w: Math.random() < .5 }); } }
  // bullets
  if (G.pb) { G.pb.y -= 5; if (G.pb.y < 22) { G.pb = null; } else {
    if (hitShield(G.pb.x, G.pb.y)) G.pb = null;
    else { for (const a of G.al) if (a.alive && G.pb.x >= a.x && G.pb.x <= a.x + aw(a.t) && G.pb.y >= a.y && G.pb.y <= a.y + 8) { a.alive = 0; G.score += a.t === "a" ? 30 : a.t === "b" ? 20 : 10; boom(a.x + aw(a.t) / 2, a.y + 4); api.beep(200, 90, "sawtooth"); G.pb = null; break; }
      if (G.pb && G.ufo && G.pb.x >= G.ufo.x && G.pb.x <= G.ufo.x + 16 && G.pb.y <= 32) { const pts = [50, 100, 150, 300][Math.floor(Math.random() * 4)]; G.score += pts; G.fx.push({ txt: pts, x: G.ufo.x, y: 24, t: 40 }); boom(G.ufo.x + 8, 26); G.ufo = null; G.pb = null; api.beep(500, 150); api.say(api.pick(["GOT THE MOTHERSHIP!", "NICE SHOT, SPACE CADET."]), 3000); } } } }
  for (const b of G.ab) { b.y += 2.4; b.w = !b.w; if (hitShield(b.x, b.y + 4)) b.dead = 1; else if (b.y > LH - 18 && b.y < LH - 8 && b.x >= sh.x && b.x <= sh.x + 13) { b.dead = 1; G.lives--; sh.dead = 70; boom(sh.x + 6, LH - 24); api.beep(90, 400, "sawtooth"); } else if (b.y > LH - 8) b.dead = 1; }
  G.ab = G.ab.filter(b => !b.dead);
  // ufo
  if (G.ufo) { G.ufo.x += G.ufo.v; if (G.ufo.x < -20 || G.ufo.x > LW + 4) G.ufo = null; } else if (--G.ufoT <= 0) { G.ufoT = 900 + Math.random() * 900; const d = Math.random() < .5; G.ufo = { x: d ? -16 : LW, v: d ? 1 : -1 }; }
  G.fx.forEach(f => f.t--); G.fx = G.fx.filter(f => f.t > 0);
  if (!G.extra && G.score >= 1500) { G.extra = true; G.lives++; api.say("EXTRA SHIP. DON'T SPEND IT ALL AT ONCE.", 4000); }
  if (n === 0) { G.level++; G.al = wave(G.level); G.dir = 1; G.pb = null; G.ab = []; G.sh = shields(); G.timer = 0; api.say("WAVE " + G.level + ". THEY SENT MORE.", 3500); }
  if (G.score > hi) { hi = G.score; }
}
function boom(x, y) { for (let i = 0; i < 10; i++) G.fx.push({ px: x, py: y, vx: (Math.random() - .5) * 3, vy: (Math.random() - .5) * 3, t: 14 + Math.random() * 8, part: 1 }); }
function gameOver() { over = 1; api.store.set("inv.hi", hi); const o = document.createElement("div"); o.className = "over"; o.innerHTML = "GAME OVER<p>Score " + G.score + " · High " + hi + "</p>"; const b = document.createElement("button"); b.className = "go"; b.textContent = "Play again"; b.onclick = newGame; o.appendChild(b); host.appendChild(o); api.say(api.pick(["THE ALIENS WIN THIS ROUND.", "TOUGH CROWD. TRY AGAIN?"]), 6000); }
function render() {
  ctx.fillStyle = "#04060a"; ctx.fillRect(0, 0, LW, LH);
  ctx.fillStyle = "#101a2a"; for (let i = 0; i < 40; i++) ctx.fillRect((i * 97) % LW, (i * 53) % (LH - 40), 1, 1);
  if (!G) return;
  ctx.font = "8px Silkscreen, monospace"; ctx.textBaseline = "top"; ctx.fillStyle = "#e8eefc"; ctx.textAlign = "left"; ctx.fillText("SCORE " + String(G.score).padStart(5, "0"), 8, 4); ctx.textAlign = "center"; ctx.fillStyle = "#d6a94c"; ctx.fillText("HI " + String(hi).padStart(5, "0"), LW / 2, 4); ctx.textAlign = "right"; ctx.fillStyle = "#e8eefc"; ctx.fillText("LEVEL " + G.level, LW - 8, 4);
  ctx.fillStyle = "#3fd16a"; ctx.fillRect(0, LH - 12, LW, 1);
  for (let i = 0; i < G.lives - (G.ship.dead ? 0 : 0); i++) if (i < 6) sprDraw(SPR.ship[0], 6 + i * 16, LH - 9, "#3fd16a");
  for (const s of G.sh) for (let y = 0; y < 16; y++) for (let x = 0; x < 22; x++) if (s.g[y * 22 + x]) { ctx.fillStyle = "#3fd16a"; ctx.fillRect(s.x + x, s.y + y, 1, 1); }
  for (const a of G.al) if (a.alive) sprDraw(SPR[a.t][G.frame], a.x, a.y, a.t === "a" ? "#e8e8ff" : a.t === "b" ? "#7de0ff" : "#ff8ad0");
  if (G.ufo) sprDraw(SPR.ufo[0], G.ufo.x, 15, "#ff4a4a");
  if (!G.ship.dead) sprDraw(SPR.ship[0], G.ship.x, LH - 24, "#3fd16a");
  if (G.pb) { ctx.fillStyle = "#fff"; ctx.fillRect(G.pb.x, G.pb.y, 1, 5); }
  ctx.fillStyle = "#ffd28a"; for (const b of G.ab) { ctx.fillRect(b.x + (b.w ? 0 : 1), b.y, 1, 2); ctx.fillRect(b.x + (b.w ? 1 : 0), b.y + 2, 1, 2); ctx.fillRect(b.x + (b.w ? 0 : 1), b.y + 4, 1, 2); }
  for (const f of G.fx) { if (f.part) { f.px += f.vx; f.py += f.vy; ctx.fillStyle = "#ffd28a"; ctx.fillRect(f.px, f.py, 2, 2); } else { ctx.fillStyle = "#ffd28a"; ctx.textAlign = "left"; ctx.fillText(f.txt, f.x, f.y); } }
}
let acc = 0, last = performance.now();
function loop(t) { raf = requestAnimationFrame(loop); acc += Math.min(100, t - last); last = t; while (acc >= 16.67) { tick(); acc -= 16.67; } render(); }
const kd = e => { const k = e.key.toLowerCase(); if (k === "arrowleft" || k === "a") keys.l = 1; else if (k === "arrowright" || k === "d") keys.r = 1; else if (k === " " || k === "arrowup" || k === "w") { keys.f = 1; e.preventDefault(); } else if (k === "enter" && over) newGame(); };
const ku = e => { const k = e.key.toLowerCase(); if (k === "arrowleft" || k === "a") keys.l = 0; else if (k === "arrowright" || k === "d") keys.r = 0; else if (k === " " || k === "arrowup" || k === "w") keys.f = 0; };
addEventListener("keydown", kd); addEventListener("keyup", ku);
this.stop = () => { cancelAnimationFrame(raf); removeEventListener("keydown", kd); removeEventListener("keyup", ku); api.store.set("inv.hi", hi); };
newGame(); raf = requestAnimationFrame(loop);
} });
