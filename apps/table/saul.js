// Saul's Table - Saul's scene (Nov 29, 2026). Saul's original pixel art (from Saul's Card Room), drawn by our own code.
// The room is the original table at 1.5x (480x300): x = raw*1.5, y = raw*1.5 + 3. Sprites in img/ (their raw spot is in SPR).
// Everything comes from what the table sends (saul.brk, saul.say, saul.ended, mood, wx) plus the table clock,
// so every screen shows the same Saul, the same break and the same window at the same time.
// Exposes window.SaulScene = { draw(ctx, g, T, me) }.
(() => {
const W = 480, H = 300, TOP = 150, K = 1.5;
const P = x => x * K, Q = y => y * K + 3;
const SPR = {"seated":{"x":114,"y":20,"w":60,"h":94},"corn":{"x":114,"y":20,"w":60,"h":78},"drink":{"x":114,"y":20,"w":60,"h":94},"joint":{"x":114,"y":20,"w":75,"h":122},"smoke":{"x":114,"y":16,"w":65,"h":98},"news":{"x":109,"y":20,"w":79,"h":78},"beer":{"x":114,"y":20,"w":66,"h":122},"beer2":{"x":114,"y":20,"w":82,"h":98},"arm":{"x":109,"y":20,"w":122,"h":78},"shocked":{"x":109,"y":16,"w":65,"h":98},"googly":{"x":114,"y":20,"w":60,"h":94},"handsup":{"x":109,"y":20,"w":71,"h":78},"shoe":{"x":124,"y":20,"w":105,"h":94},"standing":{"x":109,"y":0,"w":65,"h":98},"fido1":{"x":138,"y":53,"w":49,"h":45},"fido2":{"x":150,"y":33,"w":84,"h":65},"dancer":{"x":68,"y":24,"w":35,"h":73},"guard":{"x":33,"y":27,"w":35,"h":70},"guard_shoes":{"x":66,"y":29,"w":40,"h":68},"alien":{"x":61,"y":30,"w":23,"h":67}};
const IMG = {}; for (const n of ['bg', ...Object.keys(SPR)]) { const i = new Image(); i.src = 'img/' + n + '.png'; IMG[n] = i; }
const ready = n => IMG[n] && IMG[n].complete && IMG[n].naturalWidth;
const C = { wall: '#2024a8', black: '#000000', white: '#ffffff', red: '#e02020', skin: '#f8b450', feltHi: '#0a7d0a', gold: '#f0c020', visor: '#20b400', door: '#7a4214', doorLo: '#5a300c', frame: '#482400', dark: '#0c0e30' };
let x = null;
const R = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); };
const hash = n => { n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) | 0; n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); n ^= n >>> 15; return n >>> 0; };
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
const seg = (e, a, b) => (e - a) / (b - a);
function text(t, cx, y, size, col, align = 'center') { x.font = `${size}px Silkscreen, "Courier New", monospace`; x.fillStyle = col; x.textAlign = align; x.textBaseline = 'top'; x.fillText(t, cx, y); }
// a sprite at its own raw spot, moved by dx/dy raw pixels (flip = mirrored)
function spr(n, dx = 0, dy = 0, flip = false) {
  if (!ready(n)) return; const s = SPR[n], px = P(s.x + dx), py = Q(s.y + dy), w = s.w * K, h = s.h * K;
  if (!flip) x.drawImage(IMG[n], px, py, w, h); else { x.save(); x.translate(px + w, py); x.scale(-1, 1); x.drawImage(IMG[n], 0, 0, w, h); x.restore(); }
}

// ---------------- the window (raw inside x 16..106, y 21..80; sea line ~55; volcano crater ~43,40) ----------------
const WX = P(16), WY = Q(21), WW = P(90), WH = 59 * K;
function wxNow(g, T) {
  const wx = g.wx || {}, c = wx.code ?? 1;
  const kind = c >= 95 ? 'storm' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : (c >= 51 && c <= 67) || (c >= 80 && c <= 82) ? 'rain' : c === 45 || c === 48 ? 'fog' : c >= 3 ? 'cloudy' : 'clear';
  const mins = ctMinutes(T), mm = s => { const m = /T(\d\d):(\d\d)/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
  const rise = mm(wx.sunrise) ?? 450, set = mm(wx.sunset) ?? 1020;
  return { kind, night: mins < rise - 20 || mins > set + 20, dusk: Math.abs(mins - rise) <= 20 || Math.abs(mins - set) <= 20, temp: wx.temp };
}
let ctCache = { t: -1e12, m: 0 };
function ctMinutes(T) { if (Math.abs(T - ctCache.t) > 20000) { const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date(T));
  ctCache = { t: T, m: +p.find(z => z.type === 'hour').value * 60 + +p.find(z => z.type === 'minute').value }; } return ctCache.m + (T - ctCache.t) / 60000; }
