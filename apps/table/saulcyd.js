// Saul's Table: the ORIGINAL Saul (cyd.wasm, the ESP32 blackjack firmware) on the TABLE'S clock (Dec 2, 2026).
// Every screen runs the same wasm with the same seed and the same packets on the same fixed 33 ms grid of the shared
// table time, restarting every 3 minutes, so his breaks, window animations and speech are identical on every screen.
// A screen that joins late fast-forwards the current 3 minutes (a moment) before it shows him; until then the old scene is drawn.
window.SaulSync = (() => {
  const STEP = 33, EPOCH = 180000, SX = 3, SY = 15, SW = 314, SH = 98;   // rows 15-112 of his screen: window, Saul down to his hands at the counter (the table below is drawn by the page)
  const enc = new TextEncoder(), IDLE = 'CB|E||0|0|0|-|100|0|0', DELAY = 400;
  const ev = new Map();   // server time -> packet: what the table told the firmware (the server stamps each change; every screen replays the same list)
  let dirty = false, evl = [];   // evl: the same list sorted, with the delay added
  let bytes = null, loading = false, inst = null, lut = null, cv = null, cx = null, img = null, px = null, ready = false;
  function lutInit() { lut = new Uint32Array(65536); for (let v = 0; v < 65536; v++) { const r = (v >> 11) & 31, g = (v >> 5) & 63, b = v & 31; lut[v] = 0xff000000 | (((b << 3) | (b >> 2)) << 16) | (((g << 2) | (g >> 4)) << 8) | ((r << 3) | (r >> 2)); } }
  async function load() {
    loading = true;
    try { bytes = await (await fetch('cyd.wasm')).arrayBuffer(); lutInit(); cv = document.createElement('canvas'); cv.width = SW; cv.height = SH; cx = cv.getContext('2d'); img = cx.createImageData(SW, SH); px = new Uint32Array(img.data.buffer); } catch (e) { bytes = null; loading = false; }
  }
  async function make(win) {
    let vt = 100000, mem = null; const t0 = win * EPOCH; let ei = 0, cur = IDLE;
    while (ei < evl.length && evl[ei].t <= t0) cur = evl[ei++].p;
    const wasi = { fd_write(fd, iov, n, out) { const v = new DataView(mem.buffer); let t = 0; for (let i = 0; i < n; i++) t += v.getUint32(iov + i * 8 + 4, true); v.setUint32(out, t, true); return 0; }, fd_close() { return 0; }, fd_seek() { return 0; }, proc_exit() { } };
    const m = await WebAssembly.instantiate(bytes, { env: { hostNow: () => vt }, wasi_snapshot_preview1: wasi });
    const cy = m.instance.exports; mem = cy.memory; cy._initialize(); cy.seed((win * 2654435761 >>> 0) || 7); cy.start();
    const send = s => { const b = enc.encode(s); new Uint8Array(mem.buffer, cy.inbox(), b.length).set(b); cy.packet(b.length); };
    const o = { win, k: 0, cy, mem, lastCP: vt, lastCB: vt, get ei() { return ei; }, step() { vt += STEP; this.k++; const st = t0 + this.k * STEP;
      let ch = false; while (ei < evl.length && evl[ei].t <= st) { cur = evl[ei++].p; ch = true; }
      if (vt - this.lastCP >= 528) { this.lastCP = vt; send('CP|Blackjack|Bank=$100'); }
      if (ch || vt - this.lastCB >= 1000) { this.lastCB = vt; send(cur); } cy.loop(); } };
    send('CP|Blackjack|Bank=$100'); send(cur); return o;
  }
  // the table's state: merge its stamped packet list; an event older than what this screen has already played means: replay from the window start
  function feed(G, T) {
    if (!G || !Array.isArray(G.sev)) return;
    let added = false; for (const e of G.sev) if (e && e.p && !ev.has(e.t)) { ev.set(e.t, e.p); added = true; }
    if (!added) return;
    if (ev.size > 400) for (const k of [...ev.keys()].sort((a, b) => a - b).slice(0, ev.size - 400)) ev.delete(k);
    const old = evl; evl = [...ev].map(([t, p]) => ({ t: t + DELAY, p })).sort((a, b) => a.t - b.t);
    if (inst && !inst.making) { const nx = inst.ei; if (nx > evl.length || old.slice(0, nx).some((e, i) => !evl[i] || evl[i].t !== e.t)) dirty = true; }   // something older than what is already played arrived: replay
  }
  // call every frame with the table's time; returns a canvas (314x87) once he is caught up, else null
  function tick(T) {
    if (!bytes) { if (!loading) load(); return null; }
    const win = Math.floor(T / EPOCH), want = Math.floor((T - win * EPOCH) / STEP);
    if (dirty) { dirty = false; inst = null; }
    if (!inst || inst.win !== win) { if (!inst || !inst.making) { const w = win, prev = inst; const p = { win: w, making: true }; inst = p; make(w).then(o => { if (inst === p) inst = o; }); } return null; }
    if (inst.making) return null;
    let n = 0; while (inst.k < want && n < 400) { inst.step(); n++; }
    if (inst.k < want - 3) return null;   // still catching up
    const p = inst.cy.screen(); if (!p) return null;
    const src = new Uint8Array(inst.mem.buffer, p, 320 * 220 * 2);
    for (let y = 0; y < SH; y++) { let j = ((y + SY) * 320 + SX) * 2, o = y * SW; for (let x = 0; x < SW; x++, j += 2) px[o + x] = lut[(src[j] << 8) | src[j + 1]]; }
    for (let y = 0; y < SH; y++) { const o = y * SW; px[o] = px[o + 1] = px[o + 2] = px[o + 3]; px[o + SW - 1] = px[o + SW - 2] = px[o + SW - 3] = px[o + SW - 4]; } for (let x = 0; x < SW; x++) px[x] = px[SW + x];   // paint over the firmware's light-blue screen border
    cx.putImageData(img, 0, 0); return cv;
  }
  return { tick, feed };
})();
