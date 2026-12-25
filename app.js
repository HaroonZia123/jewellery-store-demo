{
const $ = s => document.querySelector(s);
const eur = n => new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Add ?name=Shop+Name to the link to show the demo under another name. */
const brand = (new URLSearchParams(location.search).get('name') || 'Ottoline').slice(0, 28);
document.querySelectorAll('[data-brand]').forEach(e => { e.textContent = brand; });

/* ---------- designer options ---------- */
const metals = { yellow: ['Yellow gold', '#e2b252', 690], rose: ['Rose gold', '#dfa186', 690], platinum: ['Platinum', '#c9ccd2', 940] };
const stones = { diamond: ['Diamond', '#eef4f8', 980], sapphire: ['Sapphire', '#2348a8', 640], emerald: ['Emerald', '#0f7a4c', 760], ruby: ['Ruby', '#b3123a', 820] };
const cuts = {
  round: ['Round', '<circle cx="14" cy="14" r="11"/><path d="M14 7l5 2 2 5-2 5-5 2-5-2-2-5 2-5z"/>'],
  oval: ['Oval', '<ellipse cx="14" cy="14" rx="12" ry="9"/><path d="M14 8.500l6 2 2 3.500-2 3.500-6 2-6-2-2-3.500 2-3.500z"/>'],
  cushion: ['Cushion', '<rect x="3.500" y="3.500" width="21" height="21" rx="7"/><path d="M14 8l4.500 1.500L20 14l-1.500 4.500L14 20l-4.500-1.500L8 14l1.500-4.500z"/>'],
  emerald: ['Emerald', '<path d="M7 5h14l4 4v10l-4 4H7l-4-4V9z"/><path d="M9.500 9h9l2.500 2.500v5L18.500 19h-9L7 16.500v-5z"/>']
};
const radio = (name, map, art) => Object.entries(map).map(([k, v], i) =>
  `<label><input type="radio" name="${name}" value="${k}"${i ? '' : ' checked'}>${art(v)}${v[0]}</label>`).join('');
$('#fMetal').innerHTML = radio('metal', metals, v => `<i class="sw" style="background:linear-gradient(135deg,#fff8 0 30%,#0000 60%),${v[1]}"></i>`);
$('#fStone').innerHTML = radio('stone', stones, v => `<i class="sw" style="background:linear-gradient(135deg,#fffc 0 22%,#0000 55%),${v[1]}"></i>`);
$('#fCut').innerHTML = radio('cut', cuts, v => `<svg viewBox="0 0 28 28" aria-hidden="true">${v[1]}</svg>`);
$('#ringSize').innerHTML = Array.from({ length: 21 }, (_, i) => `<option${i === 6 ? ' selected' : ''}>${46 + i}</option>`).join('');

const form = $('#designer');
const pick = n => form.querySelector(`[name=${n}]:checked`).value;
const gemSize = ct => 3.25 * Math.cbrt(ct) / 8.5;
function design() {
  const d = { metal: pick('metal'), stone: pick('stone'), cut: pick('cut'), ct: +$('#carat').value, mm: +$('#band').value, pave: $('#pave').checked, text: $('#engrave').value.trim(), size: $('#ringSize').value };
  d.price = Math.round((metals[d.metal][2] + (d.mm - 1.6) * 95 + stones[d.stone][2] * Math.pow(d.ct, 1.55) + (d.pave ? 420 : 0) + (d.text ? 35 : 0)) / 5) * 5;
  return d;
}

/* ---------- live ring ---------- */
const cv = $('#ring'), hero = window.Jewel && Jewel.create(cv);
const velvet = { bgA: [.235, .035, .095], bgB: [.36, .075, .165], glow: .42 };
let yaw = -.55, pitch = .40, aim = .40, vel = 0, drag = null, hold = false, seen = true, dirty = true, q = Math.min(devicePixelRatio || 1, 1.6), last = 0, slow = 0, d = design();
function paint() {
  const w = cv.clientWidth, h = cv.clientHeight, wide = w > 980;
  const g = gemSize(d.ct) / Math.sqrt(d.cut === 'oval' || d.cut === 'emerald' ? 1.25 : 1);
  hero.draw({
    w: Math.max(2, Math.round(w * q)), h: Math.max(2, Math.round(h * q)), yaw, pitch, dist: wide ? 9.6 : 10.2, tgt: [0, .22, 0],
    shift: wide ? [-(Math.min(.46, 330 / h)), -.13] : [0, -.34], metal: d.metal, stone: d.stone, cut: d.cut, g, band: d.mm / 17, th: .068,
    paveN: d.pave ? 54 : 0, paveA: 13, paveS: Math.min(.052, d.mm / 17 * .62), text: d.text, ...velvet
  });
}
function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(60, t - last); last = t;
  if (!seen) return;
  if (!drag) { yaw += vel; vel *= .94; if (!still && !hold && Math.abs(vel) < .002) yaw += dt * .00028; }
  if (Math.abs(aim - pitch) > .001) { pitch += (aim - pitch) * .09; dirty = true; }
  if (dirty || !still || drag || Math.abs(vel) > .0005) { paint(); dirty = false; }
  slow = dt > 30 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 24 && q > .7) { q *= .82; slow = 0; }
}
if (hero) {
  requestAnimationFrame(loop);
  const io = new IntersectionObserver(e => { seen = e[0].isIntersecting; }); io.observe(cv);
  const ro = new ResizeObserver(() => { dirty = true; }); ro.observe(cv);
  cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (!drag) return; const dx = (e.clientX - drag[0]) * .008, dy = (e.clientY - drag[1]) * .006;
    yaw -= dx; vel = -dx; aim = pitch = Math.max(-.02, Math.min(1.25, pitch + dy)); drag = [e.clientX, e.clientY];
  });
  ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => { drag = null; }));
  cv.addEventListener('keydown', e => {
    const k = { ArrowLeft: [.15, 0], ArrowRight: [-.15, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key];
    if (k) { e.preventDefault(); yaw += k[0]; aim = Math.max(-.02, Math.min(1.25, aim + k[1])); dirty = true; }
  });
  /* Look inside the band while the engraving is being typed. */
  $('#engrave').addEventListener('focus', () => { hold = true; aim = .86; vel = 0; yaw = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2 - .12; });
  $('#engrave').addEventListener('blur', () => { hold = false; aim = .40; });
} else { $('#hint').textContent = 'Your browser cannot show the live ring, but every option below still works.'; }