function windowScene(T, g, brk, be) {
  const slot = Math.floor(T / 45000), r = hash(slot) % 12, st = (T % 45000) / 45000, w = wxNow(g, T);
  const rain = w.kind === 'rain' || w.kind === 'storm', snow = w.kind === 'snow', grey = rain || snow || w.kind === 'cloudy' || w.kind === 'fog';
  x.save(); x.beginPath(); x.rect(WX, WY, WW, WH); x.clip();
  const skyH = Q(55) - WY;
  if (w.night) { R(WX, WY, WW, skyH, 'rgba(6,10,40,.82)'); for (let i = 0; i < 18; i++) if (!grey || i % 3 === 0) R(WX + hash(i * 31) % WW, WY + hash(i * 17) % (skyH - 8), 2, 2, (T / 500 + i) % 7 < 1 ? '#8890b0' : '#ffffff');
    x.fillStyle = '#f4f0d0'; x.beginPath(); x.arc(WX + 22, WY + 12, 6, 0, 7); x.fill(); x.fillStyle = '#0a1030'; x.beginPath(); x.arc(WX + 25, WY + 10, 5, 0, 7); x.fill(); }
  else if (w.dusk) R(WX, WY, WW, skyH, 'rgba(240,120,60,.35)');
  else if (grey) R(WX, WY, WW, skyH, w.kind === 'storm' ? 'rgba(60,70,95,.75)' : 'rgba(150,160,180,.6)');
  // the volcano smokes, and erupts now and then
  const cx = P(43), cy = Q(40), erupt = r === 4 && st > .15 && st < .6;
  for (let i = 0; i < 4; i++) { const k = ((T / 800) + i / 4) % 1; R(cx - 3 + Math.sin(k * 6 + i) * 4 + k * 8, cy - 4 - k * 22, 4 + k * 6, 3 + k * 4, erupt ? (i % 2 ? '#ff6a00' : '#ffd000') : 'rgba(150,150,160,.8)'); }
  if (erupt) for (let i = 0; i < 7; i++) { const k = ((T / 450) + i / 7) % 1; R(cx + (i - 3) * 5 * k, cy - 4 - Math.sin(k * 3.14) * 20, 3, 3, i % 2 ? '#ffd000' : '#ff3000'); }
  // passers-by (picked from the table clock, so the same for everyone)
  const sea = Q(55), beach = Q(74);
  if (r === 0 || r === 1) ship(WX - 50 + st * (WW + 100), sea - 4);
  else if (r === 2) ufo(WX + WW + 30 - st * (WW + 80), WY + 14 + Math.sin(T / 400) * 3, T, st);
  else if (r === 3) balloon(WX - 20 + st * (WW + 40), WY + 34 - st * 24);
  else if (r === 5) parade(WX - 80 + st * (WW + 120), beach, T);
  else if (r === 8) monkey(WX - 20 + st * (WW + 40), beach, T);
  else if (r === 9) surfer(WX - 20 + st * (WW + 40), sea + 6, T);
  if (brk && brk.type === 'supersaul' && be > 7000 && be < 15000) superSaul(WX - 20 + seg(be, 7000, 15000) * (WW + 40), WY + 22 - Math.sin(seg(be, 7000, 15000) * 3.14) * 12);
  if (brk && brk.type === 'alien' && be < 4000) ufo(WX + 70, WY + 18, T, .5);
  if (brk && brk.type === 'dream' && be > 4000 && be < 11000) lechuck(WX + seg(be, 4000, 11000) * WW, WY + 20, T);
  if (snow) { for (let i = 0; i < 34; i++) R(WX + ((hash(i * 7) % WW) + Math.sin(T / 600 + i) * 4), WY + ((hash(i * 13) % WH) + T / 30) % WH, 2, 2, '#ffffff'); R(WX, Q(73), WW, 4, 'rgba(255,255,255,.8)'); }
  if (rain) { for (let i = 0; i < 34; i++) R(WX + (hash(i * 7) % WW), WY + ((hash(i * 13) % WH) + T / 4) % WH, 1, 4, '#c8d8ff'); if (w.kind === 'storm' && (T % 7000) < 120) R(WX, WY, WW, WH, 'rgba(255,255,255,.7)'); }
  if (w.kind === 'fog') R(WX, WY, WW, WH, 'rgba(220,224,232,.45)');
  if (w.night) R(WX, Q(55), WW, WH - skyH, 'rgba(0,0,30,.5)');
  x.restore();
  R(P(61), WY, P(2), WH, C.frame); R(WX, Q(54), WW, P(2), C.frame);   // window bars back on top
}
function ship(sx, sy) { R(sx, sy + 6, 34, 6, '#5a3010'); R(sx + 4, sy + 12, 26, 2, '#3a2008'); R(sx + 15, sy - 18, 2, 24, '#3a2008'); R(sx + 6, sy - 16, 10, 16, '#f0ece0'); R(sx + 18, sy - 12, 9, 12, '#f0ece0'); R(sx + 15, sy - 21, 6, 3, C.black); }
function ufo(ux, uy, T, st) { R(ux - 12, uy, 24, 4, '#b0b8c8'); R(ux - 6, uy - 4, 12, 4, '#80e0ff'); for (let i = 0; i < 4; i++) R(ux - 10 + i * 6, uy + 1, 2, 2, (Math.floor(T / 150) + i) % 2 ? '#ff4040' : '#ffff40');
  if (st > .4 && st < .6) { x.fillStyle = 'rgba(200,255,160,.35)'; x.beginPath(); x.moveTo(ux - 4, uy + 4); x.lineTo(ux + 4, uy + 4); x.lineTo(ux + 12, uy + 70); x.lineTo(ux - 12, uy + 70); x.fill(); } }
