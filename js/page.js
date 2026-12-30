// ===== Studio details: change these in one place =====
const STUDIO = { name: 'Your Studio', phone: '', whatsapp: '', email: '', address: '' };   // whatsapp: digits with country code, e.g. 91XXXXXXXXXX

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
$$('[data-name]').forEach(e => e.textContent = STUDIO.name); for (const k of ['phone', 'email', 'address']) if (STUDIO[k]) $(`[data-${k}]`).textContent = STUDIO[k];

// ---------------------------------------------------------------- content
const WORK = [['project-villa', 'Garden villa', 'Double-height living hall', 1], ['project-apartment', 'City apartment', 'Living room'], ['project-bedroom', 'Hillside suite', 'Main bedroom', 1], ['project-kitchen', 'Family kitchen', 'Kitchen and island'], ['project-cafe', 'Corner cafe', 'Counter and seating', 1], ['project-office', 'Boutique office', 'Reception']];
$('#rail').innerHTML = WORK.map(([f, a, b, w]) => `<figure class="${w ? 'wide' : 'tall'}"><div class="ph"><img src="assets/img/${f}.webp" alt="${a}: ${b.toLowerCase()}" loading="lazy" draggable="false"></div><figcaption><b>${a}</b><span>${b}</span></figcaption></figure>`).join('');
const MATL = [['Walnut', 'Warm, dark grain for joinery and tables.', 23, 20], ['Velvet', 'Deep petrol that shifts as light crosses it.', 70, 20], ['Limewash', 'Mineral paint with a soft, cloudy depth.', 50, 46], ['Linen', 'Undyed weave for curtains and bedding.', 22, 66], ['Brass', 'Brushed, and left to age by hand.', 48, 78], ['Marble', 'Strong veining for counters and islands.', 80, 70]];
$('#matList').innerHTML = MATL.map(m => `<li><b>${m[0]}</b><span>${m[1]}</span></li>`).join(''); $('#pins').innerHTML = MATL.map(m => `<button aria-label="${m[0]}" style="left:${m[2]}%;top:${m[3]}%"></button>`).join('');
const pickMat = i => { $$('#matList li').forEach((e, k) => e.classList.toggle('on', k === i)); $$('#pins button').forEach((e, k) => e.classList.toggle('on', k === i)); };
$$('#matList li').forEach((e, i) => { e.onclick = e.onpointerenter = () => pickMat(i); }); $$('#pins button').forEach((e, i) => { e.onclick = e.onpointerenter = e.onfocus = () => pickMat(i); }); pickMat(2);
const SVC = [['Full home interiors', 'Design, joinery, furniture and styling for the whole home, handed over ready to live in.', 'project-villa'], ['Modular kitchens', 'Layouts planned around how you cook, with storage for everything you own.', 'project-kitchen'], ['Offices and reception', 'Workspaces that say who you are before anyone speaks.', 'project-office'], ['Cafes and retail', 'Rooms people photograph, remember and come back to.', 'project-cafe'], ['Bedrooms and wardrobes', 'Quiet rooms with fitted storage and layered light.', 'project-bedroom'], ['3D design only', 'A complete 3D home and drawings for your own contractor.', 'studio'], ['Renovation', 'New life for an old flat, from civil work to curtains.', 'after']];
$('#svc').innerHTML = SVC.map(s => `<article><img src="assets/img/${s[2]}.webp" alt="" loading="lazy"><div><h3>${s[0]}</h3><p>${s[1]}</p></div></article>`).join('');
const STEPS = [['Week 1', 'Visit', 'We measure the space and listen to how you live in it.'], ['Weeks 2 to 3', 'Plan', 'Layouts, a mood board and a first budget.'], ['Weeks 4 to 5', '3D home', 'You walk through every room and change what you like.'], ['Weeks 6 to 14', 'Build', 'One site lead, one schedule and a photo update each week.'], ['Week 15', 'Handover', 'Cleaned, styled and lit. You bring the suitcase.']];
$('#steps').innerHTML = STEPS.map(s => `<li><span>${s[0]}</span><div><b>${s[1]}</b>${s[2]}</div></li>`).join('');
const QA = [['Do I pay for the 3D design separately?', 'The first visit is free. The 3D design has a fixed fee, which comes off your final bill if we build the project.'], ['Can you work with furniture I already own?', 'Yes. We measure and model the pieces you want to keep, so you see them in the new room.'], ['How long does a full home take?', 'Around 12 to 16 weeks for a 3 BHK after the design is approved. The schedule is in your contract.'], ['What if I change my mind during the work?', 'Changes in 3D are quick. Once an item is ordered, we tell you the cost and delay before you decide.'], ['Do you work outside the city?', 'Yes. Design can happen fully online, and site work is priced by location.']];
$('#qa').innerHTML = QA.map((q, i) => `<details${i ? '' : ' open'}><summary>${q[0]}</summary><p>${q[1]}</p></details>`).join('');