function refresh() {
  d = design(); dirty = true;
  $('#caratOut').textContent = d.ct.toFixed(1) + ' ct'; $('#bandOut').textContent = d.mm.toFixed(1) + ' mm'; $('#price').textContent = eur(d.price);
  cv.setAttribute('aria-label', `${metals[d.metal][0]} ring with a ${d.ct.toFixed(1)} carat ${cuts[d.cut][0].toLowerCase()} ${stones[d.stone][0].toLowerCase()}`);
}
form.addEventListener('input', refresh); refresh();

/* ---------- ready-made pieces ---------- */
const pale = { bgA: [.955, .932, .938], bgB: [.905, .872, .882], glow: .04 };
const P = [
  { n: 'Ada', k: 'Rings', t: 'Round diamond solitaire', metal: 'yellow', stone: 'Diamond, 0.7 ct', p: 1480, s: 3, a: { stone: 'diamond', cut: 'round', g: .34, band: .12, yaw: -.6, pitch: .5 } },
  { n: 'Noor', k: 'Rings', t: 'Oval sapphire ring', metal: 'platinum', stone: 'Sapphire, 1.2 ct', p: 1920, s: 2, a: { stone: 'sapphire', cut: 'oval', g: .35, band: .12, yaw: .5, pitch: .55 } },
  { n: 'Vera', k: 'Earrings', t: 'Diamond studs', metal: 'yellow', stone: 'Diamonds, 1.0 ct pair', p: 940, s: 6, a: { mode: 2, stone: 'diamond', cut: 'round', g: .5, pitch: 1.12, yaw: .1, dist: 9, tgt: [0, 0, 0] } },
  { n: 'Mina', k: 'Necklaces', t: 'Ruby pendant', metal: 'yellow', stone: 'Ruby, 0.8 ct', p: 760, s: 4, a: { mode: 1, stone: 'ruby', cut: 'cushion', g: .46, pitch: 1.18, dist: 9.4, tgt: [0, 0, -.5] } },
  { n: 'Tess', k: 'Rings', t: 'Emerald-cut ring, pavé band', metal: 'yellow', stone: 'Emerald, 1.1 ct', p: 2240, s: 1, a: { stone: 'emerald', cut: 'emerald', g: .34, band: .13, paveN: 54, paveA: 13, paveS: .05, yaw: -.45, pitch: .6 } },
  { n: 'Rhea', k: 'Earrings', t: 'Everyday hoops', metal: 'yellow', stone: 'No stone', p: 540, s: 9, a: { mode: 3, R: .62, band: .075, th: .055, yaw: .15, pitch: .42, dist: 6.4, tgt: [0, 0, 0] } },
  { n: 'Ines', k: 'Rings', t: 'Full pavé band', metal: 'rose', stone: 'Diamonds, 0.6 ct total', p: 1150, s: 3, a: { band: .1, paveN: 44, paveA: 22, paveS: .064, yaw: .7, pitch: .5, dist: 7.6, tgt: [0, 0, 0] } },
  { n: 'Lou', k: 'Necklaces', t: 'Diamond drop', metal: 'platinum', stone: 'Diamond, 0.5 ct', p: 890, s: 5, a: { mode: 1, stone: 'diamond', cut: 'round', g: .42, pitch: 1.18, dist: 9.4, tgt: [0, 0, -.5] } },
  { n: 'Maud', k: 'Bracelets', t: 'Line bracelet', metal: 'platinum', stone: 'Diamonds, 3.0 ct total', p: 2850, s: 1, a: { R: 1.25, band: .06, th: .04, paveN: 62, paveA: 31, paveS: .061, yaw: .5, pitch: .72, dist: 9.6, tgt: [0, 0, 0] } },
  { n: 'Iris', k: 'Earrings', t: 'Sapphire studs', metal: 'platinum', stone: 'Sapphires, 0.9 ct pair', p: 680, s: 4, a: { mode: 2, stone: 'sapphire', cut: 'cushion', g: .47, pitch: 1.12, yaw: .1, dist: 9, tgt: [0, 0, 0] } },
  { n: 'Cleo', k: 'Rings', t: 'Plain band, 4 mm', metal: 'platinum', stone: 'No stone', p: 820, s: 7, a: { band: .235, th: .075, yaw: .75, pitch: .48, dist: 7.6, tgt: [0, 0, 0] } },
  { n: 'Olga', k: 'Bracelets', t: 'Solid bangle', metal: 'yellow', stone: 'No stone', p: 1290, s: 2, a: { R: 1.25, band: .09, th: .055, yaw: .55, pitch: .66, dist: 9.6, tgt: [0, 0, 0] } }
];
P.forEach((x, i) => { x.id = 'p' + i; });