function balloon(bx, by) { x.fillStyle = '#e04040'; x.beginPath(); x.arc(bx, by, 10, 0, 7); x.fill(); R(bx - 9, by - 2, 18, 3, '#f0d040'); R(bx - 4, by + 13, 8, 6, '#7a4a20'); R(bx - 5, by + 9, 1, 5, C.black); R(bx + 4, by + 9, 1, 5, C.black); }
function parade(px, py, T) { for (let i = 0; i < 6; i++) { const b = (Math.floor(T / 200) + i) % 2; R(px + i * 14, py - 8 - b, 4, 8, i % 2 ? C.red : C.white); R(px + i * 14, py - 11 - b, 4, 3, C.skin); if (i % 2 === 0) { R(px + i * 14 + 4, py - 20, 1, 10, '#3a2008'); R(px + i * 14 + 5, py - 20, 7, 5, C.red); } } }
function monkey(mx, my, T) { const b = Math.floor(T / 180) % 2; R(mx, my - 8 - b, 9, 7, '#7a4a20'); for (let i = 0; i < 3; i++) { R(mx - 2 + i * 4, my - 14 - b, 4, 5, '#8a5a2a'); R(mx - 1 + i * 4, my - 12 - b, 2, 2, C.skin); } R(mx + 1, my - 2, 2, 3, '#7a4a20'); R(mx + 6, my - 2, 2, 3, '#7a4a20'); }
function surfer(sx, sy, T) { const b = Math.sin(T / 200) * 2; R(sx - 8, sy + 4 + b, 18, 2, '#f0d040'); R(sx, sy - 6 + b, 3, 10, C.red); R(sx, sy - 9 + b, 3, 3, C.skin); R(sx - 3, sy - 4 + b, 9, 1, C.skin); for (let i = 0; i < 4; i++) R(sx - 14 - i * 4, sy + 5 + b, 3, 1, '#d8f0ff'); }
function superSaul(sx, sy) { R(sx - 16, sy + 2, 18, 8, '#e02020'); R(sx, sy, 14, 10, '#6c0000'); R(sx + 12, sy - 1, 6, 6, C.skin); R(sx + 11, sy - 3, 8, 2, C.visor); R(sx + 18, sy + 2, 6, 3, C.skin); }
function lechuck(lx, ly, T) { const f = Math.floor(T / 200) % 2; R(lx - 8, ly, 16, 18, f ? '#80f0c0' : '#60d0a0'); R(lx - 10, ly - 4, 20, 5, '#202020'); R(lx - 5, ly + 5, 3, 3, '#ff3030'); R(lx + 2, ly + 5, 3, 3, '#ff3030'); R(lx - 6, ly + 14, 12, 8, '#40a080'); }
function wxLine(g, T) { const w = wxNow(g, T);
  return w.kind === 'snow' ? 'SNOW? ON THE ISLAND? BLAME THE GHOST PIRATES.' : w.kind === 'storm' ? 'NOW THAT\'S A STORM.' : w.kind === 'rain' ? 'IT\'S RAINING AGAIN.' : w.kind === 'fog' ? 'CAN\'T SEE THE SHIP. GOOD.'
    : w.night ? 'NOBODY WANTS LEMONADE THIS LATE.' : w.temp != null && w.temp < 25 ? 'IT\'S ' + Math.round(w.temp) + ' OUT THERE. ON AN ISLAND.' : 'LOOKS NICE OUT. I WOULDN\'T KNOW.'; }

// ---------------- EXIT door, tip jar ----------------
function door() {
  const dx = P(272), dy = Q(36), dw = P(32), dh = TOP - dy;
  R(dx - 4, dy - 4, dw + 8, dh + 4, C.frame); R(dx, dy, dw, dh, C.door);
  R(dx + 6, dy + 8, dw - 12, 30, C.doorLo); R(dx + 6, dy + 46, dw - 12, dh - 54, C.doorLo); R(dx + dw - 8, dy + dh / 2, 4, 4, C.gold);
  R(dx + dw / 2 - 18, dy - 22, 36, 14, '#101010'); text('EXIT', dx + dw / 2, dy - 20, 10, '#ff3030');
}
function tipJar(amt) {
  const jx = P(198), jy = TOP - 30;
  R(jx, jy, 24, 30, 'rgba(200,230,255,.3)'); R(jx - 1, jy, 1, 30, '#d8f0ff'); R(jx + 24, jy, 1, 30, '#d8f0ff'); R(jx - 2, jy - 2, 28, 3, '#d8f0ff');
  const lv = Math.min(24, Math.round(Math.sqrt(amt || 0) * 2)); for (let i = 0; i < lv; i++) R(jx + 2 + (i * 5) % 20, jy + 27 - Math.floor(i / 4) * 3, 4, 2, i % 3 ? C.gold : '#3a9a3a');
  text('TIPS', jx + 12, jy + 8, 7, '#ffffff');
}

// ---------------- cards and seats on the felt ----------------
const SUIT = { '♥': ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'], '♦': ['0001000', '0011100', '0111110', '0111110', '0011100', '0001000'],
  '♣': ['0011100', '0011100', '1111111', '1111111', '0001000', '0011100'], '♠': ['0001000', '0011100', '0111110', '1111111', '0101010', '0011100'] };
function card(c, cx, cy) {
  R(cx - 1, cy - 1, 32, 44, C.black);
  if (c === '??') { R(cx, cy, 30, 42, '#2040e0'); R(cx + 3, cy + 3, 24, 36, '#3a5cff'); R(cx + 5, cy + 5, 20, 32, '#2040e0'); return; }
  R(cx, cy, 30, 42, C.white); const r = c.slice(0, -1), s = c.slice(-1), col = s === '♥' || s === '♦' ? C.red : C.black;
  text(r, cx + 3, cy + 2, 12, col, 'left'); x.fillStyle = col; SUIT[s].forEach((row, j) => { for (let i = 0; i < 7; i++) if (row[i] === '1') x.fillRect(cx + 8 + i * 2, cy + 22 + j * 2, 2, 2); });
}
function miniCard(c, cx, cy) { R(cx - 1, cy - 1, 22, 30, C.black); R(cx, cy, 20, 28, C.white); const r = c.slice(0, -1), s = c.slice(-1), col = s === '♥' || s === '♦' ? C.red : C.black;
  text(r, cx + 2, cy + 2, 8, col, 'left'); x.fillStyle = col; SUIT[s].forEach((row, j) => { for (let i = 0; i < 7; i++) if (row[i] === '1') x.fillRect(cx + 6 + i, cy + 15 + j, 1, 1); }); }