// ---------------------------------------------------------------- estimate (sample rates, in lakh rupees)
const HOME = { '1 BHK': 4, '2 BHK': 6, '3 BHK': 9, '4 BHK': 13, 'Villa': 22 }, SCOPE = { 'Kitchen and wardrobes': [.45, 6], 'Full home': [1, 12], 'Full home with civil work': [1.35, 17] }, LEVEL = { Essential: .8, Premium: 1.15, Signature: 1.8 };
const est = { eHome: '3 BHK', eScope: 'Full home', eLevel: 'Premium' };
const money = l => l >= 100 ? `₹${(l / 100).toFixed(1)} cr` : `₹${l < 10 ? l.toFixed(1).replace('.0', '') : Math.round(l)}`;
function estimate() {
  const [k, w] = SCOPE[est.eScope], v = HOME[est.eHome] * k * LEVEL[est.eLevel], a = v * .9, b = v * 1.2; $('#eSum').textContent = `${money(a)} to ${money(b).replace('₹', '')} lakh`;
  const split = est.eScope === 'Kitchen and wardrobes' ? { 'Joinery': 68, 'Counters': 17, 'Hardware': 15 } : est.eScope === 'Full home' ? { 'Joinery': 46, 'Furniture': 24, 'Finishes': 18, 'Lighting': 12 } : { 'Joinery': 36, 'Civil work': 26, 'Furniture': 18, 'Finishes': 12, 'Lighting': 8 };
  $('#eBars').innerHTML = Object.entries(split).map(([n, p]) => `<div><span>${n}</span><i style="width:${p}%"></i></div>`).join(''); $('#eTime').textContent = `About ${w} to ${w + 4} weeks on site.`;
}
for (const [id, o] of [['eHome', HOME], ['eScope', SCOPE], ['eLevel', LEVEL]]) { const el = $('#' + id); el.innerHTML = Object.keys(o).map(k => `<button type="button" aria-pressed="${k === est[id]}">${k}</button>`).join(''); el.onclick = e => { const b = e.target.closest('button'); if (!b) return; est[id] = b.textContent; [...el.children].forEach(c => c.setAttribute('aria-pressed', c === b)); if (id === 'eHome') $('#fType').value = est.eHome; estimate(); }; } estimate();

