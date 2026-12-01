// HOTG site shell: the fan flywheel. Legends talk, the stories come out, fans watch and ask, earn XP and collect, and that funds the next story.
// Tabs: Today, Legends, Ask, Play (the card game in #game), Shop. XP lives on this device and fills the bloom at the top.
(() => {
const $ = s => document.querySelector(s), view = $('#view'), game = $('#game');
const COL = {red:'#D7263D', blue:'#2E3FB0', green:'#17963F', yel:'#F5C400', ink:'#1B1714', cream:'#F8F2EC', ball:'#B04B1C'};
const bloom = (pet, ball, seam, size, cls = '') => `<svg class="bl ${cls}" width="${size}" height="${size}" style="--pet:${pet};--ball:${ball};--seam:${seam}" aria-hidden="true"><use href="#bloom"/></svg>`;
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'})[c]);
const store = {get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v) } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} }};
let D = null, tab = 'today', locker = null, askFor = null;

// ---------- XP: the bloom fills petal by petal, red, then gold, chrome and jade (from the brand-page XP module)
const TIERS = [{name:'Rookie', mat:'Red', from:0, to:2000, col:'#D7263D'}, {name:'Starter', mat:'Gold', from:2000, to:6000, col:'#E2B85A'},
  {name:'All-Star', mat:'Chrome', from:6000, to:14000, col:'#C9D0D8'}, {name:'Legend', mat:'Jade', from:14000, to:30000, col:'#4E9C7E'}];
const REWARDS = [[1000, 'Your fan card', 'Printed, numbered and mailed to you'], [2000, 'Silicone keychains', 'The bloom in all four colors'], [4000, 'History of the Game tee', 'Black tee, stacked four-bloom lockup'],
  [6000, 'Holo bloom card, slabbed', 'Graded and sealed, your name on the label'], [10000, 'Mesh shorts, your colorway', 'Plus double XP on trivia nights'], [14000, 'Signed chenille patch', 'Sew it on a varsity jacket'],
  [22000, 'HOTG ring', 'Gold, enamel bloom on the face'], [30000, 'Signed framed jersey', 'And a legend calls you live on the show']];
const EARN = [['Watch a legend’s story', 50], ['Hear a legend in their words', 15], ['Ask a legend a question', 100], ['Open a pack', 5], ['Play a game', 75], ['Win a game', 150]];
let XP = store.get('hotg-xp', 0), DONE = new Set(store.get('hotg-done', []));
const tierOf = x => TIERS.find(t => x < t.to) || TIERS[3];
function xpBloom(x, size) {
  const T = tierOf(x), i = TIERS.indexOf(T), prev = i ? TIERS[i - 1].col : '#3A332E', n = Math.min(8, Math.floor((x - T.from) / ((T.to - T.from) / 8)));
  let defs = '<defs>', g = '';
  for (let k = 0; k < 8; k++) { const a0 = (-90 + k * 45) * Math.PI / 180, a1 = (-90 + (k + 1) * 45) * Math.PI / 180, R = 460, cx = 320, cy = 322, id = 'w' + size + k;
    defs += `<clipPath id="${id}"><path d="M${cx} ${cy} L${(cx + R * Math.cos(a0)).toFixed(1)} ${(cy + R * Math.sin(a0)).toFixed(1)} A${R} ${R} 0 0 1 ${(cx + R * Math.cos(a1)).toFixed(1)} ${(cy + R * Math.sin(a1)).toFixed(1)} Z"/></clipPath>`;
    g += `<g clip-path="url(#${id})"><use href="#bloom" style="--pet:${k < n ? T.col : prev};--ball:${x >= 2000 ? COL.ball : '#3A332E'};--seam:#0D0B0A"/></g>` }
  return `<svg viewBox="0 0 640 640" width="${size}" height="${size}" aria-hidden="true">${defs}</defs>${g}</svg>`;
}
function award(n, why, key) {
  if (key) { if (DONE.has(key)) return; DONE.add(key); store.set('hotg-done', [...DONE]) }
  const before = tierOf(XP); XP += n; store.set('hotg-xp', XP);
  const got = REWARDS.find(r => XP - n < r[0] && XP >= r[0]);
  toast(`+${n} XP · ${why}${got ? ` · Unlocked: ${got[1]}` : ''}${tierOf(XP) !== before ? ` · You’re now ${tierOf(XP).name}` : ''}`);
  head();
}
window.addEventListener('hotg-xp', e => award(e.detail.n, e.detail.why));
function toast(t) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = t; document.body.appendChild(el); setTimeout(() => el.classList.add('out'), 2600); setTimeout(() => el.remove(), 3100) }