function chip(cx, cy, amt) { const c = amt >= 100 ? '#202020' : amt >= 25 ? '#20a040' : '#d02020'; x.fillStyle = C.black; x.beginPath(); x.ellipse(cx, cy + 1, 9, 4, 0, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, 9, 4, 0, 0, 7); x.fill(); text('$' + amt, cx, cy + 6, 7, '#ffffff'); }
function dealerCards(g, who) {
  if (!g.dealer || !g.dealer.length) return;
  const n = g.dealer.length, step = Math.min(36, 160 / n), x0 = P(144) - (step * (n - 1) + 30) / 2;
  g.dealer.forEach((c, i) => card(c, x0 + i * step, TOP + 22));
  text((who === 'fido' ? 'FIDO ' : 'DEALER ') + (g.dealer.includes('??') ? '' : g.dealerTotal + (g.dealerTotal > 21 ? ' BUST' : '')), P(144), TOP + 70, 13, C.white);
}
function seats(g, me) {
  const ids = g.seats || [], n = ids.length || 6, sw = W / n;
  ids.forEach((pid, i) => {
    const sx = i * sw, cx = sx + sw / 2, y0 = 230; if (!pid) { R(cx - 18, y0 + 30, 36, 2, C.feltHi); return; }
    const p = g.people[pid] || { name: '?' }, hs = (g.hands || {})[pid] || [], b = (g.bets || {})[pid], turn = g.turn && g.turn.pid === pid;
    if (turn) { R(sx + 3, y0 - 2, sw - 6, 70, 'rgba(240,192,32,.25)'); R(sx + 3, y0 - 2, sw - 6, 2, C.gold); }
    if (pid === me) R(sx + 3, y0 + 66, sw - 6, 2, '#ffffff');
    text(p.name.slice(0, 9).toUpperCase() + (p.online ? '' : '?'), cx, y0, 8, pid === me ? '#ffff60' : '#ffffff');
    const h = hs.length ? hs[turn ? g.turn.h : 0] || hs[0] : null;
    if (h) { const k = h.cards.length, st = Math.min(11, (sw - 30) / Math.max(1, k - 1)), x0 = cx - (st * (k - 1) + 20) / 2;
      h.cards.forEach((c, j) => miniCard(c, x0 + j * st, y0 + 11));
      text((h.bj ? 'BJ' : String(h.total)) + (hs.length > 1 ? ' +' + (hs.length - 1) : ''), cx, y0 + 42, 8, h.total > 21 ? '#ff8080' : '#ffffff');
      const res = hs.map(z => z.result).filter(Boolean)[0]; if (res) text(res.toUpperCase(), cx, y0 + 53, 8, { win: '#40e070', blackjack: '#40e070', push: '#c0c0c0', lose: '#ff5050', bust: '#ff5050' }[res]);
      else chip(cx, y0 + 57, h.bet); }
    else if (b) { chip(cx, y0 + 30, b.amt); if (b.ready) text('READY', cx, y0 + 46, 8, '#40e070'); }
  });
}