const pics = {};
function shoot() {
  const c = document.createElement('canvas'), r = window.Jewel && Jewel.create(c);
  if (!r) return;
  let i = 0;
  (function next() {
    const x = P[i++]; if (!x) { r.free(); return; }
    r.draw({ w: 960, h: 960, dist: 8, metal: x.metal, ...pale, ...x.a });
    const s = document.createElement('canvas'); s.width = s.height = 520;
    const cx = s.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(c, 0, 0, 520, 520);
    pics[x.id] = s.toDataURL('image/jpeg', .9);
    document.querySelectorAll(`[data-pic="${x.id}"]`).forEach(e => { e.src = pics[x.id]; });
    setTimeout(next, 16);
  })();
}
const blank = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
let kind = 'All';
$('#kinds').innerHTML = ['All', 'Rings', 'Necklaces', 'Earrings', 'Bracelets'].map(k => `<button type="button" data-k="${k}" aria-pressed="${k === 'All'}">${k}</button>`).join('');
function list() {
  const m = $('#fmetal2').value, s = $('#sort').value;
  let L = P.filter(x => (kind === 'All' || x.k === kind) && (!m || x.metal === m));
  if (s) L = [...L].sort((a, b) => s === 'up' ? a.p - b.p : b.p - a.p);
  $('#grid').innerHTML = L.map(x => `<li><button type="button" class="pic" data-view="${x.id}" aria-label="View ${x.n}, ${x.t}"><img data-pic="${x.id}" src="${pics[x.id] || blank}" alt="">${x.s === 1 ? '<span class="tag">Last one</span>' : x.s === 0 ? '<span class="tag">Sold out</span>' : ''}</button>
    <div><h3>${x.n}</h3><p>${x.t}, ${metals[x.metal][0].toLowerCase()}</p></div><div class="row"><b>${eur(x.p)}</b><button type="button" class="ghost" data-add="${x.id}"${x.s ? '' : ' disabled'}>${x.s ? 'Add to bag' : 'Sold out'}</button></div></li>`).join('');
  $('#empty').hidden = L.length > 0;
}
$('#kinds').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; kind = b.dataset.k; $('#kinds').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); list(); });
['#fmetal2', '#sort'].forEach(s => $(s).addEventListener('change', list));
list(); setTimeout(shoot, 250);