// ---------------------------------------------------------------- small interactions
$('#burger').onclick = () => { const o = document.body.classList.toggle('menu'); $('#burger').setAttribute('aria-expanded', o); }; $$('#menu a').forEach(a => a.onclick = () => { document.body.classList.remove('menu'); $('#burger').setAttribute('aria-expanded', false); });
const ba = $('#baRange'); ba.oninput = () => { $('#ba').style.setProperty('--x', ba.value + '%'); ba.dataset.used = 1; };
const rail = $('#rail'); const go = d => { const f = [...rail.children], x = rail.scrollLeft, pad = parseFloat(getComputedStyle(rail).paddingLeft); const t = d > 0 ? f.find(e => e.offsetLeft - pad > x + 8) : [...f].reverse().find(e => e.offsetLeft - pad < x - 8); if (t) rail.scrollTo({ left: t.offsetLeft - pad, behavior: calm ? 'auto' : 'smooth' }); };
$('#prev').onclick = () => go(-1); $('#next').onclick = () => go(1); rail.onkeydown = e => { if (e.key === 'ArrowRight') { go(1); e.preventDefault(); } if (e.key === 'ArrowLeft') { go(-1); e.preventDefault(); } };
{ let d = null; rail.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { d = { x: e.clientX, s: rail.scrollLeft }; rail.classList.add('drag'); } }); addEventListener('pointermove', e => { if (d) rail.scrollLeft = d.s - (e.clientX - d.x); }); addEventListener('pointerup', () => { if (d) { d = null; rail.classList.remove('drag'); } }); }
$('#form').onsubmit = e => {
  e.preventDefault(); const n = $('#fName').value.trim(), p = $('#fPhone').value.trim(), out = $('#fOut'); if (!n || p.replace(/\D/g, '').length < 7) { out.textContent = 'Please add your name and a phone number so we can call you back.'; (n ? $('#fPhone') : $('#fName')).focus(); return; }
  const msg = `Hello ${STUDIO.name}, I am ${n} (${p}). I would like to talk about a ${$('#fType').value}${$('#fCity').value.trim() ? ' in ' + $('#fCity').value.trim() : ''}.${$('#fMsg').value.trim() ? ' ' + $('#fMsg').value.trim() : ''}`;
  out.textContent = STUDIO.whatsapp ? 'Your message is ready. Send it on WhatsApp and we will call you back.\n' : 'Preview only: nothing was sent, because the studio has not added its WhatsApp number yet.\n';
  if (STUDIO.whatsapp) { const a = document.createElement('a'); a.className = 'btn'; a.href = `https://wa.me/${STUDIO.whatsapp}?text=${encodeURIComponent(msg)}`; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open WhatsApp'; out.append(a); }
};
if (!calm) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }); $$('.head,.ba,#rail figure,.two>*,#svc article').forEach((e, i) => { if (e.closest('.three')) return; e.classList.add('up'); io.observe(e); }); }
const SOFA = [['Petrol', '#1d6670'], ['Clay', '#b5674a'], ['Saffron', '#c98a2c'], ['Oat', '#d8c7ae'], ['Plum', '#5b2a44']], WALL = [['Clay pink', '#c98f79'], ['Chalk', '#ece2d4'], ['Olive', '#8d8f66'], ['Deep petrol', '#2a5a60'], ['Terracotta', '#a9583c']];
let home = null;
for (const [id, L, fn] of [['swSofa', SOFA, 'setSofa'], ['swWall', WALL, 'setWall']]) { const el = $('#' + id); el.innerHTML = L.map((c, i) => `<button type="button" style="background:${c[1]}" aria-label="${c[0]}" title="${c[0]}" aria-pressed="${!i}"></button>`).join(''); [...el.children].forEach((b, i) => b.onclick = () => { [...el.children].forEach(x => x.setAttribute('aria-pressed', x === b)); home?.[fn](L[i][1]); }); }
const eve = $('#eve'); let eveUser = null; eve.oninput = () => eveUser = eve.value / 100;