// ---------------- people we draw ourselves (small, full body, like the originals); rx = raw left, feet on the counter ----------------
function person(rx, kind, T, walk) {
  const st = walk ? Math.floor(T / 180) % 2 : 0, px = P(rx), base = TOP - 1;
  const S = { kid: { h: .72, body: '#3a8a3a', legs: '#20406a', hair: '#7a4a20', skin: '#f8b450' }, dealer: { h: 1, body: '#2a2a2a', legs: '#202020', hair: '#2a2a2a', skin: '#c08050' },
    cigs: { h: .95, body: '#202020', legs: '#202020', hair: '#c02020', skin: '#f8b450' }, guybrush: { h: 1, body: '#f4f4f0', legs: '#3a3a8a', hair: '#f0d040', skin: '#f8b450' },
    stranger: { h: 1, body: '#7a5a3a', legs: '#4a3a2a', hair: '#4a3a2a', skin: '#f8b450' }, horando: { h: 1, body: '#1a2a5a', legs: '#1a2a5a', hair: '#202020', skin: '#d8a070' },
    tommy: { h: 1, body: '#3a3a42', legs: '#3a3a42', hair: '#202020', skin: '#f8b450' } }[kind];
  if (!S) return;
  const u = 1.5 * S.h, Y = v => base - v * u, X = v => px + v * 1.5;
  R(X(4), Y(30), 7.5, 30 * u - (st ? 3 : 0), S.legs); R(X(11), Y(30), 7.5, 30 * u - (st ? 0 : 3), S.legs);
  R(X(2), Y(58), 24, 28 * u, S.body);
  R(X(-2), Y(56), 6, 22 * u, S.body); R(X(18), Y(56), 6, 22 * u, S.body); R(X(-2), Y(34), 6, 4 * u, S.skin); R(X(18), Y(34), 6, 4 * u, S.skin);
  R(X(4), Y(70), 18, 12 * u, S.skin); R(X(4), Y(71), 18, 3 * u, S.hair);
  R(X(6), Y(66), 3, 2 * u, C.black); R(X(12), Y(66), 3, 2 * u, C.black); R(X(8), Y(62), 6, u, '#8a3020');
  if (kind === 'tommy') { R(X(2), Y(73), 24, 3 * u, '#202020'); R(X(5), Y(78), 15, 6 * u, '#202020'); R(X(15), Y(63), 9, 1.5 * u, '#7a4a20'); R(X(21), Y(63), 1.5, 1.5 * u, '#ff6a00');
    for (let i = 0; i < 6; i++) R(X(4 + i * 2.4), Y(58), 1, 28 * u, '#5a5a66'); }
  if (kind === 'guybrush') R(X(15), Y(70), 6, 10 * u, S.hair);
  if (kind === 'stranger') { R(X(1), Y(72), 27, 2 * u, '#3a2a1a'); R(X(5), Y(77), 15, 5 * u, '#3a2a1a'); }
  if (kind === 'horando') { R(X(2), Y(50), 24, 4 * u, '#e02020'); R(X(8), Y(58), 6, 10 * u, C.white); }
  if (kind === 'dealer') { R(X(3), Y(72), 21, 6 * u, S.body); R(X(5), Y(67), 15, 2 * u, C.black); }
  if (kind === 'cigs') { R(X(-4), Y(40), 42, 3 * u, '#7a4a10'); for (let i = 0; i < 5; i++) R(X(-3 + i * 5.5), Y(44), 4.5, 4 * u, i % 2 ? '#f0f0f0' : '#d02020'); }
  if (kind === 'kid') { R(X(4), Y(44), 18, 8 * u, '#f0d080'); R(X(4), Y(73), 18, 3 * u, '#3a8a3a'); }
}
function chicken(cx, cy, T) { const b = Math.floor(T / 120) % 2; R(cx, cy - 10 - b, 12, 9, '#ffffff'); R(cx - 4, cy - 16 - b, 6, 7, '#ffffff'); R(cx - 7, cy - 13 - b, 3, 2, '#f0a020'); R(cx - 4, cy - 18 - b, 4, 2, '#e02020'); R(cx - 3, cy - 14 - b, 1, 1, C.black); R(cx + 3, cy - 2, 2, 3, '#f0a020'); R(cx + 7, cy - 2, 2, 3, '#f0a020'); }
// Saul's face by mood, on the seated sprite (eyes raw y 35-37, brows y 32-34, goatee y 47-49; sprite left edge raw x 114)
function face(mood, mellow, sleep) {
  const fx = v => P(114 + v), fy = v => Q(v);
  if (sleep) { R(fx(20), fy(35), 7 * K, 3 * K, '#f8b450'); R(fx(32), fy(35), 7 * K, 3 * K, '#f8b450'); R(fx(20), fy(36), 7 * K, K, '#202400'); R(fx(32), fy(36), 7 * K, K, '#202400'); return; }
  if (mellow) { R(fx(21), fy(35), 6 * K, 1.5 * K, '#f8b450'); R(fx(33), fy(35), 6 * K, 1.5 * K, '#f8b450'); }
  if (mood === 'grumpy') { R(fx(19), fy(32), 4 * K, K, '#202400'); R(fx(23), fy(33), 4 * K, K, '#202400'); R(fx(33), fy(33), 4 * K, K, '#202400'); R(fx(37), fy(32), 4 * K, K, '#202400'); }
  if (mood === 'happy') { R(fx(19), fy(32), 7 * K, K, '#202400'); R(fx(34), fy(32), 7 * K, K, '#202400'); R(fx(24), fy(47), K * 2, K, '#d86c50'); R(fx(34), fy(47), K * 2, K, '#d86c50'); }
}
function prop(p, T) {
  if (p === 'map') { R(P(124), Q(78), P(40), 36, '#e8d090'); for (let i = 0; i < 6; i++) R(P(128 + i * 5), Q(86 + Math.sin(i) * 3), 6, 2, '#7a4a20'); text('X', P(158), Q(84), 12, '#d02020'); }
  if (p === 'phone') { R(P(160), Q(30), 8, 30, '#202020'); R(P(157), Q(28), 12, 8, '#202020'); R(P(157), Q(48), 12, 8, '#202020'); }
  if (p === 'sleep') for (let i = 0; i < 3; i++) { const k = ((T / 1200) + i / 3) % 1; text('Z', P(166) + k * 18, Q(22) - k * 26, 9 + k * 9, '#ffffff'); }
}

// ---------------- speech bubble ----------------
function bubble(t, tx, ty, who) {
  if (!t) return;
  x.font = '12px Silkscreen, "Courier New", monospace'; const words = t.split(' '), lines = []; let cur = '';
  for (const w of words) { const n = cur ? cur + ' ' + w : w; if (x.measureText(n).width > 160 && cur) { lines.push(cur); cur = w; } else cur = n; } if (cur) lines.push(cur);
  const bw = Math.min(180, Math.max(...lines.map(l => x.measureText(l).width)) + 18), bh = lines.length * 14 + 12;
  let bx = tx + 18, by = Math.max(4, ty); if (bx + bw > W - 4) bx = tx - 18 - bw;
  R(bx - 2, by - 2, bw + 4, bh + 4, C.black); R(bx, by, bw, bh, C.white);
  const left = bx > tx; x.fillStyle = C.black; x.beginPath(); x.moveTo(left ? bx : bx + bw, by + 10); x.lineTo(left ? bx - 14 : bx + bw + 14, by + 22); x.lineTo(left ? bx : bx + bw, by + 20); x.fill();
  x.fillStyle = C.white; x.beginPath(); x.moveTo(left ? bx + 1 : bx + bw - 1, by + 12); x.lineTo(left ? bx - 9 : bx + bw + 9, by + 19); x.lineTo(left ? bx + 1 : bx + bw - 1, by + 18); x.fill();
  lines.forEach((l, i) => text(l, bx + bw / 2, by + 7 + i * 14, 12, C.black));
  if (who && who !== 'saul') text(who.toUpperCase(), bx + bw - 4, by + bh - 9, 7, '#666', 'right');
}

