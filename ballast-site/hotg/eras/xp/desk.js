// The 2005 desktop. Every HOTG place is a window: Ball Knowledge (a little game), Matchup, the Archive (HOTG Player),
// Baron's Locker (an Explorer folder with photos and text files), Ask Baron (HOTG IM: buddy list + IM window),
// Drops (a period web page in a browser window) and Join (a setup wizard). Nothing is ever written in Baron's voice:
// the reply to an IM is HOTG's system auto-response, window.HOTG_ASK.sent('Baron').
(() => {
  const X = window.XP, { esc, D, who, pz, no, MAX, bk, mu, store } = X;
  const I = n => `img/${n}.webp`;
  const root = document.getElementById('root');
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];

  root.innerHTML = `<div id="screen">
    <div class="desk" id="desk" tabindex="-1"></div>
    <div id="wins"></div>
    <div class="sm" id="sm" hidden role="menu" aria-label="Start menu"></div>
    <div class="fly" id="fly" hidden role="menu"></div>
    <div class="balloon" id="bal" hidden role="status"></div>
    <div class="tbar"><button class="start" id="start" type="button" aria-haspopup="true" aria-expanded="false"><img src="${I('ball')}" alt=""><b>start</b></button>
      <div class="tasks" id="tasks"></div>
      <div class="tray"><button type="button" data-open="buddy" title="HOTG IM: Baron Davis is online"><img src="${I('bubble')}" alt="HOTG IM"></button><button type="button" data-open="drops" title="New drop: Edition 001"><img src="${I('gift')}" alt="Drops"></button><span class="clock" id="clock"></span></div>
    </div></div>`;
  const scr = $('#screen'), desk = $('#desk'), winsEl = $('#wins'), sm = $('#sm'), fly = $('#fly'), bal = $('#bal'), startB = $('#start'), tasks = $('#tasks');

  /* ---------- scale: the desktop is about 768 XP px tall, like a period monitor ---------- */
  let Z = 1, SW = 1024, SH = 768;
  const fit = () => {
    Z = Math.max(1, Math.min(1.4, innerHeight / 768, innerWidth / 1100));
    SW = innerWidth / Z; SH = innerHeight / Z;
    scr.style.transform = `scale(${Z})`; scr.style.width = SW + 'px'; scr.style.height = SH + 'px';
    Object.values(wins).forEach(r => { if (r.maxed) maxSize(r); else keepIn(r) });
    placeIcons();
  };

  /* ---------- window manager ---------- */
  const wins = {}; let zTop = 10, active = null, cascade = 0, ddOpen = null;
  const menubar = m => `<nav class="mb">${m.map((x, i) => x === '>' ? '' : `<button type="button" data-m="${i}">${esc(x[0])}</button>`).join('')}</nav>`;
  function open(id, arg) {
    if (wins[id]) { const r = wins[id]; if (r.update && arg !== undefined) r.update(arg); restore(id); return r }
    const kind = id.split(':')[0], def = APPS[kind](arg, id);
    const el = document.createElement('section'); el.className = 'win ' + (def.cls || ''); el.dataset.id = id; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', def.title);
    const dlg = def.dialog;
    el.innerHTML = `<header class="tb"><img class="ti" src="${I(def.icon)}" alt=""><span class="tt">${esc(def.title)}</span><div class="caps">${dlg ? '' : `<button type="button" class="cap min" aria-label="Minimize"></button><button type="button" class="cap max" aria-label="Maximize"${def.nomax ? ' disabled' : ''}></button>`}<button type="button" class="cap x" aria-label="Close"></button></div></header>${def.menu ? menubar(def.menu) : ''}<div class="wb">${def.html}</div>`;
    const w = Math.min(def.w, SW - 12); el.style.width = w + 'px';
    if (def.h !== 'auto') el.style.height = Math.min(def.h, SH - 30 - 12) + 'px';
    winsEl.append(el);
    const r = { id, el, def, title: def.title, icon: def.icon, min: false, maxed: false };
    wins[id] = r;
    r.setTitle = t => { r.title = t; $('.tt', el).textContent = t; el.setAttribute('aria-label', t); $('span', r.task).textContent = t };
    addTask(r);
    if (def.init) def.init(el, r, arg);
    const h = el.offsetHeight, k = cascade++ % 6;
    const x = def.x != null ? def.x : Math.round((SW - w) / 2 - 90 + k * 26), y = def.y != null ? def.y : Math.round(Math.max(8, (SH - 30 - h) / 2 - 50 + k * 26));
    el.style.left = Math.max(4, Math.min(SW - w - 4, x)) + 'px'; el.style.top = Math.max(0, Math.min(SH - 30 - 40, y)) + 'px';
    wire(r); focus(id);
    if (def.focus) { const f = $(def.focus, el); if (f) setTimeout(() => f.focus(), 30) }
    return r;
  }
  function keepIn(r) {
    const el = r.el; if (el.hidden) return;
    el.style.left = Math.max(-el.offsetWidth + 80, Math.min(SW - 80, el.offsetLeft)) + 'px';
    el.style.top = Math.max(0, Math.min(SH - 30 - 29, el.offsetTop)) + 'px';
  }
  function maxSize(r) { Object.assign(r.el.style, { left: '0px', top: '0px', width: SW + 'px', height: SH - 30 + 'px' }) }
  function toggleMax(r) {
    if (r.def.nomax || r.def.dialog) return;
    if (!r.maxed) { r.prev = { left: r.el.style.left, top: r.el.style.top, width: r.el.style.width, height: r.el.style.height }; r.maxed = true; r.el.classList.add('max'); maxSize(r) }
    else { r.maxed = false; r.el.classList.remove('max'); Object.assign(r.el.style, r.prev) }
    $('.cap.max', r.el) && $('.cap.max', r.el).setAttribute('aria-label', r.maxed ? 'Restore' : 'Maximize');
  }
  function focus(id) {
    active = id && wins[id] ? id : null;
    if (active) wins[active].el.style.zIndex = ++zTop;
    for (const k in wins) { const r = wins[k]; r.el.classList.toggle('off', k !== active); r.task.classList.toggle('on', k === active && !r.min) }
  }
  function topVisible() { let best = null, z = -1; for (const k in wins) { const r = wins[k]; if (!r.min && +r.el.style.zIndex > z) { z = +r.el.style.zIndex; best = k } } return best }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  function toTask(r) { // where the window shrinks to: its taskbar button, in screen units
    const t = r.task.getBoundingClientRect(), o = scr.getBoundingClientRect(), el = r.el;
    const tx = (t.left - o.left) / Z, ty = (t.top - o.top) / Z;
    return `translate(${tx - el.offsetLeft}px, ${ty - el.offsetTop}px) scale(${Math.max(.05, t.width / Z / el.offsetWidth)}, ${Math.max(.03, t.height / Z / el.offsetHeight)})`;
  }
  function minimize(id) {
    const r = wins[id]; if (!r) return; r.min = true;
    const end = () => { r.el.hidden = true; if (r.def.onmin) r.def.onmin(); focus(topVisible()) };
    if (reduce.matches || !r.el.animate) return end();
    r.el.style.transformOrigin = '0 0';
    r.el.animate([{ transform: 'none', opacity: 1 }, { transform: toTask(r), opacity: .35 }], { duration: 170, easing: 'ease-in' }).onfinish = end;
  }
  function restore(id) {
    const r = wins[id]; if (!r) return; const was = r.min; r.min = false; r.el.hidden = false; focus(id);
    if (was && !reduce.matches && r.el.animate) { r.el.style.transformOrigin = '0 0'; r.el.animate([{ transform: toTask(r), opacity: .35 }, { transform: 'none', opacity: 1 }], { duration: 170, easing: 'ease-out' }) }
  }
  function close(id) {
    const r = wins[id]; if (!r) return;
    if (r.def.onclose) r.def.onclose(r);
    r.el.remove(); r.task.remove(); delete wins[id]; closeDD();
    focus(topVisible());
  }
  function addTask(r) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'task'; b.title = r.title;
    b.innerHTML = `<img src="${I(r.icon)}" alt=""><span>${esc(r.title)}</span>`;
    b.addEventListener('click', () => { if (active === r.id && !r.min) minimize(r.id); else restore(r.id) });
    tasks.append(b); r.task = b;
  }
  function wire(r) {
    const el = r.el, tb = $('.tb', el);
    el.addEventListener('pointerdown', () => { if (active !== r.id) focus(r.id) }, true);
    $('.cap.x', el).addEventListener('click', () => close(r.id));
    const mn = $('.cap.min', el); if (mn) mn.addEventListener('click', () => minimize(r.id));
    const mx = $('.cap.max', el); if (mx) mx.addEventListener('click', () => toggleMax(r));
    tb.addEventListener('dblclick', e => { if (!e.target.closest('.caps')) toggleMax(r) });
    tb.addEventListener('pointerdown', e => {
      if (e.target.closest('.caps') || r.maxed || e.button !== 0) return;
      e.preventDefault();
      const sx = e.clientX, sy = e.clientY, ox = el.offsetLeft, oy = el.offsetTop;
      tb.setPointerCapture(e.pointerId); el.style.willChange = 'left, top';
      const mv = ev => {
        const nx = Math.max(-el.offsetWidth + 80, Math.min(SW - 80, ox + (ev.clientX - sx) / Z));
        const ny = Math.max(0, Math.min(SH - 30 - 29, oy + (ev.clientY - sy) / Z));
        el.style.left = nx + 'px'; el.style.top = ny + 'px';
      };
      const up = () => { el.style.willChange = ''; tb.removeEventListener('pointermove', mv); tb.removeEventListener('pointerup', up); tb.removeEventListener('pointercancel', up) };
      tb.addEventListener('pointermove', mv); tb.addEventListener('pointerup', up); tb.addEventListener('pointercancel', up);
    });
    if (!r.def.dialog && !r.def.noresize) {
      ['e', 's', 'se'].forEach(d => {
        const h = document.createElement('i'); h.className = 'rz rz-' + d; el.append(h);
        h.addEventListener('pointerdown', e => {
          if (r.maxed || e.button !== 0) return; e.preventDefault(); e.stopPropagation(); focus(r.id);
          const sx = e.clientX, sy = e.clientY, ow = el.offsetWidth, oh = el.offsetHeight, mw = r.def.minW || 240, mh = r.def.minH || 160;
          h.setPointerCapture(e.pointerId);
          const mv = ev => {
            if (d !== 's') el.style.width = Math.max(mw, Math.min(SW - el.offsetLeft, ow + (ev.clientX - sx) / Z)) + 'px';
            if (d !== 'e') el.style.height = Math.max(mh, Math.min(SH - 30 - el.offsetTop, oh + (ev.clientY - sy) / Z)) + 'px';
          };
          const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up) };
          h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up);
        });
      });
    }
    const mb = $('.mb', el);
    if (mb) {
      const show = b => { closeDD(); const items = r.def.menu[+b.dataset.m][1]; b.classList.add('on'); ddOpen = dropdown(items, b, r) };
      mb.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; if (b.classList.contains('on')) return closeDD(); show(b) });
      mb.addEventListener('pointerover', e => { const b = e.target.closest('[data-m]'); if (b && ddOpen && ddOpen.owner === mb && !b.classList.contains('on')) show(b) });
    }
    el.addEventListener('click', e => { const c = e.target.closest('[data-close]'); if (c) close(r.id) });
  }
  function dropdown(items, btn, r) {
    const dd = document.createElement('div'); dd.className = 'dd'; dd.setAttribute('role', 'menu');
    dd.innerHTML = items.map((it, i) => it === '-' ? '<hr>' : `<button type="button" role="menuitem" data-i="${i}"${!it[1] || (it[2] && !it[2]()) ? ' disabled' : ''}>${esc(it[0])}</button>`).join('');
    const br = btn.getBoundingClientRect();
    dd.style.left = br.left / Z + 'px'; dd.style.top = br.bottom / Z + 'px';
    scr.append(dd);
    dd.addEventListener('click', e => {
      const b = e.target.closest('[data-i]'); if (!b || b.disabled) return;
      const fn = items[+b.dataset.i][1]; closeDD();
      if (fn === 'close') close(r.id); else if (typeof fn === 'function') fn(r);
    });
    dd.owner = btn.parentElement; return dd;
  }
  function closeDD() { if (ddOpen) { ddOpen.remove(); $$('.mb .on').forEach(b => b.classList.remove('on')); ddOpen = null } }
  function msgbox(title, text, icon = 'help') {
    const id = 'msg:' + Date.now();
    APPS.msg = () => ({ title, icon, w: 360, h: 'auto', dialog: true, html: `<div class="msg"><img src="${I(icon)}" alt=""><div><p>${text}</p></div></div><div class="ab-ft"><button type="button" class="btn def" data-close>OK</button></div>`, focus: '.btn' });
    return open(id);
  }

  /* ---------- desktop icons ---------- */
  const ICONS = [['bk', 'ball', 'Ball Knowledge', `Name today's player in six clues. ${no}.`], ['mu', 'swap', 'Matchup', `Who had the better career? ${mu[0].name} or ${mu[1].name}.`], ['player', 'reel', 'Archive', "Baron's moments, Baron on podcasts, and fan edits."], ['locker', 'locker', "Baron's Locker", 'His bio, the road, his honours and photos.'], ['im', 'bubble', 'Ask Baron', 'Send Baron a question in HOTG IM.'], ['drops', 'gift', 'Drops', 'Edition 001: the Official Archive Ball, in five inks.'], ['join', 'setup', 'Join HOTG', 'Sign up as a fan, a player or an editor.']];
  desk.innerHTML = ICONS.map(([id, ic, label, tip]) => `<button type="button" class="di" data-app="${id}" data-tip="${esc(tip)}" style="--ic:url(${I(ic)})"><span class="ic"><img src="${I(ic)}" alt=""></span><span>${esc(label)}</span></button>`).join('') +
    `<button type="button" class="di" data-app="bin" data-corner data-tip="Contains the files and folders you have deleted." style="--ic:url(${I('bin')})"><span class="ic"><img src="${I('bin')}" alt=""></span><span>Recycle Bin</span></button>`;
  const dis = $$('.di', desk);
  function placeIcons() {
    const rows = Math.max(1, Math.floor((SH - 30 - 8) / 78));
    let n = 0;
    dis.forEach(d => {
      if (d.hasAttribute('data-corner')) { d.style.left = SW - 80 + 'px'; d.style.top = SH - 30 - 80 + 'px'; return }
      d.style.left = 4 + Math.floor(n / rows) * 80 + 'px'; d.style.top = 8 + (n % rows) * 78 + 'px'; n++;
    });
  }
  const selIcons = list => dis.forEach(d => d.classList.toggle('sel', list.includes(d)));
  desk.addEventListener('click', e => { const d = e.target.closest('.di'); if (d) { selIcons([d]); d.focus() } });
  desk.addEventListener('dblclick', e => { const d = e.target.closest('.di'); if (d) open(d.dataset.app) });
  desk.addEventListener('pointerup', e => { const d = e.target.closest('.di'); if (d && e.pointerType === 'touch') open(d.dataset.app) });
  desk.addEventListener('keydown', e => {
    const d = e.target.closest('.di'); if (!d) return; const i = dis.indexOf(d);
    if (e.key === 'Enter') { e.preventDefault(); open(d.dataset.app) }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = dis[(i + (e.key === 'ArrowDown' ? 1 : dis.length - 1)) % dis.length]; selIcons([n]); n.focus() }
  });
  // drag a lasso on the empty desktop to select icons
  desk.addEventListener('pointerdown', e => {
    closeStart(); closeDD();
    if (e.target !== desk || e.button !== 0) return;
    focus(null); selIcons([]);
    const o = scr.getBoundingClientRect(), sx = (e.clientX - o.left) / Z, sy = (e.clientY - o.top) / Z;
    const box = document.createElement('div'); box.className = 'lasso'; desk.append(box);
    desk.setPointerCapture(e.pointerId);
    const mv = ev => {
      const x = (ev.clientX - o.left) / Z, y = (ev.clientY - o.top) / Z, l = Math.min(x, sx), t = Math.min(y, sy), w = Math.abs(x - sx), h = Math.abs(y - sy);
      Object.assign(box.style, { left: l + 'px', top: t + 'px', width: w + 'px', height: h + 'px' });
      selIcons(dis.filter(d => { const a = d.offsetLeft, b = d.offsetTop; return a < l + w && a + 76 > l && b < t + h && b + 64 > t }));
    };
    const up = () => { box.remove(); desk.removeEventListener('pointermove', mv); desk.removeEventListener('pointerup', up) };
    desk.addEventListener('pointermove', mv); desk.addEventListener('pointerup', up);
  });

  /* ---------- right-click on the desktop ---------- */
  desk.addEventListener('contextmenu', e => {
    if (e.target.closest('.di')) return;
    e.preventDefault(); closeDD(); closeStart();
    const o = scr.getBoundingClientRect(), fake = { getBoundingClientRect: () => ({ left: e.clientX, bottom: e.clientY }), parentElement: null };
    ddOpen = dropdown([['Arrange Icons By Name', () => { placeIcons() }], ['Refresh', () => { desk.style.opacity = '.98'; setTimeout(() => desk.style.opacity = '', 120) }], '-', ['Paste', null], ['Paste Shortcut', null], '-', ['Properties', () => open('display')]], fake, { id: null });
  });
  const WALLS = [
    { k: 'warriors', t: 'Baron Davis, Warriors', css: `#004E98 url(../../img/baron-warriors.webp) 50% 28% / cover no-repeat` },
    { k: 'cutout', t: 'Baron Davis (cutout)', css: `#3A6EA5 url(../../img/baron-cut.webp) 50% 100% / auto 92% no-repeat` },
    { k: 'ball', t: 'Official Archive Ball', css: `#1B2A44 url(../../img/ball-gold.webp) 50% 50% / auto 70% no-repeat` },
    { k: 'none', t: '(None)', css: '#004E98' },
  ];
  const setWall = k => { const w = WALLS.find(x => x.k === k) || WALLS[0]; desk.style.background = w.css; return w };
  setWall(store.get('xp:wall', 'warriors'));

  /* ---------- start menu ---------- */
  const pathKey = () => store.get('xp:path', null);
  const userName = () => { const k = pathKey(); return k && X.PATHS[k] ? X.PATHS[k].t : 'Guest' };
  const PROGRAMS = [['bk', 'ball', 'Ball Knowledge'], ['im', 'bubble', 'HOTG IM'], ['player', 'reel', 'HOTG Player'], ['mu', 'swap', 'Matchup'], ['locker', 'locker', "Baron's Locker"], ['drops', 'globe', 'Web Browser'], ['pic', 'picture', 'Picture Viewer'], ['note:Untitled', 'doc', 'Notepad'], ['join', 'setup', 'Join HOTG'], ['about', 'help', 'Help and Support']];
  const drawStart = () => {
    sm.innerHTML = `<div class="sm-h"><div class="pic"><img src="${I('ball')}" alt=""></div><b>${esc(userName())}</b></div><div class="sm-or"></div>
      <div class="sm-cols"><div class="sm-l">
        <button type="button" class="sm-i" data-open="im"><img src="${I('bubble')}" alt=""><span><b>HOTG IM</b><em>Ask Baron</em></span></button>
        <button type="button" class="sm-i" data-open="bk"><img src="${I('ball')}" alt=""><span><b>Ball Knowledge</b><em>${no}</em></span></button>
        <hr>
        <button type="button" class="sm-i" data-open="player"><img src="${I('reel')}" alt=""><span>HOTG Player</span></button>
        <button type="button" class="sm-i" data-open="locker"><img src="${I('locker')}" alt=""><span>Baron's Locker</span></button>
        <button type="button" class="sm-i" data-open="mu"><img src="${I('swap')}" alt=""><span>Matchup</span></button>
        <button type="button" class="sm-i" data-open="drops"><img src="${I('gift')}" alt=""><span>Drops</span></button>
        <button type="button" class="sm-i" data-open="join"><img src="${I('setup')}" alt=""><span>Join HOTG</span></button>
        <hr style="margin-top:auto">
        <button type="button" class="sm-all" id="allp">All Programs <i></i></button>
      </div><div class="sm-r">
        <button type="button" class="sm-ri" data-open="locker"><img src="${I('folder')}" alt="">Lockers</button>
        <button type="button" class="sm-ri" data-open="pic"><img src="${I('picture')}" alt="">My Pictures</button>
        <button type="button" class="sm-ri" data-open="player"><img src="${I('reel')}" alt="">My Videos</button>
        <hr>
        <button type="button" class="sm-ri thin" data-open="drops"><img src="${I('globe')}" alt="">Drops on the Web</button>
        <button type="button" class="sm-ri thin" data-open="join"><img src="${I('setup')}" alt="">Join HOTG</button>
        <hr>
        <button type="button" class="sm-ri thin" data-open="about"><img src="${I('help')}" alt="">Help and Support</button>
        <button type="button" class="sm-ri thin" data-open="bin"><img src="${I('bin')}" alt="">Recycle Bin</button>
      </div></div>
      <div class="sm-f"><button type="button" data-act="logoff"><img src="${I('key')}" alt="">Log Off</button><button type="button" data-act="off"><img src="${I('power')}" alt="">Turn Off Computer</button></div>`;
    fly.innerHTML = PROGRAMS.map(([id, ic, t]) => `<button type="button" data-open="${id}"><img src="${I(ic)}" alt="">${esc(t)}</button>`).join('');
    const all = $('#allp');
    all.addEventListener('pointerenter', showFly); all.addEventListener('click', showFly);
    $$('.sm-i, .sm-ri, .sm-l hr, .sm-r', sm).forEach(b => b.addEventListener('pointerenter', () => { if (!b.closest('#allp')) hideFly() }));
  };
  function showFly() {
    const a = $('#allp'), r = a.getBoundingClientRect(), o = scr.getBoundingClientRect();
    a.classList.add('on'); fly.hidden = false;
    const h = fly.offsetHeight; fly.style.left = (r.right - o.left) / Z - 2 + 'px'; fly.style.top = Math.max(0, (r.bottom - o.top) / Z - h) + 'px';
  }
  function hideFly() { fly.hidden = true; const a = $('#allp'); if (a) a.classList.remove('on') }
  function openStart() { drawStart(); sm.hidden = false; startB.classList.add('on'); startB.setAttribute('aria-expanded', 'true') }
  function closeStart() { sm.hidden = true; hideFly(); startB.classList.remove('on'); startB.setAttribute('aria-expanded', 'false') }
  startB.addEventListener('click', () => sm.hidden ? openStart() : closeStart());

  // anything with data-open opens that program; data-act runs the power actions
  scr.addEventListener('click', e => {
    const o = e.target.closest('[data-open]');
    if (o && !o.closest('.desk')) { e.preventDefault(); closeStart(); open(o.dataset.open, o.dataset.arg); return }
    const a = e.target.closest('[data-act]');
    if (a && (a.dataset.act === 'off' || a.dataset.act === 'logoff')) { closeStart(); power(a.dataset.act) }
  });
  document.addEventListener('pointerdown', e => {
    if (!sm.hidden && !e.target.closest('#sm, #start, #fly')) closeStart();
    if (ddOpen && !e.target.closest('.dd, .mb')) closeDD();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!sm.hidden) closeStart(); closeDD() }
    if ((e.key === 'Meta' || e.key === 'OS') && !e.repeat) { /* no-op: the real key would open Start; browsers reserve it */ }
  });

  /* ---------- tooltips (pale yellow, after a short hover, like the real thing) ---------- */
  const tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; scr.append(tip);
  let tipT = null;
  scr.addEventListener('pointerover', e => {
    const t = e.target.closest('[data-tip]'); clearTimeout(tipT); tip.hidden = true; if (!t || e.pointerType === 'touch') return;
    tipT = setTimeout(() => { const o = scr.getBoundingClientRect(); tip.textContent = t.dataset.tip; tip.hidden = false; tip.style.left = Math.min(SW - tip.offsetWidth - 4, (e.clientX - o.left) / Z + 2) + 'px'; tip.style.top = (e.clientY - o.top) / Z + 20 + 'px' }, 650);
  });
  scr.addEventListener('pointerdown', () => { clearTimeout(tipT); tip.hidden = true });

  /* ---------- tray: clock + balloon ---------- */
  const clock = $('#clock');
  const tick = () => { const d = new Date(); clock.textContent = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); clock.title = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) };
  tick(); setInterval(tick, 10000);
  bal.innerHTML = `<button type="button" class="bx" aria-label="Close">×</button><h4><img src="${I('gift')}" alt="">New drop: Edition 001</h4><p>The Official Archive Ball, in five inks. Click here to see it.</p>`;
  bal.addEventListener('click', e => { bal.hidden = true; if (!e.target.closest('.bx')) open('drops') });
  setTimeout(() => { bal.hidden = false; setTimeout(() => { bal.hidden = true }, 16000) }, 2600);

  /* ---------- turn off / log off (the screen fades to grey behind the dialog) ---------- */
  function power(kind) {
    const off = kind === 'off';
    scr.classList.add('grey-all');
    const ov = document.createElement('div'); ov.className = 'off-scr';
    ov.innerHTML = `<div class="off-dlg" role="dialog" aria-label="${off ? 'Turn off computer' : 'Log Off HOTG'}"><div class="off-h">${off ? 'Turn off computer' : 'Log Off HOTG'}<img src="${I('ball')}" alt=""></div>
      <div class="off-m">${off
        ? `<button type="button" data-p="stand"><span class="o y"><img src="${I('clock')}" alt=""></span><span>Stand By</span></button><button type="button" data-p="off"><span class="o r"><img src="${I('power')}" alt=""></span><span>Turn Off</span></button><button type="button" data-p="restart"><span class="o g"><img src="${I('swap')}" alt=""></span><span>Restart</span></button>`
        : `<button type="button" data-p="stand"><span class="o g"><img src="${I('key')}" alt=""></span><span>Switch User</span></button><button type="button" data-p="restart"><span class="o y"><img src="${I('key')}" alt=""></span><span>Log Off</span></button>`}</div>
      <div class="off-f"><button type="button" class="btn" data-p="cancel">Cancel</button></div></div>`;
    scr.append(ov);
    const done = () => { ov.remove(); scr.classList.remove('grey-all') };
    ov.addEventListener('click', e => {
      const p = e.target.closest('[data-p]'); if (!p) return; const v = p.dataset.p; done();
      if (v === 'cancel') return;
      const blk = document.createElement('div'); blk.className = 'black'; scr.append(blk);
      if (v === 'restart') { blk.innerHTML = `<span>${off ? 'Restarting...' : 'Logging off...'}</span>`; setTimeout(() => location.reload(), 1400); return }
      blk.innerHTML = `<span>Click anywhere to turn it back on.</span>`;
      blk.addEventListener('click', () => v === 'off' ? location.reload() : blk.remove());
    });
  }

  /* ================= programs ================= */
  const files = X.files, photos = X.photos;
  const tile = (icon, name, sub, size) => `<img src="${I(icon)}" alt=""><span><b>${esc(name)}</b><em>${esc(sub)}</em>${size ? `<em>${esc(size)}</em>` : ''}</span>`;
  function explorer(o) {
    // o: title, icon, addr, panes [{t, items:[[icon,label,open,arg]] | html}], groups [{t, items:[{thumb|icon, name, sub, size, open, arg}]}], status
    const panes = o.panes.map(p => `<div class="ex-pane"><h5>${esc(p.t)}<i></i></h5><div class="bd${p.html ? ' det' : ''}">${p.html || p.items.map(([ic, l, op, arg, dis]) => `<button type="button"${op ? ` data-open="${op}"` : ''}${arg != null ? ` data-arg="${arg}"` : ''}${dis ? ' disabled style="color:#8C97B7!important"' : ''}><img src="${I(ic)}" alt="">${esc(l)}</button>`).join('')}</div></div>`).join('');
    const groups = o.groups.length ? o.groups.map(g => `<div class="ex-grp">${esc(g.t)}</div><div class="ex-items">${g.items.map(it => it.thumb
      ? `<button type="button" class="ex-th" data-o="${it.open}"${it.arg != null ? ` data-a="${it.arg}"` : ''}><span class="f"><img src="${it.thumb}" alt=""></span><span>${esc(it.name)}</span></button>`
      : `<button type="button" class="ex-tile" data-o="${it.open}"${it.arg != null ? ` data-a="${it.arg}"` : ''}>${tile(it.icon, it.name, it.sub, it.size)}</button>`).join('')}</div>`).join('') : `<p class="ex-empty">This folder is empty.</p>`;
    return `<div class="ex-tools"><button type="button" disabled><span class="rnd"></span>Back</button><button type="button" disabled><span class="rnd fw"></span></button><span class="sep"></span>${(o.tools || []).map(([ic, l, op, arg]) => `<button type="button" data-open="${op}"${arg != null ? ` data-arg="${arg}"` : ''}><img src="${I(ic)}" alt="">${esc(l)}</button>`).join('')}</div>
      <div class="ex-addr"><span>Address</span><div class="field"><img src="${I(o.addrIcon || 'folder')}" alt="">${esc(o.addr)}</div><button type="button" class="go"><i></i>Go</button></div>
      <div class="ex-main"><div class="ex-side">${panes}</div><div class="ex-view">${groups}</div></div>
      <div class="sbar"><span>${esc(o.status)}</span><span>${esc(o.zone || 'My Computer')}</span></div>`;
  }
  function wireExplorer(el) {
    const items = $$('[data-o]', el);
    const go = b => open(b.dataset.o, b.dataset.a);
    items.forEach(b => {
      b.addEventListener('click', () => items.forEach(x => x.classList.toggle('sel', x === b)));
      b.addEventListener('dblclick', () => go(b));
      b.addEventListener('keydown', e => { if (e.key === 'Enter') go(b) });
      b.addEventListener('pointerup', e => { if (e.pointerType === 'touch') go(b) });
    });
    $('.ex-view', el).addEventListener('pointerdown', e => { if (e.target.classList.contains('ex-view')) items.forEach(x => x.classList.remove('sel')) });
  }
  const sizeOf = s => Math.max(1, Math.ceil(new Blob([s]).size / 1024)) + ' KB';

  const APPS = {
    /* ----- Ball Knowledge: a little game window ----- */
    bk: () => ({
      title: 'Ball Knowledge', icon: 'ball', w: 560, h: 'auto', focus: '#bk-in', cls: 'bkwin', noresize: true,
      menu: [['Game', [['Copy result', () => copyBK(), () => bk.st.done], ['Read his story', () => window.open(pz.src, '_blank', 'noopener'), () => bk.st.done], '-', ['Exit', 'close']]],
        ['Help', [['How to play', () => msgbox('How to play', 'One player a day. You start with the first clue, and every miss opens the next one.\nSix clues, six guesses. Type a name and pick it from the list.\n\nA new player every day.', 'ball')], '-', ['About HOTG', () => open('about')]]]],
      html: `<div class="bk-top"><img src="${I('ball')}" alt=""><div><b>Ball Knowledge</b><span>Name today's player in six clues.</span></div><div class="no">${no}<br><span>${esc(X.dateLong)}</span></div></div>
        <div class="bk-body"><ol class="bk-clues" aria-label="Clues"></ol>
          <form class="bk-g" autocomplete="off"><label for="bk-in">Your guess:</label><div class="combo"><input id="bk-in" class="txt" type="text" spellcheck="false" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="bk-ac" placeholder="Type a player's name"><ul class="ac" id="bk-ac" role="listbox" hidden></ul></div><button type="submit" class="btn def">Guess</button></form>
          <div class="bk-miss" aria-live="polite"></div><div class="bk-done" hidden></div></div>
        <div class="sbar"><span class="bk-left"></span><span>${no}</span><span>Clues: ${esc(D.snapshot)}</span></div>`,
      init: el => bkInit(el),
    }),
    /* ----- Matchup ----- */
    mu: () => ({
      title: 'Matchup', icon: 'swap', w: 480, h: 'auto',
      html: `<div class="pad"><p class="mu-q">Who had the better career?</p><div class="mu-box"></div></div><div class="sbar"><span>${no}. A new matchup every day.</span><span>Your vote stays on this computer</span></div>`,
      init: el => muInit(el),
    }),
    /* ----- Archive: HOTG Player ----- */
    player: arg => ({
      title: 'HOTG Player', icon: 'reel', w: 940, h: 580,
      menu: [['File', [['Close', 'close']]], ['View', X.tapes.map(g => [g.t, r => r.jump(g.k)])], ['Play', [['Play/Pause', r => r.toggle()], ['Stop', r => r.stop()], '-', ['Previous', r => r.step(-1)], ['Next', r => r.step(1)]]], ['Help', [['About HOTG', () => open('about')]]]],
      html: `<div class="mp"><div class="mp-now"><div class="mp-scr"></div><div class="mp-info"></div></div>
        <div class="mp-list">${X.tapes.map(g => `<h6 data-g="${g.k}">${esc(g.t)} (${g.items.length})</h6>${g.items.map(it => { const i = X.allTapes.findIndex(a => a.yt === it.yt); return `<button type="button" data-t="${i}"><span>${esc(it.title)}</span><em>${esc(it.sub)}</em></button>` }).join('')}`).join('')}</div>
        <div class="mp-ctrl"><button type="button" class="mp-b" data-c="stop" aria-label="Stop"><svg viewBox="0 0 10 10"><rect x="1" y="1" width="8" height="8"/></svg></button><button type="button" class="mp-b" data-c="prev" aria-label="Previous"><svg viewBox="0 0 10 10"><path d="M1 1h1.6v8H1zM9 1v8L3 5z"/></svg></button><button type="button" class="mp-b play" data-c="play" aria-label="Play"><svg viewBox="0 0 10 10"><path d="M2 1l7 4-7 4z"/></svg></button><button type="button" class="mp-b" data-c="next" aria-label="Next"><svg viewBox="0 0 10 10"><path d="M7.4 1H9v8H7.4zM1 1l6 4-6 4z"/></svg></button>
          <div class="mp-st"><span class="mp-now-t">Ready</span><span class="mp-time"></span></div><div class="mp-seek"><i></i></div></div></div>`,
      init: (el, r, a) => playerInit(el, r, a),
      onclose: r => r.kill && r.kill(),
    }),
    /* ----- Baron's Locker: an Explorer folder ----- */
    locker: () => ({
      title: "Baron's Locker", icon: 'locker', w: 800, h: 540,
      menu: [['File', [['Close', 'close']]], ['Edit', [['Select All', r => $$('[data-o]', r.el).forEach(b => b.classList.add('sel'))]]], ['View', [['Refresh', () => {}]]], ['Favorites', [['Add to Favorites...', null]]], ['Tools', [['Folder Options...', null]]], ['Help', [['About HOTG', () => open('about')]]]],
      html: explorer({
        addr: 'C:\\Lockers\\Baron Davis', addrIcon: 'locker',
        tools: [['picture', 'Slide Show', 'pic', 0], ['reel', 'His Moments', 'player']],
        panes: [
          { t: 'Locker Tasks', items: [['reel', 'Watch his moments', 'player'], ['picture', 'View as a slide show', 'pic', 0], ['bubble', 'Ask Baron', 'im']] },
          { t: 'Other Places', items: [['gift', 'Drops', 'drops'], ['swap', 'Matchup', 'mu'], ['setup', 'Join HOTG', 'join']] },
          { t: 'Details', html: `<img class="ph" src="../${esc(who.photo)}" alt="Baron Davis"><b>Baron Davis</b><p>${esc(who.line)}</p><small>Photo: ${esc(who.credit)}</small>` },
        ],
        groups: [
          { t: 'Photos', items: photos.map((p, i) => ({ thumb: p.src, name: p.name, open: 'pic', arg: i })) },
          { t: 'Documents', items: Object.keys(files).map(n => ({ icon: 'doc', name: n, sub: 'Text Document', size: sizeOf(files[n]), open: 'note:' + n })) },
          { t: 'Shortcuts', items: [{ icon: 'reel', name: 'His moments', sub: 'Shortcut to HOTG Player', open: 'player' }] },
        ],
        status: `${photos.length + Object.keys(files).length + 1} objects`,
      }),
      init: el => wireExplorer(el),
    }),
    bin: () => ({
      title: 'Recycle Bin', icon: 'bin', w: 640, h: 420,
      menu: [['File', [['Close', 'close']]], ['Edit', [['Undo', null]]], ['View', [['Refresh', () => {}]]], ['Help', [['About HOTG', () => open('about')]]]],
      html: explorer({ addr: 'Recycle Bin', addrIcon: 'bin', panes: [{ t: 'Recycle Bin Tasks', items: [['bin', 'Empty the Recycle Bin', null, null, true], ['folder', 'Restore all items', null, null, true]] }, { t: 'Other Places', items: [['locker', "Baron's Locker", 'locker'], ['reel', 'HOTG Player', 'player']] }], groups: [], status: '0 objects' }),
      init: el => wireExplorer(el),
    }),
    /* ----- Notepad ----- */
    note: (a, id) => {
      const name = id.slice(5), text = files[name] || '';
      return {
        title: `${name} - Notepad`, icon: 'doc', w: 560, h: 420, focus: '.np',
        menu: [['File', [['Close', 'close']]], ['Edit', [['Select All', r => { const t = $('.np', r.el); t.focus(); t.select() }]]], ['Format', [['Word Wrap', r => { const t = $('.np', r.el); t.style.whiteSpace = t.style.whiteSpace === 'pre-wrap' ? 'pre' : 'pre-wrap' }]]], ['Help', [['About HOTG', () => open('about')]]]],
        html: `<textarea class="np" spellcheck="false" aria-label="${esc(name)}">${esc(text)}</textarea>`,
      };
    },
    /* ----- Picture Viewer ----- */
    pic: a => ({
      title: 'Picture Viewer', icon: 'picture', w: 760, h: 600,
      html: `<div class="pv-img"><img alt=""></div><div class="pv-bar"><button type="button" class="rnd" data-pv="-1" aria-label="Previous Image"></button><span class="cnt"></span><button type="button" class="rnd fw" data-pv="1" aria-label="Next Image"></button><small>Photo: ${esc(who.credit)}</small></div>`,
      init: (el, r) => {
        let i = +a || 0;
        const show = n => { i = (n + photos.length) % photos.length; const p = photos[i]; $('.pv-img img', el).src = p.src; $('.pv-img img', el).alt = p.name; $('.cnt', el).textContent = `${i + 1} of ${photos.length}`; r.setTitle(`${p.name} - Picture Viewer`) };
        el.addEventListener('click', e => { const b = e.target.closest('[data-pv]'); if (b) show(i + +b.dataset.pv) });
        r.update = n => show(+n || 0); show(i);
      },
    }),
    /* ----- HOTG IM ----- */
    buddy: () => ({
      title: 'Buddy List', icon: 'bubble', w: 200, h: 420, nomax: true, x: SW - 200 - 18, y: 18,
      menu: [['My IM', [['Sign Off', 'close']]], ['People', [['Send Instant Message', () => open('im')], ['Get Buddy Info', () => open('info')]]], ['Help', [['About HOTG', () => open('about')]]]],
      html: `<div class="bl-ban"><img src="${I('bubble')}" alt=""><div><b>HOTG IM</b><span>History of the Game</span></div></div>
        <div class="bl-tabs"><span class="on">Online</span><span>List Setup</span></div>
        <div class="bl-tree" role="tree">
          <button type="button" class="bl-g focus" data-grp="b"><i></i><span class="cnt">Buddies (0/1)</span></button>
          <div data-in="b"><button type="button" class="bl-b" data-baron hidden title="Double-click to send an IM"><img src="../${esc(who.photo)}" alt="">${esc(who.name)}</button></div>
          <button type="button" class="bl-g" data-grp="f"><i></i><span>Family (0/0)</span></button><div data-in="f"></div>
          <button type="button" class="bl-g" data-grp="c"><i></i><span>Co-Workers (0/0)</span></button><div data-in="c"></div>
          <button type="button" class="bl-g" data-grp="o"><i></i><span>Offline (0/0)</span></button><div data-in="o"></div>
        </div>
        <div class="bl-btns"><button type="button" data-open="im"><img src="${I('bubble')}" alt="">IM</button><button type="button" disabled><img src="${I('mail')}" alt="">Chat</button><button type="button" data-open="info"><img src="${I('clip')}" alt="">Info</button><button type="button" disabled><img src="${I('clock')}" alt="">Away</button></div>`,
      init: el => {
        const b = $('[data-baron]', el);
        // he signs on a moment after the list opens (bold while the door is open, like the real list)
        setTimeout(() => { b.hidden = false; b.classList.add('door'); $('.cnt', el).textContent = 'Buddies (1/1)'; setTimeout(() => b.classList.remove('door'), 4000) }, 900);
        b.addEventListener('click', () => b.classList.add('sel'));
        b.addEventListener('dblclick', () => open('im'));
        b.addEventListener('pointerup', e => { if (e.pointerType === 'touch') open('im') });
        b.addEventListener('keydown', e => { if (e.key === 'Enter') open('im') });
        el.addEventListener('click', e => { const g = e.target.closest('[data-grp]'); if (!g) return; const box = $(`[data-in="${g.dataset.grp}"]`, el); box.hidden = !box.hidden; g.classList.toggle('shut', box.hidden) });
        el.addEventListener('pointerdown', e => { if (!e.target.closest('[data-baron]')) b.classList.remove('sel') });
      },
    }),
    im: () => ({
      title: `You : ${who.name} - Instant Message`, icon: 'bubble', w: 560, h: 420, focus: '.im-in',
      menu: [['File', [['Close', 'close']]], ['Edit', [['Select All', r => { const n = $('.im-in', r.el); n.focus(); document.execCommand('selectAll') }]]], ['Insert', [['Smiley', r => { const n = $('.im-in', r.el); n.focus(); document.execCommand('insertText', false, ':-)') }]]], ['People', [['Get Buddy Info', () => open('info')], ["Open Baron's Locker", () => open('locker')]]]],
      html: `<div class="im"><div class="im-ic"><img src="../${esc(who.photo)}" alt="${esc(who.name)}"></div><div class="im-log" role="log" aria-live="polite"></div>
          <div class="im-ic me"><img src="${I('ball')}" alt="You"></div>
          <div class="im-fmt"><button type="button" data-f="decreaseFontSize" title="Smaller text" style="font-size:10px!important">A</button><button type="button" data-f="increaseFontSize" title="Larger text" style="font-size:14px!important">A</button><span class="sep"></span><button type="button" data-f="bold" title="Bold">B</button><button type="button" data-f="italic" title="Italic" style="font-style:italic">I</button><button type="button" data-f="underline" title="Underline" style="text-decoration:underline">U</button><span class="sep"></span><button type="button" data-f="smile" title="Insert smiley" style="font-family:Tahoma!important;font-weight:normal!important">:-)</button></div>
          <div class="im-in" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Message to ${esc(who.name)}" data-ph="Type your question for ${esc(who.first)}. Press Enter to send."></div></div>
        <div class="im-foot"><span class="who">${esc(who.name)} is online.</span><button type="button" class="im-send" disabled><img src="${I('mail')}" alt="">Send</button></div>`,
      init: el => imInit(el),
    }),
    info: () => ({
      title: `Buddy Info: ${who.name}`, icon: 'clip', w: 360, h: 'auto', dialog: true,
      html: `<div class="bi"><img src="../${esc(who.photo)}" alt="${esc(who.name)}"><div><h4>${esc(who.name)}</h4><p>${esc(who.line)}</p><p>Online</p><small>Photo: ${esc(who.credit)}</small></div></div><div class="ab-ft"><button type="button" class="btn" data-open="locker">Open locker</button>&nbsp;&nbsp;<button type="button" class="btn def" data-open="im">Send IM</button></div>`,
    }),
    /* ----- Drops: a period web page ----- */
    drops: a => ({
      title: 'HOTG Drops: Edition 001 - Web Browser', icon: 'globe', w: 940, h: 620,
      menu: [['File', [['Close', 'close']]], ['Edit', [['Select All', null]]], ['View', [['Refresh', r => r.ink(0)]]], ['Favorites', [['Add to Favorites...', null]]], ['Tools', [['Internet Options...', null]]], ['Help', [['About HOTG', () => open('about')]]]],
      html: `<div class="ex-tools"><button type="button" disabled><span class="rnd"></span>Back</button><button type="button" disabled><span class="rnd fw"></span></button><span class="sep"></span><button type="button" data-open="player"><img src="${I('reel')}" alt="">Archive</button><button type="button" data-open="locker"><img src="${I('locker')}" alt="">Lockers</button></div>
        <div class="ex-addr"><span>Address</span><div class="field"><img src="${I('globe')}" alt="">http://hotg/drops/edition-001.html</div><button type="button" class="go"><i></i>Go</button></div>
        <div class="br-page">
          <div class="wp-head"><div class="mark"><img src="${I('ball')}" alt=""><div>HOTG<small>History of the Game</small></div></div>
            <nav class="wp-tabs"><button type="button" data-open="bk">Play</button><button type="button" data-open="player">Archive</button><button type="button" data-open="locker">Lockers</button><button type="button" class="on">Drops</button><button type="button" data-open="join">Join</button></nav></div>
          <div class="wp-crumb"><a data-open="about">Home</a> &gt; <a>Drops</a> &gt; Edition 001</div>
          <div class="wp-main"><div class="wp-shot"><div class="big"><img alt=""></div><div class="wp-sw">${X.INKS.map((k, i) => `<button type="button" data-ink="${i}" title="${k.t}"><img src="${k.src}" alt="${k.t}"></button>`).join('')}</div></div>
            <div class="wp-buy"><h1>Official Archive Ball</h1><p class="ed">Edition 001</p><p>One ball in five inks. Click a swatch to see each one.</p>
              <dl><dt>Edition</dt><dd>001</dd><dt>Inks</dt><dd>${X.INKS.map(k => k.t).join(', ')}</dd><dt>Showing</dt><dd class="cur"></dd></dl>
              <button type="button" class="wp-cta" data-open="join" data-arg="fan">Get first look</button>
              <small>Fans get first look at every drop. This is a prototype page: nothing here is for sale.</small></div></div>
          <div class="wp-foot">HOTG · History of the Game · The game's living archive, told by the players who made it.</div>
        </div>
        <div class="sbar"><span class="br-st"><img src="${I('globe')}" alt="">Done</span><span>Internet</span></div>`,
      init: (el, r) => {
        r.ink = i => { const k = X.INKS[i]; $('.wp-shot .big img', el).src = k.src; $('.wp-shot .big img', el).alt = `Official Archive Ball, ${k.t}`; $('.cur', el).textContent = k.t; $$('[data-ink]', el).forEach(b => b.classList.toggle('on', +b.dataset.ink === i)) };
        el.addEventListener('click', e => { const b = e.target.closest('[data-ink]'); if (b) r.ink(+b.dataset.ink) });
        r.ink(1);
      },
    }),
    /* ----- Join: setup wizard ----- */
    join: a => ({
      title: 'Join HOTG', icon: 'setup', w: 500, h: 384, dialog: true,
      html: `<div class="wz"><div class="wz-pg"></div><div class="wz-ft"><button type="button" class="btn" data-w="back">&lt; Back</button><button type="button" class="btn def" data-w="next">Next &gt;</button><button type="button" class="btn cancel" data-close>Cancel</button></div></div>`,
      init: (el, r) => wizInit(el, r, a),
    }),
    /* ----- Display Properties (right-click the desktop) ----- */
    display: () => ({
      title: 'Display Properties', icon: 'picture', w: 404, h: 'auto', dialog: true,
      html: `<div class="dp"><div class="dp-tabs"><span>Themes</span><span class="on">Desktop</span><span>Screen Saver</span><span>Appearance</span><span>Settings</span></div>
        <div class="dp-pane"><div class="dp-mon"><div class="dp-scr"></div></div>
          <label class="dp-l">Background:</label><div class="dp-list" role="listbox">${WALLS.map(w => `<button type="button" role="option" data-wall="${w.k}"><img src="${I(w.k === 'none' ? 'help' : 'picture')}" alt="">${esc(w.t)}</button>`).join('')}</div></div>
        <div class="ab-ft" style="gap:6px;padding-top:10px"><button type="button" class="btn def" data-dp="ok">OK</button><button type="button" class="btn" data-close>Cancel</button><button type="button" class="btn" data-dp="apply">Apply</button></div></div>`,
      init: (el, r) => {
        let pick = store.get('xp:wall', 'warriors');
        const draw = () => { $$('[data-wall]', el).forEach(b => b.classList.toggle('on', b.dataset.wall === pick)); $('.dp-scr', el).style.background = (WALLS.find(w => w.k === pick) || WALLS[0]).css };
        el.addEventListener('click', e => {
          const w = e.target.closest('[data-wall]'); if (w) { pick = w.dataset.wall; draw() }
          const a = e.target.closest('[data-dp]'); if (a) { setWall(pick); store.set('xp:wall', JSON.stringify(pick)); if (a.dataset.dp === 'ok') close(r.id) }
        });
        draw();
      },
    }),
    /* ----- Help and Support ----- */
    about: () => ({
      title: 'About HOTG', icon: 'help', w: 460, h: 'auto', dialog: true,
      html: `<div class="ab-ban"><img src="${I('ball')}" alt=""><div><b>History of the Game</b><span>The game's living archive, told by the players who made it.</span></div></div>
        <div class="ab-bd"><p>Everything on this desktop is HOTG: today's Ball Knowledge, the matchup, the archive, Baron's locker, the drop, and the sign-up. Ask Baron is in HOTG IM.</p>
          <p><b>Three paths</b></p><ul>${Object.values(X.PATHS).map(p => `<li><b>${esc(p.t)}</b>: ${esc(p.s.toLowerCase())}</li>`).join('')}</ul>
          <p><b>Credits</b></p><ul><li>Photos of Baron Davis: ${esc(who.credit)}</li><li>Facts, clues and career numbers: ${esc(D.snapshot)}</li><li>Videos play from YouTube, and each one names its channel.</li></ul>
          <p style="color:#555">Prototype. Nothing you type here is sent.</p></div>
        <div class="ab-ft"><button type="button" class="btn def" data-close>OK</button></div>`,
      focus: '.btn',
    }),
  };

  /* ----- Ball Knowledge ----- */
  async function copyBK(btn) { const ok = await X.copy(bk.share()); if (btn) btn.textContent = ok ? 'Copied' : 'Copy failed'; else msgbox('Ball Knowledge', ok ? 'Your result is on the clipboard. Paste it in the group chat.' : esc(bk.share()), 'ball') }
  function bkInit(el) {
    const list = $('.bk-clues', el), form = $('.bk-g', el), inp = $('#bk-in', el), ac = $('.ac', el), miss = $('.bk-miss', el), done = $('.bk-done', el), left = $('.bk-left', el);
    let opts = [], sel = -1;
    const render = fresh => {
      const o = bk.open(), st = bk.st;
      list.innerHTML = pz.clues.map(([k, v], i) => i < o
        ? `<li class="${fresh && i === o - 1 ? 'new' : ''}"><span class="n">${i + 1}.</span><span class="k">${esc(k)}</span><span>${esc(v)}</span></li>`
        : `<li class="lock"><span class="n">${i + 1}.</span><span class="k">${esc(k)}</span><span>Opens after miss ${i}</span></li>`).join('');
      const ms = bk.misses(); miss.innerHTML = ms.length ? 'Misses: ' + ms.map(m => `<s>${esc(m)}</s>`).join(', ') : '';
      left.textContent = st.done ? (st.won ? `Solved in ${st.g.length} of ${MAX}` : 'Out of guesses') : `${bk.left()} of ${MAX} guesses left`;
      form.hidden = st.done;
      done.hidden = !st.done;
      if (st.done) done.innerHTML = `<img src="${I(st.won ? 'ball' : 'help')}" alt=""><div><h5>${st.won ? `Solved in ${st.g.length} of ${MAX}.` : 'Out of guesses.'}</h5><div>It was <b>${esc(pz.name)}</b>.</div><div class="sq">${bk.squares()}</div>
        <div class="acts"><button type="button" class="btn def" data-copy>Copy result</button><a class="btn" href="${esc(pz.src)}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;justify-content:center;color:#000;text-decoration:none">Read his story</a></div>
        <p style="margin:8px 0 0;color:#555">A new player tomorrow: No. ${String(X.day + 2).padStart(3, '0')}.</p></div>`;
    };
    const closeAC = () => { ac.hidden = true; inp.setAttribute('aria-expanded', 'false'); sel = -1 };
    const drawAC = () => { ac.innerHTML = opts.map((n, i) => `<li role="option" aria-selected="${i === sel}" class="${i === sel ? 'on' : ''}" data-n="${esc(n)}">${esc(n)}</li>`).join(''); ac.hidden = !opts.length; inp.setAttribute('aria-expanded', String(!!opts.length)) };
    const guess = name => {
      if (!bk.guess(name)) { miss.innerHTML = `<s>Already tried ${esc(name)}.</s>`; return }
      inp.value = ''; closeAC(); render(true); if (!bk.st.done) inp.focus();
    };
    inp.addEventListener('input', () => { opts = bk.suggest(inp.value); sel = opts.length ? 0 : -1; drawAC() });
    inp.addEventListener('keydown', e => {
      if (ac.hidden) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : opts.length - 1)) % opts.length; drawAC() }
      if (e.key === 'Escape') { e.stopPropagation(); closeAC() }
    });
    inp.addEventListener('blur', () => setTimeout(closeAC, 150));
    ac.addEventListener('pointerdown', e => { const li = e.target.closest('li'); if (li) { e.preventDefault(); guess(li.dataset.n) } });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const v = inp.value.trim(); if (!v) return;
      const exact = X.D.pool.find(p => X.norm(p) === X.norm(v));
      const pick = sel >= 0 && opts[sel] ? opts[sel] : exact;
      if (!pick) { miss.innerHTML = `<s>Pick a player from the list.</s>`; return }
      guess(pick);
    });
    done.addEventListener('click', e => { const b = e.target.closest('[data-copy]'); if (b) copyBK(b) });
    render(false);
  }

  /* ----- Matchup ----- */
  function muInit(el) {
    const box = $('.mu-box', el);
    const draw = () => {
      const v = X.vote.get();
      if (v === null) {
        box.innerHTML = `<div class="mu-opts"><button type="button" class="mu-o" data-v="0"><b>${esc(mu[0].name)}</b><span>Vote for him</span></button><span class="mu-vs">vs.</span><button type="button" class="mu-o" data-v="1"><b>${esc(mu[1].name)}</b><span>Vote for him</span></button></div>
          <p style="margin:10px 0 0;color:#555">Vote first. Their career numbers show after.</p>`;
        return;
      }
      box.innerHTML = `<table class="lv"><thead><tr><th>Per game, career</th>${mu.map((p, i) => `<th>${esc(p.name)}${i === v ? ' (your pick)' : ''}</th>`).join('')}</tr></thead>
        <tbody>${X.STATS.map(([k, l]) => { const a = mu[0][k], b = mu[1][k]; return `<tr><td>${l}</td><td class="${a > b ? 'lead' : ''}">${a.toFixed(1)}</td><td class="${b > a ? 'lead' : ''}">${b.toFixed(1)}</td></tr>` }).join('')}</tbody></table>
        <div class="mu-res"><p>You picked <b>${esc(mu[v].name)}</b>. New matchup tomorrow.</p><p style="color:#555">Numbers from Wikipedia: ${mu.map(p => `<a href="${esc(p.src)}" target="_blank" rel="noopener">${esc(p.name)}</a>`).join(', ')}.</p></div>`;
    };
    box.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { X.vote.set(+b.dataset.v); draw() } });
    draw();
  }

  /* ----- HOTG Player ----- */
  function playerInit(el, r, a) {
    const list = X.allTapes, scrn = $('.mp-scr', el), info = $('.mp-info', el), st = $('.mp-now-t', el), tm = $('.mp-time', el), bar = $('.mp-seek i', el), playB = $('[data-c="play"]', el);
    let i = 0, frame = null, state = -1, cur = 0, dur = 0;
    const playIcon = p => { playB.innerHTML = p ? '<svg viewBox="0 0 10 10"><path d="M2 1h2.2v8H2zM5.8 1H8v8H5.8z"/></svg>' : '<svg viewBox="0 0 10 10"><path d="M2 1l7 4-7 4z"/></svg>'; playB.setAttribute('aria-label', p ? 'Pause' : 'Play') };
    const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const post = (func, args = []) => { try { frame && frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args }), '*') } catch {} };
    const poster = t => { const m = D.moments.find(x => x.yt === t.yt); return m && m.poster ? '../../' + m.poster : X.thumb(t.yt) };
    const select = (n, play) => {
      i = (n + list.length) % list.length; const t = list[i];
      $$('[data-t]', el).forEach(b => b.classList.toggle('on', +b.dataset.t === i));
      const on = $(`[data-t="${i}"]`, el); if (on) on.scrollIntoView({ block: 'nearest' });
      info.innerHTML = `<b>${esc(t.title)}</b><span>${esc(t.group)} · ${esc(t.sub)}${t.note ? ' · ' + esc(t.note) : ''}</span><br><span>Video: ${esc(t.channel)} on YouTube, "${esc(t.yt_title)}"${t.src && !/youtube\.com/.test(t.src) ? ` · <a href="${esc(t.src)}" target="_blank" rel="noopener">Source</a>` : ''}</span>`;
      cur = 0; dur = 0; bar.style.width = '0'; tm.textContent = '';
      if (play) load(); else idle();
    };
    const idle = () => { if (frame) frame.remove(); frame = null; state = -1; playIcon(false); scrn.innerHTML = `<img class="poster" src="${poster(list[i])}" alt=""><button type="button" class="big" data-c="play" aria-label="Play"></button>`; st.textContent = 'Ready: ' + list[i].title };
    const load = () => {
      scrn.innerHTML = ''; frame = document.createElement('iframe');
      frame.src = X.embed(list[i].yt); frame.title = list[i].title; frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.addEventListener('load', () => { try { frame.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'hotg', channel: 'widget' }), '*') } catch {} });
      scrn.append(frame); playIcon(true); st.textContent = 'Playing: ' + list[i].title;
    };
    const onMsg = e => {
      if (!frame || e.source !== frame.contentWindow) return;
      let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data } catch { return }
      if (!d || d.event !== 'infoDelivery' || !d.info) return;
      if (d.info.duration) dur = d.info.duration;
      if (d.info.currentTime != null) cur = d.info.currentTime;
      if (d.info.playerState != null) { state = d.info.playerState; playIcon(state === 1 || state === 3); st.textContent = (state === 2 ? 'Paused: ' : state === 0 ? 'Finished: ' : 'Playing: ') + list[i].title; if (state === 0) setTimeout(() => r.step(1, true), 1200) }
      if (dur) { bar.style.width = Math.min(100, cur / dur * 100) + '%'; tm.textContent = `${fmt(cur)} / ${fmt(dur)}` }
    };
    window.addEventListener('message', onMsg);
    r.toggle = () => { if (!frame) return load(); if (state === 1 || state === 3) post('pauseVideo'); else post('playVideo') };
    r.stop = () => { idle(); st.textContent = 'Stopped' };
    r.step = (d, play) => select(i + d, play || !!frame);
    r.jump = k => { const g = X.tapes.find(x => x.k === k); const n = list.findIndex(t => t.group === g.t); select(n, false); const h = $(`[data-g="${k}"]`, el); if (h) h.scrollIntoView({ block: 'start' }) };
    r.kill = () => { window.removeEventListener('message', onMsg); if (frame) frame.remove() };
    r.update = n => select(+n || 0, true);
    el.addEventListener('click', e => {
      const t = e.target.closest('[data-t]'); if (t) return select(+t.dataset.t, true);
      const c = e.target.closest('[data-c]'); if (!c) return;
      ({ play: () => r.toggle(), stop: () => r.stop(), prev: () => r.step(-1), next: () => r.step(1) })[c.dataset.c]();
    });
    select(+a || 0, a != null);
  }

  /* ----- HOTG IM: you ask, HOTG's system answers; never Baron's words ----- */
  function imInit(el) {
    const log = $('.im-log', el), inp = $('.im-in', el), send = $('.im-send', el);
    const kept = store.get('ask:2000s', []);
    const line = q => `<p><span class="nm me">You:</span> ${esc(q)}</p>`;
    const sys = first => `<div class="sys"><b>Auto-response from HOTG:</b> ${esc(X.askSent())}${first && X.askNote() ? `<small>${esc(X.askNote())}</small>` : ''}</div>`;
    let shownNote = false;
    if (kept.length) { log.innerHTML = kept.map(q => line(q.q)).join('') + sys(!shownNote); shownNote = true; log.scrollTop = log.scrollHeight }
    const upd = () => { send.disabled = !inp.textContent.trim() };
    inp.addEventListener('input', upd);
    const go = () => {
      const q = inp.innerText.replace(/\s+/g, ' ').trim(); if (!q) return;
      inp.innerHTML = ''; upd();
      log.insertAdjacentHTML('beforeend', line(q)); log.scrollTop = log.scrollHeight;
      kept.push({ q, at: Date.now() }); store.set('ask:2000s', kept.slice(-20));
      setTimeout(() => { log.insertAdjacentHTML('beforeend', sys(!shownNote)); shownNote = true; log.scrollTop = log.scrollHeight }, 650);
      inp.focus();
    };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go() } });
    send.addEventListener('click', go);
    $('.im-fmt', el).addEventListener('mousedown', e => e.preventDefault());
    $('.im-fmt', el).addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; inp.focus(); const f = b.dataset.f; if (f === 'smile') document.execCommand('insertText', false, ':-)'); else if (f.endsWith('FontSize')) document.execCommand('fontSize', false, f.startsWith('inc') ? '4' : '2'); else document.execCommand(f); upd() });
  }

  /* ----- Join wizard ----- */
  function wizInit(el, r, a) {
    const pg = $('.wz-pg', el), back = $('[data-w="back"]', el), next = $('[data-w="next"]', el);
    let step = a && X.PATHS[a] ? 1 : 0, path = (a && X.PATHS[a]) ? a : (pathKey() || 'fan'), contact = '';
    const draw = () => {
      back.disabled = step === 0 || step === 3; next.textContent = step === 3 ? 'Finish' : 'Next >'; $('[data-close]', el).disabled = step === 3;
      if (step === 0) pg.innerHTML = `<div class="wz-side"><img src="${I('setup')}" alt=""></div><div class="wz-wel"><h3>Welcome to the HOTG Setup Wizard</h3><p>This wizard signs you up for History of the Game, the game's living archive, told by the players who made it.</p><p>You'll pick a path, then leave an email address or a phone number.</p><p style="margin-top:28px">To continue, click Next.</p></div>`;
      if (step === 1) pg.innerHTML = `<div class="wz-in"><div class="wz-hd"><div><b>Choose your path</b><span>Which one are you?</span></div><img src="${I('ball')}" alt=""></div><div class="wz-bd">${Object.entries(X.PATHS).map(([k, p]) => `<label class="rad"><input type="radio" name="wzp" value="${k}"${k === path ? ' checked' : ''}><span><b>${esc(p.role)}</b><em>${esc(p.s)} ${esc(p.d.replace(/^For [^.]+\. /, ''))}</em></span></label>`).join('')}</div></div>`;
      if (step === 2) pg.innerHTML = `<div class="wz-in"><div class="wz-hd"><div><b>How do we reach you?</b><span>Leave an email address or a phone number.</span></div><img src="${I('mail')}" alt=""></div><div class="wz-bd"><label class="f" for="wz-c">E-mail address or phone number:</label><input id="wz-c" class="txt" type="text" autocomplete="email" value="${esc(contact)}"><div class="err" aria-live="polite"></div><p style="margin-top:14px;color:#444">Path: <b>${esc(X.PATHS[path].role)}</b>. You can change it with &lt; Back.</p></div></div>`;
      if (step === 3) pg.innerHTML = `<div class="wz-side"><img src="${I('setup')}" alt=""></div><div class="wz-wel"><h3>Completing the HOTG Setup Wizard</h3><p>You picked <b>${esc(X.PATHS[path].role)}</b>: ${esc(X.PATHS[path].s.toLowerCase())}</p><p>We'd reach you at <b>${esc(contact)}</b>.</p><p>This is a prototype, so nothing was sent.</p><p style="margin-top:28px">To close this wizard, click Finish.</p></div>`;
      const f = $('#wz-c', el); if (f) setTimeout(() => f.focus(), 20); else next.focus();
    };
    el.addEventListener('change', e => { if (e.target.name === 'wzp') path = e.target.value });
    back.addEventListener('click', () => { if (step > 0) { step--; draw() } });
    next.addEventListener('click', () => {
      if (step === 2) { const v = $('#wz-c', el).value.trim(); contact = v; if (!X.contactOk(v)) { $('.err', el).textContent = 'Type an email address (name@example.com) or a phone number with area code.'; return } store.set('xp:path', JSON.stringify(path)) }
      if (step === 3) return close(r.id);
      step++; draw();
    });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'wz-c') { e.preventDefault(); next.click() } });
    draw();
  }

  /* ---------- boot ---------- */
  addEventListener('resize', fit); fit();
  open('buddy');
  focus(null);
  window.XPDesk = { open, close, minimize, focus, msgbox };
})();