// ---------------------------------------------------------------- camera script: [section, progress, position, target, horizontal fov, state]
const tall = () => innerWidth / innerHeight < .85;
const D = { eve: 0, furn: 1, fin: 1, rise: 1, plan: 0, floor: 1 };
function script() {
  const t = tall(), doll = t ? [[27.5, -3.4, 19], [7.2, 2.5, -2.2], 33] : [[8, -11.6, 12.6], [8, 1.5, 0], 58], dolb = t ? [[27.2, -4.6, 19], [7.2, 2.5, -2.2], 33.5] : [[9.6, -11.4, 12.2], [8, 1.6, 0], 57];
  const hero = t ? [[2.95, .5, 1.5], [2.95, 4.6, .25], 56] : [[5.75, .35, 1.45], [2.7, 4.2, .82], 84];
  return [
    ['top', 0, ...hero, {}], ['top', 1, ...(t ? hero : [[5.5, .3, 1.5], [2.7, 4.2, .9], 82]), {}],
    ['build', .06, [5.6, -2.2, 2.4], [3.4, 3.6, .8], 74, {}], ['build', .2, ...doll, {}], ['build', .3, ...doll, { furn: 0 }], ['build', .34, ...doll, { furn: 0, fin: 0, rise: 0, floor: 0, plan: 0 }],
    ['build', .45, ...doll, { furn: 0, fin: 0, rise: 0, floor: 0, plan: 1 }], ['build', .52, ...doll, { furn: 0, fin: 0, rise: 0, floor: 0, plan: 1 }], ['build', .54, ...doll, { furn: 0, fin: 0, rise: 0, floor: 1, plan: 1 }], ['build', .66, ...doll, { furn: 0, fin: 0 }], ['build', .73, ...dolb, { furn: 0 }], ['build', .93, ...dolb, {}], ['build', 1, ...dolb, {}],
    ['rooms', .08, [5.4, -3.6, 4.2], [3.0, 3.4, .8], 66, {}], ['rooms', .18, [4.9, .55, 1.5], t ? [2.9, 4.6, .8] : [2.1, 4.3, 1.0], t ? 58 : 78, {}], ['rooms', .34, [4.3, .9, 1.45], t ? [2.8, 4.6, .8] : [1.9, 4.4, 1.0], t ? 58 : 76, {}],
    ['rooms', .43, [5.3, 2.3, 1.5], [9.4, 3.0, 1.2], 72, {}], ['rooms', .52, t ? [6.9, 1.9, 1.5] : [6.8, 1.75, 1.5], t ? [9.1, 4.3, .75] : [9.5, 4.2, 1.0], t ? 60 : 80, {}], ['rooms', .66, [7.4, 1.95, 1.5], t ? [9.3, 4.4, .75] : [9.9, 4.1, 1.0], t ? 60 : 78, {}],
    ['rooms', .75, [10.2, 2.34, 1.52], [13.4, 3.0, 1.1], 70, {}], ['rooms', .86, [12.35, 1.75, 1.5], t ? [13.9, 5, .7] : [14.1, 4.9, .85], t ? 62 : 80, {}], ['rooms', 1, [13.0, 1.35, 1.5], t ? [13.85, 5, .7] : [13.9, 4.9, .85], t ? 60 : 78, {}],
    ['light', -.3, ...(t ? hero : [[5.9, .4, 1.5], [2.6, 4.1, 1.0], 84]), {}], ['light', .15, ...(t ? hero : [[5.9, .4, 1.5], [2.6, 4.1, 1.0], 84]), {}], ['light', .85, ...(t ? hero : [[5.6, .5, 1.5], [2.7, 4.1, 1.05], 82]), { eve: 1 }], ['light', 1, ...(t ? hero : [[5.6, .5, 1.5], [2.7, 4.1, 1.05], 82]), { eve: 1 }],
    ['finish', .35, t ? [3.2, .75, 1.45] : [4.75, 1.55, 1.35], t ? [3.05, 4.6, -.25] : [2.25, 4.5, .85], t ? 56 : 68, {}], ['finish', 1, t ? [2.95, .95, 1.4] : [4.5, 1.8, 1.3], t ? [3.05, 4.6, -.25] : [2.2, 4.5, .85], t ? 56 : 66, {}],
    ['contact', -.6, [12.4, 1.1, 1.5], t ? [13.9, 5, 0] : [15.4, 4.4, .9], t ? 62 : 84, { eve: 1 }], ['contact', 1, [12.7, 1.0, 1.5], t ? [13.85, 5, 0] : [15.4, 4.5, .9], t ? 62 : 82, { eve: 1 }],
  ];
}
let KEYS = [], ranges = {};
function layout() {
  const vh = innerHeight; ranges = {}; for (const id of ['top', 'build', 'rooms', 'light', 'finish', 'contact']) { const r = $('#' + id).getBoundingClientRect(), y = r.top + scrollY; ranges[id] = id === 'top' ? [0, Math.max(1, r.height * .6)] : [y, Math.max(y + 1, y + r.height - vh)]; }
  KEYS = script().map(([id, p, pos, tar, fov, st]) => ({ y: lerp(...ranges[id], p), pos, tar, fov, st: { ...D, ...st } })); for (let i = 1; i < KEYS.length; i++) KEYS[i].y = Math.max(KEYS[i].y, KEYS[i - 1].y + 1);
}
const mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
function sample(y) { let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1].y < y) i++; const a = KEYS[i], b = KEYS[i + 1], t = clamp((y - a.y) / (b.y - a.y)), e = ease(t), st = {}; for (const k in D) st[k] = lerp(a.st[k], b.st[k], t); return { pos: mix3(a.pos, b.pos, e), tar: mix3(a.tar, b.tar, e), fov: lerp(a.fov, b.fov, e), st }; }

