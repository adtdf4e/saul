// Saul widget (Dec 2, 2026): the ORIGINAL Saul. Runs the real CYD firmware (cyd.wasm, compiled from the ESP32 blackjack game)
// and shows just its window + Saul + speech bubble (no title bar, no light-blue border, no cards). Window animations and breaks are the original's own.
window.SaulCYD = (() => {
  const SX = 3, SY = 15, SW = 314, SH = 87;           // the part of the 320x220 screen we show
  let lastCP = 0, lastCB = 0, cy = null, mem = null, ctx = null, cv = null, img = null, px = null, lut = null, last = 0, nextBreakAt = 0, started = 0;
  const enc = new TextEncoder(), dec = new TextDecoder();
  function send(s) { if (!cy) return; const b = enc.encode(s), n = Math.min(b.length, 511); new Uint8Array(mem.buffer, cy.inbox(), n).set(b.subarray(0, n)); cy.packet(n); }
  async function start(canvas) {
    cv = canvas; cv.width = SW; cv.height = SH; ctx = cv.getContext('2d'); img = ctx.createImageData(SW, SH); px = new Uint32Array(img.data.buffer);
    lut = new Uint32Array(65536);
    for (let v = 0; v < 65536; v++) { const r = (v >> 11) & 31, g = (v >> 5) & 63, b = v & 31; lut[v] = 0xff000000 | (((b << 3) | (b >> 2)) << 16) | (((g << 2) | (g >> 4)) << 8) | ((r << 3) | (r >> 2)); }
    try {
      const t0 = performance.now();
      const r = await fetch('cyd.wasm'); const bytes = await r.arrayBuffer();
      const wasi = { fd_write(fd, iov, n, out) { const v = new DataView(mem.buffer); let t = 0; for (let i = 0; i < n; i++) t += v.getUint32(iov + i * 8 + 4, true); v.setUint32(out, t, true); return 0; }, fd_close() { return 0; }, fd_seek() { return 0; }, proc_exit() {} };
      const m = await WebAssembly.instantiate(bytes, { env: { hostNow: () => performance.now() - t0 }, wasi_snapshot_preview1: wasi });
      cy = m.instance.exports; mem = cy.memory; cy._initialize(); cy.seed((Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0 || 7); cy.start();
      started = performance.now(); nextBreakAt = started + 60000;
      send('CP|Blackjack|Bank=$110'); send('CB|E|JS,4S,KS|24|2|14|R|110|10|1');
      requestAnimationFrame(frame);
    } catch (e) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, SW, SH); }
  }
  function frame(t) {
    requestAnimationFrame(frame);
    if (t - last < 33) return; last = t;
    if (document.hidden) return;
    if (t - lastCP >= 528) { lastCP = t; send('CP|Blackjack|Bank=$110'); }
    if (t - lastCB >= 1000) { lastCB = t; send('CB|E|JS,4S,KS|24|2|14|R|110|10|1'); }
    if (t > nextBreakAt) { send('CK|B|1'); nextBreakAt = t + 150000 + Math.random() * 90000; }   // the dealer's next break, now
    cy.loop();
    const p = cy.screen(); if (!p) return;
    const src = new Uint8Array(mem.buffer, p, 320 * 220 * 2);
    for (let y = 0; y < SH; y++) { let j = ((y + SY) * 320 + SX) * 2, o = y * SW; for (let x = 0; x < SW; x++, j += 2) px[o + x] = lut[(src[j] << 8) | src[j + 1]]; }
    ctx.putImageData(img, 0, 0);
  }
  return { start, send, breakNow() { send('CK|B|1'); } };
})();
