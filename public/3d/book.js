// Jacaranda 1 — flip-book reader for the catalogues (no dependencies)
// Leaves hinge on the spine in 3D; each turn lifts and curls the paper, sweeps a fold shadow across it and
// casts a shadow on the page underneath. Drag / swipe / tap / keys, corner peel on hover, spring opening,
// and a zoom viewer (pinch, drag, double-tap, wheel) to read the plans in detail.
const BOOKS = { A: 10, B: 10, C: 14, D: 12, E: 12, F: 14, G: 10, H: 10, general: 13 };
const V = 'v=4';
const EASE = 'cubic-bezier(.45,.05,.2,1)';
const css = `
#bk{position:fixed;inset:0;z-index:20;display:grid;place-items:center;pointer-events:none;visibility:hidden;touch-action:none}
#bk.on{pointer-events:auto;visibility:visible}
#bk .bk-bg{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 42%,rgba(29,79,158,.78),rgba(11,37,82,.95) 68%);backdrop-filter:blur(14px) saturate(1.1);-webkit-backdrop-filter:blur(14px);opacity:0;transition:opacity .7s ease}
#bk.on .bk-bg{opacity:1}
#bk .bk-glow{position:absolute;left:50%;top:48%;width:90vmin;height:60vmin;transform:translate(-50%,-50%) scale(.6);background:radial-gradient(closest-side,rgba(156,192,238,.28),transparent);pointer-events:none;opacity:0;transition:opacity 1.2s .2s,transform 1.4s .2s cubic-bezier(.2,.8,.2,1)}
#bk.on .bk-glow{opacity:1;transform:translate(-50%,-50%) scale(1)}
#bk .bk-top{position:absolute;left:0;right:0;top:max(14px,env(safe-area-inset-top));display:flex;justify-content:space-between;align-items:center;gap:12px;padding:0 max(3vw,16px);color:#fff}
#bk .bk-top>*{opacity:0;transform:translateY(-12px);transition:opacity .5s ease,transform .7s cubic-bezier(.2,.8,.2,1)}
#bk.on .bk-top>*{opacity:1;transform:none;transition-delay:.35s}
#bk .bk-t{font:300 26px/1 "Inter Tight",system-ui;letter-spacing:-.02em;text-transform:uppercase}
#bk .bk-t b{font-weight:300;color:#9cc0ee}
#bk .bk-t small{display:block;margin-top:7px;font:400 10.5px "JetBrains Mono",monospace;letter-spacing:.12em;color:rgba(255,255,255,.66)}
#bk .bk-t .ar{font:500 14px Tajawal,system-ui;letter-spacing:0;color:#9cc0ee;margin-left:8px}
#bk .bk-x{width:46px;height:46px;flex:none;border:1px solid rgba(156,192,238,.5);background:rgba(11,37,82,.4);color:#fff;font-size:22px;line-height:1;cursor:pointer;transition:background .25s,color .25s,transform .45s cubic-bezier(.2,.8,.2,1)}
#bk .bk-x:hover{background:#9cc0ee;color:#0b2552;transform:rotate(90deg)}
#bk .bk-stage{position:relative;perspective:2800px;perspective-origin:50% 38%;margin-top:-14px}
#bk .bk-book{position:relative;transform-style:preserve-3d;will-change:transform}
#bk .bk-spread{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .9s cubic-bezier(.3,.7,.2,1)}
#bk .bk-base{position:absolute;top:0;bottom:0;background:#eef2f8;transition:left .9s cubic-bezier(.3,.7,.2,1),width .9s cubic-bezier(.3,.7,.2,1),box-shadow .6s}
#bk .bk-base::after{content:"";position:absolute;left:50%;top:0;bottom:0;width:60px;transform:translateX(-50%);background:linear-gradient(90deg,transparent,rgba(0,0,0,.16) 45%,rgba(0,0,0,.24) 50%,rgba(0,0,0,.16) 55%,transparent);pointer-events:none;opacity:var(--spine,1);transition:opacity .4s}
#bk .bk-cast{position:absolute;top:0;bottom:0;pointer-events:none;opacity:0;z-index:500}
#bk .leaf{position:absolute;top:0;height:100%;transform-style:preserve-3d;transform-origin:0 50%;will-change:transform;cursor:grab;transition:transform .55s cubic-bezier(.2,.8,.2,1)}
#bk .leaf.drag,#bk .leaf.anim{transition:none}
#bk .leaf.drag{cursor:grabbing}
#bk .face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;background:#fff center/cover no-repeat;overflow:hidden}
#bk .face.back{transform:rotateY(180deg)}
#bk .face .sh{position:absolute;inset:0;pointer-events:none;opacity:0;background-size:300% 100%}
#bk .face.front .sh{background-image:linear-gradient(90deg,rgba(0,0,0,.34) 0%,rgba(0,0,0,.08) 30%,rgba(255,255,255,.22) 48%,rgba(0,0,0,.06) 60%,rgba(0,0,0,.18) 100%)}
#bk .face.back .sh{background-image:linear-gradient(270deg,rgba(0,0,0,.34) 0%,rgba(0,0,0,.08) 30%,rgba(255,255,255,.22) 48%,rgba(0,0,0,.06) 60%,rgba(0,0,0,.18) 100%)}
#bk .face .gut{position:absolute;top:0;bottom:0;width:8%;pointer-events:none}
#bk .face.front .gut{left:0;background:linear-gradient(90deg,rgba(0,0,0,.24),transparent)}
#bk .face.back .gut{right:0;background:linear-gradient(270deg,rgba(0,0,0,.24),transparent)}
#bk .face .gloss{position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 40%,rgba(255,255,255,.22) 50%,transparent 60%);background-size:250% 100%;background-position:120% 0;opacity:0}
#bk .face.blank{background:linear-gradient(135deg,#f7f8fb,#e6ecf5)}
#bk .bk-nav{position:absolute;bottom:max(16px,env(safe-area-inset-bottom));left:50%;transform:translate(-50%,14px);display:flex;align-items:center;gap:8px;opacity:0;transition:opacity .5s .5s ease,transform .7s .5s cubic-bezier(.2,.8,.2,1)}
#bk.on .bk-nav{opacity:1;transform:translate(-50%,0)}
#bk .bk-nav button{height:44px;min-width:44px;padding:0 14px;border:1px solid rgba(156,192,238,.55);background:rgba(11,37,82,.5);color:#fff;font:500 10.5px "JetBrains Mono",monospace;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;transition:background .2s,color .2s,transform .15s;touch-action:manipulation}
#bk .bk-nav button:hover:not(:disabled){background:#9cc0ee;color:#0b2552}
#bk .bk-nav button:active:not(:disabled){transform:scale(.94)}
#bk .bk-nav button:disabled{opacity:.3;cursor:default}
#bk .bk-nav svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round}
#bk .bk-pg{font:400 11px "JetBrains Mono",monospace;letter-spacing:.12em;color:#9cc0ee;min-width:92px;text-align:center;font-variant-numeric:tabular-nums;overflow:hidden;height:18px;position:relative}
#bk .bk-pg span{position:absolute;inset:0;line-height:18px;transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .45s}
#bk .bk-prog{position:absolute;bottom:calc(max(16px,env(safe-area-inset-bottom)) + 54px);left:50%;transform:translateX(-50%);width:min(320px,60vw);height:2px;background:rgba(156,192,238,.22);opacity:0;transition:opacity .5s .6s}
#bk.on .bk-prog{opacity:1}
#bk .bk-prog i{display:block;height:100%;background:#9cc0ee;transform-origin:0 50%;transform:scaleX(0);transition:transform .9s cubic-bezier(.3,.7,.2,1)}
#bk .bk-dots{position:absolute;bottom:calc(max(16px,env(safe-area-inset-bottom)) + 62px);left:50%;transform:translateX(-50%);display:flex;gap:4px;opacity:0;transition:opacity .5s .6s}
#bk.on .bk-dots{opacity:1}
#bk .bk-dots i{width:14px;height:14px;display:grid;place-items:center;cursor:pointer}
#bk .bk-dots i::after{content:"";width:6px;height:6px;border-radius:50%;background:rgba(156,192,238,.38);transition:background .3s,transform .3s}
#bk .bk-dots i:hover::after{transform:scale(1.4);background:#cfe0f7}
#bk .bk-dots i.on::after{background:#9cc0ee;transform:scale(1.6)}
#bk .bk-load{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;transition:opacity .4s}
#bk .bk-load div{display:flex;flex-direction:column;align-items:center;gap:12px;color:#9cc0ee;font:400 11px "JetBrains Mono",monospace;letter-spacing:.14em;text-transform:uppercase}
#bk .bk-load i{width:38px;height:38px;border:2px solid rgba(156,192,238,.25);border-top-color:#9cc0ee;border-radius:50%;animation:bkspin .9s linear infinite}
@keyframes bkspin{to{transform:rotate(360deg)}}
#bk .bk-hint{position:absolute;bottom:calc(max(16px,env(safe-area-inset-bottom)) + 84px);left:50%;transform:translateX(-50%);font:400 10px "JetBrains Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.6);opacity:0;transition:opacity .6s 1.4s;white-space:nowrap}
#bk.on .bk-hint{opacity:1}
#bk .bk-hint.gone{opacity:0!important;transition-delay:0s}
#bk .bk-rot{display:none;position:absolute;top:calc(max(14px,env(safe-area-inset-top)) + 82px);left:50%;transform:translateX(-50%);font:400 10px "JetBrains Mono",monospace;letter-spacing:.1em;text-transform:uppercase;color:#9cc0ee;white-space:nowrap;animation:bkpulse 2.4s ease-in-out infinite}
@keyframes bkpulse{50%{opacity:.45}}
@media(orientation:portrait) and (max-width:640px){#bk .bk-rot{display:block}}
@media(max-width:640px){#bk .bk-t{font-size:20px}#bk .bk-t .ar{display:block;margin:5px 0 0}#bk .bk-nav button.wide{display:none}#bk .bk-dots{display:none}#bk .bk-hint{white-space:normal;text-align:center;width:88vw}}
#bkz{position:fixed;inset:0;z-index:30;background:#081a3c;display:none;touch-action:none;overflow:hidden;opacity:0;transition:opacity .35s}
#bkz.on{display:block}#bkz.vis{opacity:1}
#bkz img{position:absolute;left:0;top:0;transform-origin:0 0;user-select:none;-webkit-user-drag:none;max-width:none;box-shadow:0 30px 80px rgba(0,0,0,.5);transition:opacity .3s}
#bkz .zb{position:absolute;display:flex;gap:8px;z-index:2}
#bkz .zt{top:max(14px,env(safe-area-inset-top));right:max(14px,env(safe-area-inset-right))}
#bkz .zn{bottom:max(16px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%)}
#bkz button{height:46px;min-width:46px;padding:0 14px;border:1px solid rgba(156,192,238,.55);background:rgba(11,37,82,.6);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);color:#fff;font:500 13px "JetBrains Mono",monospace;letter-spacing:.06em;cursor:pointer;transition:background .2s,transform .15s;touch-action:manipulation}
#bkz button:active{transform:scale(.94)}
#bkz button:hover{background:#9cc0ee;color:#0b2552}
#bkz .zh{position:absolute;top:max(28px,env(safe-area-inset-top));left:max(18px,env(safe-area-inset-left));font:400 10px "JetBrains Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:#9cc0ee;max-width:46vw}
@media(prefers-reduced-motion:reduce){#bk *{transition-duration:.01s!important;animation-duration:.01s!important}}
`;
let root, stage, book, spread, base, cast, leaves = [], st = null, audio = null;
function whoosh(strength = 1) {             // soft paper sound, synthesised
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const n = audio.sampleRate * .36, b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) { const t = i / n; d[i] = (Math.random() * 2 - 1) * Math.pow(Math.sin(Math.PI * t), 1.5) * (1 - t * .55); }
    const s = audio.createBufferSource(); s.buffer = b; s.playbackRate.value = .9 + Math.random() * .25;
    const f = audio.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2100 + Math.random() * 700; f.Q.value = .55;
    const g = audio.createGain(); g.gain.value = .1 * strength;
    s.connect(f).connect(g).connect(audio.destination); s.start();
  } catch (e) {}
}
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
function el(tag, cls, parent, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }
const ICON = {
  prev: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', next: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  zoom: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5M11 8v6M8 11h6"/></svg>',
};
function setup() {
  if (root) return;
  el('style', null, document.head, css);
  root = el('div', '', document.body); root.id = 'bk'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
  el('div', 'bk-bg', root); el('div', 'bk-glow', root);
  const top = el('div', 'bk-top', root);
  root._title = el('div', 'bk-t', top);
  const x = el('button', 'bk-x', top, '×'); x.setAttribute('aria-label', 'Fermer le catalogue'); x.onclick = () => closeBook();
  stage = el('div', 'bk-stage', root);
  book = el('div', 'bk-book', stage);
  root._load = el('div', 'bk-load', root, '<div><i></i>Ouverture du catalogue</div>');
  el('div', 'bk-rot', root, '⟲ Tournez le téléphone pour agrandir');
  root._prog = el('div', 'bk-prog', root, '<i></i>');
  root._dots = el('div', 'bk-dots', root);
  const touch = matchMedia('(pointer:coarse)').matches;
  root._hint = el('div', 'bk-hint', root, touch ? 'Glissez pour tourner · double-touchez une page pour l’agrandir' : 'Glissez ou cliquez la page · double-clic pour agrandir · ← →');
  const nav = el('div', 'bk-nav', root);
  root._first = el('button', 'wide', nav, 'Début'); root._first.onclick = () => goTo(0);
  root._prev = el('button', '', nav, ICON.prev); root._prev.onclick = () => turn(-1); root._prev.setAttribute('aria-label', 'Page précédente');
  root._pg = el('div', 'bk-pg', nav, '<span></span>');
  root._next = el('button', '', nav, ICON.next); root._next.onclick = () => turn(1); root._next.setAttribute('aria-label', 'Page suivante');
  root._zoom = el('button', '', nav, ICON.zoom + (innerWidth < 640 ? '' : '<span>Agrandir</span>')); root._zoom.onclick = () => zoomOpen(visiblePage());
  root._zoom.setAttribute('aria-label', 'Agrandir la page');
  root._close = el('button', 'wide', nav, 'Retour à la maquette'); root._close.onclick = () => closeBook();
  addEventListener('keydown', e => {
    if (zst) { if (e.key === 'Escape') zoomClose(); if (e.key === 'ArrowRight') zoomStep(1); if (e.key === 'ArrowLeft') zoomStep(-1); return; }
    if (!st) return;
    if (e.key === 'Escape') closeBook();
    if (e.key === 'ArrowRight') turn(1);
    if (e.key === 'ArrowLeft') turn(-1);
  });
  addEventListener('resize', () => { clearTimeout(setup._r); setup._r = setTimeout(() => st && layout(), 200); });
  // swipe anywhere on the backdrop (phones)
  let sx = null;
  root.addEventListener('touchstart', e => { if (e.target.closest('.leaf,.bk-nav,.bk-top')) return; sx = e.touches[0].clientX; }, { passive: true });
  root.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) turn(dx < 0 ? 1 : -1); });
}
function layout() {
  const single = innerWidth / innerHeight < 1.25;
  const availW = innerWidth * .94, availH = innerHeight - (innerWidth < 640 ? 210 : 220);
  const ar = 1500 / 1062;
  const pw = single ? Math.min(availW, availH * ar) : Math.min(availW / 2, availH * ar);
  st.single = single; st.pw = pw; st.ph = pw / ar;
  stage.style.width = (single ? pw : pw * 2) + 'px'; stage.style.height = st.ph + 'px';
  book.style.width = stage.style.width; book.style.height = st.ph + 'px';
  build();
}
const img = (k, i) => `books/${k}/${String(i).padStart(2, '0')}.jpg?${V}`;
const zimg = (k, i) => `books/${k}/z${String(i).padStart(2, '0')}.jpg?${V}`;
function build() {
  book.innerHTML = ''; leaves = [];
  const { n, key, single, pw } = st;
  spread = el('div', 'bk-spread', book);
  base = el('div', 'bk-base', spread);
  cast = el('div', 'bk-cast', spread);
  const L = single ? n : Math.ceil(n / 2);
  if (st.cur > (single ? L - 1 : L)) st.cur = single ? L - 1 : L;
  for (let k = 0; k < L; k++) {
    const lf = el('div', 'leaf', spread);
    lf.style.width = pw + 'px'; lf.style.left = (single ? 0 : pw) + 'px';
    const f = el('div', 'face front', lf); const b = el('div', 'face back', lf);
    const pf = single ? k + 1 : 2 * k + 1, pb = single ? null : 2 * k + 2;
    f.style.backgroundImage = `url(${img(key, pf)})`; f._p = pf; el('i', 'gut', f); el('i', 'gloss', f); el('i', 'sh', f);
    if (pb && pb <= n) { b.style.backgroundImage = `url(${img(key, pb)})`; b._p = pb; el('i', 'gut', b); el('i', 'sh', b); } else { b.classList.add('blank'); el('i', 'sh', b); }
    lf._k = k; leaves.push(lf); bindLeaf(lf);
  }
  st.L = L;
  root._dots.innerHTML = '';
  for (let k = 0; k <= (single ? L - 1 : L); k++) { const d = el('i', '', root._dots); d.title = k === 0 ? 'Couverture' : `Page ${single ? k + 1 : 2 * k}`; d.onclick = () => goTo(k); }
  render(true);
}
const zOf = (k, flipped, L) => flipped ? (k + 1) * .5 : (L - k) * .5;
const tf = (z, a) => `translateZ(${z}px) rotateY(${a}deg)`;
function render(instant) {
  const { cur, L, single, pw } = st;
  leaves.forEach((lf, k) => {
    const flipped = k < cur;
    if (lf.classList.contains('anim')) return;
    if (instant) lf.style.transition = 'none';
    lf.style.transform = tf(zOf(k, flipped, L), flipped ? -180 : 0);
    lf.style.zIndex = flipped ? k + 1 : L - k + 1;
    if (single) lf.style.opacity = flipped ? 0 : 1;
    else lf.style.visibility = (k === cur - 1 || k === cur || (lf._busy || 0) > performance.now()) ? 'visible' : 'hidden';
    if (instant) { lf.offsetWidth; lf.style.transition = ''; }
  });
  const shift = single ? 0 : cur === 0 ? -pw / 2 : (cur >= L ? pw / 2 : 0);
  spread.style.transform = `translateX(${shift}px)`;
  base.style.left = (single ? 0 : (cur === 0 ? pw : 0)) + 'px';
  base.style.width = (single ? pw : (cur === 0 || cur >= L ? pw : pw * 2)) + 'px';
  base.style.setProperty('--spine', (!single && cur > 0 && cur < L) ? 1 : 0);
  // stacked paper edges: thicker on the side that still has many pages
  const stack = (m, sgn) => Array.from({ length: Math.min(6, m) }, (_, i) => `${sgn * (i + 1)}px ${i * .6}px 0 -${(i * .4).toFixed(1)}px ${i % 2 ? '#dfe5ee' : '#f3f6fb'}`);
  base.style.boxShadow = ['0 34px 80px rgba(0,0,0,.45)', '0 10px 22px rgba(0,0,0,.22)', ...stack(L - cur, 1), ...(single ? [] : stack(cur, -1))].join(',');
  updateMeta();
}
function pageLabel() {
  const { cur, L, single, n } = st, p = v => String(v).padStart(2, '0');
  return single ? `${p(cur + 1)} / ${p(n)}` : cur === 0 ? 'Couverture' : cur >= L ? 'Dos' : `${p(2 * cur)}–${p(Math.min(n, 2 * cur + 1))} / ${p(n)}`;
}
function updateMeta(dir = 0) {
  const { cur, L, single } = st;
  root._prev.disabled = cur <= 0; root._next.disabled = cur >= (single ? L - 1 : L);
  [...root._dots.children].forEach((d, k) => d.classList.toggle('on', k === cur));
  root._prog.firstChild.style.transform = `scaleX(${cur / Math.max(1, single ? L - 1 : L)})`;
  const old = root._pg.lastElementChild, txt = pageLabel();
  if (old && old.textContent === txt) return;
  const nw = el('span', '', root._pg, txt);
  if (dir && old) {                                 // the page number rolls like a counter
    nw.style.transform = `translateY(${dir > 0 ? 100 : -100}%)`; nw.style.opacity = 0; nw.offsetWidth;
    nw.style.transform = ''; nw.style.opacity = 1;
    old.style.transform = `translateY(${dir > 0 ? -100 : 100}%)`; old.style.opacity = 0; setTimeout(() => old.remove(), 460);
  } else if (old) old.remove();
}
function visiblePage() {
  const { cur, L, single, n } = st;
  if (single) return cur + 1;
  if (cur === 0) return 1; if (cur >= L) return n;
  return Math.min(n, 2 * cur + 1);
}
function turn(dir, opts = {}) {
  if (!st) return;
  const max = st.single ? st.L - 1 : st.L;
  const nc = Math.max(0, Math.min(max, st.cur + dir));
  if (nc === st.cur) {                             // a little bump at either end
    book.animate([{ transform: 'none' }, { transform: `translateX(${dir * -12}px) rotateY(${dir * 2}deg)` }, { transform: 'none' }], { duration: 340, easing: 'ease-out' });
    return;
  }
  const k = dir > 0 ? st.cur : nc, lf = leaves[k], L = st.L;
  [st.cur - 1, st.cur, st.cur + 1, nc - 1, nc].forEach(q => leaves[q] && (leaves[q].style.visibility = 'visible'));
  lf._busy = performance.now() + 1150; lf.style.zIndex = 999; lf.classList.add('anim');
  if (st.single) lf.style.opacity = 1;
  const a0 = opts.fromAngle != null ? opts.fromAngle : (dir > 0 ? 0 : -180), a1 = dir > 0 ? -180 : 0;
  const zb = (L + 2) * .5, dur = (opts.fast ? 560 : 1080) * Math.max(.45, Math.abs(a1 - a0) / 180);
  const mid = (a0 + a1) / 2;
  // lift + curl: the leaf rises off the stack and leans as it travels over the spine
  const anim = lf.animate([
    { transform: tf(zb + 2, a0) },
    { transform: `translateZ(${zb + 46}px) rotateY(${mid}deg) rotateX(${dir > 0 ? 2.2 : -2.2}deg) skewY(${dir > 0 ? -1.8 : 1.8}deg)`, offset: .5 },
    { transform: tf(zOf(k, dir > 0, L), a1) }], { duration: dur, easing: EASE, fill: 'forwards' });
  lf.querySelectorAll('.sh').forEach(s => s.animate([{ opacity: 0, backgroundPosition: '100% 0' }, { opacity: 1, offset: .45 }, { opacity: 0, backgroundPosition: '0% 0' }], { duration: dur, easing: 'ease-in-out' }));
  const g = lf.querySelector('.gloss'); g && g.animate([{ opacity: 0, backgroundPosition: '120% 0' }, { opacity: 1, offset: .5 }, { opacity: 0, backgroundPosition: '-20% 0' }], { duration: dur, easing: 'ease-in-out' });
  if (!st.single) {                                // shadow cast on the page being covered
    const right = dir < 0;
    cast.style.left = (right ? st.pw : 0) + 'px'; cast.style.width = st.pw + 'px';
    cast.style.background = `linear-gradient(${right ? 90 : 270}deg, rgba(0,0,0,.4), rgba(0,0,0,.08) 55%, transparent)`;
    cast.animate([{ opacity: 0 }, { opacity: .9, offset: .62 }, { opacity: 0 }], { duration: dur, easing: 'ease-in-out' });
  }
  whoosh(opts.fast ? .5 : 1); buzz(6);
  st.cur = nc; updateMeta(dir);
  const shift = st.single ? 0 : nc === 0 ? -st.pw / 2 : (nc >= L ? st.pw / 2 : 0);
  spread.style.transform = `translateX(${shift}px)`;
  base.style.setProperty('--spine', (!st.single && nc > 0 && nc < L) ? 1 : 0);
  anim.onfinish = () => {
    lf.classList.remove('anim'); lf.style.transition = 'none';
    lf.style.transform = tf(zOf(k, dir > 0, L), a1); anim.cancel(); lf.offsetWidth; lf.style.transition = '';
    st && render(false);
  };
  root._hint.classList.add('gone');
}
function goTo(k) {
  if (!st || k === st.cur) return;
  const dir = k > st.cur ? 1 : -1, steps = Math.abs(k - st.cur); let i = 0;
  const step = () => { turn(dir, { fast: steps > 1 }); if (++i < steps) setTimeout(step, 130); };
  step();
}
function bindLeaf(lf) {
  let x0 = null, startAng = 0, ang = 0, moved = false, lastTap = 0, tapT = null;
  const visible = () => st && (lf._k === st.cur || lf._k === st.cur - 1);
  lf.addEventListener('pointermove', e => {         // corner peel when the mouse nears a page corner
    if (x0 != null || e.pointerType !== 'mouse' || !visible() || lf.classList.contains('anim')) return;
    const r = lf.getBoundingClientRect(), flipped = lf._k < st.cur;
    const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    const near = flipped ? (fx < .16 && fy > .55) : (fx > .84 && fy > .55);
    const want = near ? tf(zOf(lf._k, flipped, st.L) + 4, flipped ? -168 : -12) : tf(zOf(lf._k, flipped, st.L), flipped ? -180 : 0);
    if (lf.style.transform !== want) lf.style.transform = want;
  });
  lf.addEventListener('pointerleave', () => { if (x0 == null && st && !lf.classList.contains('anim')) render(false); });
  lf.addEventListener('pointerdown', e => {
    if (!visible() || lf.classList.contains('anim')) return;
    const flipped = lf._k < st.cur;
    x0 = e.clientX; startAng = flipped ? -180 : 0; ang = startAng; moved = false;
    lf.setPointerCapture(e.pointerId);
  });
  lf.addEventListener('pointermove', e => {
    if (x0 == null) return;
    const dx = e.clientX - x0;
    if (!moved && Math.abs(dx) > 6) { moved = true; lf.classList.add('drag'); lf.style.zIndex = 999; }
    if (!moved) return;
    ang = Math.max(-180, Math.min(0, startAng + dx / st.pw * 180 * (st.single ? 1.25 : 1)));
    const lift = Math.sin(-ang * Math.PI / 180);
    lf.style.transform = `translateZ(${(st.L + 2) * .5 + 30 * lift}px) rotateY(${ang}deg) skewY(${(startAng === 0 ? -1.4 : 1.4) * lift}deg)`;
    lf.querySelectorAll('.sh').forEach(s => { s.style.opacity = lift * .9; s.style.backgroundPosition = `${100 - (-ang / 1.8)}% 0`; });
  });
  const end = () => {
    if (x0 == null) return; x0 = null; lf.classList.remove('drag');
    lf.querySelectorAll('.sh').forEach(s => { s.style.opacity = ''; s.style.backgroundPosition = ''; });
    const flipped = lf._k < st.cur;
    if (!moved) {                                   // tap turns, double-tap zooms
      const now = performance.now(), face = flipped ? lf.querySelector('.back') : lf.querySelector('.front');
      if (now - lastTap < 320) { clearTimeout(tapT); lastTap = 0; render(false); face && face._p && zoomOpen(face._p); return; }
      lastTap = now; tapT = setTimeout(() => { if (st) turn(flipped ? -1 : 1); }, 260);
      return;
    }
    if (startAng === 0 && ang < -55) turn(1, { fromAngle: ang });
    else if (startAng === -180 && ang > -125) turn(-1, { fromAngle: ang });
    else render(false);
  };
  lf.addEventListener('pointerup', end); lf.addEventListener('pointercancel', end);
}
// ——— zoom viewer (to read the plans)
let zst = null, Z = null;
function zoomOpen(p) {
  if (!st) return;
  if (!Z) {
    Z = el('div', '', document.body); Z.id = 'bkz';
    Z._img = el('img', '', Z); Z._img.alt = '';
    Z._h = el('div', 'zh', Z);
    const zt = el('div', 'zb zt', Z);
    el('button', '', zt, '−').onclick = () => zoomBy(1 / 1.6);
    el('button', '', zt, '+').onclick = () => zoomBy(1.6);
    el('button', '', zt, '×').onclick = () => zoomClose();
    const zn = el('div', 'zb zn', Z);
    el('button', '', zn, '←').onclick = () => zoomStep(-1);
    Z._n = el('button', '', zn, ''); Z._n.style.minWidth = '96px'; Z._n.onclick = () => fitZ();
    el('button', '', zn, '→').onclick = () => zoomStep(1);
    bindZoom();
  }
  zst = { p, s: 1, x: 0, y: 0 };
  Z.classList.add('on'); requestAnimationFrame(() => Z.classList.add('vis'));
  Z._h.textContent = matchMedia('(pointer:coarse)').matches ? 'Pincez pour agrandir · glissez · double-touchez' : 'Molette pour zoomer · glisser pour déplacer · double-clic';
  buzz(8); loadZ();
}
function loadZ() {
  const im = Z._img; im.style.opacity = .25;
  Z._n.textContent = `${String(zst.p).padStart(2, '0')} / ${String(st.n).padStart(2, '0')}`;
  const src = zimg(st.key, zst.p), pre = new Image();
  pre.onload = () => { im.src = src; im.style.opacity = 1; fitZ(); };
  pre.onerror = () => { im.src = img(st.key, zst.p); im.style.opacity = 1; fitZ(); };
  pre.src = src;
}
function fitZ() {
  if (!zst) return;
  const im = Z._img, W = innerWidth, H = innerHeight, ar = 1500 / 1062;
  const w = Math.min(W * .96, (H - 150) * ar); im.style.width = w + 'px'; im.style.height = w / ar + 'px';
  zst.s = 1; zst.x = (W - w) / 2; zst.y = (H - w / ar) / 2; applyZ(true);
}
function applyZ(anim) {
  const im = Z._img; im.style.transition = anim ? 'transform .38s cubic-bezier(.2,.8,.2,1),opacity .3s' : 'opacity .3s';
  im.style.transform = `translate(${zst.x}px,${zst.y}px) scale(${zst.s})`;
}
function zoomBy(f, cx = innerWidth / 2, cy = innerHeight / 2, anim = true) {
  if (!zst) return;
  const s1 = Math.max(1, Math.min(7, zst.s * f)), k = s1 / zst.s;
  if (s1 === 1) { fitZ(); return; }
  zst.x = cx - (cx - zst.x) * k; zst.y = cy - (cy - zst.y) * k; zst.s = s1; applyZ(anim);
}
function zoomStep(d) { if (!zst) return; const p = Math.max(1, Math.min(st.n, zst.p + d)); if (p === zst.p) return; zst.p = p; loadZ(); buzz(5); }
function zoomClose() { if (!Z) return; Z.classList.remove('vis'); setTimeout(() => Z.classList.remove('on'), 360); zst = null; }
function bindZoom() {
  const P = new Map(); let last = null, lastTap = 0;
  Z.addEventListener('wheel', e => { e.preventDefault(); zoomBy(Math.exp(-e.deltaY * .0018), e.clientX, e.clientY, false); }, { passive: false });
  Z.addEventListener('pointerdown', e => {
    if (e.target.closest('button') || !zst) return;
    Z.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); last = null;
    const now = performance.now();
    if (P.size === 1 && now - lastTap < 300) { zst.s > 1.2 ? fitZ() : zoomBy(2.8, e.clientX, e.clientY); lastTap = 0; } else lastTap = now;
  });
  Z.addEventListener('pointermove', e => {
    if (!P.has(e.pointerId) || !zst) return;
    P.set(e.pointerId, [e.clientX, e.clientY]);
    const pts = [...P.values()];
    if (pts.length === 1) {
      const [x, y] = pts[0];
      if (last && last.n === 1) { zst.x += x - last.x; zst.y += y - last.y; applyZ(false); }
      last = { n: 1, x, y };
    } else {
      const [a, b] = pts, cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (last && last.n === 2) { zst.x += cx - last.cx; zst.y += cy - last.cy; zoomBy(d / last.d, cx, cy, false); }
      last = { n: 2, cx, cy, d };
    }
  });
  const up = e => { P.delete(e.pointerId); last = null; };
  Z.addEventListener('pointerup', up); Z.addEventListener('pointercancel', up);
  addEventListener('resize', () => zst && fitZ());
}
export function openBook(key, title, sub, ar, from, onClose) {
  setup();
  const n = BOOKS[key]; if (!n) return;
  st = { key, n, cur: 0, onClose };
  root._title.innerHTML = `${title}<small>${sub}<span class="ar">${ar || ''}</span></small>`;
  root._hint.classList.remove('gone');
  root.classList.add('on'); root._load.style.opacity = 1; buzz(10);
  layout();
  const r = from ? from.getBoundingClientRect() : null;
  const ox = r ? r.left + r.width / 2 - innerWidth / 2 : 0, oy = r ? r.top + r.height / 2 - innerHeight / 2 : 160;
  book.getAnimations().forEach(a => a.cancel());
  book.style.opacity = 0;
  let done = 0; const need = Math.min(n, 4);
  const ready = () => {
    if (!st) return;
    root._load.style.opacity = 0; book.style.opacity = 1;
    // springs out of the card, tilted like a book being picked up, then lands flat
    book.animate([
      { transform: `translate(${ox}px,${oy}px) scale(.16) rotateX(48deg) rotateZ(-10deg)`, opacity: 0 },
      { transform: 'translate(0,-18px) scale(1.03) rotateX(10deg) rotateZ(1deg)', opacity: 1, offset: .62 },
      { transform: 'translate(0,4px) scale(.995) rotateX(-2deg)', offset: .84 },
      { transform: 'none', opacity: 1 }], { duration: 1150, easing: 'cubic-bezier(.2,.75,.25,1)' });
    setTimeout(() => st && st.cur === 0 && turn(1), 1250);   // the cover opens by itself
  };
  for (let i = 1; i <= n; i++) { const im = new Image(); im.onload = im.onerror = () => { if (++done === need) ready(); }; im.src = img(key, i); }
}
export function closeBook() {
  if (!st) return;
  if (zst) zoomClose();
  const cb = st.onClose; st = null;
  const a = book.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(60px) scale(.82) rotateX(24deg)', opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
  root.classList.remove('on'); buzz(8);
  setTimeout(() => { book.innerHTML = ''; a.cancel(); book.style.opacity = 0; }, 600);
  cb && cb();
}
export function bookOpen() { return !!st; }