// ---------------- breaks (same timings as table.js; ms from the start of the break) ----------------
const OFF_DX = -190;   // raw pixels Saul walks to the left to leave the room, like the original
const SCRIPTS = {
  smoke: { pose: [[0, 14000, 'smoke']], say: [[0, 3500, 'SMOKE?'], [3500, 8000, 'YOUR LOSS.']] },
  joint: { pose: [[0, 4000, 'joint'], [4000, 14000, 'smoke']], mellow: 8000, say: [[0, 3500, 'WANT A HIT?'], [3500, 8000, 'NO? MORE FOR ME!'], [9000, 13000, 'THE LOCALS GROW THEIR OWN AROUND HERE.']] },
  beer: { pose: [[0, 5000, 'beer'], [5000, 9000, 'drink'], [9000, 16000, 'beer2']], say: [[0, 3500, 'BEER?'], [9000, 11000, 'BURP!'], [11000, 16000, 'ALL BEER ON THE ISLAND IS IMPORTED SINCE THE EXPLOSION.']] },
  popcorn: { pose: [[0, 14000, 'corn']], say: [[1000, 6000, 'IT\'S LIKE CORN IN NEBRASKA.'], [7000, 12000, 'REMEMBER WHEN NEBRASKA HAD A FOOTBALL TEAM?']] },
  news: { pose: [[0, 18000, 'news']], say: [[4000, 8000, 'HELP WANTED...'], [9000, 13000, 'SHARE AN APARTMENT WITH ME?'], [13000, 17000, 'WE COULD SPLIT THE RENT!']] },
  map: { prop: [[0, 16000, 'map']], say: [[1000, 5000, 'THIS OLD MAP\'S GONNA MAKE ME RICH.'], [6000, 10000, 'X MARKS THE SPOT, BABY.'], [11000, 15000, 'ONE DAY I\'LL FIND MONKEY ISLAND.']] },
  dream: { prop: [[0, 12000, 'sleep']], sleep: [0, 12000], say: [[12000, 15000, 'AAAH! WHEW. JUST A DREAM.']] },
  mom: { prop: [[3000, 16000, 'phone']], say: [[0, 3000, 'RING RING!', 'phone'], [3000, 7000, 'HI MA.'], [7000, 11000, '...UH HUH.'], [11000, 16000, 'YES MA, I\'M EATING.']] },
  insulin: { away: [1000, 4500, 19000, 22000], say: [[0, 3000, 'TIME FOR MY INSULIN SHOT.']] },
  voodoo: { away: [3000, 6500, 18000, 21000], say: [[0, 3000, 'GOTTA SEE THE VOODOO PRIESTESS.']] },
  supersaul: { away: [3000, 6500, 16000, 19000], say: [[0, 3000, 'MILD MANNERED DEALER BY DAY...'], [9000, 13000, 'SUPER SAUL!', 'saul', 90]] },
  chicken: { chicken: [0, 5000], away: [3500, 6000, 15000, 18000], say: [[0, 2500, 'BAWK! BAWK!', 'chicken', 300], [2500, 5000, 'COME BACK HERE!']] },
  pee: { fido: true, away: [4000, 8000, 26000, 30000], say: [[1500, 4000, 'WOOF!', 'fido', 80], [4000, 7000, 'I GOTTA PEE!']] },
  tommy: { who: 'tommy', at: 60, leave: 15000, pose: [[8500, 10500, 'arm'], [10500, 13500, 'shocked']], say: [[3000, 6500, 'THAT CIGAR IS ILLEGAL IN HERE, TOMMY.'], [6500, 8500, 'NICE CHIPS, PAL. SHAME IF SOMETHIN\' HAPPENED TO \'EM.', 'v'], [8500, 10500, 'HAND IT OVER.', 'v'], [13500, 15000, 'RAIDING THE TIP JAR.', 'v']] },
  shoes: { sprite: 'guard', sprite2: [6000, 'guard_shoes'], leave: 9500, pose: [[6000, 9500, 'shoe'], [9500, 12500, 'handsup']], say: [[2500, 6000, 'SHOW ME YOUR SHOES!', 'v'], [6000, 9500, 'THESE FIT. THANKS!', 'v'], [9500, 12500, 'THOSE ARE MY SHOES!']] },
  dancer: { sprite: 'dancer', leave: 15500, pose: [[3500, 15500, 'googly']], say: [[3500, 7500, 'HOW MUCH FOR A PRIVATE DANCE?'], [7500, 11500, 'YOU CAN\'T AFFORD ME SAUL.', 'v'], [11500, 15500, 'YOU\'LL NEVER BE ABLE TO AFFORD ME.', 'v']] },
  alien: { sprite: 'alien', leave: 10500, say: [[3500, 7000, 'TAKE ME TO YOUR LEADER!', 'v'], [7000, 10500, 'I\'M NOT AFRAID OF ALIENS!'], [13000, 17000, 'UFO ABDUCTION. THAT\'S HOW I GOT HERE.']] },
  cookies: { who: 'kid', at: 64, leave: 17500, say: [[3500, 7000, 'WANNA BUY COOKIES?', 'v'], [7000, 10500, 'WHY AREN\'T YOU IN SCHOOL?'], [10500, 14000, 'PLEASE BUY SOME COOKIES?', 'v'], [14000, 17500, 'NO. BEAT IT, KID.']] },
  dealer: { who: 'dealer', at: 60, leave: 15000, say: [[3500, 7500, 'PSST. WANNA BUY SOME DRUGS?', 'v'], [7500, 11000, 'I\'M ON DUTY.'], [11000, 15000, 'WANNA BUY SOME... NAH. FORGET IT.', 'v']] },
  cigs: { who: 'cigs', at: 60, leave: 15500, say: [[3500, 7000, 'CIGARETTES? CIGARS?', 'v'], [7000, 12000, 'HOW MUCH FOR A PACK OF THE ISLAND\'S FINEST TOBACCO PRODUCT?'], [12000, 15500, 'MORE THAN YOU MAKE.', 'v']] },
  guybrush: { who: 'guybrush', at: 60, leave: 18000, say: [[3500, 8000, 'I AM GUYBRUSH THREEPWOOD, MIGHTY PIRATE!', 'v'], [8000, 11000, 'NEVER HEARD OF YOU.'], [11000, 15000, 'I SHALL COMPLETE THE THREE TRIALS!', 'v'], [15000, 18000, 'THAT WAY.']] },
  stranger: { who: 'stranger', at: 60, leave: 15500, say: [[3500, 8500, 'LOOKING FOR A GUY. GREEN VISOR, BIG MOUSTACHE. SEEN HIM?', 'v'], [8500, 12500, 'NOPE. NO ONE LIKE THAT BEEN BY.'], [12500, 15500, 'SAUL OWES ME FIFTY BUCKS.', 'v']] },
  horando: { who: 'horando', at: 60, leave: 16000, say: [[3500, 8000, 'I AM HORANDO, AND I\'M RUNNING FOR GOVERNOR!', 'v'], [8000, 12000, 'SO YOU BETTER VOTE FOR ME... OR ELSE.', 'v'], [12000, 16000, 'GOVERNOR MARLEY. MY OLD FLAME.']] },
  fido: { fidoDeal: true, away: [3500, 7000, 9e12, 9e12], say: [[0, 3500, 'FIDO WILL BE ALONG SHORTLY TO RELIEVE YOU.']] },
};
const at = (list, e) => list && list.filter(([a, b]) => e >= a && e < b).pop();
function breakFrame(brk, e, T) {
  const sc = SCRIPTS[brk.type] || { say: [] }, f = { saul: { pose: 'seated', dx: 0, walk: false }, actors: [], say: null, mellow: false, prop: null, sleep: false };
  const p = at(sc.pose, e); if (p) f.saul.pose = p[2];
  const pr = at(sc.prop, e); if (pr) f.prop = pr[2];
  if (sc.mellow && e >= sc.mellow) f.mellow = true;
  if (sc.sleep && e >= sc.sleep[0] && e < sc.sleep[1]) f.sleep = true;
  if (sc.away) { const [a, b, c, d] = sc.away;   // stand up, walk out to the left, gone, walk back in, sit
    if (e >= a && e < b) f.saul = { pose: 'standing', dx: lerp(0, OFF_DX, seg(e, a + 600, b)), walk: e > a + 600 };
    else if (e >= b && e < c) f.saul = null;
    else if (e >= c && e < d) f.saul = { pose: 'standing', dx: lerp(OFF_DX, 0, seg(e, c, d - 600)), walk: e < d - 600 }; }
  if (sc.fido) {   // Fido comes in from the left, then leads Saul out on his leash; brings him back the same way
    const [a, b, c, d] = sc.away;
    if (e < a) f.actors.push({ fido: true, dx: lerp(-150, -60, seg(e, 0, 2500)), flip: false, walk: e < 2500 });
    else if (e < b) f.actors.push({ fido: true, dx: -70 + (f.saul ? f.saul.dx : OFF_DX), flip: true, walk: e > a + 600, leash: true });
    else if (e >= c && e < d) f.actors.push({ fido: true, dx: (f.saul ? f.saul.dx : 0) - 50, flip: false, walk: e < d - 600, leash: true });
  }
  if (sc.fidoDeal && e >= 6500) f.fidoDeals = { dx: e < 9500 ? lerp(-160, 0, seg(e, 6500, 9500)) : 0, walk: e < 9500 };
  if (sc.chicken && e < sc.chicken[1]) f.actors.push({ chicken: true, x: lerp(P(250), P(-20), seg(e, 0, sc.chicken[1])) });
  const vis = sc.sprite || sc.who;
  if (vis) { const lv = sc.leave, off = -110, dx = e < 3000 ? lerp(off, 0, seg(e, 0, 3000)) : e > lv ? lerp(0, off, seg(e, lv, lv + 3000)) : 0;
    if (e < lv + 3000) f.actors.push({ sprite: sc.sprite ? (sc.sprite2 && e >= sc.sprite2[0] && e < lv ? sc.sprite2[1] : sc.sprite) : null, who: sc.who, at: sc.at, dx, walk: e < 3000 || e > lv, leaving: e > lv }); }
  const s = at(sc.say, e);
  if (s) { const who = s[3] || 'saul'; let tx = P(150);
    if (who === 'v') tx = sc.sprite ? P(SPR[sc.sprite].x + SPR[sc.sprite].w) : P(sc.at + 22); else if (s[4] != null) tx = P(s[4]);
    f.say = { t: s[2], who: who === 'v' ? vis : who, x: tx, y: Q(16) }; }
  return f;
}
// walking back in after a break that took him out of the room
function returnFrame(ended, e) {
  const sc = SCRIPTS[ended.type]; if (!sc || !sc.away) return null;
  const d = ended.early ? 1500 : 3000; if (e > d) return null;
  return { pose: 'standing', dx: lerp(OFF_DX, 0, seg(e, 0, d - 300)), walk: e < d - 300, fidoOut: ended.type === 'fido' };
}
function ambient(T, g) {
  const r = hash(Math.floor(T / 45000)) % 12, st = (T % 45000) / 45000; if (st < .25 || st > .55) return null;
  return ({ 0: 'STAN SAYS SHE\'S SEAWORTHY.', 1: 'I BET THEY\'RE SEARCHING FOR THE LOST TREASURE OF MONKEY ISLAND.', 2: 'THE LOCALS REPORT A LOT OF UFO ACTIVITY.', 3: 'BALLOON WRECK. THAT\'S HOW I GOT HERE.',
    4: 'THERE GOES THE BEACH.', 5: 'HEY! GO BIG RED!', 6: 'REMEMBER TO TIP YOUR DEALER.', 7: wxLine(g, T), 8: 'I\'VE HAD A PHOBIA OF THREE-HEADED MONKEYS.', 9: 'I CAN HOLD MY BREATH FOR SIX MINUTES.',
    10: g.saul && !g.saul.shoes ? 'MY FEET ARE KILLING ME.' : 'THE BET SPREAD IS $5 TO $500.' })[r] || null;
}

