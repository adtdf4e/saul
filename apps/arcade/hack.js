// Hack the Mainframe: dial in, crack each system's password from a memory dump (likeness clues), beat the trace.
// Beat the last one and the defense computer wants to play a game.
(window.__games = window.__games || []).push({ id: "hack", order: 4, icon: "⌨", title: "Hack the Mainframe", blurb: "crack the password", start(host, api) {
"use strict";
const SYS = [
  { name: "NEBRASKA PUBLIC LIBRARY", sub: "CARD CATALOG", len: 5, n: 8, tries: 5, trace: 100, words: "LOGIN ADMIN PROXY CACHE BYTES ROUTE SHELL PATCH TOKEN MACRO PIXEL DRIVE CLONE VIRUS QUERY STACK BATCH CABLE DEBUG EMAIL".split(" ") },
  { name: "FIRST PLAINS BANK", sub: "VAULT LEDGER", len: 7, n: 10, tries: 4, trace: 85, words: "ACCOUNT BALANCE CAPITAL CURRENT DEPOSIT PAYMENT TRANSIT CHANNEL PRIVATE WARRANT CONTROL COMMAND MISSILE CONSOLE NETWORK MACHINE PROCESS SERVICE MONITOR STATION".split(" ") },
  { name: "DEFENSE COMMAND", sub: "STRATEGIC CONTROL", len: 8, n: 12, tries: 4, trace: 70, words: "SHUTDOWN DEFENSES PROTOCOL OVERRIDE SECURITY TERMINAL LAUNCHES STRATEGY CONTROLS DATABASE MAINLINE FIREWALL STANDARD OPERATOR KEYBOARD TRAFFIC COMPUTER STATUSES DOWNLOAD RESPONSE".split(" ") },
];
const JUNK = "!@#$%^&*()_+-=[]{};:'\",.<>/?|\\~`";
let prog = api.store.get("hack.lvl", 0), L = null, timer = 0, ttt = null, typeT = 0;
host.innerHTML = '<style>#hk{position:absolute;inset:0;background:#020d07;color:#3dff7a;font-family:"IBM Plex Mono",ui-monospace,monospace;overflow:auto;padding:10px 14px;text-shadow:0 0 6px rgba(61,255,122,.55);touch-action:pan-y}#hk:after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.18) 0 1px,transparent 1px 3px)}' +
 '#hk h2{font:400 clamp(13px,3.4vw,19px) Silkscreen,monospace;margin:0 0 6px;letter-spacing:1px}#hk .dim{color:#1f9c4d;text-shadow:none}#hk .btn{display:block;width:100%;max-width:520px;text-align:left;margin:7px 0;padding:11px 12px;background:rgba(61,255,122,.07);border:1px solid #1f9c4d;border-radius:4px;color:#3dff7a;font:inherit;font-size:clamp(12px,3vw,15px)}#hk .btn:disabled{opacity:.35}' +
 '#hk .btn:hover:not(:disabled){background:rgba(61,255,122,.18)}#hk .row2{display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start}#hk .dump{font-size:var(--fs,13px);line-height:1.5;white-space:pre;flex:none}#hk .dump b.w{color:#bfffd2;background:rgba(61,255,122,.16);font-weight:500;cursor:pointer;border-radius:2px;padding:0 1px;margin:0 -1px}#hk .dump b.w:hover{background:rgba(61,255,122,.4)}#hk .dump b.x{color:#1f9c4d;background:none;text-decoration:line-through;cursor:default}' +
 '#hk .log{flex:1;min-width:150px;font-size:var(--fs,13px);line-height:1.45;max-height:60vh;overflow:auto}#hk .bar{display:flex;gap:16px;flex-wrap:wrap;margin:4px 0 8px;font-size:var(--fs,13px)}#hk .red{color:#ff5a4a;text-shadow:0 0 6px rgba(255,90,74,.5)}#hk .cell{width:min(26vw,96px);height:min(26vw,96px);font:400 clamp(26px,9vw,44px) Silkscreen,monospace;background:rgba(61,255,122,.07);border:1px solid #1f9c4d;color:#3dff7a;border-radius:4px}#hk .g3{display:grid;grid-template-columns:repeat(3,auto);gap:6px;justify-content:start;margin:10px 0}</style><div id="hk"></div>';
const hk = host.querySelector("#hk");
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function fs() { const w = hk.clientWidth; hk.style.setProperty("--fs", Math.max(10, Math.min(15, Math.floor(w / 36))) + "px"); }
const ro = new ResizeObserver(fs); ro.observe(hk);
function type(el, lines, done) { let i = 0; clearTimeout(typeT); (function nx() { if (i >= lines.length) return done && done(); el.innerHTML += lines[i++] + "<br>"; typeT = setTimeout(nx, 280); })(); }

function menu() {
  clearInterval(timer); L = null; ttt = null;
  hk.innerHTML = '<h2>MODEM CONNECTED. 1200 BAUD.</h2><div class="dim">CHOOSE A SYSTEM TO BREAK INTO:</div><div id="sl"></div><div class="dim" style="margin-top:12px">Tap a system. Crack the password before the trace finds you.</div>';
  const sl = hk.querySelector("#sl");
  SYS.forEach((s, i) => { const b = document.createElement("button"); b.className = "btn"; b.disabled = i > prog; b.innerHTML = (i < prog ? "[CRACKED] " : i === prog ? "[TARGET] " : "[LOCKED] ") + esc(s.name) + '<br><span class="dim">' + s.sub + " · " + s.len + " LETTER PASSWORD · " + s.tries + " TRIES</span>"; b.onclick = () => start(i); sl.appendChild(b); });
  if (prog >= SYS.length) { const b = document.createElement("button"); b.className = "btn"; b.innerHTML = "[REPLAY] The defense computer wants to play a game"; b.onclick = playGame; sl.appendChild(b); }
  api.say(api.pick(["HACKING, HUH? I ONCE HACKED A VENDING MACHINE.", "KEEP IT LEGAL, KID.", "TYPE FAST. THE TRACE IS WATCHING."]), 5000);
}
function start(i) {
  const s = SYS[i], pool = shuffle(s.words.filter(w => w.length === s.len)).slice(0, s.n);
  L = { i, s, words: pool, pw: pool[Math.floor(Math.random() * pool.length)], tries: s.tries, left: s.trace, dead: {}, log: [], over: false, scans: 2 };
  // build the memory dump: 24 rows of 12 characters in two columns; each word sits in its own row
  const rows = [], N = 24, slots = shuffle([...Array(N).keys()]);
  for (let r = 0; r < N; r++) { let t = ""; for (let k = 0; k < 12; k++) t += JUNK[Math.floor(Math.random() * JUNK.length)]; rows.push({ junk: t, w: null }); }
  pool.forEach((w, k) => { const r = slots[k], off = Math.floor(Math.random() * (12 - w.length + 1)); rows[r].w = { w, off, id: k }; });
  L.rows = rows; L.base = 0xF000 + Math.floor(Math.random() * 0xff) * 16;
  clearInterval(timer); timer = setInterval(() => { if (!L || L.over) return; L.left -= .25; if (L.left <= 0) { L.left = 0; finish(false, "TRACED. THEY KNOW WHERE YOU ARE."); } bar(); }, 250);
  draw(); logAdd("DIALING " + s.name + "...", "CONNECTED. SECURITY LOCK ACTIVE.", "FIND THE PASSWORD IN THE MEMORY DUMP.");
}
function rowHtml(r, idx) { const rw = L.rows[idx]; let h = '<span class="dim">0x' + (L.base + idx * 12).toString(16).toUpperCase() + "</span> "; if (!rw.w) return h + esc(rw.junk); const { w, off, id } = rw.w, a = rw.junk.slice(0, off), b = rw.junk.slice(off + w.length); return h + esc(a) + '<b class="w' + (L.dead[id] ? " x" : "") + '" data-i="' + id + '">' + w + "</b>" + esc(b); }
function draw() {
  const cols = [0, 1].map(c => { let h = ""; for (let r = 0; r < 12; r++) h += rowHtml(L.rows[c * 12 + r], c * 12 + r) + "\n"; return '<div class="dump">' + h + "</div>"; }).join("");
  hk.innerHTML = "<h2>" + esc(L.s.name) + ' · LOCKED</h2><div class="bar"><span id="tr"></span><span id="at"></span><button class="btn" id="scan" style="width:auto;margin:0;padding:3px 10px">SCAN (-12s)</button></div><div class="row2">' + cols + '<div class="log" id="lg"></div></div>';
  bar(); renderLog();
  hk.querySelector("#scan").onclick = scan;
}
function bar() { const t = hk.querySelector("#tr"), a = hk.querySelector("#at"); if (!t || !L) return; t.innerHTML = 'TRACE <span class="' + (L.left < 20 ? "red" : "") + '">' + Math.ceil(L.left) + "s</span>"; a.innerHTML = "TRIES " + "■".repeat(L.tries) + '<span class="dim">' + "□".repeat(L.s.tries - L.tries) + "</span>"; }
function logAdd(...ls) { L.log.push(...ls); renderLog(); }
function renderLog() { const lg = hk.querySelector("#lg"); if (!lg) return; lg.innerHTML = L.log.slice(-14).map(x => "&gt; " + esc(x)).join("<br>"); lg.scrollTop = lg.scrollHeight; }
hk.addEventListener("click", e => { const b = e.target.closest("b.w"); if (!b || !L || L.over) return; const id = +b.dataset.i; if (L.dead[id]) return; guess(id); });
function guess(id) {
  const w = L.words[id]; if (w === L.pw) return finish(true, "ACCESS GRANTED.");
  let like = 0; for (let k = 0; k < w.length; k++) if (w[k] === L.pw[k]) like++;
  L.tries--; L.dead[id] = 1; logAdd(w, "ENTRY DENIED.", "LIKENESS=" + like + "/" + w.length); api.beep(180, 120, "sawtooth");
  if (L.tries <= 0) return finish(false, "TERMINAL LOCKED OUT.");
  draw();
}
function scan() { if (!L || L.over || L.scans <= 0) return; const wrong = L.words.map((w, i) => i).filter(i => L.words[i] !== L.pw && !L.dead[i]); if (wrong.length < 2) return; L.dead[wrong[Math.floor(Math.random() * wrong.length)]] = 1; L.scans--; L.left = Math.max(1, L.left - 12); logAdd("SCAN: DUD REMOVED.", "TRACE ADVANCED."); draw(); }
function finish(ok, msg) {
  L.over = true; clearInterval(timer); logAdd(msg); const s = L.s, i = L.i; api.beep(ok ? 880 : 110, 300);
  const box = document.createElement("div"); box.style.cssText = "margin-top:12px;position:relative;z-index:2";
  if (ok) { if (prog < i + 1) { prog = i + 1; api.store.set("hack.lvl", prog); } api.say(api.pick(["YOU'RE IN. DON'T TOUCH ANYTHING EXPENSIVE.", "NICE WORK. VERY MOVIE-HACKER OF YOU."]), 5000); box.innerHTML = '<div style="margin-bottom:6px">PASSWORD: ' + L.pw + " · TRACE LEFT " + Math.ceil(L.left) + 's</div><button class="btn" id="nx" style="max-width:300px">' + (i + 1 < SYS.length ? "NEXT SYSTEM" : "OPEN THE DEFENSE FILES") + "</button>"; }
  else { api.say(api.pick(["TRACED! RUN!", "THEY'RE ON TO YOU. TRY AGAIN."]), 5000); box.innerHTML = '<div class="red" style="margin-bottom:6px">PASSWORD WAS ' + L.pw + '.</div><button class="btn" id="rt" style="max-width:300px;display:inline-block;width:auto">TRY AGAIN</button> <button class="btn" id="mn" style="max-width:300px;display:inline-block;width:auto">BACK</button>'; }
  hk.appendChild(box); hk.scrollTop = hk.scrollHeight;
  const nx = box.querySelector("#nx"), rt = box.querySelector("#rt"), mn = box.querySelector("#mn");
  if (nx) nx.onclick = () => i + 1 < SYS.length ? start(i + 1) : playGame(); if (rt) rt.onclick = () => start(i); if (mn) mn.onclick = menu;
}
// ---- the defense computer asks for a game: tic-tac-toe it cannot lose and you cannot win ----
function playGame() {
  clearInterval(timer); ttt = { b: Array(9).fill(""), turn: "X", done: false, games: 0 };
  hk.innerHTML = '<h2>DEFENSE COMMAND · ACCESS GRANTED</h2><div id="tl" style="min-height:70px"></div><div id="tb"></div>';
  type(hk.querySelector("#tl"), ["GREETINGS, PROFESSOR.", "SHALL WE PLAY A GAME?", "", "&gt; PICK: TIC-TAC-TOE"], () => { drawT(); });
}
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const winner = b => { for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a]; return b.every(Boolean) ? "T" : ""; };
function mm(b, turn) { const w = winner(b); if (w === "O") return 1; if (w === "X") return -1; if (w === "T") return 0; let best = turn === "O" ? -2 : 2, mv = -1; for (let i = 0; i < 9; i++) if (!b[i]) { b[i] = turn; const v = mm(b, turn === "O" ? "X" : "O").v; b[i] = ""; if (turn === "O" ? v > best : v < best) { best = v; mv = i; } } return { v: best, m: mv }; }
function drawT() {
  const tb = hk.querySelector("#tb"); if (!tb) return; let h = '<div class="g3">'; for (let i = 0; i < 9; i++) h += '<button class="cell" data-c="' + i + '"' + (ttt.b[i] || ttt.done ? " disabled" : "") + ">" + (ttt.b[i] || "·") + "</button>"; h += "</div>"; tb.innerHTML = h;
  tb.querySelectorAll(".cell").forEach(c => c.onclick = () => tplay(+c.dataset.c));
}
function tplay(i) {
  if (ttt.done || ttt.b[i]) return; ttt.b[i] = "X"; let w = winner(ttt.b);
  if (!w) { const r = mm(ttt.b.slice(), "O"); ttt.b[r.m] = "O"; w = winner(ttt.b); }
  drawT(); if (!w) return; ttt.done = true; ttt.games++;
  const tl = hk.querySelector("#tl"); const win = w === "O";
  tl.innerHTML += (win ? "<br>&gt; I WIN." : "<br>&gt; DRAW.") + "<br>&gt; AGAIN? THE ONLY WAY TO LEARN.";
  const nb = document.createElement("div"); nb.style.cssText = "position:relative;z-index:2;margin-top:8px";
  if (ttt.games >= 3) { tl.innerHTML += "<br><br>&gt; A STRANGE GAME.<br>&gt; THE ONLY WINNING MOVE IS NOT TO PLAY.<br>&gt; HOW ABOUT A NICE GAME OF CHESS?"; api.say("SMART COMPUTER. WE SHOULD GET IT A HOBBY.", 7000); nb.innerHTML = '<button class="btn" id="bk" style="max-width:300px">DISCONNECT</button>'; hk.appendChild(nb); nb.querySelector("#bk").onclick = menu; return; }
  nb.innerHTML = '<button class="btn" id="ag" style="max-width:300px">PLAY AGAIN</button>'; hk.appendChild(nb);
  nb.querySelector("#ag").onclick = () => { nb.remove(); ttt.b = Array(9).fill(""); ttt.done = false; hk.querySelector("#tl").innerHTML = "GAME " + (ttt.games + 1) + " OF 3.<br>&gt; YOUR MOVE."; drawT(); };
}
this.stop = () => { clearInterval(timer); clearTimeout(typeT); ro.disconnect(); };
fs(); menu();
} });
