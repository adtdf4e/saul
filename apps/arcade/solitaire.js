// Solitaire (Klondike), Card Shark style: green felt, big clean cards, our logo on the card backs, toolbar underneath. Landscape first, works in portrait.
(window.__games = window.__games || []).push({ id: "sol", order: 1, icon: "♠", title: "Solitaire", blurb: "Klondike, draw 1 or 3", start(host, api) {
"use strict";
const SUITS = ["♠", "♥", "♦", "♣"], RANKS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"], isRed = s => s === 1 || s === 2;
let dealing = null, lastReact = 0, idleT = 0, S = null, undo = [], draw3 = api.store.get("sol.d3", false), t0 = 0, secs = 0, timer = 0, raf = 0, drag = null, hint = null, win = null, auto = false, moves = 0, score = 0, lastSay = 0, best = api.store.get("sol.best", 0);
api.cloud.top("sol").then(t => { if (t && t.length && t[0].s > best) { best = t[0].s; api.store.set("sol.best", best); } });
const logo = new Image(); logo.src = "logo.png";

host.innerHTML = '<div style="display:flex;flex-direction:column;width:100%;height:100%"><div id="sbox" style="flex:1;min-height:0;position:relative"><canvas id="sc"></canvas></div>' +
  '<div id="tb" style="flex:none;display:flex;gap:6px;align-items:center;padding:5px 8px;background:rgba(0,0,0,.35);border-top:1px solid rgba(236,227,203,.14);flex-wrap:wrap"><span class="hud" id="stat" style="flex:1;min-width:150px"></span><button id="bnew">New</button><button id="bundo">Undo</button><button id="bhint">Hint</button><button id="bauto">Auto</button><button id="bd">Draw 1</button></div></div>';
const box = host.querySelector("#sbox"), cv = host.querySelector("#sc"), ctx = cv.getContext("2d"), stat = host.querySelector("#stat");
let W = 0, H = 0, dpr = 1, L = null;
// Saul sits on the table between the waste and the aces: his window and figure here, his speech bubble over the aces while he talks (both cut from the firmware's own picture)
const fig = document.createElement("canvas"), bub = document.createElement("canvas");
fig.width = 178; fig.height = 98; 
for (const c of [fig, bub]) { c.style.cssText = "position:absolute;display:none;image-rendering:pixelated;image-rendering:crisp-edges"; box.appendChild(c); }
fig.style.pointerEvents = "none"; fig.style.cssText += ";border-radius:4px;box-shadow:0 2px 8px rgba(0,0,0,.5);background:#2024a8"; bub.style.pointerEvents = "none"; bub.style.imageRendering = "auto"; bub.style.filter = "drop-shadow(0 3px 4px rgba(0,0,0,.5))";
function placeSaul() { if (!L || !L.sa) return; const a = L.sa;
  fig.style.left = a.x + "px"; fig.style.top = a.y + "px"; fig.style.width = a.w + "px"; fig.style.height = a.h + "px"; }
let bubKey = "";
function saulBubble(bd) { // bd = the firmware's bubble area (starts at source x 176, y 2); we find its text pixels and redraw them on a new bubble
  const d = bd.data, Wd = bd.width, Hd = bd.height, N = Wd * Hd, white = new Uint8Array(N); let wc = 0;
  for (let n = 0; n < N; n++) { const o = n * 4; if (d[o] > 240 && d[o + 1] > 240 && d[o + 2] > 240) { white[n] = 1; wc++; } }
  if (wc < 300) return false;
  // the bubble's inside is the biggest connected white area (stray white bits of a prop like CLINK! are ignored)
  const lab = new Int32Array(N); let bestN = 0, bestL = 0, nl = 0, stack = [];
  for (let n0 = 0; n0 < N; n0++) { if (!white[n0] || lab[n0]) continue; nl++; let cnt = 0; stack.length = 0; stack.push(n0); lab[n0] = nl;
    while (stack.length) { const n = stack.pop(); cnt++; const x = n % Wd; if (x > 0 && white[n - 1] && !lab[n - 1]) { lab[n - 1] = nl; stack.push(n - 1); } if (x < Wd - 1 && white[n + 1] && !lab[n + 1]) { lab[n + 1] = nl; stack.push(n + 1); } if (n >= Wd && white[n - Wd] && !lab[n - Wd]) { lab[n - Wd] = nl; stack.push(n - Wd); } if (n < N - Wd && white[n + Wd] && !lab[n + Wd]) { lab[n + Wd] = nl; stack.push(n + Wd); } }
    if (cnt > bestN) { bestN = cnt; bestL = nl; } }
  if (bestN < 300) return false;
  let wx0 = 1e9, wy0 = 1e9, wx1 = -1, wy1 = -1; for (let n = 0; n < N; n++) if (lab[n] === bestL) { const x = n % Wd, y = (n / Wd) | 0; if (x < wx0) wx0 = x; if (x > wx1) wx1 = x; if (y < wy0) wy0 = y; if (y > wy1) wy1 = y; }
  const px = []; let tx0 = 1e9, ty0 = 1e9, tx1 = -1, ty1 = -1;
  for (let y = wy0; y <= wy1; y++) for (let x = wx0; x <= wx1; x++) { const o = (y * Wd + x) * 4; if (d[o] < 110 && d[o + 1] < 110 && d[o + 2] < 110) { const ex = x - wx0, ey = y - wy0; if ((ex < 3 || wx1 - x < 3) && (ey < 3 || wy1 - y < 3)) continue; px.push(x, y); if (x < tx0) tx0 = x; if (x > tx1) tx1 = x; if (y < ty0) ty0 = y; if (y > ty1) ty1 = y; } }
  if (!px.length) return false;
  const a = L.sa, u = a.h / 98, left = a.x + a.w - 8 * u, room = W - 4 - left, tw = tx1 - tx0 + 1, th = ty1 - ty0 + 1;
  let k = Math.max(1, Math.round(u * 1.15)); k = Math.max(.4, Math.min(k, room / (tw + 15))); const padx = () => 5 * k, tail = () => 5 * k;
  const w = tail() + 2 * padx() + tw * k, h = th * k + 2 * 4 * k, key = k + ":" + tw + ":" + th + ":" + px.length + ":" + px[0] + ":" + px[px.length - 1] + ":" + px[px.length >> 1];
  const dp = Math.min(3, devicePixelRatio || 1);
  if (key !== bubKey) { bubKey = key; bub.width = Math.ceil((w + 4) * dp); bub.height = Math.ceil((h + 4) * dp); const c = bub.getContext("2d"); c.setTransform(dp, 0, 0, dp, 0, 0); c.clearRect(0, 0, w + 4, h + 4);
    const bx = 2 + tail(), by = 2, bw = w - tail(), r = Math.min(h / 2, 5 * k);
    c.beginPath(); c.roundRect ? c.roundRect(bx, by, bw, h, r) : c.rect(bx, by, bw, h); c.moveTo(bx + 1, by + h * .3); c.lineTo(2, by + h * .5); c.lineTo(bx + 1, by + h * .62); c.closePath();
    c.fillStyle = "#fffdf6"; c.fill(); c.lineJoin = "round"; c.strokeStyle = "#1a1a1a"; c.lineWidth = Math.max(1.5, k * .7); c.stroke();
    c.fillStyle = "#111"; for (let i = 0; i < px.length; i += 2) c.fillRect(bx + 4 * k + (px[i] - tx0) * k, by + 4 * k + (px[i + 1] - ty0) * k, k, k); }
  bub.style.width = (w + 4) + "px"; bub.style.height = (h + 4) + "px"; bub.style.left = (left - 2) + "px"; bub.style.top = (a.y + a.h * .08) + "px"; return true;
}
function saulFrame() {
  const sc = document.getElementById("saulc"), show = !!(sc && sc.width >= 314 && L);
  if (!show) { fig.style.display = bub.style.display = "none"; return; }
  let ok = false; try { ok = saulBubble(sc.getContext("2d").getImageData(176, 2, 138, 58)); } catch (e) {}
  fig.style.display = "block"; const fc = fig.getContext("2d"); fc.drawImage(sc, 4, 0, 178, 98, 0, 0, 178, 98);
  if (ok) try {   // only while a bubble is up: wipe the firmware's own bubble tail (white wedge from his mouth to the upper right); his props (needle, drink, smoke) are left alone the rest of the time
    const t = fc.getImageData(158, 0, 20, 32), d = t.data; for (let i = 0; i < d.length; i += 4) if ((d[i] > 235 && d[i + 1] > 235 && d[i + 2] > 235) || (d[i] < 70 && d[i + 1] < 70 && d[i + 2] < 90)) { d[i] = 0x20; d[i + 1] = 0x24; d[i + 2] = 0xa8; } fc.putImageData(t, 158, 0);
    const u2 = fc.getImageData(150, 14, 30, 26), e = u2.data;
    for (let y = 0; y < 26; y++) for (let x = 0; x < 30; x++) { const sx = x + 154, sy = y + 14, i = (y * 30 + x) * 4; if (sy <= 20 + (178 - sx) * 1.2 + 4 && sx >= 154 && ((e[i] > 200 && e[i + 1] > 200 && e[i + 2] > 200) || (e[i] < 90 && e[i + 1] < 90 && e[i + 2] < 110))) { e[i] = 0x20; e[i + 1] = 0x24; e[i + 2] = 0xa8; } }
    fc.putImageData(u2, 150, 14); } catch (e) {}
  bub.style.display = ok ? "block" : "none";
}

function say(t, force) { const n = Date.now(); if (!force && n - lastSay < 6000) return; lastSay = n; api.say(t); }
function newGame(keepSay) {
  const deck = []; for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) deck.push({ s, r, up: false, j: { x: (Math.random() - .5) * .08, y: (Math.random() - .5) * .03, r: (Math.random() - .5) * .045 } });
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  S = { stock: [], waste: [], found: [[], [], [], []], tab: [[], [], [], [], [], [], []] };
  for (let c = 0; c < 7; c++) for (let k = 0; k <= c; k++) { const x = deck.pop(); x.up = k === c; S.tab[c].push(x); }
  S.stock = deck; undo = []; moves = 0; score = 0; secs = 0; t0 = 0; hint = null; win = null; auto = false; drag = null;
  host.querySelector(".over") && host.querySelector(".over").remove();
  clearInterval(timer); timer = setInterval(() => { if (t0 && !win) { secs = Math.floor((Date.now() - t0) / 1000); updStat(); } }, 500);
  if (!keepSay) say(api.pick(["NEW DEAL. GOOD LUCK.", "SHUFFLED FAIR AND SQUARE.", "LET'S SEE WHAT YOU GOT.", "DEALING. NO PEEKING."]), true);
  updStat(); startDeal(true);
}
// Saul deals: cards fly from him (top middle) to the piles, one by one in real dealing order (row by row)
const FLY = 300, PER = 75;
const ordOf = (c, i) => i * 7 - (i * (i - 1)) / 2 + (c - i);
function startDeal(show) {
  if (!show) { dealing = null; draw(); return; }
  dealing = { t0: Date.now(), now: Date.now() }; try { api.react("deal", 28 * PER + FLY + 400); } catch (e) {}
  draw();
}
function endDeal() { dealing = null; draw(); }
function react(kind, line, p) {
  const n = Date.now(); if (n - lastReact < 7000 || Math.random() > (p === undefined ? 1 : p)) return; lastReact = n;
  if (line) say(Array.isArray(line) ? api.pick(line) : line, true); try { api.react(kind); } catch (e) {}
}
const snap = () => JSON.stringify([S, moves, score]);
function push() { undo.push(snap()); if (undo.length > 300) undo.shift(); if (!t0) t0 = Date.now(); }
function doUndo() { if (!undo.length || win) return; [S, moves, score] = JSON.parse(undo.pop()); hint = null; if (undo.length % 7 === 3) say(api.pick(["CHANGING YOUR MIND, HUH?", "TIME TRAVEL. NICE.", "WE NEVER SAW THAT."])); updStat(); draw(); }
function updStat() { const m = Math.floor(secs / 60), s = secs % 60; stat.textContent = "SCORE " + score + "  MOVES " + moves + "  " + m + ":" + String(s).padStart(2, "0") + (best ? "  BEST " + best : ""); host.querySelector("#bundo").disabled = !undo.length || !!win; host.querySelector("#bauto").disabled = !canAuto() || !!win; }

// ---------- layout ----------
function layout() {
  const r = box.getBoundingClientRect(); dpr = Math.min(3, devicePixelRatio || 1); W = Math.floor(r.width); H = Math.floor(r.height);
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
  const m = Math.max(5, W * .012), g = Math.max(4, W * .013);
  let cw = (W - 2 * m - 6 * g) / 7, ch = cw * 1.42; const chMax = (H - 2 * m - g) / 2.55; if (ch > chMax) { ch = chMax; cw = ch / 1.42; }
  const total = cw * 7 + g * 6, x0 = (W - total) / 2, ty = m + ch + g * 1.6;
  L = { cw, ch, g, x0, m, ty, colX: i => x0 + i * (cw + g), top: m, fd: ch * .13, fu: ch * (H > W * 1.25 ? .44 : .31) };
  // top row: skinnier cards (stock, waste, 4 ace piles) so Saul and his window fit between the waste and the aces
  const tw = cw * .72, wasteW = tw * (draw3 ? 1.5 : 1); L.tw = tw;
  L.tx = i => i < 2 ? x0 + i * (tw + g) : x0 + total - 4 * tw - 3 * g + (i - 2) * (tw + g);
  const lx = L.tx(1) + wasteW + g, avail = Math.max(10, L.tx(2) - g - lx), sw = Math.min(avail, ch * 1.816), sh = sw / 1.816;
  L.sa = { x: lx, y: m + (ch - sh) / 2, w: sw, h: sh };
  placeSaul(); draw();
}
function colSpacing(c) {
  const col = S.tab[c], avail = H - L.ty - L.m - L.ch; let downs = 0, ups = 0; col.forEach((k, i) => { if (i < col.length - 1) (k.up ? ups++ : downs++); });
  let fd = L.fd, fu = L.fu; const need = downs * fd + ups * fu; if (need > avail && need > 0) { const k = Math.max(.35, avail / need); fd *= k; fu *= k; } return { fd, fu };
}
function cardPos(c, i) { const col = S.tab[c], { fd, fu } = colSpacing(c); let y = L.ty; for (let k = 0; k < i; k++) y += col[k].up ? fu : fd; return { x: L.colX(c), y }; }
const wasteX = () => L.tx(1);
const TW = fn => { const o = L.cw; L.cw = L.tw; try { fn(); } finally { L.cw = o; } };
function wastePos(i, n) { const shown = draw3 ? Math.min(3, S.waste.length) : 1, first = S.waste.length - shown, k = i - first; return { x: wasteX() + (k > 0 ? k * L.tw * .24 : 0), y: L.top }; }

// ---------- drawing ----------
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
function drawBack(x, y, c) {
  const j = c && c.j; if (j) { ctx.save(); ctx.translate(x + j.x * L.cw + L.cw / 2, y + j.y * L.ch + L.ch / 2); ctx.rotate(j.r); ctx.translate(-L.cw / 2, -L.ch / 2); x = 0; y = 0; }
  const { cw, ch } = L, r = cw * .09; ctx.save(); ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2; rr(x, y, cw, ch, r); ctx.fillStyle = "#16306a"; ctx.fill(); ctx.restore();
  rr(x + 1, y + 1, cw - 2, ch - 2, r); ctx.strokeStyle = "#f4efe0"; ctx.lineWidth = 1.5; ctx.stroke();
  const p = cw * .09; rr(x + p, y + p, cw - 2 * p, ch - 2 * p, r * .6); ctx.fillStyle = "#fbf8ef"; ctx.fill(); ctx.strokeStyle = "#e8742a"; ctx.lineWidth = 1.2; ctx.stroke();
  if (logo.complete && logo.naturalWidth) { const iw = cw - 2 * p - 4, ih = iw * logo.naturalHeight / logo.naturalWidth; ctx.drawImage(logo, x + p + 2, y + ch / 2 - ih / 2, iw, ih); }
  if (j) ctx.restore();
}
function drawFace(x, y, c, noj) {
  const j = !noj && c.j; if (j) { ctx.save(); ctx.translate(x + j.x * L.cw + L.cw / 2, y + j.y * L.ch + L.ch / 2); ctx.rotate(j.r); ctx.translate(-L.cw / 2, -L.ch / 2); x = 0; y = 0; }
  const { cw, ch } = L, r = cw * .09, col = isRed(c.s) ? "#c8261d" : "#16181c"; ctx.save(); ctx.shadowColor = "rgba(0,0,0,.4)"; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2; rr(x, y, cw, ch, r); ctx.fillStyle = "#fbf8ef"; ctx.fill(); ctx.restore();
  rr(x + .5, y + .5, cw - 1, ch - 1, r); ctx.strokeStyle = "#b9b2a0"; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = col; ctx.textAlign = "left"; ctx.textBaseline = "top";
  const fs = cw * .30; ctx.font = "bold " + fs + "px Arial, Helvetica, sans-serif"; ctx.fillText(RANKS[c.r], x + cw * .07, y + ch * .02);
  ctx.font = fs * .85 + "px Arial, sans-serif"; ctx.fillText(SUITS[c.s], x + cw * .08, y + ch * .02 + fs * 1.0);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  if (c.r > 10) { ctx.strokeStyle = col; ctx.lineWidth = 1; rr(x + cw * .26, y + ch * .22, cw * .62, ch * .56, 3); ctx.stroke(); ctx.font = "bold " + cw * .5 + "px Georgia, serif"; ctx.fillText(RANKS[c.r], x + cw * .57, y + ch * .45); ctx.font = cw * .3 + "px Arial, sans-serif"; ctx.fillText(SUITS[c.s], x + cw * .57, y + ch * .68); }
  else { ctx.font = cw * .62 + "px Arial, sans-serif"; ctx.fillText(SUITS[c.s], x + cw * .57, y + ch * .6); }
  if (j) ctx.restore();
}
function slot(x, y, label) { rr(x, y, L.cw, L.ch, L.cw * .09); ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fill(); ctx.strokeStyle = "rgba(236,227,203,.22)"; ctx.lineWidth = 1.5; ctx.stroke(); if (label) { ctx.fillStyle = "rgba(236,227,203,.28)"; ctx.font = L.cw * .5 + "px Arial, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(label, x + L.cw / 2, y + L.ch / 2); } }
function draw() {
  if (!L || !S) return; if (win) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  // stock + waste + foundations
  TW(() => {
    const sx = L.tx(0); if (S.stock.length) drawBack(sx, L.top, S.stock[S.stock.length - 1]); else { slot(sx, L.top); ctx.fillStyle = "rgba(236,227,203,.35)"; ctx.font = L.cw * .45 + "px Arial"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("\u21bb", sx + L.cw / 2, L.top + L.ch / 2); }
    slot(wasteX(), L.top);
    const shown = draw3 ? Math.min(3, S.waste.length) : Math.min(1, S.waste.length);
    for (let i = S.waste.length - shown; i < S.waste.length; i++) { if (drag && drag.src === "w" && i === S.waste.length - 1) continue; const p = wastePos(i); drawFace(p.x, p.y, S.waste[i]); }
    for (let f = 0; f < 4; f++) { const x = L.tx(2 + f); slot(x, L.top, "A"); const pile = S.found[f]; if (pile.length) { const t = pile[pile.length - 1]; if (!(drag && drag.src === "f" && drag.i === f)) drawFace(x, L.top, t); else if (pile.length > 1) drawFace(x, L.top, pile[pile.length - 2]); } }
  });
  for (let c = 0; c < 7; c++) { const col = S.tab[c]; if (!col.length) { slot(L.colX(c), L.ty, "K"); continue; }
    for (let i = 0; i < col.length; i++) { if (drag && drag.src === "t" && drag.c === c && i >= drag.i) break; const p = cardPos(c, i);
      if (dealing) { const el = dealing.now - dealing.t0 - ordOf(c, i) * PER; if (el < 0) continue; if (el < FLY) { const k = 1 - Math.pow(1 - el / FLY, 3), ox = L.sa.x + L.sa.w / 2 - L.cw / 2, oy = L.sa.y + L.sa.h / 2 - L.ch / 2; drawBack(ox + (p.x - ox) * k, oy + (p.y - oy) * k, col[i]); continue; } }
      col[i].up ? drawFace(p.x, p.y, col[i]) : drawBack(p.x, p.y, col[i]); } }
  if (hint) { const pulse = .5 + .5 * Math.sin(Date.now() / 120); ctx.strokeStyle = "rgba(255,214,90," + (.6 + .4 * pulse) + ")"; ctx.lineWidth = 3; for (const h of [hint.from, hint.to]) if (h) { rr(h.x - 2, h.y - 2, (h.w || L.cw) + 4, h.h + 4, L.cw * .11); ctx.stroke(); } }
  if (drag) { drag.cards.forEach((c, k) => drawFace(drag.x, drag.y + k * L.fu, c, true)); }
}
function loop() { raf = requestAnimationFrame(loop); saulFrame(); if (win) { stepWin(); return; } if (dealing) { dealing.now = Date.now(); if (dealing.now - dealing.t0 > 27 * PER + FLY + 150) { endDeal(); return; } draw(); return; } if (hint || drag) draw(); }

// ---------- rules ----------
function canTab(c, dest) { if (!dest.length) return c.r === 13; const t = dest[dest.length - 1]; return t.up && t.r === c.r + 1 && isRed(t.s) !== isRed(c.s); }
// Ace piles are not tied to a suit: any ace starts any empty pile, then that pile takes its own suit upward.
function canOn(c, p) { return p.length ? p[p.length - 1].s === c.s && c.r === p.length + 1 : c.r === 1; }
function foundFor(c) { let e = -1; for (let f = 0; f < 4; f++) { const p = S.found[f]; if (p.length && canOn(c, p)) return f; if (!p.length && e < 0 && c.r === 1) e = f; } return e; }
function canFound(c, f) { return f === undefined ? foundFor(c) >= 0 : canOn(c, S.found[f]); }
function flipTop(c) { const col = S.tab[c]; if (col.length && !col[col.length - 1].up) { col[col.length - 1].up = true; score += 5; } }
function afterMove() {
  moves++; hint = null; if (S.found.every(p => p.length === 13)) return doWin();
  const left = S.found.reduce((a, p) => a + p.length, 0);
  if (left === 1 && moves < 60) say("FIRST ONE HOME. NICE.", true);
  else if (left === 26) say("HALFWAY THERE.", true);
  else if (!findMoves().length && !S.stock.length && S.waste.length < 2) { say(api.pick(["I THINK YOU'RE STUCK, PAL.", "NO MORE MOVES. TOUGH BREAK.", "THE CARDS HAVE SPOKEN. DEAL AGAIN?"]), true); lastReact = 0; react("stuck"); }
  updStat(); draw();
}
function moveToFound(src, c, i) { // src 'w' or 't'
  push(); const top = src === "w" ? S.waste[S.waste.length - 1] : S.tab[c][S.tab[c].length - 1], fi = foundFor(top); const card = src === "w" ? S.waste.pop() : S.tab[c].pop(); S.found[fi].push(card); score += 10; if (src === "t") flipTop(c);
  if (card.r === 13) react("good", ["A KING HOME. VERY CLASSY.", "THAT'S THE SUIT DONE."]); else react("good", ["NICE. THAT ONE'S HOME.", "UP SHE GOES.", "THE HOUSE APPROVES.", "SMOOTH."], .3);
  afterMove(); }
function drawStock() {
  push();
  if (S.stock.length) { const n = draw3 ? 3 : 1; for (let k = 0; k < n && S.stock.length; k++) { const c = S.stock.pop(); c.up = true; S.waste.push(c); } moves++; }
  else if (S.waste.length) { react("stuck", ["ROUND AGAIN. I'LL WAIT.", "BACK THROUGH THE STOCK WE GO."], .5); while (S.waste.length) { const c = S.waste.pop(); c.up = false; S.stock.push(c); } if (!draw3) score = Math.max(0, score - 100); moves++; }
  else { undo.pop(); return; }
  hint = null; updStat(); draw();
}
function findMoves() { // [{from,to,kind,score}] for hint
  const out = [], mk = (x, y, h) => ({ x, y, h: h || L.ch, w: y === L.top ? L.tw : undefined });
  const wt = S.waste[S.waste.length - 1];
  if (wt) { if (canFound(wt)) out.push({ k: "wf", p: 9, from: mk(wastePos(S.waste.length - 1).x, L.top), to: mk(L.tx(2 + foundFor(wt)), L.top) }); for (let c = 0; c < 7; c++) if (canTab(wt, S.tab[c])) out.push({ k: "wt", p: 6, from: mk(wastePos(S.waste.length - 1).x, L.top), to: mk(...(S.tab[c].length ? Object.values(cardPos(c, S.tab[c].length - 1)) : [L.colX(c), L.ty])) }); }
  for (let c = 0; c < 7; c++) { const col = S.tab[c]; if (!col.length) continue; const t = col[col.length - 1];
    if (t.up && canFound(t)) out.push({ k: "tf", p: 8, from: mk(cardPos(c, col.length - 1).x, cardPos(c, col.length - 1).y), to: mk(L.tx(2 + foundFor(t)), L.top) });
    for (let i = 0; i < col.length; i++) { if (!col[i].up) continue; for (let d = 0; d < 7; d++) if (d !== c && canTab(col[i], S.tab[d])) { if (col[i].r === 13 && i === 0) continue; const reveal = i > 0 && !col[i - 1].up; const pp = cardPos(c, i); const dp = S.tab[d].length ? cardPos(d, S.tab[d].length - 1) : { x: L.colX(d), y: L.ty }; out.push({ k: "tt", p: reveal ? 7 : 3, from: mk(pp.x, pp.y, L.ch + (col.length - 1 - i) * L.fu), to: mk(dp.x, dp.y) }); } } }
  out.sort((a, b) => b.p - a.p); return out;
}
function doHint() {
  if (win) return; const mv = findMoves(); if (mv.length) { hint = mv[0]; say("TRY THAT ONE.", true); setTimeout(() => { hint = null; draw(); }, 2200); }
  else if (S.stock.length || S.waste.length) { hint = { from: { x: L.tx(0), y: L.top, h: L.ch, w: L.tw } }; say("NOTHING ON THE TABLE. DRAW A CARD.", true); setTimeout(() => { hint = null; draw(); }, 2000); }
  else say("NO MOVES. I'D DEAL AGAIN.", true);
  draw();
}
function canAuto() { return S && !win && !auto && !S.stock.length && S.tab.every(c => c.every(k => k.up)) && S.found.some(p => p.length < 13) && true; }
function startAuto() { if (!canAuto()) return; auto = true; const step = () => { if (win || !auto) return; let moved = false; for (let c = 0; c < 7 && !moved; c++) { const col = S.tab[c]; if (col.length && canFound(col[col.length - 1])) { moveToFound("t", c); moved = true; } } if (!moved) { const w = S.waste[S.waste.length - 1]; if (w && canFound(w)) { moveToFound("w"); moved = true; } } if (!moved && S.waste.length) { push(); S.stock.unshift(...S.waste.splice(0).reverse().map(k => (k.up = false, k))); S.stock.forEach(k => k.up = true); S.waste = []; S.waste.push(S.stock.pop()); moved = true; } if (moved && !win) setTimeout(step, 80); else auto = false; }; step(); }

// ---------- win ----------
function doWin() {
  clearInterval(timer); const bonus = secs > 30 ? Math.max(0, Math.floor(700000 / secs)) : 0; score += bonus; if (score > best) { best = score; api.store.set("sol.best", best); } if (score > 0) api.cloud.post("sol", api.store.get("tet.ini", "SOL") || "SOL", score, moves).then(t => { if (t && t.length && t[0].s > best) { best = t[0].s; api.store.set("sol.best", best); updStat(); } }); updStat();
  say(api.pick(["WINNER! DRINKS ARE ON ME.", "YOU'RE A REGULAR CARD SHARK.", "WELL I'LL BE. YOU DID IT."]), true); try { lastReact = 0; react("win"); } catch (e) {}
  const items = []; for (let k = 12; k >= 0; k--) for (let f = 0; f < 4; f++) items.push({ f, k });
  win = { items, next: 0, last: 0, fly: [], t: Date.now() }; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function stepWin() {
  const now = Date.now(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (win.next < win.items.length && now - win.last > 110) { const it = win.items[win.next++]; win.last = now; win.fly.push({ c: { s: it.f, r: it.k + 1 }, x: L.tx(2 + it.f), y: L.top, vx: (Math.random() < .5 ? -1 : 1) * (1.5 + Math.random() * 4), vy: -2 - Math.random() * 3 }); }
  for (const p of win.fly) { p.vy += .35; p.x += p.vx; p.y += p.vy; if (p.y + L.ch > H) { p.y = H - L.ch; p.vy *= -.78; } drawFace(p.x, p.y, p.c); }
  win.fly = win.fly.filter(p => p.x > -L.cw * 2 && p.x < W + L.cw);
  if (!host.querySelector(".over") && now - win.t > 5000) { const o = document.createElement("div"); o.className = "over"; o.innerHTML = 'YOU WIN!<p>Score ' + score + (score >= best ? " (best)" : "") + " · " + secs + " seconds</p>"; const b = document.createElement("button"); b.className = "go"; b.textContent = "Deal again"; b.onclick = () => { newGame(); }; o.appendChild(b); host.appendChild(o); }
}

// ---------- input ----------
function hit(px, py) {
  if (px >= L.tx(0) && px <= L.tx(0) + L.tw && py >= L.top && py <= L.top + L.ch) return { src: "s" };
  if (S.waste.length) { const p = wastePos(S.waste.length - 1); if (px >= p.x && px <= p.x + L.tw && py >= p.y && py <= p.y + L.ch) return { src: "w" }; }
  for (let f = 0; f < 4; f++) { const x = L.tx(2 + f); if (S.found[f].length && px >= x && px <= x + L.tw && py >= L.top && py <= L.top + L.ch) return { src: "f", i: f }; }
  for (let c = 0; c < 7; c++) { const col = S.tab[c], x = L.colX(c); if (px < x || px > x + L.cw) continue; for (let i = col.length - 1; i >= 0; i--) { const p = cardPos(c, i), h = i === col.length - 1 ? L.ch : (col[i].up ? colSpacing(c).fu : colSpacing(c).fd); if (py >= p.y && py <= p.y + h) return { src: "t", c, i }; } }
  return null;
}
const pt = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
cv.addEventListener("pointerdown", e => {
  if (win || auto || dealing) return; const p = pt(e), h = hit(p.x, p.y); if (!h) return; cv.setPointerCapture(e.pointerId); hint = null;
  if (h.src === "s") { drag = { tap: true, src: "s", sx: p.x, sy: p.y, moved: false, cards: [] }; return; }
  let cards, pos;
  if (h.src === "w") { cards = [S.waste[S.waste.length - 1]]; pos = wastePos(S.waste.length - 1); }
  else if (h.src === "f") { cards = [S.found[h.i][S.found[h.i].length - 1]]; pos = { x: L.tx(2 + h.i), y: L.top }; }
  else { const col = S.tab[h.c]; if (!col[h.i].up) { if (h.i === col.length - 1) { push(); col[h.i].up = true; score += 5; moves++; updStat(); draw(); } return; } cards = col.slice(h.i); pos = cardPos(h.c, h.i); }
  drag = Object.assign({ cards, x: pos.x, y: pos.y, ox: p.x - pos.x, oy: p.y - pos.y, sx: p.x, sy: p.y, moved: false }, h);
});
cv.addEventListener("pointermove", e => { if (!drag) return; const p = pt(e); if (!drag.moved && Math.hypot(p.x - drag.sx, p.y - drag.sy) > 7) drag.moved = true; if (drag.moved && drag.cards.length) { drag.x = p.x - drag.ox; drag.y = p.y - drag.oy; draw(); } });
cv.addEventListener("pointerup", e => {
  if (!drag) return; const d = drag; drag = null;
  if (d.src === "s") { if (!d.moved) drawStock(); return; }
  if (!d.moved) { tapCard(d); draw(); return; }
  // drop: find the best pile under the dragged card
  const cx = d.x + L.cw / 2, cy = d.y + L.ch / 2; let best = null, bd = 1e9;
  const srcCol = d.src === "t" ? d.c : -1;
  for (let c = 0; c < 7; c++) { if (c === srcCol) continue; const x = L.colX(c) + L.cw / 2, y = S.tab[c].length ? cardPos(c, S.tab[c].length - 1).y + L.ch / 2 : L.ty + L.ch / 2; const dist = Math.hypot(cx - x, cy - y); if (dist < L.cw * 1.1 && dist < bd && canTab(d.cards[0], S.tab[c])) { bd = dist; best = { k: "t", c }; } }
  if (d.cards.length === 1) for (let f = 0; f < 4; f++) { const x = L.tx(2 + f) + L.tw / 2, y = L.top + L.ch / 2; const dist = Math.hypot(cx - x, cy - y); if (dist < L.cw * 1.1 && dist < bd && canFound(d.cards[0], f)) { bd = dist; best = { k: "f", f }; } }
  if (best) commit(d, best); draw();
});
cv.addEventListener("pointercancel", () => { drag = null; draw(); });
function commit(d, to) {
  push();
  if (d.src === "w") S.waste.pop(); else if (d.src === "f") S.found[d.i].pop(); else S.tab[d.c].splice(d.i);
  if (to.k === "f") { S.found[to.f].push(d.cards[0]); score += d.src === "f" ? 0 : 10; } else { S.tab[to.c].push(...d.cards); if (d.src === "w") score += 5; else if (d.src === "f") score = Math.max(0, score - 15); }
  if (d.src === "t") flipTop(d.c); afterMove();
}
function tapCard(d) {
  const c = d.cards[0]; if (!c) return;
  if (d.src !== "f" && d.cards.length === 1 && canFound(c)) { moveToFound(d.src, d.c); return; }
  for (let k = 0; k < 7; k++) { if (d.src === "t" && k === d.c) continue; if (S.tab[k].length && canTab(d.cards[0], S.tab[k])) { if (d.src === "t" && d.i === 0 && c.r === 13) continue; commit(d, { k: "t", c: k }); return; } }
  if (c.r === 13) for (let k = 0; k < 7; k++) { if (d.src === "t" && k === d.c) continue; if (!S.tab[k].length && !(d.src === "t" && d.i === 0)) { commit(d, { k: "t", c: k }); return; } }
}
cv.addEventListener("dblclick", e => { if (win) return; const p = pt(e), h = hit(p.x, p.y); if (h && (h.src === "t" || h.src === "w")) { const col = h.src === "t" ? S.tab[h.c] : S.waste; const c = col[col.length - 1]; if (c && c.up && canFound(c)) { moveToFound(h.src, h.c); } } });

host.querySelector("#bnew").onclick = () => { if (!win && undo.length > 8 && !confirm("Start a new game?")) return; newGame(); };
host.querySelector("#bundo").onclick = doUndo; host.querySelector("#bhint").onclick = doHint; host.querySelector("#bauto").onclick = startAuto;
const bd = host.querySelector("#bd"); bd.textContent = draw3 ? "Draw 3" : "Draw 1";
bd.onclick = () => { draw3 = !draw3; api.store.set("sol.d3", draw3); bd.textContent = draw3 ? "Draw 3" : "Draw 1"; layout(); newGame(); };
const ro = new ResizeObserver(layout); ro.observe(box);
const key = e => { if (e.key === "u" || (e.ctrlKey && e.key === "z")) doUndo(); else if (e.key === "h") doHint(); else if (e.key === " ") { e.preventDefault(); drawStock(); } };
addEventListener("keydown", key);
this.stop = () => { try { api.table(false); } catch (e) {} fig.remove(); bub.remove(); cancelAnimationFrame(raf); clearInterval(timer); ro.disconnect(); removeEventListener("keydown", key); };
try { api.table(true); } catch (e) {} layout(); newGame(true); say("SOLITAIRE. TAP A CARD AND I'LL MOVE IT, OR DRAG IT.", true); raf = requestAnimationFrame(loop);
} });