/* ---------- bag ---------- */
const bag = [];
function showBag() {
  const n = bag.reduce((a, b) => a + b.qty, 0), sum = bag.reduce((a, b) => a + b.qty * b.price, 0);
  $('#bagCount').textContent = n; $('#bagTotal').textContent = eur(sum); $('#checkout').disabled = !n; $('#coMsg').textContent = '';
  $('#ship').textContent = !n ? '' : sum >= 500 ? 'Insured delivery is free on this order.' : `Add ${eur(500 - sum)} more for free insured delivery.`;
  const ul = $('#bagList'); ul.textContent = '';
  if (!n) { const li = document.createElement('li'); li.style.display = 'block'; li.textContent = 'Your bag is empty. Design a ring or pick a ready-made piece.'; ul.append(li); return; }
  bag.forEach((x, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<img alt="" src="${x.img || blank}"><div><b></b><p></p><div class="qty"><button type="button" data-q="-1" aria-label="One fewer">−</button><span>${x.qty}</span><button type="button" data-q="1" aria-label="One more">+</button><b>${eur(x.price * x.qty)}</b></div></div>`;
    li.querySelector('b').textContent = x.name; li.querySelector('p').textContent = x.detail;
    li.addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (!b) return; x.qty = Math.min(x.max, x.qty + +b.dataset.q); if (x.qty < 1) bag.splice(i, 1); showBag(); });
    ul.append(li);
  });
}
function add(item) {
  const same = bag.find(b => b.key === item.key);
  if (same) same.qty = Math.min(same.max, same.qty + 1); else bag.push({ qty: 1, ...item });
  showBag(); if (!$('#bag').open) $('#bag').showModal();
}
form.addEventListener('submit', e => {
  e.preventDefault(); let img = '';
  if (hero) {
    const c = document.createElement('canvas'); c.width = c.height = 240; paint();
    const s = Math.min(cv.width, cv.height) * .82, wide = cv.clientWidth > 980, cx = cv.width / 2 - (wide ? Math.min(.46, 330 / cv.clientHeight) * cv.height / 2 : 0), cy = cv.height / 2 + cv.height * (wide ? .06 : .14);
    c.getContext('2d').drawImage(cv, cx - s / 2, cy - s / 2, s, s, 0, 0, 240, 240); img = c.toDataURL('image/jpeg', .85);
  }
  add({ key: JSON.stringify(d), max: 5, img, price: d.price, name: `Your ${cuts[d.cut][0].toLowerCase()} ${stones[d.stone][0].toLowerCase()} ring`, detail: [metals[d.metal][0], d.ct.toFixed(1) + ' ct', 'size ' + d.size, d.pave && 'pavé band', d.text && `engraved “${d.text}”`].filter(Boolean).join(', ') });
});
document.addEventListener('click', e => {
  const a = e.target.closest('[data-add]'), v = e.target.closest('[data-view]');
  if (a) { const x = P.find(p => p.id === a.dataset.add); if ($('#view').open) $('#view').close(); add({ key: x.id, max: x.s, img: pics[x.id], price: x.p, name: x.n, detail: `${x.t}, ${metals[x.metal][0].toLowerCase()}` }); }
  if (v) {
    const x = P.find(p => p.id === v.dataset.view);
    $('#viewBody').innerHTML = `<div class="pic"><img alt="${x.t}" src="${pics[x.id] || blank}"></div><div><h2 id="vName">${x.n}</h2><p>${x.t}</p><dl><div><dt>Metal</dt><dd>${metals[x.metal][0]}</dd></div><div><dt>Stone</dt><dd>${x.stone}</dd></div><div><dt>Availability</dt><dd>${x.s ? x.s + ' in stock, sent in 2 days' : 'Sold out, can be remade'}</dd></div></dl><div class="row"><b>${eur(x.p)}</b><button type="button" class="primary" data-add="${x.id}"${x.s ? '' : ' disabled'}>Add to bag</button></div></div>`;
    $('#view').showModal();
  }
});
$('#bagBtn').addEventListener('click', () => { showBag(); $('#bag').showModal(); });
$('#checkout').addEventListener('click', () => { $('#coMsg').textContent = 'This is where card, PayPal and Apple Pay would open. The demo stops here.'; });
showBag();

/* ---------- custom brief ---------- */
$('#bBudget').addEventListener('input', e => { $('#bBudgetOut').textContent = eur(e.target.value); });
$('#bFile').addEventListener('change', e => { const f = e.target.files[0], i = $('#bPrev'); i.hidden = !f; if (f) i.src = URL.createObjectURL(f); });
$('#brief').addEventListener('submit', e => {
  e.preventDefault();
  const bad = [['#bName', 'your name'], ['#bMail', 'a valid email address'], ['#bText', 'a line about the piece']].find(([s]) => !$(s).checkValidity());
  if (bad) { $('#bMsg').textContent = `Please add ${bad[1]}.`; $(bad[0]).focus(); return; }
  $('#bMsg').textContent = `Thank you. In the live shop this brief for ${$('#bPiece').value.toLowerCase()} would reach you by email with the picture attached. Nothing was sent from this demo.`;
});

/* ---------- ring size ---------- */
let sizeNow = 52;
function sizer() {
  const room = $('.rule').clientWidth - 40; $('#cardW').max = Math.max(200, Math.min(480, room));
  const w = +$('#cardW').value, mm = +$('#diam').value, ppm = w / 85.6, c = mm * Math.PI;
  $('#card').style.width = w + 'px'; $('#circle').style.width = $('#circle').style.height = mm * ppm + 'px';
  sizeNow = Math.round(c);
  const uk = Math.max(0, Math.round((c - 37.8) / 1.25 * 2) / 2), L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.min(25, Math.floor(uk))] + (uk % 1 ? '½' : '');
  const us = Math.round((mm - 11.63) / .8128 * 4) / 4;
  $('#sizes').innerHTML = [['EU', sizeNow], ['UK', L], ['US', us], ['Inside', mm.toFixed(1) + ' mm']].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
}
['#cardW', '#diam'].forEach(s => $(s).addEventListener('input', sizer)); addEventListener('resize', sizer); sizer();
$('#useSize').addEventListener('click', () => { $('#ringSize').value = Math.max(46, Math.min(66, sizeNow)); refresh(); $('#design').scrollIntoView(); });

/* ---------- owner view ---------- */
$('#ownerBtn').addEventListener('click', () => {
  $('#oRows').innerHTML = P.map(x => `<tr><td>${x.n}, ${x.t.toLowerCase()}</td><td><input type="number" min="1" step="10" value="${x.p}" data-o="${x.id}" data-f="p" aria-label="Price of ${x.n}"></td><td><input type="number" min="0" value="${x.s}" data-o="${x.id}" data-f="s" aria-label="Stock of ${x.n}"></td></tr>`).join('');
  $('#owner').showModal();
});
$('#oRows').addEventListener('input', e => { const x = P.find(p => p.id === e.target.dataset.o), v = Math.max(0, Math.round(+e.target.value || 0)); if (x) { x[e.target.dataset.f] = v; list(); } });
}