// ---------------- one frame ----------------
let typed = { key: '', at: 0 };
function drawSaul(s, mood, mellow, sleep, prp, T) {
  if (!s) return;
  spr(s.pose, s.dx, s.walk ? -(Math.floor(T / 180) % 2) : 0);
  if (s.pose === 'seated') { face(mood, mellow, sleep); prop(prp, T); }
}
function drawFido(a, T) {
  const n = a.walk && Math.floor(T / 200) % 2 ? 'fido2' : 'fido1', s = SPR[n];
  spr(n, a.dx - (n === 'fido2' ? 12 : 0), 98 - (s.y + s.h), a.flip);
}
function draw(ctx, g, T, me) {
  x = ctx; x.imageSmoothingEnabled = false;
  const S = g.saul || { band: 'ok', jar: 0 }, brk = S.brk, be = brk ? T - brk.at : 0;
  const fr = brk ? breakFrame(brk, be, T) : null;
  const ret = !brk && S.ended ? returnFrame(S.ended, T - S.ended.at) : null;
  R(0, 0, W, H, C.wall);
  if (ready('bg')) x.drawImage(IMG.bg, 0, 0, 320, 198, 0, 3, W, 297);
  windowScene(T, g, brk, be);
  door();
  tipJar(S.jar);
  if (fr) for (const a of fr.actors) {
    if (a.fido) drawFido(a, T);
    else if (a.chicken) chicken(a.x, TOP, T);
    else if (a.sprite) { const s = SPR[a.sprite]; spr(a.sprite, a.dx, 98 - (s.y + s.h) - (a.walk ? Math.floor(T / 180) % 2 : 0), !!a.leaving); }
    else person(a.at + a.dx, a.who, T, a.walk);
  }
  const fido = fr && fr.fidoDeals, fidoOut = ret && ret.fidoOut;
  let sp = fr ? fr.saul : { pose: 'seated', dx: 0 };
  if (ret) sp = { pose: ret.pose, dx: ret.dx, walk: ret.walk };
  if (fido || fidoOut) {   // Fido dealing at Saul's spot, in a green visor
    const fx = fidoOut ? lerp(0, -170, (T - S.ended.at) / 3000) : fido.dx;
    drawFido({ dx: fx - 20, flip: !!fidoOut, walk: !!fidoOut || fido.walk }, T);
    if (!fidoOut && !fido.walk) { R(P(140 + fx), Q(54), 30, 5, C.visor); R(P(144 + fx), Q(50), 18, 7, '#108000'); }
  }
  if (!fido || ret) drawSaul(sp, S.band, fr && fr.mellow, fr && fr.sleep, fr && fr.prop, T);
  if (fr && sp) for (const a of fr.actors) if (a.fido && a.leash) { x.strokeStyle = '#d00000'; x.lineWidth = 2; x.beginPath(); x.moveTo(P(118 + sp.dx), Q(62)); x.lineTo(P(160 + a.dx), Q(74)); x.stroke(); }
  dealerCards(g, fido ? 'fido' : 'saul');
  seats(g, me);
  let say = fr && fr.say ? fr.say : null;
  if (!say && S.say && T - S.say.at < 9000) say = { t: S.say.text, who: S.say.who, x: P(150), y: Q(16) };
  if (!say && !brk && !ret) { const a = ambient(T, g); if (a) say = { t: a, who: 'saul', x: P(150), y: Q(16) }; }
  if (say) { const key = say.t + say.who; if (typed.key !== key) typed = { key, at: T }; const n = Math.min(say.t.length, Math.floor((T - typed.at) / 35) + 1); bubble(say.t.slice(0, n), say.x, say.y, say.who); typed.n = n; }
  else typed = { key: '', at: 0 };
  return typed;
}
window.SaulScene = { draw, W, H };
})();
