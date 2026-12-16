// Jacaranda 1 — flip-book reader for the bloc catalogues (no dependencies)
// Real page turns: leaves hinge on the spine with perspective, shading that follows the fold,
// stacked paper edges, drag / swipe / click / keyboard, opening & closing animations.
const BOOKS = { A: 10, B: 10, C: 14, D: 12, E: 12, F: 14, G: 10, H: 10, general: 13 };
const css = `
#bk{position:fixed;inset:0;z-index:20;display:grid;place-items:center;pointer-events:none;visibility:hidden}
#bk.on{pointer-events:auto;visibility:visible}
#bk .bk-bg{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 45%,rgba(18,58,124,.82),rgba(11,37,82,.94) 70%);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);opacity:0;transition:opacity .6s ease}
#bk.on .bk-bg{opacity:1}
#bk .bk-top{position:absolute;left:0;right:0;top:max(16px,env(safe-area-inset-top));display:flex;justify-content:space-between;align-items:center;padding:0 max(3vw,18px);color:#fff;opacity:0;transform:translateY(-10px);transition:opacity .5s .35s ease,transform .6s .35s cubic-bezier(.2,.7,.2,1)}
#bk.on .bk-top{opacity:1;transform:none}
#bk .bk-t{font:300 26px/1 "Inter Tight",system-ui;letter-spacing:-.02em;text-transform:uppercase}
#bk .bk-t b{font-weight:300;color:#9cc0ee}
#bk .bk-t small{display:block;margin-top:6px;font:400 10.5px "JetBrains Mono",monospace;letter-spacing:.12em;color:rgba(255,255,255,.65)}
#bk .bk-t .ar{font:500 14px Tajawal,system-ui;letter-spacing:0;color:#9cc0ee;margin-left:8px}
#bk .bk-x{width:44px;height:44px;border:1px solid rgba(156,192,238,.5);background:rgba(11,37,82,.4);color:#fff;font-size:20px;cursor:pointer;transition:background .2s,transform .3s}
#bk .bk-x:hover{background:#9cc0ee;color:#0b2552;transform:rotate(90deg)}
#bk .bk-stage{position:relative;perspective:2600px;perspective-origin:50% 40%}
#bk .bk-book{position:relative;transform-style:preserve-3d;transition:transform .9s cubic-bezier(.2,.75,.2,1),opacity .5s ease}
#bk .bk-book.closed{opacity:0}
#bk .bk-spread{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .8s cubic-bezier(.3,.7,.2,1)}
#bk .bk-base{position:absolute;top:0;bottom:0;background:#f4f6fa;box-shadow:0 30px 70px rgba(0,0,0,.45),0 8px 18px rgba(0,0,0,.25)}
#bk .leaf{position:absolute;top:0;height:100%;transform-style:preserve-3d;transform-origin:0 50%;transition:transform .95s cubic-bezier(.33,.08,.25,1);will-change:transform;cursor:grab}
#bk .leaf.drag{transition:none;cursor:grabbing}
#bk .face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;background:#fff center/cover no-repeat;overflow:hidden}
#bk .face.back{transform:rotateY(180deg)}
#bk .face::after{content:"";position:absolute;inset:0;pointer-events:none;opacity:var(--sh,0);transition:opacity .95s ease}
#bk .face.front::after{background:linear-gradient(90deg,rgba(0,0,0,.28),rgba(0,0,0,.05) 18%,rgba(255,255,255,.08) 55%,rgba(0,0,0,.12))}
#bk .face.back::after{background:linear-gradient(270deg,rgba(0,0,0,.28),rgba(0,0,0,.05) 18%,rgba(255,255,255,.08) 55%,rgba(0,0,0,.12))}
#bk .face .gut{position:absolute;top:0;bottom:0;width:7%;pointer-events:none}
#bk .face.front .gut{left:0;background:linear-gradient(90deg,rgba(0,0,0,.22),transparent)}
#bk .face.back .gut{right:0;background:linear-gradient(270deg,rgba(0,0,0,.22),transparent)}
#bk .face.blank{background:linear-gradient(135deg,#f7f8fb,#e9eef6)}
#bk .edge{position:absolute;top:2px;bottom:2px;width:0;pointer-events:none;transition:all .6s ease}
#bk .bk-nav{position:absolute;bottom:max(18px,env(safe-area-inset-bottom));left:50%;transform:translate(-50%,10px);display:flex;align-items:center;gap:10px;opacity:0;transition:opacity .5s .45s ease,transform .6s .45s cubic-bezier(.2,.7,.2,1)}
#bk.on .bk-nav{opacity:1;transform:translate(-50%,0)}
#bk .bk-nav button{height:42px;min-width:42px;padding:0 14px;border:1px solid rgba(156,192,238,.55);background:rgba(11,37,82,.45);color:#fff;font:500 10.5px "JetBrains Mono",monospace;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;transition:background .2s,color .2s}
#bk .bk-nav button:hover:not(:disabled){background:#9cc0ee;color:#0b2552}
#bk .bk-nav button:disabled{opacity:.35;cursor:default}
#bk .bk-pg{font:400 11px "JetBrains Mono",monospace;letter-spacing:.12em;color:#9cc0ee;min-width:86px;text-align:center;font-variant-numeric:tabular-nums}
#bk .bk-dots{position:absolute;bottom:calc(max(18px,env(safe-area-inset-bottom)) + 54px);left:50%;transform:translateX(-50%);display:flex;gap:6px;opacity:0;transition:opacity .5s .55s}
#bk.on .bk-dots{opacity:1}
#bk .bk-dots i{width:6px;height:6px;border-radius:50%;background:rgba(156,192,238,.35);cursor:pointer;transition:background .3s,transform .3s}
#bk .bk-dots i.on{background:#9cc0ee;transform:scale(1.5)}
#bk .bk-load{position:absolute;inset:0;display:grid;place-items:center;color:#9cc0ee;font:400 11px "JetBrains Mono",monospace;letter-spacing:.14em;text-transform:uppercase;pointer-events:none;transition:opacity .4s}
#bk .bk-hint{position:absolute;bottom:calc(max(18px,env(safe-area-inset-bottom)) + 78px);left:50%;transform:translateX(-50%);font:400 10px "JetBrains Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.55);opacity:0;transition:opacity .6s 1.2s;white-space:nowrap}
#bk.on .bk-hint{opacity:1}
#bk .bk-glow{position:absolute;left:50%;top:50%;width:70vmin;height:70vmin;transform:translate(-50%,-50%);background:radial-gradient(circle,rgba(156,192,238,.25),transparent 65%);pointer-events:none;opacity:0;transition:opacity 1s .2s}
#bk.on .bk-glow{opacity:1}
@media(max-width:640px){#bk .bk-t{font-size:20px}#bk .bk-t .ar{display:block;margin:4px 0 0}#bk .bk-nav button.wide{display:none}}
#bk .bk-rot{display:none;position:absolute;top:calc(max(16px,env(safe-area-inset-top)) + 78px);left:50%;transform:translateX(-50%);font:400 10px "JetBrains Mono",monospace;letter-spacing:.1em;text-transform:uppercase;color:#9cc0ee;white-space:nowrap}
@media(orientation:portrait) and (max-width:640px){#bk .bk-rot{display:block}}
@media(prefers-reduced-motion:reduce){#bk .leaf,#bk .bk-book,#bk .bk-spread{transition-duration:.01s!important}}
`;
let root, stage, book, spread, base, leaves = [], st = null;
let audio = null;
function whoosh() {                        // soft paper sound, synthesised
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const n = audio.sampleRate * .32, b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) { const t = i / n; d[i] = (Math.random() * 2 - 1) * Math.pow(Math.sin(Math.PI * t), 1.6) * (1 - t * .5); }
    const s = audio.createBufferSource(); s.buffer = b;
    const f = audio.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = .6;
    const g = audio.createGain(); g.gain.value = .11;
    s.connect(f).connect(g).connect(audio.destination); s.start();
  } catch (e) {}
}
function el(tag, cls, parent, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }
function setup() {
  if (root) return;
  el('style', null, document.head, css);
  root = el('div', '', document.body); root.id = 'bk'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
  el('div', 'bk-bg', root); el('div', 'bk-glow', root);
  const top = el('div', 'bk-top', root);
  root._title = el('div', 'bk-t', top);
  const x = el('button', 'bk-x', top, '×'); x.setAttribute('aria-label', 'Fermer le catalogue'); x.onclick = () => closeBook();
  stage = el('div', 'bk-stage', root);
  book = el('div', 'bk-book closed', stage);
  root._load = el('div', 'bk-load', root, 'Ouverture du catalogue…');
  root._dots = el('div', 'bk-dots', root);
  el('div', 'bk-rot', root, '⟲ Tournez le téléphone pour agrandir');
  root._hint = el('div', 'bk-hint', root, matchMedia('(pointer:coarse)').matches ? 'Glissez ou touchez la page pour tourner' : 'Glissez la page · ← → · Échap pour fermer');
  const nav = el('div', 'bk-nav', root);
  root._first = el('button', 'wide', nav, 'Début'); root._first.onclick = () => goTo(0);
  root._prev = el('button', '', nav, '←'); root._prev.onclick = () => turn(-1); root._prev.setAttribute('aria-label', 'Page précédente');
  root._pg = el('span', 'bk-pg', nav);
  root._next = el('button', '', nav, '→'); root._next.onclick = () => turn(1); root._next.setAttribute('aria-label', 'Page suivante');
  root._close = el('button', 'wide', nav, 'Retour à la maquette'); root._close.onclick = () => closeBook();
  addEventListener('keydown', e => {
    if (!st) return;
    if (e.key === 'Escape') closeBook();
    if (e.key === 'ArrowRight') turn(1);
    if (e.key === 'ArrowLeft') turn(-1);
  });
  addEventListener('resize', () => st && layout());
}
function layout() {
  const single = innerWidth / innerHeight < 1.25;
  const availW = innerWidth * (single ? .92 : .94), availH = innerHeight - (innerWidth < 640 ? 190 : 210);
  const ar = 1500 / 1062;                                  // landscape A4 pages
  let pw = single ? Math.min(availW, availH * ar) : Math.min(availW / 2, availH * ar);
  const ph = pw / ar;
  st.single = single; st.pw = pw; st.ph = ph;
  stage.style.width = (single ? pw : pw * 2) + 'px'; stage.style.height = ph + 'px'; stage.style.marginTop = '-10px';
  book.style.width = stage.style.width; book.style.height = ph + 'px';
  build();
}
function img(k, i) { return `books/${k}/${String(i).padStart(2, '0')}.jpg?v=3`; }
function build() {
  book.innerHTML = ''; leaves = [];
  const { n, key, single, pw } = st;
  spread = el('div', 'bk-spread', book);
  base = el('div', 'bk-base', spread);
  // leaves: in spread mode each leaf carries two pages (front = odd, back = even); in single mode one page per leaf
  const L = single ? n : Math.ceil(n / 2);
  for (let k = 0; k < L; k++) {
    const lf = el('div', 'leaf', spread);
    lf.style.width = pw + 'px'; lf.style.left = (single ? 0 : pw) + 'px';
    const f = el('div', 'face front', lf); const b = el('div', 'face back', lf);
    const pf = single ? k + 1 : 2 * k + 1, pb = single ? null : 2 * k + 2;
    f.style.backgroundImage = `url(${img(key, pf)})`; el('i', 'gut', f);
    if (pb && pb <= n) { b.style.backgroundImage = `url(${img(key, pb)})`; el('i', 'gut', b); } else b.classList.add('blank');
    lf._k = k; leaves.push(lf); bindDrag(lf);
  }
  st.L = L;
  const dots = root._dots; dots.innerHTML = '';
  for (let k = 0; k <= L; k++) { const d = el('i', '', dots); d.onclick = () => goTo(k); }
  render(true);
}
function render(instant) {
  const { cur, L, single, pw } = st;
  leaves.forEach((lf, k) => {
    const flipped = k < cur;
    if (instant) lf.style.transition = 'none';
    lf.style.transform = `translateZ(${flipped ? (k + 1) * .5 : (L - k) * .5}px) rotateY(${flipped ? -180 : 0}deg)`;
    lf.style.zIndex = flipped ? k + 1 : L - k + 1;
    lf.querySelectorAll('.face').forEach(f => f.style.setProperty('--sh', 0));
    if (single) lf.style.opacity = flipped ? 0 : 1;
    else lf.style.visibility = (k === cur - 1 || k === cur || (lf._busy || 0) > performance.now()) ? 'visible' : 'hidden';
    if (instant) { lf.offsetWidth; lf.style.transition = ''; }
  });
  // centre the closed book on its cover, open book on the spread; paper stacks on each side
  let shift = 0;
  if (!single) shift = cur === 0 ? -pw / 2 : (cur >= L ? pw / 2 : 0);
  spread.style.transform = `translateX(${shift}px)`;
  base.style.left = (single ? 0 : (cur === 0 ? pw : 0)) + 'px';
  base.style.width = (single ? pw : (cur === 0 || cur >= L ? pw : pw * 2)) + 'px';
  base.style.boxShadow = `0 30px 70px rgba(0,0,0,.45),0 8px 18px rgba(0,0,0,.25),${Math.min(8, L - cur)}px 0 0 -1px #e2e7ef,${-Math.min(8, cur)}px 0 0 -1px #e2e7ef`;
  const pages = single ? `${String(cur + 1).padStart(2, '0')} / ${String(st.n).padStart(2, '0')}` :
    cur === 0 ? `Couverture` : cur >= L ? `Dos` : `${String(2 * cur).padStart(2, '0')}–${String(Math.min(st.n, 2 * cur + 1)).padStart(2, '0')} / ${String(st.n).padStart(2, '0')}`;
  root._pg.textContent = pages;
  root._prev.disabled = cur <= 0; root._next.disabled = cur >= (single ? L - 1 : L);
  [...root._dots.children].forEach((d, k) => d.classList.toggle('on', k === cur));
}
function turn(dir) {
  if (!st) return;
  const max = st.single ? st.L - 1 : st.L;
  const nc = Math.max(0, Math.min(max, st.cur + dir));
  if (nc === st.cur) return;
  const lf = leaves[dir > 0 ? st.cur : nc];
  lf.style.zIndex = 999; lf._busy = performance.now() + 1000;
  // the leaves revealed by this turn must be visible during the animation
  [st.cur - 1, st.cur, st.cur + 1, nc - 1, nc].forEach(k => leaves[k] && (leaves[k].style.visibility = 'visible'));                                    // lift the turning leaf above the stack
  // fold shading peaks mid-turn
  const faces = lf.querySelectorAll('.face'); faces.forEach(f => f.style.setProperty('--sh', 1));
  setTimeout(() => faces.forEach(f => f.style.setProperty('--sh', 0)), 480);
  if (st.single) { lf.style.opacity = 1; }
  st.cur = nc; whoosh();
  // transform with a slight lift while turning
  lf.style.transform = `translateZ(${(st.L + 2) * .5 + 6}px) rotateY(${dir > 0 ? -180 : 0}deg)`;
  setTimeout(() => st && render(false), 950);
  updateMeta();
}
function goTo(k) {
  if (!st || k === st.cur) return;
  const dir = k > st.cur ? 1 : -1; let steps = Math.abs(k - st.cur), i = 0;
  const t = setInterval(() => { turn(dir); if (++i >= steps) clearInterval(t); }, 170);
}
function updateMeta() {
  const { cur, L, single } = st;
  root._prev.disabled = cur <= 0; root._next.disabled = cur >= (single ? L - 1 : L);
  [...root._dots.children].forEach((d, k) => d.classList.toggle('on', k === cur));
  let shift = 0;
  if (!single) shift = cur === 0 ? -st.pw / 2 : (cur >= L ? st.pw / 2 : 0);
  spread.style.transform = `translateX(${shift}px)`;
}
function bindDrag(lf) {
  let x0 = null, startAng = 0, ang = 0, moved = false;
  lf.addEventListener('pointerdown', e => {
    if (!st) return;
    const k = lf._k, flipped = k < st.cur;
    if (!(k === st.cur || k === st.cur - 1)) return;       // only the visible leaves
    x0 = e.clientX; startAng = flipped ? -180 : 0; ang = startAng; moved = false;
    lf.setPointerCapture(e.pointerId); lf.classList.add('drag'); lf.style.zIndex = 999;
  });
  lf.addEventListener('pointermove', e => {
    if (x0 == null) return;
    const dx = e.clientX - x0; if (Math.abs(dx) > 4) moved = true;
    ang = Math.max(-180, Math.min(0, startAng + dx / st.pw * 180 * (st.single ? 1.2 : 1)));
    lf.style.transform = `translateZ(${(st.L + 2) * .5 + 6}px) rotateY(${ang}deg)`;
    const sh = Math.sin(-ang * Math.PI / 180); lf.querySelectorAll('.face').forEach(f => f.style.setProperty('--sh', sh));
  });
  const end = e => {
    if (x0 == null) return; x0 = null; lf.classList.remove('drag');
    const k = lf._k;
    if (!moved) {                                           // a tap turns the page
      if (k === st.cur) turn(1); else turn(-1);
      return;
    }
    if (startAng === 0 && ang < -60) turn(1);
    else if (startAng === -180 && ang > -120) turn(-1);
    else render(false);
  };
  lf.addEventListener('pointerup', end); lf.addEventListener('pointercancel', end);
}
export function openBook(key, title, sub, ar, from, onClose) {
  setup();
  const n = BOOKS[key]; if (!n) return;
  st = { key, n, cur: 0, onClose };
  root._title.innerHTML = `${title}<small>${sub}<span class="ar">${ar || ''}</span></small>`;
  root.classList.add('on'); root._load.style.opacity = 1;
  layout();
  // the book grows out of the bloc card, tilted, then settles flat
  const r = from ? from.getBoundingClientRect() : null;
  const cx = innerWidth / 2, cy = innerHeight / 2;
  const ox = r ? r.left + r.width / 2 - cx : 0, oy = r ? r.top + r.height / 2 - cy : 160;
  book.style.transition = 'none';
  book.style.transform = `translate(${ox}px,${oy}px) scale(.18) rotateX(38deg) rotateZ(-8deg)`;
  book.classList.add('closed'); book.offsetWidth;
  // preload this book's pages, then open
  let done = 0; const need = Math.min(n, 4);
  const ready = () => {
    root._load.style.opacity = 0; book.style.transition = ''; book.classList.remove('closed');
    book.style.transform = 'none';
    setTimeout(() => st && st.cur === 0 && turn(1), 1050);   // the cover opens by itself
  };
  for (let i = 1; i <= n; i++) { const im = new Image(); im.onload = im.onerror = () => { if (++done === need) ready(); }; im.src = img(key, i); }
}
export function closeBook() {
  if (!st) return;
  const cb = st.onClose;
  book.style.transform = 'translateY(40px) scale(.86) rotateX(20deg)'; book.classList.add('closed');
  root.classList.remove('on');
  setTimeout(() => { book.innerHTML = ''; }, 700);
  st = null; cb && cb();
}
export function bookOpen() { return !!st; }