// ---------- header and nav
function head() {
  const T = tierOf(XP);
  $('#xpbtn').innerHTML = `${xpBloom(XP, 38)}<span><b>${XP.toLocaleString('en-US')} XP</b><em>${T.name} · ${T.mat}</em></span>`;
}
const TABS = [['today', 'Today'], ['legends', 'Legends'], ['ask', 'Ask'], ['play', 'Play'], ['shop', 'Shop']];
function nav() { $('#nav').innerHTML = TABS.map(([k, l]) => `<button class="nv ${tab === k ? 'on' : ''}" data-tab="${k}">${navIcon(k)}<span>${l}</span></button>`).join('') }
const navIcon = k => ({today:'<i>●</i>', legends:'<i>◆</i>', ask:'<i>?</i>', play:'<i class="pl">${bloom}</i>', shop:'<i>■</i>'})[k].replace('${bloom}', bloom(COL.red, COL.ball, COL.cream, 18));
function go(t, opts = {}) { tab = t; locker = opts.locker || null; if (opts.ask) askFor = opts.ask; nav(); render(); window.scrollTo(0, 0) }

// ---------- data helpers
const PL = () => window.HOTG_ALL || [];
const byKey = k => PL().find(c => c.id === keyToId(k));
const keyToId = k => (D.players[k] ? D.players[k].name : k).replace(/\W/g, '');
const keyOf = c => Object.keys(D.players).find(k => keyToId(k) === c.id);
const showName = s => (D.shows[s] || {}).name || s;
function face(c, size) { return `<span class="fc" style="width:${size}px;height:${size}px;--a:${c.a};--b:${c.b}">${c.cut ? `<img src="${c.cut}" alt="">` : `<em style="font-size:${Math.round(size * .36)}px">${c.name.split(' ').map(w => w[0]).join('')}</em>`}</span>` }
const allLines = () => Object.entries(D.players).flatMap(([k, p]) => p.lines.map((l, i) => ({...l, k, i}))).filter(l => byKey(l.k));

