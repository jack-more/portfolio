// The flip phone. Idle screen, a 3x3 main menu, list menus, softkeys. Taps behave like the d-pad: a tap moves the
// highlight to what you touched, then selects it. Arrow keys, Enter and Escape work too.
// Ask Baron is a text message: compose, send, "Message sent", then HOTG's honest status note. Never Baron's words.
(() => {
  const X = window.XP, { esc, D, who, pz, no, MAX, bk, mu, store } = X;
  const I = n => `img/${n}.webp`;
  const root = document.getElementById('root');
  root.innerHTML = '<div class="fp" id="fp" role="application" aria-label="HOTG on a flip phone"></div>';
  const fp = document.getElementById('fp');
  const $ = (s, el = fp) => el.querySelector(s), $$ = (s, el = fp) => [...el.querySelectorAll(s)];

  const stack = [{ v: 'idle', i: 0 }];
  const top = () => stack[stack.length - 1];
  const push = (v, o = {}) => { stack.push(Object.assign({ v, i: 0 }, o)); render() };
  const back = () => { if (stack.length > 1) stack.pop(); render() };
  const home = v => { stack.length = 1; if (v) stack.push({ v, i: 4 }); render() };
  let popT = null;
  const pop = (title, html, icon, ms = 1600) => {
    clearTimeout(popT); const old = $('.fp-pop'); if (old) old.remove();
    const p = document.createElement('div'); p.className = 'fp-pop'; p.setAttribute('role', 'status');
    p.innerHTML = `<h4 class="ol">${esc(title)}</h4><div class="pb">${icon ? `<img src="${I(icon)}" alt="">` : ''}<div>${html}</div></div>`;
    $('.fp-body').append(p); if (ms) popT = setTimeout(() => p.remove(), ms); return p;
  };

  const status = (clear, mid) => `<div class="fp-stat${clear ? ' clear' : ''}"><span class="sig"><i></i><i></i><i></i><i></i><i></i></span><span class="gprs"></span><span class="st-mid">${mid ? `<img src="${I(mid)}" alt="">` : ''}</span><span class="bat"><i></i><i></i><i></i></span></div>`;
  const rowsHTML = (rows, sel) => rows.map((r, k) => `<button type="button" class="fp-row${k === sel ? ' on' : ''}${r.sub ? ' sub' : ''}" data-row="${k}">${r.av ? `<img class="av" src="${r.av}" alt="">` : ''}${r.small ? `<span class="two"><span>${esc(r.t)}</span><small>${esc(r.small)}</small></span>` : `<span>${esc(r.t)}</span>`}${r.n != null ? `<em>${esc(r.n)}</em>` : ''}</button>`).join('');

  /* ---------- the places ---------- */
  const GRID = [
    { k: 'ask', t: `Ask ${who.first}`, ic: 'mail' }, { k: 'arch', t: 'Archive', ic: 'reel' }, { k: 'locker', t: `${who.first}'s Locker`, ic: 'locker' },
    { k: 'mu', t: 'Matchup', ic: 'swap' }, { k: 'bk', t: 'Ball Knowledge', ic: 'ball' }, { k: 'drops', t: 'Drops', ic: 'gift' },
    { k: 'join', t: 'Join HOTG', ic: 'clip' }, { k: 'pics', t: 'Pictures', ic: 'picture' }, { k: 'about', t: 'About HOTG', ic: 'help' },
  ];
  const now = () => new Date();
  const S = {
    idle: () => ({
      status: 'clear', cls: '', l: `Ask ${who.first}`, r: 'Play', mid: true,
      body: `<div class="fp-wall"></div><div class="fp-car ol">HOTG<br>${now().toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: '2-digit' })}</div><div class="fp-time ol">${now().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(' ', '').toLowerCase()}</div><button type="button" class="fp-tap" data-menu aria-label="Open the menu"></button>`,
      onL: () => push('ask'), onR: () => push('bk'), onMid: () => home('menu'),
    }),
    menu: f => ({
      status: false, big: true, title: GRID[f.i].t, cls: 'fp-streak', l: 'Exit', r: 'Select',
      body: `<div class="fp-grid" role="grid">${GRID.map((g, k) => `<button type="button" class="fp-cell${k === f.i ? ' on' : ''}" data-cell="${k}" aria-label="${esc(g.t)}"><img src="${I(g.ic)}" alt=""></button>`).join('')}</div>`,
      onL: () => home(), onR: () => push(GRID[f.i].k), grid: 9,
    }),

    /* ----- Ball Knowledge ----- */
    bk: f => {
      const st = bk.st, o = bk.open();
      const clues = pz.clues.map(([k, v], i) => i < o
        ? `<div class="fp-clue${f.fresh && i === o - 1 ? ' new' : ''}"><span class="n">${i + 1}</span><div><b>${esc(k)}</b><span>${esc(v)}</span></div></div>`
        : `<div class="fp-clue lock"><span class="n">${i + 1}</span><div><b>${esc(k)}</b><span>Opens after miss ${i}</span></div></div>`).join('');
      const ms = bk.misses();
      const rows = st.done ? [{ t: 'Share result' }, { t: 'Read his story' }] : [{ t: 'Guess a player', n: `${bk.left()} left` }];
      f.rows = rows;
      return {
        title: 'Ball Knowledge', cls: 'fp-listbg', l: 'Back', r: st.done ? 'Share' : 'Guess', mid: false,
        body: `<div class="fp-scroll"><div class="fp-h">${no} · ${st.done ? (st.won ? `Solved in ${st.g.length} of ${MAX}` : 'Out of guesses') : 'Name today\'s player'}</div>${clues}
          ${ms.length ? `<div class="fp-note">Misses: ${ms.map(esc).join(', ')}</div>` : ''}
          ${st.done ? `<div class="fp-note">It was <b>${esc(pz.name)}</b>.<br><span style="font-size:1.25em;letter-spacing:.1em">${bk.squares()}</span></div>` : ''}
          ${rowsHTML(rows, f.i)}<div style="height:calc(var(--u)*8)"></div></div>`,
        onL: back, onR: () => st.done ? shareBK() : push('guess'),
        pick: k => { if (st.done) { k === 0 ? shareBK() : window.open(pz.src, '_blank', 'noopener') } else push('guess') },
        after: () => { if (f.fresh) { const n = $('.fp-clue.new'); if (n) n.scrollIntoView({ block: 'center' }); f.fresh = false } },
      };
    },
    guess: f => {
      f.rows = (f.q ? bk.suggest(f.q, 9) : []).map(t => ({ t }));
      return {
        title: 'Your Guess', md: 'Abc', cls: 'fp-listbg', l: 'Back', r: 'OK',
        body: `<div class="fp-scroll"><div class="fp-field"><input id="fp-g" type="text" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="go" placeholder="Player name" value="${esc(f.q || '')}" aria-label="Player name"></div>
          <div class="fp-cnt"><span>${bk.left()} of ${MAX} guesses left</span><span>${no}</span></div><div class="fp-err"></div><div class="fp-list">${rowsHTML(f.rows, f.i)}</div></div>`,
        onL: back, onR: () => f.rows[f.i] ? doGuess(f.rows[f.i].t) : ($('.fp-err').textContent = 'Pick a player from the list.'),
        pick: k => doGuess(f.rows[k].t),
        after: () => {
          const inp = $('#fp-g');
          if (!f.typed) { setTimeout(() => inp.focus({ preventScroll: true }), 60) }
          inp.addEventListener('input', () => { f.q = inp.value; f.i = 0; f.typed = true; f.rows = (f.q ? bk.suggest(f.q, 9) : []).map(t => ({ t })); $('.fp-list').innerHTML = rowsHTML(f.rows, f.i); $('.fp-err').textContent = '' });
          inp.addEventListener('keydown', e => {
            if (e.key === 'Enter') { e.preventDefault(); const exact = D.pool.find(p => X.norm(p) === X.norm(inp.value)); const t = f.rows[f.i] ? f.rows[f.i].t : exact; t ? doGuess(t) : ($('.fp-err').textContent = 'Pick a player from the list.') }
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!f.rows.length) return; f.i = (f.i + (e.key === 'ArrowDown' ? 1 : f.rows.length - 1)) % f.rows.length; $('.fp-list').innerHTML = rowsHTML(f.rows, f.i) }
          });
          if (f.typed) { inp.focus({ preventScroll: true }); inp.setSelectionRange(inp.value.length, inp.value.length) }
        },
      };
    },

    /* ----- Matchup ----- */
    mu: f => {
      const v = X.vote.get();
      if (v !== null) {
        return {
          title: 'Matchup', cls: 'fp-listbg', l: 'Back', r: '',
          body: `<div class="fp-scroll"><div class="fp-h">${no} · Per game, career</div><table class="fp-tbl"><tr><th></th><th>${esc(mu[0].name)}</th><th>${esc(mu[1].name)}</th></tr>
            ${X.STATS.map(([k, l]) => { const a = mu[0][k], b = mu[1][k]; return `<tr><td>${l}</td><td class="${a > b ? 'lead' : ''}">${a.toFixed(1)}</td><td class="${b > a ? 'lead' : ''}">${b.toFixed(1)}</td></tr>` }).join('')}</table>
            <div class="fp-note">You picked <b>${esc(mu[v].name)}</b>. New matchup tomorrow.<br><br>Numbers: Wikipedia, ${esc(D.snapshot.replace('Wikipedia, ', ''))}.</div></div>`,
          onL: back, onR: () => {},
        };
      }
      f.rows = mu.map(p => ({ t: p.name }));
      return {
        title: 'Matchup', cls: 'fp-listbg', l: 'Back', r: 'Vote',
        body: `<div class="fp-scroll"><div class="fp-h">${no} · Who had the better career?</div>${rowsHTML(f.rows, f.i)}<div class="fp-note">Vote first. Their numbers show after. Your vote stays on this phone.</div></div>`,
        onL: back, onR: () => { X.vote.set(f.i); render() }, pick: k => { X.vote.set(k); render() },
      };
    },

    /* ----- Archive ----- */
    arch: f => {
      f.rows = X.tapes.map(g => ({ t: g.t, n: g.items.length }));
      return { title: 'Archive', cls: 'fp-listbg', l: 'Back', r: 'Select', body: `<div class="fp-scroll">${rowsHTML(f.rows, f.i)}</div>`, onL: back, onR: () => push('tapes', { g: f.i }), pick: k => push('tapes', { g: k }) };
    },
    tapes: f => {
      const g = X.tapes[f.g]; f.rows = g.items.map(it => ({ t: it.title, small: it.sub, sub: true }));
      return { title: g.t, cls: 'fp-listbg', l: 'Back', r: 'Play', body: `<div class="fp-scroll">${rowsHTML(f.rows, f.i)}</div>`, onL: back, onR: () => push('video', { g: f.g, n: f.i }), pick: k => push('video', { g: f.g, n: k }) };
    },
    video: f => {
      const g = X.tapes[f.g], it = g.items[f.n];
      return {
        title: it.title, cls: 'fp-listbg', l: 'Back', r: 'Next',
        body: `<div class="fp-view"><div class="fp-vid"><iframe src="${X.embed(it.yt)}" title="${esc(it.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
          <div class="fp-scroll" style="position:relative;flex:1"><div class="fp-text"><b>${esc(it.title)}</b>${it.sub !== it.channel ? '\n' + esc(it.sub) : ''}${it.note ? '\n' + esc(it.note) : ''}\n\nVideo: ${esc(it.channel)} on YouTube.</div></div></div>`,
        onL: back, onR: () => { f.n = (f.n + 1) % g.items.length; render() },
      };
    },

    /* ----- Locker ----- */
    locker: f => {
      const names = Object.keys(X.files);
      f.rows = [...names.map(n => ({ t: n.replace('.txt', '') })), { t: 'Photos', n: X.photos.length }, { t: 'His moments', n: X.tapes[0].items.length }];
      const go = k => k < names.length ? push('text', { name: names[k] }) : k === names.length ? push('pics') : push('tapes', { g: 0 });
      return {
        title: `${who.first}'s Locker`, cls: 'fp-listbg', l: 'Back', r: 'Open',
        body: `<div class="fp-scroll"><div class="fp-to"><img src="../${esc(who.photo)}" alt=""><span>${esc(who.name)}<small>${esc(who.line)}</small></span></div>${rowsHTML(f.rows, f.i)}</div>`,
        onL: back, onR: () => go(f.i), pick: go,
      };
    },
    text: f => ({
      title: f.name.replace('.txt', ''), cls: 'fp-listbg', l: 'Back', r: '',
      body: `<div class="fp-scroll"><div class="fp-text">${lockerText(f.name)}</div></div>`,
      onL: back, onR: () => {},
    }),
    pics: f => {
      const p = X.photos[f.i % X.photos.length];
      return {
        title: 'Pictures', cls: '', l: 'Back', r: 'Next',
        body: `<div class="fp-view"><div class="fp-img"><img src="${p.src}" alt="${esc(p.name)}"><button type="button" class="lt" data-step="-1" aria-label="Previous"></button><button type="button" class="rt" data-step="1" aria-label="Next"></button></div><div class="fp-cap">${esc(p.name)} (${f.i % X.photos.length + 1}/${X.photos.length})<small>Photo: ${esc(who.credit)}</small></div></div>`,
        onL: back, onR: () => { f.i = (f.i + 1) % X.photos.length; render() }, step: d => { f.i = (f.i + d + X.photos.length) % X.photos.length; render() },
      };
    },

    /* ----- Ask: a text message ----- */
    ask: f => ({
      title: 'Create Message', md: 'Abc', cls: 'fp-listbg', l: 'Cancel', r: 'Send',
      body: `<div class="fp-scroll"><div class="fp-to"><img src="../${esc(who.photo)}" alt=""><span>To: ${esc(who.name)}<small>Photo: ${esc(who.credit)}</small></span></div>
        <div class="fp-field"><textarea id="fp-m" maxlength="160" enterkeyhint="send" placeholder="Ask ${esc(who.first)} something" aria-label="Message to ${esc(who.name)}">${esc(f.msg || '')}</textarea></div>
        <div class="fp-cnt"><span>${X.store.get('ask:2000s', []).length ? `${X.store.get('ask:2000s', []).length} sent before` : 'Text message'}</span><span id="fp-left">${160 - (f.msg || '').length}</span></div><div class="fp-err"></div></div>`,
      onL: back, onR: () => sendAsk(f),
      after: () => {
        const t = $('#fp-m'); setTimeout(() => t.focus({ preventScroll: true }), 60);
        t.addEventListener('input', () => { f.msg = t.value; $('#fp-left').textContent = 160 - t.value.length; $('.fp-err').textContent = '' });
        t.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); f.msg = t.value; sendAsk(f) } });
      },
    }),
    sending: () => ({ title: 'Create Message', cls: 'fp-listbg', l: '', r: '', body: `<div class="fp-status"><img src="${I('mail')}" alt=""><h3>Sending...</h3><div class="fp-prog"><i></i></div></div>`, onL: () => {}, onR: () => {} }),
    sent: () => ({
      title: 'Message Sent', cls: 'fp-listbg', l: '', r: 'OK', status: 'mail',
      body: `<div class="fp-status"><img src="${I('mail')}" alt=""><h3>Message sent</h3><p>${esc(X.askSent())}</p>${X.askNote() ? `<small>${esc(X.askNote())}</small>` : ''}</div>`,
      onL: () => {}, onR: () => home('menu'),
    }),

    /* ----- Drops ----- */
    drops: f => {
      const k = X.INKS[f.i % X.INKS.length];
      return {
        title: 'Edition 001', cls: '', l: 'Back', r: 'Next', mid: true,
        body: `<div class="fp-view"><div class="fp-img"><img src="${k.src}" alt="Official Archive Ball, ${esc(k.t)}"><button type="button" class="lt" data-step="-1" aria-label="Previous ink"></button><button type="button" class="rt" data-step="1" aria-label="Next ink"></button></div>
          <div class="fp-cap">Official Archive Ball · ${esc(k.t)} (${f.i % X.INKS.length + 1}/${X.INKS.length})<small>Five inks. Fans get first look at every drop.</small></div>
          <div class="fp-listbg">${rowsHTML([{ t: 'Get first look' }], 0)}</div></div>`,
        onL: back, onR: () => { f.i = (f.i + 1) % X.INKS.length; render() }, onMid: () => push('join', { path: 'fan' }),
        step: d => { f.i = (f.i + d + X.INKS.length) % X.INKS.length; render() }, pick: () => push('join', { path: 'fan' }),
      };
    },

    /* ----- Join ----- */
    join: f => {
      f.path = f.path || store.get('xp:path', null) || 'fan';
      const keys = Object.keys(X.PATHS); f.rows = keys.map(k => ({ t: X.PATHS[k].role, small: X.PATHS[k].s, sub: true }));
      if (f.i === 0 && f.path) f.i = keys.indexOf(f.path);
      return {
        title: 'Join HOTG', md: 'Abc', cls: 'fp-listbg', l: 'Back', r: 'Save',
        body: `<div class="fp-scroll"><div class="fp-h">Your path</div>${rowsHTML(f.rows, f.i)}<div class="fp-h">Email or phone</div><div class="fp-field"><input id="fp-c" type="text" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" value="${esc(f.c || '')}" aria-label="Email or phone"></div><div class="fp-err"></div></div>`,
        onL: back, onR: () => saveJoin(f), pick: k => { f.i = k; f.path = keys[k]; $$('.fp-row').forEach((b, j) => b.classList.toggle('on', j === k)) },
        after: () => { const c = $('#fp-c'); c.addEventListener('input', () => { f.c = c.value; $('.fp-err').textContent = '' }); c.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); saveJoin(f) } }) },
        nopickrender: true,
      };
    },
    joined: f => ({
      title: 'Join HOTG', cls: 'fp-listbg', l: '', r: 'OK',
      body: `<div class="fp-status"><img src="${I('clip')}" alt=""><h3>Saved</h3><p>Path: ${esc(X.PATHS[f.path].role)}. ${esc(X.PATHS[f.path].s)}<br>We'd reach you at ${esc(f.c)}.</p><small>This is a prototype, so nothing was sent.</small></div>`,
      onL: () => {}, onR: () => home('menu'),
    }),

    /* ----- About ----- */
    about: () => ({
      title: 'About HOTG', cls: 'fp-listbg', l: 'Back', r: '',
      body: `<div class="fp-scroll"><div class="fp-text"><b>History of the Game</b>\nThe game's living archive, told by the players who made it.\n\n<b>Three paths</b>\n${Object.values(X.PATHS).map(p => `${esc(p.t)}: ${esc(p.s.toLowerCase())}`).join('\n')}\n\n<b>Credits</b>\nPhotos of ${esc(who.name)}: ${esc(who.credit)}\nFacts and numbers: ${esc(D.snapshot)}\nVideos play from YouTube; each names its channel.\n\nPrototype. Nothing you type is sent.</div></div>`,
      onL: back, onR: () => {},
    }),
  };

  // the locker's text files, laid out for a small proportional screen (the desktop shows them in Notepad)
  function lockerText(name) {
    const B = X.B, src = `\n\n<small style="font-size:.85em">Source: ${esc(D.snapshot)}</small>`;
    if (/^About/.test(name)) return [['Born', B.born], ['Height', B.height], ['High school', B.high_school], ['College', B.college], ['Draft', B.draft], ['Numbers', B.numbers]].map(([k, v]) => `<b>${k}</b>\n${esc(v)}`).join('\n') +
      `\n\n<b>Career, per game</b>\n${Object.entries(B.line).map(([k, v]) => `${esc(k)}: ${esc(v)}`).join('\n')}${src}`;
    if (/road/.test(name)) return B.road.map(r => `<b>${esc(r.team)}</b>\n${esc(r.years)}${r.note ? ' · ' + esc(r.note) : ''}`).join('\n') + src;
    return (B.honours || []).map(h => '· ' + esc(h)).join('\n') + src;
  }

  /* ---------- actions ---------- */
  async function shareBK() {
    const txt = bk.share();
    try { if (navigator.share) { await navigator.share({ text: txt }); return } } catch (e) { if (e && e.name === 'AbortError') return }
    const ok = await X.copy(txt);
    pop('Ball Knowledge', ok ? 'Result copied. Paste it in the group chat.' : esc(txt), 'ball', 2200);
  }
  function doGuess(name) {
    if (!bk.guess(name)) { $('.fp-err').textContent = `Already tried ${name}.`; return }
    stack.pop(); const f = top(); f.fresh = true; f.i = 0; render();
    const st = bk.st;
    if (st.done) pop(st.won ? 'Got him' : 'Out of guesses', st.won ? `<b>${esc(pz.name)}</b> in ${st.g.length} of ${MAX}.` : `It was <b>${esc(pz.name)}</b>.`, st.won ? 'ball' : 'help', 2200);
    else pop('Not him', `${esc(name)} is a miss. Clue ${bk.open()} is open.`, 'ball', 1700);
  }
  function sendAsk(f) {
    const q = (f.msg || '').trim(); if (!q) { $('.fp-err').textContent = 'Type a message first.'; return }
    const kept = store.get('ask:2000s', []); kept.push({ q, at: Date.now() }); store.set('ask:2000s', kept.slice(-20));
    f.msg = ''; if (document.activeElement) document.activeElement.blur();
    stack.pop(); push('sending'); setTimeout(() => { if (top().v === 'sending') { stack.pop(); push('sent') } }, 1150);
  }
  function saveJoin(f) {
    const c = ($('#fp-c').value || '').trim(); f.c = c;
    if (!X.contactOk(c)) { $('.fp-err').textContent = 'Type an email, or a phone number with area code.'; return }
    store.set('xp:path', JSON.stringify(f.path)); if (document.activeElement) document.activeElement.blur();
    stack.pop(); push('joined', { path: f.path, c });
  }

  /* ---------- render ---------- */
  let cur = null;
  function render() {
    const f = top(); cur = S[f.v](f);
    const st = cur.status === false ? '' : status(cur.status === 'clear', cur.status === 'mail' ? 'mail' : null);
    fp.innerHTML = `${cur.status === 'clear' ? '' : st}${cur.title ? `<div class="fp-title ol${cur.big ? ' big' : ''}${cur.md ? ' has-md' : ''}"><span class="tt">${esc(cur.title)}</span>${cur.md ? `<span class="md">${cur.md}</span>` : ''}</div>` : ''}
      <div class="fp-body ${cur.cls || ''}">${cur.status === 'clear' ? st : ''}${cur.body}</div>
      <div class="fp-soft"><button type="button" data-k="l">${esc(cur.l || '')}</button><button type="button" class="fp-mid" data-k="m" aria-label="Menu">${cur.mid ? '<i></i>' : ''}</button><button type="button" data-k="r">${esc(cur.r || '')}</button></div>`;
    const on = $('.fp-row.on'); if (on && !cur.after) on.scrollIntoView({ block: 'nearest' });
    if (cur.after) cur.after();
  }
  // taps: move the highlight to what you touched, then select it (the d-pad, by touch)
  fp.addEventListener('click', e => {
    const f = top();
    const k = e.target.closest('[data-k]');
    if (k) { k.classList.add('press'); setTimeout(() => k.classList.remove('press'), 120); if (k.dataset.k === 'l') cur.onL && cur.onL(); else if (k.dataset.k === 'r') cur.onR && cur.onR(); else if (cur.onMid) cur.onMid(); return }
    if (e.target.closest('[data-menu]')) return home('menu');
    const s = e.target.closest('[data-step]'); if (s && cur.step) return cur.step(+s.dataset.step);
    const c = e.target.closest('[data-cell]');
    if (c) { const n = +c.dataset.cell; if (n !== f.i) { f.i = n; render() } setTimeout(() => push(GRID[n].k), 170); return }
    const r = e.target.closest('[data-row]');
    if (r && cur.pick) {
      const n = +r.dataset.row;
      if (cur.nopickrender) return cur.pick(n);
      $$('.fp-row').forEach(b => b.classList.toggle('on', b === r)); f.i = n;
      setTimeout(() => cur.pick(n), 140);
    }
  });
  document.addEventListener('keydown', e => {
    const f = top(), inField = e.target.matches && e.target.matches('input, textarea');
    if (e.key === 'Escape') { e.preventDefault(); return back() }
    if (inField) return;
    if (f.v === 'menu' && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault(); const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[e.key]; f.i = (f.i + d + 9) % 9; return render();
    }
    if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && f.rows && f.rows.length) { e.preventDefault(); f.i = (f.i + (e.key === 'ArrowDown' ? 1 : f.rows.length - 1)) % f.rows.length; return render() }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && cur.step) { e.preventDefault(); return cur.step(e.key === 'ArrowRight' ? 1 : -1) }
    if (e.key === 'Enter') { e.preventDefault(); if (f.v === 'idle') return home('menu'); if (f.rows && cur.pick) return cur.pick(f.i); cur.onR && cur.onR() }
  });

  // keep the softkeys above the on-screen keyboard
  const vv = window.visualViewport;
  if (vv) { const fit = () => { fp.style.height = vv.height + 'px'; fp.style.top = vv.offsetTop + 'px'; fp.style.bottom = 'auto' }; vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit() }
  render();
  // the drop arrives as an alert on the idle screen, once per visit
  setTimeout(() => {
    if (top().v !== 'idle') return;
    const p = pop('New Drop', '<b>Edition 001</b><br>The Official Archive Ball, in five inks.', 'gift', 0);
    const soft = $('.fp-soft'); const keep = cur;
    cur = Object.assign({}, keep, { onL: () => { p.remove(); cur = keep; render() }, onR: () => { cur = keep; push('drops') } });
    soft.querySelector('[data-k="l"]').textContent = 'Exit'; soft.querySelector('[data-k="r"]').textContent = 'View';
    p.addEventListener('click', () => { cur = keep; push('drops') });
  }, 1400);
  setInterval(() => { if (top().v === 'idle' && !$('.fp-pop')) render() }, 30000);
  window.XPPhone = { push, back, home, stack };
})();
