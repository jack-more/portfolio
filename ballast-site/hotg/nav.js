// HOTG v2 · "where to go" in each era's own device. Same 7 places + 3 paths everywhere; only the object changes.
// 70s: newspaper sports section · 80s: magazine contents page · 90s: newer magazine (SPEC-NAV-PRINT.md)
// 2000s: Windows XP desktop + AIM in a CRT (computer) / silver flip phone (phone) · 2010s: iOS 7 iPhone · 2020s: iOS 18 iPhone (SPEC-NAV-DEVICES.md).
// Every object sits in its era's room (the stages at the bottom). Specs in ~/Desktop/BALLAST/HOTG-Design-Play/reference/eras/. No real logos anywhere.
(() => {
  const init = () => {
    const A = window.HOTG_APP; if (!A) return;
    const { D, PATHS, ASSISTANT, esc, go, play, oh, pz, no } = A;
    const root = document.getElementById('obj'); if (!root) return;
    const B = D.baron, M = D.moments;
    const thumb = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    const PLACES = { play: 'Ball Knowledge', matchup: 'Matchup', archive: 'Archive', locker: 'Lockers', oldhead: 'Old Head', drops: 'Drops', join: 'Join' };
    const toEra = () => { window.scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => document.getElementById('era').focus(), 400) };
    const nextGame = () => { const t = new Date(); t.setHours(24, 0, 0, 0); const ms = Math.max(0, t - Date.now()); return { h: Math.floor(ms / 36e5), m: Math.floor(ms % 36e5 / 6e4), s: Math.floor(ms % 6e4 / 1e3) } };
    const pad = n => String(n).padStart(2, '0');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const pathBody = key => { const p = PATHS[key], m = p.meter();
      return { p, m, html: `<p>${esc(p.d)}</p><ul>${p.get.map(g => `<li>${esc(g)}</li>`).join('')}</ul><p class="dv-meter"><b>${esc(m.k)}:</b> ${m.v || '–'} <span>${esc(m.note)}</span></p>` } };
    const ctaGo = key => { const c = PATHS[key].cta; if (c[2]) { const r = document.querySelector(`input[name=role][value="${c[2]}"]`); if (r) r.checked = true } go(c[1].slice(1)) };
    const reply = q => { const r = oh.answer(q); return r.length ? r : [{ text: oh.NONE }] };
    // simple white line glyphs for flat icons (iOS 7 / iOS 18)
    const G = {
      ball: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5v17M6 5.8c3 2.6 3 9.8 0 12.4M18 5.8c-3 2.6-3 9.8 0 12.4"/>',
      film: '<rect x="4" y="5" width="16" height="14" rx="1.5"/><path d="M8 5v14M16 5v14M4 9h4M4 15h4M16 9h4M16 15h4"/>',
      locker: '<rect x="6" y="3.5" width="12" height="17" rx="1"/><path d="M9 7h6M9 9h6M9 11h6M15 14v2"/>',
      gift: '<rect x="4" y="9" width="16" height="11" rx="1"/><path d="M3 9h18M12 9v11M12 9c-2-4-6-4-6-1.5S10 9 12 9c2 0 6-.5 6-3S14 5 12 9"/>',
      chat: '<path d="M5 6h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-8l-4 3.5V16H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z"/>',
      vs: '<path d="M4 7l3 10 3-10M20 8.5c-1-1.2-5.5-1.6-5.5.8 0 2.8 6 1.6 6 4.4 0 2.4-4.8 2.2-6 .8"/>',
      join: '<circle cx="10" cy="8" r="3.5"/><path d="M3.5 19c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M19 8v6M16 11h6"/>',
      path: '<path d="M4 18c4 0 4-12 8-12s4 12 8 12"/><circle cx="4" cy="18" r="1.6"/><circle cx="20" cy="18" r="1.6"/><circle cx="12" cy="6" r="1.6"/>',
      heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
      save: '<path d="M7 4h10v16l-5-4-5 4z"/>',
      share: '<path d="M14 5l6 6-6 6M20 11H10a6 6 0 0 0-6 6v2"/>',
    };
    const svg = (k, w = 1.7) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${G[k]}</svg>`;

    /* ================= Windows XP desktop + AIM (2000s, computer) ================= */
    const xp = document.createElement('div'); xp.className = 'dv dv--xp'; xp.setAttribute('aria-label', 'HOTG desktop, 2000s');
    const fileIcon = (id, label, kind, img) => `<button class="xp-icon" type="button" data-go="${id}"><i class="xp-ic xp-ic--${kind}"${img ? ` style="--img:url(${img})"` : ''}></i><span>${esc(label)}</span></button>`;
    xp.innerHTML = `
      <div class="xp-desk">
        <div class="xp-icons">
          ${fileIcon('play', 'Ball Knowledge.exe', 'exe', 'img/ball-black.webp')}
          ${fileIcon('matchup', 'Matchup.exe', 'vs')}
          ${fileIcon('archive', 'Archive', 'folder')}
          ${fileIcon('locker', 'Lockers', 'folder')}
          ${fileIcon('drops', 'Drops', 'folder')}
          ${fileIcon('join', 'Join HOTG', 'setup')}
        </div>
        <section class="xp-win xp-win--buddy" data-win="buddy">
          <header class="xp-title"><span>${ASSISTANT} · Buddy List</span><span class="xp-caps"><button type="button" data-min="buddy" aria-label="Minimise">_</button><button type="button" tabindex="-1" aria-hidden="true">□</button><button type="button" class="x" data-close="buddy" aria-label="Close">×</button></span></header>
          <nav class="xp-menu"><span>My HOTG</span><span>People</span><span>Help</span></nav>
          <div class="xp-tabs"><b>Online</b><span>List Setup</span></div>
          <div class="xp-tree">
            <p class="xp-grp">▼ Old Heads (1/1)</p>
            <button type="button" class="xp-bud" data-im>${ASSISTANT}<em>Ask me anything on file</em></button>
            <p class="xp-grp">▼ Paths (3/3)</p>
            ${Object.entries(PATHS).map(([k, p]) => `<button type="button" class="xp-bud" data-path="${k}">${esc(p.t)}</button>`).join('')}
            <p class="xp-grp xp-grp--off">▼ Invite next (0/6)</p>
            ${['Dominique Wilkins', 'Kevin Garnett', 'Tim Duncan', 'Hakeem Olajuwon', 'Allen Iverson', 'Steve Francis'].map(n => `<span class="xp-off">${esc(n)}</span>`).join('')}
          </div>
          <div class="xp-buttons"><button type="button" data-im>IM</button><button type="button" data-go="locker">Info</button><button type="button" data-go="oldhead">Away</button></div>
        </section>
        <section class="xp-win xp-win--im" data-win="im" hidden>
          <header class="xp-title"><span>${ASSISTANT} : You · Instant Message</span><span class="xp-caps"><button type="button" data-min="im" aria-label="Minimise">_</button><button type="button" tabindex="-1" aria-hidden="true">□</button><button type="button" class="x" data-close="im" aria-label="Close">×</button></span></header>
          <nav class="xp-menu"><span>File</span><span>Edit</span><span>Insert</span><span>People</span></nav>
          <div class="xp-imbody"><div class="xp-log" aria-live="polite"><p><b class="r">${ASSISTANT}:</b> ask me about Baron's career, his moments, or a matchup. I only answer from the archive.</p></div>
            <form class="xp-compose"><label class="sr" for="xp-q">Message</label><input id="xp-q" type="text" autocomplete="off" placeholder="${esc(oh.TRY[0])}"><button type="submit">Send</button></form></div>
        </section>
        <section class="xp-win xp-win--path" data-win="path" hidden>
          <header class="xp-title"><span data-ptitle>Fan · HOTG</span><span class="xp-caps"><button type="button" data-min="path" aria-label="Minimise">_</button><button type="button" tabindex="-1" aria-hidden="true">□</button><button type="button" class="x" data-close="path" aria-label="Close">×</button></span></header>
          <div class="xp-pathbody"></div>
        </section>
        <div class="xp-start" hidden>
          <header class="xp-sh"><img src="img/baron-cut.webp" alt=""><b data-shname>Choose your path</b></header>
          <div class="xp-cols">
            <div class="xp-left">
              ${Object.entries(PATHS).map(([k, p], i) => `<button type="button" class="xp-pin" data-path="${k}"><i class="xp-ic xp-ic--sm xp-ic--${['exe', 'setup', 'folder'][i]}" style="--img:url(img/ball-black.webp)"></i><span><b>${esc(p.t)}</b><em>${esc({ fan: 'Play, vote, collect', hooper: 'For retired players', editor: 'Cut the moments' }[k])}</em></span></button>`).join('')}
              <hr><button type="button" class="xp-all">All Programs <i>▶</i></button>
              <div class="xp-fly" hidden>${Object.entries(PLACES).map(([id, l]) => `<button type="button" data-go="${id}">${esc(l)}</button>`).join('')}</div>
            </div>
            <div class="xp-right">${[['archive', 'My Archive'], ['locker', 'My Lockers'], ['oldhead', ASSISTANT], ['drops', 'Drops'], ['join', 'Join HOTG']].map(([id, l]) => `<button type="button" data-go="${id}">${esc(l)}</button>`).join('')}</div>
          </div>
          <footer class="xp-sf"><button type="button" data-switch>Switch path</button><button type="button" data-era-change>Change era</button></footer>
        </div>
        <button type="button" class="xp-balloon" data-go="drops"><b>New drop</b>Official Archive Ball, Edition 001. Click here to see it.<i aria-hidden="true">×</i></button>
      </div>
      <div class="xp-bar"><button type="button" class="xp-startbtn" aria-expanded="false"><img src="img/ball-black.webp" alt="">start</button>
        <div class="xp-tasks"><button type="button" data-task="buddy" class="on">Buddy List</button><button type="button" data-task="im" hidden>${ASSISTANT}</button><button type="button" data-task="path" hidden>Path</button></div>
        <span class="xp-tray"><span class="xp-clock"></span></span></div>`;
    const X = s => xp.querySelector(s), XX = s => [...xp.querySelectorAll(s)];
    const win = n => X(`[data-win="${n}"]`), task = n => X(`[data-task="${n}"]`);
    const open = n => { const w = win(n); w.hidden = false; task(n).hidden = false; XX('.xp-tasks button').forEach(b => b.classList.toggle('on', b === task(n))); XX('.xp-win').forEach(x => x.classList.toggle('top', x === w)) };
    const startM = X('.xp-start'), startB = X('.xp-startbtn');
    const toggleStart = v => { startM.hidden = !v; startB.setAttribute('aria-expanded', String(v)); startB.classList.toggle('on', v) };
    const openPath = k => { const b = pathBody(k); X('[data-ptitle]').textContent = `${b.p.t} · HOTG`; X('[data-shname]').textContent = b.p.t;
      X('.xp-pathbody').innerHTML = `<h4>${esc(b.p.t)}</h4>${b.html}<div class="xp-dlg"><button type="button" data-cta="${k}">${esc(b.p.cta[0])}</button><button type="button" data-close="path">Cancel</button></div>`;
      open('path'); toggleStart(false) };
    xp.addEventListener('click', e => {
      const t = e.target;
      if (t.closest('.xp-startbtn')) return toggleStart(startM.hidden);
      if (t.closest('.xp-all')) { X('.xp-fly').hidden = !X('.xp-fly').hidden; return }
      const g = t.closest('[data-go]'); if (g) { if (g.classList.contains('xp-balloon') && t.tagName === 'I') { g.hidden = true; return } toggleStart(false); return go(g.dataset.go) }
      const p = t.closest('[data-path]'); if (p) return openPath(p.dataset.path);
      if (t.closest('[data-im]')) { open('im'); X('#xp-q').focus(); return }
      const c = t.closest('[data-close]'); if (c) { win(c.dataset.close).hidden = true; task(c.dataset.close).hidden = c.dataset.close !== 'buddy'; return }
      const mn = t.closest('[data-min]'); if (mn) { win(mn.dataset.min).hidden = true; return }
      const tk = t.closest('[data-task]'); if (tk) { const w = win(tk.dataset.task); if (w.hidden) open(tk.dataset.task); else w.hidden = true; return }
      if (t.closest('[data-cta]')) return ctaGo(t.closest('[data-cta]').dataset.cta);
      if (t.closest('[data-switch]')) { XX('.xp-pin')[0].focus(); return }
      if (t.closest('[data-era-change]')) { toggleStart(false); return toEra() }
      if (!t.closest('.xp-start')) toggleStart(false);
    });
    X('.xp-compose').addEventListener('submit', e => {
      e.preventDefault(); const q = X('#xp-q').value.trim(); if (!q) return; X('#xp-q').value = '';
      const log = X('.xp-log'); log.insertAdjacentHTML('beforeend', `<p><b class="b">You:</b> ${esc(q)}</p>`);
      setTimeout(() => { reply(q).forEach(h => log.insertAdjacentHTML('beforeend', `<p><b class="r">${ASSISTANT}:</b> ${esc(h.text)}${h.yt ? ` <button type="button" class="xp-link" data-yt="${h.yt}" data-cap="${esc(h.cap)}">watch it</button>` : ''}${h.src ? ` <a href="${esc(h.src)}" target="_blank" rel="noopener">source</a>` : ''}</p>`)); log.scrollTop = log.scrollHeight }, 450);
    });
    const tickX = () => { X('.xp-clock').textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) };
    tickX(); setInterval(tickX, 15000);
    toggleStart(true);

    /* ================= flip phone (2000s, phone) ================= */
    const fp = document.createElement('div'); fp.className = 'dv dv--flip'; fp.setAttribute('aria-label', 'HOTG flip phone menu, 2000s');
    // 3x3 grid, centre = Paths (selected first). Icon art: img/flip-icons.webp (generated sheet, row-major 3x3)
    const GRID = [['play', 0, 0], ['archive', 1, 0], ['locker', 2, 0], ['oldhead', 0, 1], ['paths', 0, 2], ['join', 2, 1], ['drops', 1, 1], ['matchup', 1, 2], ['era', 2, 2]];
    const NAME = { ...PLACES, paths: 'Choose Path', era: 'Change Era' };
    fp.innerHTML = `<div class="fp-body"><div class="fp-screen" tabindex="0" aria-live="polite"></div>
      <div class="fp-keys"><button type="button" class="fp-soft" data-k="back" aria-label="Back"></button><button type="button" class="fp-ring" data-k="ok" aria-label="Select"></button><button type="button" class="fp-soft fp-soft--r" data-k="ok" aria-label="Select"></button></div></div>`;
    const scr = fp.querySelector('.fp-screen');
    let st = { v: 'menu', i: 4, li: 0, path: 'fan', sms: [] };
    const status = `<div class="fp-status"><i class="fp-sig"></i><span>HOTG</span><i class="fp-bat"></i></div>`;
    const soft = (l, r) => `<div class="fp-soft-bar"><button type="button" data-k="back">${l}</button><span>≡</span><button type="button" data-k="ok">${r}</button></div>`;
    const draw = () => {
      if (st.v === 'menu') {
        scr.innerHTML = `<div class="fp-head">${esc(NAME[GRID[st.i][0]])}</div><div class="fp-grid">${GRID.map(([id, c, r], i) => `<button type="button" class="fp-cell${i === st.i ? ' on' : ''}" data-i="${i}" aria-label="${esc(NAME[id])}"><i style="background-position:${c * 50}% ${r * 50}%"></i></button>`).join('')}</div>${soft('EXIT', 'SELECT')}`;
      } else if (st.v === 'paths') {
        const ks = Object.keys(PATHS);
        scr.innerHTML = `${status}<div class="fp-band">Choose Path</div><div class="fp-list">${ks.map((k, i) => `<button type="button" class="fp-row${i === st.li ? ' on' : ''}" data-li="${i}">${esc(PATHS[k].t)}</button>`).join('')}</div>${soft('BACK', 'SELECT')}`;
      } else if (st.v === 'path') {
        const b = pathBody(st.path);
        scr.innerHTML = `${status}<div class="fp-band">${esc(b.p.t)}</div><div class="fp-text">${b.html}</div>${soft('BACK', 'GO')}`;
      } else if (st.v === 'sms') {
        scr.innerHTML = `${status}<div class="fp-band">${esc(ASSISTANT)}</div><div class="fp-sms">${st.sms.length ? st.sms.map(m => `<p class="${m.me ? 'me' : ''}">${esc(m.t)}${m.yt ? ` <button type="button" data-yt="${m.yt}" data-cap="${esc(m.cap)}">▶ watch</button>` : ''}</p>`).join('') : `<p>Text me a question. I answer from the archive.</p>`}</div>
          <form class="fp-type"><input type="text" aria-label="Message" placeholder="${esc(oh.TRY[1])}" autocomplete="off"><button type="submit">SEND</button></form>${soft('BACK', 'SEND')}`;
        const f = scr.querySelector('.fp-type'), box = scr.querySelector('.fp-sms'); box.scrollTop = box.scrollHeight;
        f.addEventListener('submit', e => { e.preventDefault(); const q = f.querySelector('input').value.trim(); if (!q) return;
          st.sms.push({ me: true, t: q }); reply(q).forEach(h => st.sms.push({ t: h.text, yt: h.yt, cap: h.cap })); draw() });
      }
    };
    const act = k => {
      if (k === 'back') { st.v = st.v === 'path' ? 'paths' : 'menu'; return draw() }
      if (st.v === 'menu') { const id = GRID[st.i][0];
        if (id === 'paths') { st.v = 'paths'; return draw() }
        if (id === 'oldhead') { st.v = 'sms'; return draw() }
        if (id === 'era') return toEra();
        return go(id) }
      if (st.v === 'paths') { st.path = Object.keys(PATHS)[st.li]; st.v = 'path'; return draw() }
      if (st.v === 'path') return ctaGo(st.path);
      if (st.v === 'sms') { const f = scr.querySelector('.fp-type'); if (f) f.requestSubmit() }
    };
    fp.addEventListener('click', e => {
      const c = e.target.closest('.fp-cell'); if (c) { const i = +c.dataset.i; if (st.i === i) act('ok'); else { st.i = i; draw() } return }
      const r = e.target.closest('.fp-row'); if (r) { st.li = +r.dataset.li; act('ok'); return }
      const k = e.target.closest('[data-k]'); if (k) act(k.dataset.k);
    });
    scr.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[e.key];
      if (mv !== undefined && st.v === 'menu') { e.preventDefault(); st.i = (st.i + mv + 9) % 9; draw() }
      else if (mv !== undefined && st.v === 'paths') { e.preventDefault(); st.li = (st.li + (mv > 0 ? 1 : -1) + 3) % 3; draw() }
      else if (e.key === 'Enter') { e.preventDefault(); act('ok') } else if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); act('back') }
    });
    draw();

    /* ================= iOS 7 iPhone (2010s) ================= */
    const i7 = document.createElement('div'); i7.className = 'dv dv--ios7'; i7.setAttribute('aria-label', 'HOTG phone, 2010s');
    const APPS7 = [['paths', 'Paths', 'path', 'folder'], ['archive', 'Archive', 'film', 'c1'], ['locker', 'Lockers', 'locker', 'c2'], ['drops', 'Drops', 'gift', 'c3', 1]];
    const DOCK7 = [['play', 'Play', 'ball', 'c4'], ['matchup', 'Matchup', 'vs', 'c5'], ['oldhead', ASSISTANT, 'chat', 'c6', 1], ['join', 'Join', 'join', 'c7']];
    const app7 = ([id, l, g, c, badge]) => `<button type="button" class="i7-app" data-app="${id}"><i class="i7-ic i7-${c}">${c === 'folder' ? Object.keys(PATHS).map(() => `<s></s>`).join('') : svg(g)}${badge ? `<b class="i7-badge">${badge}</b>` : ''}</i><span>${esc(l)}</span></button>`;
    i7.innerHTML = `<div class="ph ph--7"><div class="ph-screen i7"><div class="i7-status"><span>●●●●● HOTG</span><span data-i7time></span><span>100%</span></div>
      <div class="i7-home"><div class="i7-grid">${APPS7.map(app7).join('')}</div><div class="i7-dots"><i class="on"></i><i></i></div><div class="i7-dock">${DOCK7.map(app7).join('')}</div></div>
      <div class="i7-view" hidden></div>
      <button type="button" class="i7-banner" data-app="drops" hidden><i class="i7-ic i7-c3">${svg('gift')}</i><span><b>Drops</b>Official Archive Ball, Edition 001. Numbered. Never restocked.</span></button>
      </div><button type="button" class="ph-home" aria-label="Home"></button></div>`;
    const I = s => i7.querySelector(s), view = I('.i7-view');
    const close7 = () => { view.hidden = true; view.innerHTML = ''; I('.i7-home').classList.remove('away') };
    const nav7 = (title, back = 'Home') => `<div class="i7-nav"><button type="button" data-back>‹ ${esc(back)}</button><b>${esc(title)}</b><span></span></div>`;
    const open7 = id => {
      const show = html => { view.innerHTML = html; view.hidden = false; I('.i7-home').classList.add('away') };
      if (id === 'paths') return show(`<div class="i7-folder"><p>Choose your path</p><div>${Object.entries(PATHS).map(([k, p], n) => `<button type="button" class="i7-app" data-path="${k}"><i class="i7-ic i7-c${n + 1}">${svg('path')}</i><span>${esc(p.t)}</span></button>`).join('')}</div></div>`);
      if (id === 'archive') return show(`${nav7('Archive')}<div class="i7-feed">${M.map(m => `<article><header><img src="img/baron-cut.webp" alt=""><span><b>${esc(m.channel)}</b><em>${esc(m.when)}</em></span><time>No. ${pad(m.no).padStart(3, '0')}</time></header>
        <button type="button" class="i7-sq" data-yt="${m.yt}" data-cap="${esc(m.title + ' · ' + m.channel)}"><img src="${m.poster || thumb(m.yt)}" alt="${esc(m.title)}" loading="lazy"></button>
        <p><b>${esc(m.title)}</b> ${esc(m.note)}</p><div class="i7-acts"><span>♡ Like</span><span>Comment</span></div></article>`).join('')}</div>`);
      if (id === 'locker') return show(`${nav7('Baron Davis')}<div class="i7-prof"><div class="i7-ph"><img src="img/baron-cut.webp" alt=""><dl><div><dd>${M.length}</dd><dt>moments</dt></div><div><dd>${D.edits.length}</dd><dt>edits</dt></div><div><dd>${esc(B.line.Games)}</dd><dt>games</dt></div></dl></div>
        <p><b>Baron Davis</b><br>Point guard · ${esc(B.road[2].years.split(' ')[0])} to 2012 · ${esc(B.college.split(' ')[0])}</p><button type="button" class="i7-btn" data-go="locker">Open his locker</button>
        <div class="i7-grid3">${M.map(m => `<button type="button" data-yt="${m.yt}" data-cap="${esc(m.title + ' · ' + m.channel)}"><img src="${m.poster || thumb(m.yt)}" alt="${esc(m.title)}" loading="lazy"></button>`).join('')}</div></div>`);
      if (id === 'oldhead') return show(`${nav7(ASSISTANT, 'Messages')}<div class="i7-thread" aria-live="polite"><p class="in">Ask me about Baron's career, his moments, or a matchup. I only answer from the archive.</p></div>
        <form class="i7-bar"><input type="text" aria-label="Message" placeholder="iMessage" autocomplete="off"><button type="submit">Send</button></form>`);
      if (id === 'drops') return show(`${nav7('Drops')}<div class="i7-drop"><img src="img/ball-black.webp" alt="The Official Archive Ball"><b>Official Archive Ball</b><span>Edition 001 · one stamp, five inks · price on release</span><button type="button" class="i7-btn" data-go="drops">See the drop</button></div>`);
      go(id);
    };
    i7.addEventListener('click', e => {
      const t = e.target;
      if (t.closest('.ph-home') || t.closest('[data-back]')) return close7();
      const p = t.closest('[data-path]'); if (p) { const b = pathBody(p.dataset.path); view.innerHTML = `${nav7(b.p.t, 'Paths')}<div class="i7-page">${b.html}<button type="button" class="i7-btn" data-cta="${p.dataset.path}">${esc(b.p.cta[0])}</button></div>`; return }
      if (t.closest('[data-cta]')) return ctaGo(t.closest('[data-cta]').dataset.cta);
      const g = t.closest('[data-go]'); if (g) return go(g.dataset.go);
      const a = t.closest('[data-app]'); if (a) { if (a.classList.contains('i7-banner')) a.hidden = true; return open7(a.dataset.app) }
    });
    i7.addEventListener('submit', e => {
      if (!e.target.classList.contains('i7-bar')) return; e.preventDefault();
      const inp = e.target.querySelector('input'), q = inp.value.trim(); if (!q) return; inp.value = '';
      const th = I('.i7-thread'); th.insertAdjacentHTML('beforeend', `<p class="out">${esc(q)}</p>`);
      setTimeout(() => { reply(q).forEach(h => th.insertAdjacentHTML('beforeend', `<p class="in">${esc(h.text)}${h.yt ? ` <button type="button" data-yt="${h.yt}" data-cap="${esc(h.cap)}">▶ Watch</button>` : ''}</p>`)); th.scrollTop = th.scrollHeight }, 500);
    });
    setTimeout(() => { const b = I('.i7-banner'); b.hidden = false; setTimeout(() => b.classList.add('in'), 30); setTimeout(() => b.classList.remove('in'), 6500) }, 2600);

    /* ================= iOS 18 iPhone (2020s) ================= */
    const i18 = document.createElement('div'); i18.className = 'dv dv--ios18'; i18.setAttribute('aria-label', 'HOTG phone, 2020s');
    const keys = Object.keys(PATHS);
    i18.innerHTML = `<div class="ph ph--18"><div class="ph-screen i18">
      <button type="button" class="i18-island" aria-label="Next game countdown"><img src="img/ball-black.webp" alt=""><span data-cd></span></button>
      <div class="i18-status"><span data-i18time></span><span>●●●● ◔ ▮</span></div>
      <div class="i18-home">
        <div class="i18-wstack" role="group" aria-label="Paths widget">${keys.map((k, n) => `<button type="button" class="i18-w i18-w--m${n ? '' : ' on'}" data-path="${k}" data-n="${n}"><span class="i18-wk">Path</span><b>${esc(PATHS[k].t)}</b><em>${esc(PATHS[k].d.split('.')[0])}.</em><span class="i18-wcta">${esc(PATHS[k].cta[0])} ›</span></button>`).join('')}<div class="i18-sdots">${keys.map((_, n) => `<i class="${n ? '' : 'on'}"></i>`).join('')}</div></div>
        <div class="i18-row"><button type="button" class="i18-w i18-w--s" data-go="play"><span class="i18-wk">Ball Knowledge ${esc(no)}</span><b>${esc(pz.clues[0][1])}</b><em>Who is it?</em></button>
          <button type="button" class="i18-w i18-w--s i18-w--dark" data-go="play"><span class="i18-wk">Next game</span><b data-cd2></b><em>Matchup: ${esc(A.mu[0].name.split(' ').slice(-1)[0])} vs ${esc(A.mu[1].name.split(' ').slice(-1)[0])}</em></button></div>
        <span class="i18-search">⌕ Search</span>
        <div class="i18-dock">${[['archive', 'film', 'Archive'], ['locker', 'locker', 'Lockers'], ['oldhead', 'chat', ASSISTANT], ['join', 'join', 'Join']].map(([id, g, l]) => `<button type="button" class="i18-app i18-${id}" data-app="${id}" aria-label="${esc(l)}">${svg(g, 1.8)}</button>`).join('')}</div>
      </div>
      <div class="i18-view" hidden></div><i class="i18-bar"></i></div></div>`;
    const J = s => i18.querySelector(s), v18 = J('.i18-view');
    const close18 = () => { v18.hidden = true; v18.innerHTML = '' };
    const open18 = id => {
      const show = (html, cls = '') => { v18.className = 'i18-view ' + cls; v18.innerHTML = html; v18.hidden = false };
      if (id === 'archive') return show(`<div class="i18-tabs"><span>Following</span><b>For You</b></div><div class="i18-feed">${M.map(m => `<article><button type="button" class="i18-clip" data-yt="${m.yt}" data-cap="${esc(m.title + ' · ' + m.channel)}"><img src="${m.poster || thumb(m.yt)}" alt="${esc(m.title)}" loading="lazy"></button>
        <div class="i18-rail"><img src="img/baron-cut.webp" alt="">${svg('heart', 2)}${svg('chat', 2)}${svg('save', 2)}${svg('share', 2)}</div><div class="i18-cap"><b>@${esc(m.channel.replace(/\s+/g, '').toLowerCase())}</b><p>No. ${String(m.no).padStart(3, '0')} · ${esc(m.title)} · ${esc(m.when)}</p></div></article>`).join('')}</div><button type="button" class="i18-x" data-close18>Done</button>`, 'is-feed');
      if (id === 'oldhead') return show(`<header class="i18-h"><button type="button" data-close18>‹</button><b>${esc(ASSISTANT)}</b><span></span></header><div class="i18-chat" aria-live="polite"><p class="a">I answer from the HOTG archive and show my source. Ask about Baron's career, his moments, or a matchup.</p>
        <div class="i18-sugg">${oh.TRY.slice(0, 3).map(q => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div></div><form class="i18-comp"><input type="text" aria-label="Ask ${esc(ASSISTANT)}" placeholder="Ask ${esc(ASSISTANT)}" autocomplete="off"><button type="submit" aria-label="Send">↑</button></form>`, 'is-chat');
      if (id === 'locker') return show(`<header class="i18-h"><button type="button" data-close18>‹</button><b>Baron Davis</b><span></span></header><div class="i18-prof"><img src="img/baron-cut.webp" alt=""><b>Baron Davis</b><span>Point guard · Locker open</span>
        <dl>${Object.entries(B.line).slice(0, 4).map(([k, v]) => `<div><dd>${esc(v)}</dd><dt>${k}</dt></div>`).join('')}</dl><button type="button" class="i18-btn" data-go="locker">Open his locker</button></div>`);
      go(id);
    };
    const ask18 = q => { const ch = J('.i18-chat'); ch.insertAdjacentHTML('beforeend', `<p class="u">${esc(q)}</p>`); const s = ch.querySelector('.i18-sugg'); if (s) s.remove();
      setTimeout(() => { reply(q).forEach(h => ch.insertAdjacentHTML('beforeend', `<p class="a">${esc(h.text)}${h.yt ? ` <button type="button" data-yt="${h.yt}" data-cap="${esc(h.cap)}">▶ Watch</button>` : ''}${h.src ? ` <a href="${esc(h.src)}" target="_blank" rel="noopener">Source</a>` : ''}</p>`)); ch.scrollTop = ch.scrollHeight }, 450) };
    i18.addEventListener('click', e => {
      const t = e.target;
      if (t.closest('[data-close18]')) return close18();
      if (t.closest('.i18-island')) { J('.i18-island').classList.toggle('big'); return }
      const q = t.closest('[data-q]'); if (q) return ask18(q.dataset.q);
      const p = t.closest('[data-path]'); if (p) return ctaGo(p.dataset.path);
      const g = t.closest('[data-go]'); if (g) return go(g.dataset.go);
      const a = t.closest('[data-app]'); if (a) return open18(a.dataset.app);
    });
    i18.addEventListener('submit', e => { if (!e.target.classList.contains('i18-comp')) return; e.preventDefault(); const inp = e.target.querySelector('input'), q = inp.value.trim(); if (q) { inp.value = ''; ask18(q) } });
    // the paths widget stack: swipe or wheel steps through Fan / Hooper / Editor
    { const st = J('.i18-wstack'); let n = 0; const set = k => { n = (k + 3) % 3; st.querySelectorAll('.i18-w').forEach((w, i) => w.classList.toggle('on', i === n)); st.querySelectorAll('.i18-sdots i').forEach((d, i) => d.classList.toggle('on', i === n)) };
      st.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > 8) { e.preventDefault(); set(n + Math.sign(e.deltaY)) } }, { passive: false });
      let y0 = null; st.addEventListener('touchstart', e => { y0 = e.touches[0].clientY }, { passive: true }); st.addEventListener('touchend', e => { if (y0 !== null) { const dy = e.changedTouches[0].clientY - y0; if (Math.abs(dy) > 24) set(n + (dy < 0 ? 1 : -1)); y0 = null } });
      setInterval(() => { if (!st.matches(':hover')) set(n + 1) }, 4200) }
    const tick = () => { const c = nextGame(), tm = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/ ?[AP]M/, '');
      J('[data-cd]').textContent = `${c.h}:${pad(c.m)}:${pad(c.s)}`; root.querySelectorAll('[data-cdl]').forEach(x => { x.textContent = `${c.h} hr. ${c.m} min.` }); J('[data-cd2]').textContent = `${c.h}h ${pad(c.m)}m`; J('[data-i18time]').textContent = tm; I('[data-i7time]').textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) };
    tick(); setInterval(tick, 1000);

    /* ================= print objects: 70s newspaper · 80s contents page · 90s magazine ================= */
    // Built from reference/eras/SPEC-NAV-PRINT.md. Same places and paths; each one turns to an inside page for a path.
    const LINE = { fan: 'Play, vote, collect', hooper: 'For retired players', editor: 'Cut the moments' };
    const PK = Object.keys(PATHS), p3 = n => String(n).padStart(3, '0'), sur = n => n.split(' ').slice(-1)[0];
    const today = new Date();
    const dateline = today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    const issue = today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }), nextNo = 'No. ' + p3(A.day + 2);
    const BALLOT = [...document.querySelectorAll('#vote li b')].map(b => b.textContent);
    const roleBoxes = n => [['Fan', 'Fan'], ['Player', 'Hooper'], ['Editor', 'Editor']].map(([v, l], i) => `<label><input type="radio" name="${n}" value="${v}"${i ? '' : ' checked'}><span>${l}</span></label>`).join('');
    const qaPair = (q, qk, ak) => `<p class="qa-q"><b>${qk}</b> ${esc(q)}</p>` + reply(q).map(h => `<p class="qa-a"><b>${ak}</b> ${esc(h.text)}${h.yt ? ` <button type="button" class="qa-l" data-yt="${h.yt}" data-cap="${esc(h.cap || '')}">Watch it</button>` : ''}${h.src ? ` <a class="qa-l" href="${esc(h.src)}" target="_blank" rel="noopener">Source</a>` : ''}</p>`).join('');
    // the coupon / reply card fills in the real Join form below and sends it
    const mail = f => {
      const inp = f.querySelector('input[type=text]'), c = inp.value.trim(); if (!c) return inp.focus();
      const r = document.querySelector(`#joinf input[name=role][value="${f.querySelector('input[type=radio]:checked').value}"]`); if (r) r.checked = true;
      document.getElementById('jin').value = c; document.getElementById('joinf').requestSubmit();
      const ok = f.querySelector('[data-ok]'); ok.textContent = document.getElementById('joinok').textContent; ok.hidden = false; inp.value = '';
    };
    // one print object: a front page, an inside page it turns to (with a real page turn), one click + submit handler
    const printObj = (cls, label, html, inside) => {
      const el = document.createElement('div'); el.className = 'pr ' + cls; el.setAttribute('aria-label', label); el.innerHTML = html;
      const F = el.querySelector('.pr-front'), P = el.querySelector('.pr-in');
      const turn = k => {
        const flip = () => { if (k) { P.innerHTML = inside(k); P.hidden = false; F.hidden = true } else { P.hidden = true; F.hidden = false } };
        if (reduce.matches || !el.animate) return flip();
        el.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(-78deg)', opacity: .5 }], { duration: 190, easing: 'ease-in' }).onfinish = () => {
          flip(); el.animate([{ transform: 'rotateY(78deg)', opacity: .5 }, { transform: 'rotateY(0)' }], { duration: 260, easing: 'ease-out' }) };
      };
      el.addEventListener('click', e => {
        const t = e.target;
        const tn = t.closest('[data-turn]'); if (tn) return turn(tn.dataset.turn);
        if (t.closest('[data-back]')) return turn(null);
        const c = t.closest('[data-cta]'); if (c) return ctaGo(c.dataset.cta);
        if (t.closest('[data-era-change]')) return toEra();
        const g = t.closest('[data-go]'); if (g) return go(g.dataset.go);
      });
      el.addEventListener('submit', e => {
        const f = e.target; e.preventDefault();
        if (f.hasAttribute('data-mail')) return mail(f);
        if (f.dataset.ask) { const inp = f.querySelector('input'), q = inp.value.trim(); if (!q) return; inp.value = ''; el.querySelector(f.dataset.ask).insertAdjacentHTML('beforeend', qaPair(q, f.dataset.qk, f.dataset.ak)) }
      });
      return el;
    };

    /* ---- 1970s: the Sports section front (Register-Guard, 6 Jun 1977, Section D) ---- */
    const npStory = (k, n) => `<section class="np-st np-st--${n + 1}"><h4 class="np-deck"><button type="button" data-turn="${k}">${esc(PATHS[k].t)}: ${esc(LINE[k].toLowerCase())}</button></h4>
      <p class="np-by">Path ${n + 1} of 3</p><p class="np-body"><b>HOTG</b> — ${esc(PATHS[k].d)}</p><button type="button" class="np-jump" data-turn="${k}">Please turn to Page 3D, Col. ${n * 2 + 1}</button></section>`;
    const IDX = [['play', 'Ball Knowledge', '2D'], ['matchup', 'Matchup', '2D'], ['archive', 'Archive', '4-5D'], ['locker', 'Lockers', '6D'], ['oldhead', ASSISTANT, '7D'], ['drops', 'Drops', '8D'], ['join', 'Join', 'Section E']];
    const LINE_K = { Games: 'G', Points: 'Pts', Assists: 'Ast', Rebounds: 'Reb', Steals: 'Stl' }, CAREER = ['Games', 'Points', 'Assists', 'Rebounds', 'Steals'].filter(k => B.line[k]);
    const np = printObj('pr--70', 'HOTG sports section, 1970s', `<article class="np pr-front">
      <header class="np-flag"><button type="button" class="np-sec" data-era-change aria-label="Section 70s. Change decade"><small>Section</small><b>70s</b></button>
        <div class="np-plate"><b>History of the Game</b><span>Los Angeles, Calif., ${esc(dateline)}</span></div><p class="np-word">Sports</p></header>
      <h3 class="np-banner">Choose your path</h3>
      <div class="np-grid">
        ${npStory('fan', 0)}
        <figure class="np-photo"><button type="button" data-go="locker"><img src="img/baron-warriors.webp" alt="Baron Davis on court in a Golden State Warriors jersey, number 5" loading="lazy"></button>
          <figcaption><b>BARON DAVIS —</b> Point guard, Golden State Warriors, 2005 to 2008. His locker is open: Page 6D.</figcaption></figure>
        ${npStory('hooper', 1)}${npStory('editor', 2)}
        <nav class="np-idx" aria-label="Where to look"><h4>Where to look</h4>${IDX.map(([id, l, p]) => `<button type="button" data-go="${id}"><b>${esc(l)}</b><i></i><span>${p}</span></button>`).join('')}<button type="button" data-era-change><b>Other decades</b><i></i><span>Section A</span></button></nav>
        <section class="np-score"><h4>Sports Scoreboard</h4>
          <div class="np-item"><button type="button" class="np-h" data-go="play">Ball Knowledge ${esc(no)}</button><p class="np-ag">Guess the retired player. ${pz.clues.length} clues; every miss opens the next.</p><p class="np-ag">First clue. ${esc(pz.clues[0][0])}: ${esc(pz.clues[0][1])}</p></div>
          <div class="np-item"><button type="button" class="np-h" data-go="matchup">Matchup: ${esc(sur(A.mu[0].name))} vs. ${esc(sur(A.mu[1].name))}</button>
            <table class="np-tab"><thead><tr><th>Career</th><th>Pts</th><th>Ast</th><th>Reb</th><th>Stl</th></tr></thead><tbody>${A.mu.map(p => `<tr><td>${esc(sur(p.name))}</td><td>${(+p.ppg).toFixed(1)}</td><td>${(+p.apg).toFixed(1)}</td><td>${(+p.rpg).toFixed(1)}</td><td>${(+p.spg).toFixed(1)}</td></tr>`).join('')}</tbody></table>
            <p class="np-ag">Pick one on Page 2D. Next game in <span data-cdl></span></p></div></section>
        <section class="np-people"><h4>People in Sports</h4>
          <button type="button" class="np-mug" data-go="locker"><img src="img/baron-cut.webp" alt="" loading="lazy"><span><b>Baron Davis</b>His locker is open: the letter, the moments and the edits.</span></button>
          <button type="button" class="np-mug np-mug--text" data-go="locker"><span><b>Who is next?</b>${BALLOT.length} retired legends are on the ballot. Your vote picks the next locker, one vote a day.</span></button>
          <p class="np-ag">On the ballot: ${esc(BALLOT.map(sur).join(', '))}.</p></section>
        <section class="np-stand"><h4>How They Stand</h4>
          <table class="np-tab np-arch"><caption>The Archive, by number</caption><thead><tr><th>No.</th><th>Moment</th><th>From</th><th>Date</th></tr></thead><tbody>${M.map(m => `<tr><td>${p3(m.no)}</td><td><button type="button" data-yt="${m.yt}" data-cap="${esc(m.title + ' · ' + m.channel)}">${esc(m.title)}</button></td><td>${esc(m.channel)}</td><td>${esc(m.when)}</td></tr>`).join('')}</tbody></table>
          <table class="np-tab"><caption>Baron Davis, NBA career averages</caption><thead><tr>${CAREER.map(k => `<th>${LINE_K[k]}</th>`).join('')}</tr></thead><tbody><tr>${CAREER.map(k => `<td>${esc(B.line[k])}</td>`).join('')}</tr></tbody></table>
          <button type="button" class="np-jump" data-go="archive">The full archive: Page 4-5D</button></section>
        <section class="np-col"><header class="np-sig"><img src="img/ball-black.webp" alt=""><span><b>${esc(ASSISTANT)}</b>Answers from the archive</span></header>
          <p class="np-body">Write in about a career, a moment or a matchup. I answer only from what is on file, and I print my source.</p>
          <div class="np-letters">${qaPair(oh.TRY[0], 'Q.', 'A.')}${qaPair(oh.TRY[2], 'Q.', 'A.')}</div>
          <form class="np-ask" data-ask=".np-letters" data-qk="Q." data-ak="A."><label><span>Dear ${esc(ASSISTANT)},</span><input type="text" autocomplete="off" placeholder="${esc(oh.TRY[1])}"></label><button type="submit">Mail it</button></form></section>
        <aside class="np-ad"><button type="button" data-go="drops"><b class="np-ad-k">Official Archive Ball</b><img src="img/ball-black.webp" alt="The Official Archive Ball" loading="lazy"><span class="np-ad-no">No. 001</span><span>One stamp, five inks. Numbered. Never restocked.</span><em>Price on release · Page 8D</em></button></aside>
        <form class="np-coupon" data-mail><h4>Join HOTG</h4><p>Clip and mail. One game a day, new moments, first look at every drop.</p>
          <fieldset><legend>I am a</legend>${roleBoxes('np-role')}</fieldset>
          <label class="np-line"><span>Email or phone</span><input type="text" inputmode="email" autocomplete="email" required></label>
          <button type="submit">Mail this</button><p class="np-ok" data-ok hidden aria-live="polite"></p></form>
      </div>
      <p class="np-foot"><span>Page 1D</span><span>History of the Game</span></p>
    </article><article class="np np--in pr-in" hidden></article>`,
      k => `<p class="np-folio"><button type="button" data-back>◂ Back to Page 1D</button><span>Page 3D</span><span>History of the Game, Los Angeles, Calif., ${esc(dateline)}</span></p>
        <div class="np-in">${PK.map((j, n) => { const b = pathBody(j); return `<section class="np-cont${j === k ? ' on' : ''}"><p class="np-catch"><b>${esc(b.p.t)}</b>Continued from Page 1D, Col. ${n * 2 + 1}</p><h4 class="np-deck">${esc(b.p.t)}: ${esc(LINE[j].toLowerCase())}</h4><div class="np-body">${b.html}</div><button type="button" class="np-cta" data-cta="${j}">${esc(b.p.cta[0])} ▸</button></section>` }).join('')}</div>
        <p class="np-foot"><span>Page 3D</span><span>History of the Game</span></p>`);

    /* ---- 1980s: the contents page (SPORT, May 1988 structure; SI, 26 May 1980 restraint and reply card) ---- */
    const P8 = { fan: 8, hooper: 10, editor: 12 };
    const DEPT = [['era', 2, 'Decades', 'The same issue in six decades.'], ['oldhead', 48, ASSISTANT, 'Ask about a career, a moment or a matchup. Answers come only from the archive.'], ['drops', 60, 'Drops', 'Official Archive Ball, Edition 001. Numbered. Never restocked.'], ['join', 64, 'Join', 'Fan, Hooper or Editor. The reply card is bound in.']];
    const m8 = printObj('pr--80', 'HOTG contents page, 1980s', `<article class="m8 pr-front">
      <header class="m8-head"><h3 class="m8-word" aria-label="Contents"><span>C</span>ONTENT<span>S</span></h3><i class="m8-bar"></i>
        <p class="m8-date"><span>${esc(no)}</span><b>${esc(issue.toUpperCase())}</b><span>Cover: Baron Davis</span></p></header>
      <div class="m8-cols"><div class="m8-text">
        <p class="m8-logo"><b>HOTG</b><span>History of the Game</span></p>
        <div class="m8-f"><button type="button" class="m8-t" data-turn="fan"><i>8</i>Choose Your Path</button><p class="m8-d">Three ways in. Your rating grows as you go.</p>
          <ul class="m8-sub">${PK.map(k => `<li><button type="button" data-turn="${k}"><b>${esc(PATHS[k].t)}.</b> ${esc(LINE[k])}. <i>${P8[k]}</i></button></li>`).join('')}</ul></div>
        <div class="m8-f"><button type="button" class="m8-t" data-go="play"><i>14</i>Ball Knowledge</button><p class="m8-d">A new game every day. Guess the retired player; every miss opens the next clue.</p><p class="m8-by">${esc(no)}, today</p>
          <ul class="m8-sub"><li><button type="button" data-go="matchup"><b>The Matchup.</b> ${esc(A.mu[0].name)} vs. ${esc(A.mu[1].name)}. <i>18</i></button></li></ul></div>
        <div class="m8-f"><button type="button" class="m8-t" data-go="archive"><i>22</i>The Archive</button><p class="m8-d">Every moment gets a number, and every number plays the tape.</p><p class="m8-by">Moments No. 001 to No. ${p3(M.length)}</p></div>
        <div class="m8-f"><button type="button" class="m8-t" data-go="locker"><i>36</i>Lockers</button><p class="m8-d">Baron Davis's locker is open: his letter, his moments, the edits. Your vote picks the next one.</p><p class="m8-by">Featuring Baron Davis</p></div>
        <section class="m8-dept"><h4>Departments</h4>${DEPT.map(([id, n, t, d]) => `<button type="button" ${id === 'era' ? 'data-era-change' : `data-go="${id}"`}><i>${n}</i><b>${esc(t)}</b>${esc(d)}</button>`).join('')}</section>
        <section class="m8-next"><h4>Tomorrow</h4><p><b>BALL KNOWLEDGE ${esc(nextNo.toUpperCase())}:</b> a new player at midnight, in <span data-cdl></span></p><p><b>THE NEXT LOCKER:</b> ${BALLOT.length} retired legends on the ballot, one vote a day.</p></section>
      </div>
      <div class="m8-photos">
        <button type="button" data-go="locker"><img src="img/baron-warriors.webp" alt="Baron Davis in a Golden State Warriors jersey" loading="lazy"><span>Baron Davis, Golden State, 2005 to 2008. His locker <i>36</i></span></button>
        <button type="button" data-go="drops"><img src="img/ball-black.webp" alt="The Official Archive Ball" loading="lazy"><span>The Official Archive Ball, Edition 001 <i>60</i></span></button>
        <button type="button" data-go="archive"><img src="${thumb(M[1].yt)}" alt="${esc(M[1].title)}" loading="lazy"><span>${esc(M[1].title)}, ${esc(M[1].when)}. Moment No. ${p3(M[1].no)} <i>22</i></span></button>
        <form class="m8-card" data-mail><h4>Join HOTG</h4><p>One game a day. New moments. First look at every drop.</p><fieldset><legend>Send me:</legend>${roleBoxes('m8-role')}</fieldset>
          <label class="m8-line"><span>Email or phone</span><input type="text" inputmode="email" autocomplete="email" required></label><button type="submit">Mail it</button><p class="m8-ok" data-ok hidden aria-live="polite"></p></form>
      </div></div>
      <p class="m8-folio">HOTG / 1980s <b>5</b></p>
    </article><article class="m8 m8--in pr-in" hidden></article>`,
      k => { const b = pathBody(k); return `<p class="m8-run"><button type="button" data-back>« Contents, page 5</button><span>Choose Your Path <em>continued</em></span></p>
        <div class="m8-open"><h3 class="m8-big"><span>The</span><span>${esc(b.p.t)}</span><span>Path</span></h3>
          <div class="m8-copy"><p class="m8-deck">${b.p.d.startsWith(LINE[k]) ? '' : esc(LINE[k]) + '. '}${esc(b.p.d)}</p><div class="m8-body">${b.html.replace(/^<p>[\s\S]*?<\/p>/, '')}</div><button type="button" class="m8-cta" data-cta="${k}">${esc(b.p.cta[0])}</button>
            <p class="m8-also">Also in this story: ${PK.filter(j => j !== k).map(j => `<button type="button" data-turn="${j}">${esc(PATHS[j].t)}, page ${P8[j]}</button>`).join(' · ')}</p></div></div>
        <p class="m8-folio m8-folio--l"><b>${P8[k]}</b> HOTG / 1980s</p>` });

    /* ---- 1990s: the newer magazine (Vibe, Feb 1998 contents; The Source's sub-lists and Q&A; KICKS' zero-padded folios) ---- */
    const ent = (n, t, d, attr, sub = '') => `<div class="m9-e"><button type="button" ${attr}><i>${p3(n)}</i><b>${t}</b></button><p>${d}</p>${sub}</div>`;
    const OH = ASSISTANT.split(/\s+/).map(w => w[0]).join('').toUpperCase() + ':';
    const m9 = printObj('pr--90', 'HOTG magazine contents, 1990s', `<article class="m9 pr-front">
      <h3 class="m9-word" aria-label="Contents"><svg viewBox="0 0 1000 140" aria-hidden="true"><text x="0" y="136" textLength="1000" lengthAdjust="spacing">CONTENTS</text></svg></h3>
      <p class="m9-date">${esc(issue.toUpperCase())} • ${esc(no.toUpperCase())} • <button type="button" data-era-change>Change decade</button></p>
      <img class="m9-cut" src="img/baron-cut.webp" alt="Baron Davis, Golden State Warriors" loading="lazy">
      <div class="m9-list">
        <h4 class="m9-sub">Paths</h4>
        ${PK.map((k, n) => ent(n + 1, esc(PATHS[k].t), esc(PATHS[k].d), `data-turn="${k}"`)).join('')}
        <h4 class="m9-sub">Features</h4>
        ${ent(10, "Today's Game", `Ball Knowledge ${esc(no)}. ${pz.clues.length} clues, one retired player. Every miss opens the next.`, 'data-go="play"')}
        ${ent(16, 'The Matchup', `${esc(A.mu[0].name)} vs. ${esc(A.mu[1].name)}. Pick one.`, 'data-go="matchup"')}
        ${ent(24, 'The Archive', 'Every moment gets a number.', 'data-go="archive"', `<ul>${M.slice(0, 3).map(m => `<li><button type="button" data-yt="${m.yt}" data-cap="${esc(m.title + ' · ' + m.channel)}">No. ${p3(m.no)} ${esc(m.title)}</button></li>`).join('')}</ul>`)}
        ${ent(40, 'Lockers', "Baron Davis's locker is open. Your vote picks the next one.", 'data-go="locker"', `<ul><li><button type="button" data-go="locker">Baron Davis, open</button></li><li><button type="button" data-go="locker">Next: ${BALLOT.length} legends on the ballot</button></li></ul>`)}
        <h4 class="m9-sub">Departments</h4>
        ${ent(60, 'Drops', 'Official Archive Ball, Edition 001. One stamp, five inks. Numbered. Never restocked.', 'data-go="drops"')}
      </div>
      <div class="m9-side"><section class="m9-qa"><h4><i>048</i><span>Ask the</span><b>${esc(ASSISTANT)}</b></h4>
        <div class="m9-log">${qaPair(oh.TRY[0], 'Q:', OH)}</div>
        <form data-ask=".m9-log" data-qk="Q:" data-ak="${OH}"><label><b>Q:</b><input type="text" autocomplete="off" placeholder="${esc(oh.TRY[1])}" aria-label="Your question"></label><button type="submit">Ask</button></form></section>
      <form class="m9-card" data-mail><h4><i>064</i>Join</h4><fieldset><legend class="sr">I am a</legend>${roleBoxes('m9-role')}</fieldset>
        <div class="m9-row"><label><span class="sr">Email or phone</span><input type="text" inputmode="email" autocomplete="email" placeholder="Email or phone" required></label><button type="submit">Join</button></div><p class="m9-ok" data-ok hidden aria-live="polite"></p></form></div>
      <p class="m9-credits"><b>ON THE COVER:</b> Baron Davis, Golden State Warriors, 2005 to 2008. <b>MOMENTS:</b> from the channels that posted them.</p>
      <p class="m9-folio">009 HOTG</p>
    </article><article class="m9-open pr-in" hidden></article>`,
      k => { const b = pathBody(k), n = PK.indexOf(k); return `<div class="m9o"><p class="m9o-big" aria-hidden="true"><span>Choose</span><span>your</span><span>path</span></p><img class="m9o-cut" src="img/baron-cut.webp" alt="">
        <div class="m9o-copy"><h3 class="m9o-deck"><b>${esc(b.p.t)}.</b> ${esc(LINE[k])}.</h3><div class="m9o-body">${b.html}</div><button type="button" class="m9o-cta" data-cta="${k}">${esc(b.p.cta[0])}</button>
          <p class="m9o-more">${PK.filter(j => j !== k).map(j => `<button type="button" data-turn="${j}"><i>${p3(PK.indexOf(j) + 1)}</i>${esc(PATHS[j].t)}</button>`).join('')}<button type="button" data-back><i>009</i>Contents</button></p></div>
        <p class="m9-folio m9-folio--ink">${p3(n + 1)} HOTG</p></div>` });

    /* ================= the stages: every object sits in its own era's room (2.5D) ================= */
    // Rooms are generated empty photos (img/stage-*.webp; prompts in brandkit-hotg-site/gen/stages/prompts.tsv). No people in any of them.
    // At rest the object lies in the room and the camera tilts with the pointer. Engaging it moves the camera in until the object is flat and readable.
    const narrow = () => matchMedia('(max-width:820px)').matches;
    // CSS matrix3d that maps a w×h box onto a quad [tl, tr, br, bl] (square-to-quad projective map)
    const homography = (w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) => {
      const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, den = dx1 * dy2 - dx2 * dy1;
      const g = (sx * dy2 - dx2 * sy) / den, hh = (dx1 * sy - sx * dy1) / den;
      const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3;
      return `matrix3d(${[a / w, d / w, 0, g / w, b / h, e / h, 0, hh / h, 0, 0, 1, 0, x0, y0, 0, 1].join(',')})`;
    };
    const STAGES = [];
    const stage = (obj, o) => {
      const el = document.createElement('div'); el.className = `stage stage--${o.id}`;
      el.innerHTML = `<div class="stage__world"><img class="stage__plate" src="img/${o.plate}.webp" alt="" decoding="async"><div class="stage__obj"></div></div>`
        + (o.read ? `<button type="button" class="stage__hint">${esc(o.hint)}</button><button type="button" class="stage__down">${esc(o.down)}</button><button type="button" class="stage__down stage__down--b">${esc(o.down)}</button>` : '');
      const world = el.querySelector('.stage__world'), plate = el.querySelector('.stage__plate'), box = el.querySelector('.stage__obj');
      box.append(obj);
      const S = { el, up: false, rx: 0, ry: 0, r: null };
      const restH = (oh, ow) => {
        if (!narrow()) return Math.round(Math.max(560, Math.min(innerHeight - 128, 900)));
        if (!o.read) return Math.round(oh * Math.min(1, (el.clientWidth - 24) / ow) + 56);
        return Math.round(Math.max(480, innerHeight - 64 - 48 - 40));
      };
      const fit = () => {
        if (!el.offsetParent) return;   // not this era
        const W = el.clientWidth, ow = obj.offsetWidth, oh = obj.offsetHeight, Hs = restH(oh, ow);
        const iw = plate.naturalWidth || 2400, ih = plate.naturalHeight || 1357, [fx, fy] = o.focus || [.5, .5];
        const c = Math.max(W / iw, Hs / ih) * (o.over || 1.2), pw = iw * c, ph = ih * c;
        const px = Math.min(0, Math.max(W - pw, W / 2 - pw * fx)), py = Math.min(0, Math.max(Hs - ph, Hs / 2 - ph * fy));
        plate.style.cssText = `width:${pw}px;height:${ph}px;left:${px}px;top:${py}px`;
        let r;
        if (o.screen) {   // the object fills a screen in the photo: projective map onto the measured corners
          const q = o.screen.map(([x, y]) => [px + x / 100 * pw, py + y / 100 * ph]);
          box.style.transform = homography(ow, oh, q);
          const xs = q.map(p => p[0]), ys = q.map(p => p[1]), qw = Math.max(...xs) - Math.min(...xs), qh = Math.max(...ys) - Math.min(...ys);
          r = { cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2, s: qw / ow, qh, rz: 0 };
        } else {
          let s = Math.min(1, W * (narrow() && !o.read ? .9 : o.w || .56) / ow, Hs * (o.h || .86) / oh), cy = Hs * (o.y || .5);
          if (narrow() && o.read && s < .6) { s = Math.min(.66, (W - 40) / ow); cy = Hs * .09 + oh * s / 2 }   // phone: the page runs off the bottom of the frame
          const rz = narrow() ? (o.rz || 0) * .6 : (o.rz || 0), cx = W * (o.x || .5);
          box.style.transform = `translate(${cx}px,${cy}px) rotate(${rz}deg) scale(${s}) translate(${-ow / 2}px,${-oh / 2}px)`;
          r = { cx, cy, s, rz };
        }
        S.r = { ...r, W, Hs, ow, oh };
        camera();
      };
      const camera = () => {
        const r = S.r; if (!r) return;
        if (!S.up) {
          const ox = r.W / 2, oy = r.Hs * .55, tilt = narrow() ? (o.read ? 6 : 0) : (o.tilt ?? 12);
          el.style.height = r.Hs + 'px';
          world.style.transform = `translate(${ox}px,${oy}px) rotateX(${tilt + S.rx}deg) rotateY(${S.ry}deg) translate(${-ox}px,${-oy}px) rotate(0deg) scale(1)`;
          return;
        }
        const pad = narrow() ? 10 : 28, top = narrow() ? 58 : pad;   // phone: the put-down label sits above the page, not on it
        let k, H, ty0;
        if (o.screen) { k = Math.min((r.W - 2 * pad) / (r.s * r.ow), (r.Hs - 2 * pad) / r.qh); H = r.Hs; ty0 = H / 2 }
        else { const sR = Math.min(1, (r.W - 2 * pad) / r.ow); k = sR / r.s; H = Math.round(r.oh * sR + top + pad + (narrow() ? 48 : 0)); ty0 = top + r.oh * sR / 2 }
        const a = -r.rz * Math.PI / 180, X = k * r.cx, Y = k * r.cy;
        const tx = r.W / 2 - (X * Math.cos(a) - Y * Math.sin(a)), ty = ty0 - (X * Math.sin(a) + Y * Math.cos(a));
        el.style.height = H + 'px';
        world.style.transform = `translate(${tx}px,${ty}px) rotateX(0deg) rotateY(0deg) translate(0px,0px) rotate(${-r.rz}deg) scale(${k})`;
      };
      const setUp = v => {
        if (S.up === v) return;
        S.up = v; S.rx = S.ry = 0; el.classList.toggle('is-up', v); el.classList.add('is-moving'); clearTimeout(S.t); S.t = setTimeout(() => el.classList.remove('is-moving'), 1000);
        obj.inert = !v; box.tabIndex = v ? -1 : 0; box.setAttribute('aria-hidden', 'false');
        camera();
        const y = el.getBoundingClientRect().top + scrollY - (narrow() ? 64 : 112);
        if (Math.abs(y - scrollY) > 40) scrollTo({ top: y, behavior: reduce.matches ? 'auto' : 'smooth' });
      };
      if (o.read) {
        obj.inert = true; box.tabIndex = 0; box.setAttribute('role', 'button'); box.setAttribute('aria-label', o.hint);
        box.addEventListener('click', () => { if (!S.up) setUp(true) });
        box.addEventListener('keydown', e => { if (!S.up && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setUp(true) } });
        el.querySelector('.stage__hint').addEventListener('click', () => setUp(true));
        el.querySelectorAll('.stage__down').forEach(b => b.addEventListener('click', () => setUp(false)));
        // clicking the room around the object puts it down again
        el.addEventListener('click', e => { if (S.up && !box.contains(e.target) && !e.target.closest('button')) setUp(false) });
      }
      el.addEventListener('pointermove', e => {
        if (S.up || e.pointerType !== 'mouse' || reduce.matches || narrow()) return;
        const b = el.getBoundingClientRect(), sw = o.swing ?? 5;
        S.ry = ((e.clientX - b.left) / b.width - .5) * sw; S.rx = -((e.clientY - b.top) / b.height - .5) * sw * .6; camera();
      });
      el.addEventListener('pointerleave', () => { if (!S.up) { S.rx = S.ry = 0; camera() } });
      plate.addEventListener('load', fit);
      new ResizeObserver(fit).observe(obj);
      Object.assign(S, { fit, setUp });
      STAGES.push(S);
      return el;
    };
    const fitAll = () => STAGES.forEach(s => s.fit());
    addEventListener('resize', () => { clearTimeout(fitAll.t); fitAll.t = setTimeout(fitAll, 120) });
    new MutationObserver(() => requestAnimationFrame(fitAll)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-era'] });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') STAGES.forEach(s => s.up && s.setUp(false)) });
    if (document.fonts) document.fonts.ready.then(fitAll);

    root.append(
      stage(np, { id: 'np', plate: 'stage-70s', read: true, rz: -2.5, hint: 'Pick up the paper', down: 'Put the paper down' }),
      stage(m8, { id: 'm8', plate: 'stage-80s', read: true, rz: 3, hint: 'Pick up the magazine', down: 'Put it down' }),
      stage(m9, { id: 'm9', plate: 'stage-90s', read: true, rz: -3.5, hint: 'Pick up the magazine', down: 'Put it down' }),
      stage(xp, { id: 'xp', plate: 'stage-2000s-desk', read: true, over: 1.04, focus: [.49, .4], tilt: 1, swing: 3, hint: 'Sit down at the computer', down: 'Stand up',
        screen: [[33.3, 16.5], [64.3, 16.6], [63.8, 57.4], [33.7, 57.1]] }),
      stage(fp, { id: 'fp', plate: 'stage-2000s-phone', read: true, rz: -4, h: .9, hint: 'Pick up the phone', down: 'Put the phone down' }),
      stage(i7, { id: 'i7', plate: 'stage-2010s', rz: -3, h: .92, tilt: 10 }),
      stage(i18, { id: 'i18', plate: 'stage-2020s', rz: 3, h: .92, tilt: 10 }),
    );
    document.documentElement.classList.add('has-obj');
    requestAnimationFrame(fitAll);
  };
  if (window.HOTG_APP) init(); else document.addEventListener('hotg:ready', init, { once: true });
})();