// ---------- views
function render() {
  game.hidden = tab !== 'play'; view.hidden = tab === 'play';
  if (tab === 'play') return;
  view.innerHTML = ({today, legends, ask, shop})[tab]();
}
function flywheel() {
  const steps = [['legends', 'Legends tell it', 'In their own words, on their shows'], ['today', 'It becomes a story', 'Clips and animated stories'],
    ['ask', 'You watch and ask', 'Your question can go on air'], ['play', 'You earn and collect', 'XP, packs and the card game'], ['shop', 'It funds the next one', 'Drops, merch and rewards']];
  const cx = 160, cy = 160, r = 112;
  const nodes = steps.map((s, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return {s, x:cx + r * Math.cos(a), y:cy + r * Math.sin(a), i} });
  const arcs = nodes.map((n, i) => { const m = nodes[(i + 1) % 5], a0 = -Math.PI / 2 + i * 2 * Math.PI / 5 + .32, a1 = a0 + 2 * Math.PI / 5 - .64;
    return `<path d="M${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A${r} ${r} 0 0 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)}" class="fw-a" marker-end="url(#fwh)"/>` }).join('');
  const cols = [COL.red, COL.blue, COL.green, COL.yel, COL.cream];
  return `<section class="fw"><div class="fw-c"><svg viewBox="0 0 320 320" aria-hidden="true"><defs><marker id="fwh" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="rgba(248,242,236,.6)"/></marker></defs>${arcs}</svg>
    <div class="fw-mid">${bloom(COL.red, COL.ball, COL.cream, 70)}</div>
    ${nodes.map(n => `<button class="fw-n" data-tab="${n.s[0]}" style="left:${(n.x / 320 * 100).toFixed(1)}%;top:${(n.y / 320 * 100).toFixed(1)}%;--c:${cols[n.i]}"><b>${n.i + 1}</b></button>`).join('')}</div>
    <div class="fw-l"><h2>How HOTG works</h2>${steps.map((s, i) => `<button class="fw-r" data-tab="${s[0]}"><i style="--c:${cols[i]}">${i + 1}</i><span><b>${s[1]}</b><em>${s[2]}</em></span></button>`).join('')}</div></section>`;
}
function quoteCard(l) {
  const c = byKey(l.k), key = `line:${l.k}:${l.i}`;
  return `<div class="qt" style="--a:${c.a};--b:${c.b}"><div class="qt-h">${face(c, 44)}<span><b>${esc(c.name)}</b><em>${esc(showName(l.show))}</em></span>${DONE.has(key) ? '<span class="done">✓</span>' : ''}</div>
   <p>“${esc(l.q.replace(/^["“]+|["”]+$/g,'').replace(/"([^"]*)"/g,'‘$1’'))}”</p><div class="qt-v" data-yt="${l.yt}" data-t="${l.t}" data-key="${key}" data-who="${esc(c.name)}"><button class="play">▶ Hear it <em>+15 XP</em></button></div></div>`;
}
function today() {
  const st = D.story, baron = byKey('baron-davis');
  const day = Math.floor(Date.now() / 864e5), L = allLines(), picks = [0, 1, 2, 3, 4, 5].map(i => L[(day * 7 + i * 61) % L.length]);
  const drops = D.drops.slice(0, 12);
  return `<section class="story"><div class="st-v"><video id="story" src="media/orlando.mp4" poster="media/orlando.jpg" playsinline controls preload="none"></video></div>
    <div class="st-t"><span class="tag">Today’s story · ${esc(st.show)}</span><h1>${esc(st.title)}</h1><p>${esc(st.place)}. Baron tells it, animated in the HOTG style.</p>
     <div class="st-x">${face(baron, 40)}<span>Watch to the end for <b>+${st.xp} XP</b></span></div></div></section>
   ${flywheel()}
   <h2 class="sh">In their words <em>Real moments from the legends’ shows</em></h2><div class="qts">${picks.map(quoteCard).join('')}</div>
   <h2 class="sh">Fresh from the shows <em>Newest episodes</em></h2>
   <div class="drops">${drops.map(d => `<a class="dr" href="https://www.youtube.com/watch?v=${d.id}" target="_blank" rel="noopener"><img src="https://i.ytimg.com/vi/${d.id}/mqdefault.jpg" alt="" loading="lazy"><span><b>${esc(d.title)}</b><em>${esc(showName(d.show))}</em></span></a>`).join('')}</div>`;
}
function legends() {
  if (locker) return lockerView(locker);
  const q = (store.get('hotg-q', '') || '').toLowerCase();
  return `<header class="pg"><h1>Legends</h1><p>58 legends. Tap one to open their locker.</p></header>
   <label class="srch"><input id="q" placeholder="Search legends" value="${esc(q)}"></label>
   <div class="lg">${PL().filter(c => !q || c.name.toLowerCase().includes(q) || c.city.toLowerCase().includes(q)).map(c => `<button class="lt" data-locker="${c.id}" style="--a:${c.a};--b:${c.b}">
     <span class="lt-art">${bloom(COL.cream, COL.cream, '#0D0B0A', 160, 'lt-b')}${c.cut ? `<img src="${c.cut}" alt="" loading="lazy">` : `<em>${c.name.split(' ').map(w => w[0]).join('')}</em>`}</span><b>${esc(c.name)}</b><span class="lt-c">${esc(c.city)}</span></button>`).join('')}</div>`;
}
function lockerView(id) {
  const c = PL().find(x => x.id === id), k = keyOf(c), p = k && D.players[k];
  const lines = p ? p.lines.map((l, i) => ({...l, k, i})) : [];
  return `<button class="back" data-back>← All legends</button>
   <section class="lk" style="--a:${c.a};--b:${c.b}"><div class="lk-art">${bloom(COL.cream, COL.cream, '#0D0B0A', 420, 'lk-b')}${c.cut ? `<img src="${c.cut}" alt="${esc(c.name)}">` : ''}</div>
    <div class="lk-t"><span>${esc(c.city)} · ${esc(c.type)}</span><h1>${esc(c.name)}</h1>
     ${p && p.shows.length ? `<p>Hosts or appears on ${p.shows.map(s => `<b>${esc(showName(s))}</b>`).join(', ')}</p>` : `<p>One of Baron’s first named honorees.</p>`}
     <div class="row"><button class="btn" data-ask="${c.id}">Ask ${esc(c.name.split(' ')[0])} a question</button><button class="btn ghost" data-tab="play">Draft him in the game</button></div></div></section>
   ${lines.length ? `<h2 class="sh">In his words</h2><div class="qts">${lines.map(quoteCard).join('')}</div>` : '<p class="fine">His stories are coming in the first season.</p>'}`;
}
function ask() {
  const mine = store.get('hotg-asked', []), c = askFor && PL().find(x => x.id === askFor);
  return `<header class="pg"><h1>Ask a legend</h1><p>Send a question. The best ones get answered on air, and you get credit by name.</p></header>
   <div class="ask"><label class="fld"><span>Who are you asking?</span><select id="aw">${PL().map(x => `<option value="${x.id}" ${c && c.id === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
    <label class="fld"><span>Your question</span><textarea id="aq" maxlength="280" rows="4" placeholder="What was going through your head on…"></textarea></label>
    <label class="fld"><span>Your name, for the credit</span><input id="an" maxlength="16" value="${esc(store.get('hotg-name-ask', '') || '')}" placeholder="Jack"></label>
    <div class="row"><button class="btn" data-send>Send it <em class="xpb">+100 XP</em></button></div><p class="err" id="aerr"></p></div>
   ${mine.length ? `<h2 class="sh">Your questions</h2><div class="mine">${mine.slice().reverse().map(m => `<div class="mq"><b>To ${esc(m.to)}</b><p>${esc(m.q)}</p><em>Sent · waiting for the show</em></div>`).join('')}</div>` : ''}`;
}
function shop() {
  const T = tierOf(XP);
  return `<header class="pg"><h1>Shop and rewards</h1><p>Drops are numbered by city and tied to moments. XP unlocks rewards money can’t buy.</p></header>
   <section class="bloomcard">${xpBloom(XP, 150)}<div><span>${T.name} · ${T.mat} bloom</span><b>${XP.toLocaleString('en-US')} XP</b>
    ${(() => { const nx = REWARDS.find(r => r[0] > XP); return nx ? `<em>${(nx[0] - XP).toLocaleString('en-US')} XP to ${esc(nx[1].toLowerCase())}</em>` : '<em>Every reward unlocked</em>' })()}</div></section>
   <h2 class="sh">Rewards you earn</h2><div class="rw">${REWARDS.map(r => `<div class="rwi ${XP >= r[0] ? 'got' : ''}"><b>${r[0].toLocaleString('en-US')} XP</b><span>${esc(r[1])}</span><em>${esc(r[2])}</em></div>`).join('')}</div>
   <h2 class="sh">How to earn XP</h2><div class="earn">${EARN.map(e => `<div><span>${e[0]}</span><b>+${e[1]}</b></div>`).join('')}<p class="fine">XP is never for sale.</p></div>
   <h2 class="sh">Drop 001 · Los Angeles <em>Coming with the first honors dinner</em></h2>
   <div class="shop"><img src="img/poster.jpg" alt="The HOTG truck menu: tees, the Bloom Bar, outerwear, mesh and goods"><div><img class="bb" src="img/bloombars.png" alt="The Bloom Bar in four flavors">
    <p>The late-’90s truck menu rolls into every honor and event: tees, mesh, outerwear, goods and the Bloom Bar, one flavor per city color.</p><p class="fine">Prices are proposed starting points: tees $35, jackets $120, signed pieces $250.</p></div></div>`;
}

// ---------- input
document.addEventListener('click', e => {
  const t = s => e.target.closest(s);
  const tb = t('[data-tab]'); if (tb) return go(tb.dataset.tab);
  if (t('#xpbtn')) return go('shop');
  const lk = t('[data-locker]'); if (lk) { locker = lk.dataset.locker; render(); return window.scrollTo(0, 0) }
  if (t('[data-back]')) { locker = null; return render() }
  const ak = t('[data-ask]'); if (ak) return go('ask', {ask:ak.dataset.ask});
  const qv = t('.qt-v .play'); if (qv) { const v = qv.parentElement, key = v.dataset.key;
    v.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${v.dataset.yt}?start=${v.dataset.t}&autoplay=1&playsinline=1&rel=0" allow="autoplay; encrypted-media" allowfullscreen title="${v.dataset.who} on his show"></iframe>`;
    setTimeout(() => award(15, `Heard ${v.dataset.who}`, key), 8000); return }
  if (t('[data-send]')) return send();
});
document.addEventListener('input', e => { if (e.target.id === 'q') { store.set('hotg-q', e.target.value); const pos = e.target.selectionStart; render(); const q = $('#q'); q.focus(); q.setSelectionRange(pos, pos) } });
async function send() {
  const to = $('#aw').value, q = $('#aq').value.trim(), name = $('#an').value.trim().slice(0, 16), c = PL().find(x => x.id === to);
  if (q.length < 8) { $('#aerr').textContent = 'Write a full question first.'; return }
  store.set('hotg-name-ask', name);
  try { const r = await fetch('/api/hotg-ask', {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({to, q, name})}); if (!r.ok) throw 0 }
  catch (e) { $('#aerr').textContent = 'Couldn’t send it. Check your connection and try again.'; return }
  const mine = store.get('hotg-asked', []); mine.push({to:c.name, q, at:Date.now()}); store.set('hotg-asked', mine);
  award(100, `Asked ${c.name}`); askFor = null; render();
}
document.addEventListener('ended', e => { if (e.target.id === 'story') award(D.story.xp, 'Watched the story', 'story:' + D.story.id) }, true);

// ---------- start
fetch('data.json').then(r => r.json()).then(d => { D = d;
  if (new URLSearchParams(location.search).get('join')) tab = 'play';
  head(); nav(); render() });
})();