let lastY = 0; const caps = $$('.cap'), threes = $$('.three');
function ui() {
  const y = scrollY, r = y > innerHeight * .4;
  $('#nav').classList.toggle('solid', r); $('#nav').classList.toggle('hide', y > lastY && y > innerHeight * .5 && !document.body.classList.contains('menu')); if (Math.abs(y - lastY) > 4) lastY = y;
  for (const c of caps) { const [a, b] = ranges[c.closest('section').id] || [0, 1], p = (y - a) / (b - a); c.classList.toggle('on', p >= +c.dataset.a && p < +c.dataset.b); }
  const s = $('#ba').getBoundingClientRect(); if (!ba.dataset.used && s.top < innerHeight && s.bottom > 0 && !calm) $('#ba').style.setProperty('--x', (ba.value = Math.round(clamp(lerp(92, 22, (innerHeight * .9 - s.top) / (innerHeight * .8)), 12, 92))) + '%');
}
addEventListener('scroll', ui, { passive: true }); layout(); ui(); addEventListener('resize', () => { layout(); ui(); }); addEventListener('load', () => { layout(); ui(); }); new ResizeObserver(() => { layout(); }).observe(document.body);

// ---------------------------------------------------------------- run
let mx = 0, my = 0, px = 0, py = 0; addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
(async () => {
  try {
    const [{ createHome, P }] = await Promise.all([import('./scene.js'), document.fonts?.load?.('20px "Hedvig Letters Serif"').catch(() => {})]); const bar = $('#load i');
    home = await createHome($('#stage'), p => bar.style.transform = `scaleX(${p})`);
    let shown = 0; // the canvas fades in only once it holds a finished picture
    let y = scrollY, prev = performance.now(), T = 0;
    const frame = now => {
      requestAnimationFrame(frame); const dt = Math.min(.5, (now - prev) / 1000); prev = now; T += dt;
      if (!threes.some(s => { const b = s.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; })) { y = scrollY; return; }
      y = calm || Math.abs(scrollY - y) > innerHeight * 3 ? scrollY : y + (scrollY - y) * (1 - Math.exp(-dt * 7));
      const s = sample(y), [la, lb] = ranges.light, inL = y > la - innerHeight && y < lb + innerHeight * .3; Object.assign(home.S, s.st);
      if (inL) { if (eveUser === null) eve.value = Math.round(s.st.eve * 100); else home.S.eve = eveUser; } else if (y > lb + innerHeight * .3 || y < la - innerHeight) eveUser = null;
      px += (mx - px) * Math.min(1, dt * 3); py += (my - py) * Math.min(1, dt * 3); const far = s.pos[2] > 3 ? 2.2 : .22, idle = calm ? 0 : 1;
      const c = home.camera, asp = innerWidth / innerHeight; c.position.copy(P(s.pos[0] + px * far * idle, s.pos[1], s.pos[2] - py * far * .4 * idle)); c.lookAt(P(...s.tar));
      const hf = s.fov * Math.PI / 180; c.fov = clamp(2 * Math.atan(Math.tan(hf / 2) / asp) * 180 / Math.PI, tall() ? 50 : 38, 82); c.updateProjectionMatrix(); home.render(dt, T); if (++shown === 3) document.body.classList.add('ready');
    }; requestAnimationFrame(frame); window.__home = home;
  } catch (e) { console.error('3D unavailable', e); document.body.classList.add('no3d'); $$('a[href="#build"]').forEach(a => a.setAttribute('href', '#work')); layout(); }
})();
