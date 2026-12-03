// HOTG v2: one set of content, six eras. Data from data.js (built by brandkit-hotg-site/data.py from dated snapshots).
(() => {
  const D = window.HOTG, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const store = { get(k, d) { try { const v = localStorage.getItem('hotg:' + k); return v ? JSON.parse(v) : d } catch { return d } },
                  set(k, v) { try { localStorage.setItem('hotg:' + k, typeof v === 'string' ? v : JSON.stringify(v)) } catch {} } };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ASSISTANT = 'Old Head';   // working name; one constant so it can change

  /* ---------- eras ---------- */
  const ERAS = ['70s', '80s', '90s', '2000s', '2010s', '2020s'];
  const FONTS = {
    '70s': 'family=Oswald:wght@500;600;700&family=Archivo:ital,wght@0,500;0,800;1,800&family=Jost:wght@400;500&family=Titan+One&family=Newsreader:ital,opsz,wght@0,6..72,300;0,6..72,400;0,6..72,700;1,6..72,700&family=UnifrakturMaguntia&family=Archivo+Narrow:wght@400;700&family=Libre+Franklin:wght@700;900&family=PT+Serif:ital,wght@0,400;0,700;1,400',
    '80s': 'family=Roboto+Condensed:wght@400;700&family=Oswald:wght@700&family=EB+Garamond:ital,wght@0,400;0,600;1,600&family=Oranienbaum&family=Ultra&family=Barlow+Condensed:ital,wght@1,800&family=Zilla+Slab:wght@700&family=Jost:wght@400;700&family=Tinos:ital,wght@0,400;0,700;1,400&family=Archivo:ital,wdth,wght@0,125,900;1,125,900&family=Inter:ital,wght@1,300',
    '90s': 'family=Bungee&family=Anton&family=Alfa+Slab+One&family=Barlow+Condensed:wght@500;600;700&family=Press+Start+2P&family=EB+Garamond:ital,wght@0,400;0,500;1,500&family=Archivo:ital,wdth,wght@1,125,900&family=Oswald:wght@600&family=Archivo+Black&family=Libre+Franklin:wght@400;700',
    '2000s': 'family=Lobster&family=Didact+Gothic&family=Saira:ital,wght@0,400;0,600;0,800;1,800&family=Nunito:wght@900&family=Archivo:wdth,wght@125,400;125,800&family=PT+Sans:wght@400;700&family=Fira+Sans:ital,wght@0,700;1,700&family=Tinos:wght@700&family=Arimo&family=Libre+Franklin:wght@700&family=Pathway+Gothic+One',
    '2010s': 'family=Oswald:wght@500;600;700&family=Barlow:ital,wght@0,400;0,800;1,800&family=Barlow+Condensed:ital,wght@0,600;0,700;1,600&family=Bitter:wght@800&family=Newsreader:opsz,wght@6..72,500&family=Inter:wght@300;400;600',
    '2020s': 'family=Oswald:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;700;800&family=Unbounded:wght@700&family=Anton&family=Newsreader:ital,opsz,wght@0,6..72,400;1,6..72,400&family=Inter:wght@400;600;700',
  };
  const loaded = new Set();
  const loadFonts = e => {
    const q = FONTS[e]; if (!q || loaded.has(e)) return; loaded.add(e);
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?${q}&display=swap`; document.head.appendChild(l);
  };
  const range = $('#era');
  const setEra = (e, animate) => {
    if (!ERAS.includes(e)) return;
    loadFonts(e);
    const go = () => {
      document.documentElement.dataset.era = e;
      range.value = ERAS.indexOf(e); range.setAttribute('aria-valuetext', e);
      $$('.era__ticks button').forEach(b => b.setAttribute('aria-current', String(+b.dataset.i === ERAS.indexOf(e))));
      store.set('era', e);
      const u = new URL(location); u.searchParams.set('era', e); history.replaceState(null, '', u);
    };
    if (animate && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(go); else go();
  };
  range.addEventListener('input', () => setEra(ERAS[+range.value], true));
  $$('.era__ticks button').forEach(b => b.addEventListener('click', () => setEra(ERAS[+b.dataset.i], true)));
  setEra(document.documentElement.dataset.era || '2000s', false);
  // warm the other eras' fonts once the page is idle, so sliding is instant
  (window.requestIdleCallback || (f => setTimeout(f, 1500)))(() => ERAS.forEach(loadFonts));

  /* ---------- day + labels ---------- */
  const now = new Date(), [sy, sm, sd] = D.start.split('-').map(Number);
  let day = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(sy, sm - 1, sd)) / 864e5);
  const qd = new URLSearchParams(location.search).get('day'); if (qd !== null && !isNaN(+qd)) day = +qd - 1;
  day = Math.max(0, day);
  const pz = D.puzzles[day % D.puzzles.length], no = 'No. ' + String(day + 1).padStart(3, '0');
  const mu = D.matchups[day % D.matchups.length];
  $$('[data-no]').forEach(e => e.textContent = no);
  $$('[data-date]').forEach(e => e.textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }));
  $$('[data-mu-title]').forEach(e => e.textContent = `${mu[0].name} vs. ${mu[1].name}`);

  /* ---------- cover: in the game-menu eras the big title follows the highlighted tile ---------- */
  {
    const mode = $('[data-mode]'), tag = $('[data-tagline]'), def = [mode.textContent, tag.textContent];
    const set = a => { const b = a && a.querySelector('b'), s = a && a.querySelector(':scope > span'); mode.textContent = b ? b.textContent : def[0]; tag.textContent = s ? s.textContent : def[1] };
    $$('.hero__lines a').forEach(a => { a.addEventListener('mouseenter', () => set(a)); a.addEventListener('focus', () => set(a)) });
    $('.hero__lines').addEventListener('mouseleave', () => set(null));
  }

  /* ---------- career menu ---------- */
  const solved = () => Object.keys(localStorage).filter(k => k.startsWith('hotg:bk:')).map(k => store.get(k.slice(5), {})).filter(s => s.won).length;
  const PATHS = {
    fan: { t: 'Fan', d: 'For everybody who loves the game. A new game every day, a vote on who gets invited next, and first look at every drop.',
      get: ['Ball Knowledge, every day', 'The daily matchup', 'A vote on the next locker', 'First look at drops'],
      meter: () => { const n = solved(); return { k: 'Ball Knowledge rating', v: Math.min(99, 60 + n * 3), note: n ? `${n} solved so far` : 'Solve today to start climbing' } },
      cta: ['Start playing', '#play'] },
    hooper: { t: 'Hooper', d: 'For retired players. Claim your locker, put bounties on your moments, react to the best edits, and build a channel that belongs to you.',
      get: ['Your locker and your letter', 'Bounties on your moments', 'The best editors cutting your tape', 'Your own drops'],
      meter: () => ({ k: 'Locker', v: 0, note: 'Opens when you claim it' }), cta: ['Request your invite', '#join', 'Player'] },
    editor: { t: 'Editor', d: 'For the cutters. Pick up bounties, cut the moments, and get your name on the work when the player posts it.',
      get: ['Bounties from players', 'Your credit on every post', 'The player sees every cut', 'Rep that opens bigger jobs'],
      meter: () => ({ k: 'Rep', v: 0, note: 'Rookie. Send your first edit' }), cta: ['Send your first edit', '#join', 'Editor'] },
  };
  const panel = $('#p-path');
  const showPath = key => {
    const p = PATHS[key], m = p.meter();
    $$('.menu__item').forEach(b => b.setAttribute('aria-selected', String(b.dataset.path === key)));
    panel.setAttribute('aria-labelledby', 't-' + key);
    panel.innerHTML = `<p class="lab"><span class="acc">Path</span> · ${esc(p.t)}</p><h3 class="menu__t">${esc(p.t)}</h3><p class="menu__d">${esc(p.d)}</p>
      <ul class="menu__get">${p.get.map(g => `<li>${esc(g)}</li>`).join('')}</ul>
      <div class="meter"><span class="meter__k">${esc(m.k)}</span><b class="meter__v" style="--pct:${m.v}">${m.v || '–'}</b><span class="meter__bar"><i style="width:${m.v}%"></i></span><span class="meter__n">${esc(m.note)}</span></div>
      <a class="btn" href="${p.cta[1]}"${p.cta[2] ? ` data-role="${p.cta[2]}"` : ''}>${esc(p.cta[0])}</a>`;
  };
  $$('.menu__item').forEach(b => {
    b.addEventListener('click', () => showPath(b.dataset.path));
    b.addEventListener('mouseenter', () => { if (matchMedia('(hover:hover)').matches) showPath(b.dataset.path) });
    b.addEventListener('keydown', e => {
      const items = $$('.menu__item'), i = items.indexOf(b);
      if (['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); const n = items[(i + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : items.length - 1)) % items.length]; n.focus(); showPath(n.dataset.path) }
    });
  });
  showPath('fan');

  /* ---------- Ball Knowledge ---------- */
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
  {
    const clues = $('#clues'), key = 'bk:' + (day + 1), MAX = pz.clues.length;
    let st = store.get(key, { g: [], done: false, won: false });
    const input = $('#gin'), sug = $('#sug'), form = $('#guess');
    let opts = [], sel = -1;
    const render = fresh => {
      const open = st.done ? MAX : Math.min(st.g.length + 1, MAX);
      clues.innerHTML = pz.clues.map(([k, v], i) => i < open
        ? `<li class="clue${fresh && i === open - 1 ? ' is-new' : ''}"><span class="clue__n">${i + 1}</span><span class="clue__k">${esc(k)}</span><span class="clue__v">${esc(v)}</span></li>`
        : `<li class="clue is-locked"><span class="clue__n">${i + 1}</span><span class="clue__k">${esc(k)}</span><span class="clue__v">Opens after miss ${i}</span></li>`).join('');
      $('#misses').innerHTML = st.g.filter(g => norm(g) !== norm(pz.name)).map(g => `<li>${esc(g)}</li>`).join('');
      $('#left').textContent = st.done ? '' : `${MAX - st.g.length} of ${MAX} guesses left`;
      form.hidden = st.done;
      const done = $('#done');
      if (!st.done) { done.hidden = true; return }
      const sq = st.g.map(g => norm(g) === norm(pz.name) ? '🏀' : '⬛').join('');
      done.hidden = false;
      done.innerHTML = `<p class="lab">${st.won ? `Solved in ${st.g.length} of ${MAX}` : 'Out of clues. It was'}</p><p class="done__name">${esc(pz.name)}</p><p class="done__sq">${sq}</p>
        <div class="done__acts"><button class="btn" type="button" id="share">Share your result</button><a class="btn btn--line" href="${esc(pz.src)}" target="_blank" rel="noopener">Read his story</a></div>`;
      $('#share').onclick = async () => {
        const txt = `History of the Game · Ball Knowledge ${no}\n${sq} ${st.won ? st.g.length : 'X'}/${MAX}\n${location.origin}${location.pathname}#play`;
        try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ text: txt }); else { await navigator.clipboard.writeText(txt); $('#share').textContent = 'Copied' } } catch {}
      };
      if (fresh) showPath($('.menu__item[aria-selected=true]').dataset.path);
    };
    const closeSug = () => { sug.hidden = true; input.setAttribute('aria-expanded', 'false'); sel = -1 };
    const guess = name => {
      if (st.done || !name || st.g.some(g => norm(g) === norm(name))) return;
      st.g.push(name);
      if (norm(name) === norm(pz.name)) { st.done = true; st.won = true } else if (st.g.length >= MAX) st.done = true;
      store.set(key, st); input.value = ''; closeSug(); render(true); if (!st.done) input.focus();
    };
    input.addEventListener('input', () => {
      const q = norm(input.value); if (!q) return closeSug();
      const tried = new Set(st.g.map(norm)), a = [], b = [];
      for (const n of D.pool) { const m = norm(n); if (tried.has(m)) continue; if (m.split(' ').some(w => w.startsWith(q)) || m.startsWith(q)) a.push(n); else if (m.includes(q)) b.push(n) }
      opts = a.concat(b).slice(0, 7); sel = opts.length ? 0 : -1;
      sug.innerHTML = opts.map((n, i) => `<li role="option" aria-selected="${i === sel}">${esc(n)}</li>`).join('');
      sug.hidden = !opts.length; input.setAttribute('aria-expanded', String(!!opts.length));
    });
    input.addEventListener('keydown', e => {
      if (sug.hidden) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length; [...sug.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === sel))) }
      if (e.key === 'Escape') closeSug();
    });
    sug.addEventListener('mousedown', e => { const li = e.target.closest('li'); if (li) { e.preventDefault(); guess(li.textContent) } });
    input.addEventListener('blur', () => setTimeout(closeSug, 120));
    form.addEventListener('submit', e => {
      e.preventDefault();
      const exact = D.pool.find(n => norm(n) === norm(input.value)), pick = !sug.hidden && sel >= 0 ? opts[sel] : exact;
      if (pick) guess(pick); else if (input.value.trim()) { input.select(); $('#left').textContent = 'Pick a name from the list' }
    });
    render(false);
  }

  /* ---------- Matchup ---------- */
  {
    const pick = $('#mupick'), key = 'mu:' + (day + 1);
    const ROWS = [['ppg', 'Points'], ['apg', 'Assists'], ['rpg', 'Rebounds'], ['spg', 'Steals']];
    const show = mine => {
      pick.hidden = true; const t = $('#tape'); t.hidden = false;
      t.innerHTML = `<div class="tape__names"><b class="${mine === 0 ? 'mine' : ''}">${esc(mu[0].name)}</b><b class="${mine === 1 ? 'mine' : ''}">${esc(mu[1].name)}</b></div>` +
        ROWS.map(([k, l]) => { const a = mu[0][k], b = mu[1][k]; return `<div class="tape__row"><span class="${a > b ? 'lead' : ''}">${a.toFixed(1)}</span><em>${l}</em><span class="${b > a ? 'lead' : ''}">${b.toFixed(1)}</span></div>` }).join('') +
        `<p class="fine">You picked ${esc(mu[mine].name)}. New matchup tomorrow.</p>`;
    };
    pick.innerHTML = `<button class="mu__btn" type="button" data-i="0"><b>${esc(mu[0].name)}</b><span>Pick</span></button><p class="mu__vs">vs</p><button class="mu__btn" type="button" data-i="1"><b>${esc(mu[1].name)}</b><span>Pick</span></button>`;
    pick.addEventListener('click', e => { const b = e.target.closest('.mu__btn'); if (!b) return; store.set(key, +b.dataset.i); show(+b.dataset.i) });
    const saved = store.get(key, null); if (saved !== null) show(saved);
  }

  /* ---------- Archive ---------- */
  const thumb = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  const tile = (m, cls = '') => `<button class="mo ${cls}" type="button" data-yt="${m.yt}" data-cap="${esc((m.title || m.what) + ' · ' + m.channel)}">
      <span class="mo__img"><img src="${m.poster || thumb(m.yt)}" alt="" loading="lazy">${m.no ? `<span class="mo__tag">No. ${String(m.no).padStart(3, '0')}</span>` : ''}<span class="mo__play" aria-hidden="true"></span></span>
      <span class="mo__t">${esc(m.title || m.what)}</span>${m.when ? `<span class="mo__when">${esc(m.when)}</span>` : ''}${m.note ? `<span class="mo__note">${esc(m.note)}</span>` : ''}
      <span class="mo__by">${m.no ? 'Video' : 'Cut by'} <span class="${m.no ? '' : 'ed'}">${esc(m.channel)}</span></span></button>`;
  $('#moments').innerHTML = D.moments.map((m, i) => tile(m, i === 0 ? 'mo--lead' : '')).join('');
  $('#edits').innerHTML = D.edits.map(m => tile(m)).join('') +
    `<div class="cta-card"><h4>Cut a moment?</h4><p>Send your edit. The player sees every one, and the best go up here with your name on them.</p><a class="btn btn--line" href="#join" data-role="Editor">Send an edit</a></div>`;
  const dlg = $('#player');
  const play = (yt, cap) => { $('#pframe').src = `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`; $('#pcap').textContent = cap; dlg.showModal() };
  document.addEventListener('click', e => { const b = e.target.closest('[data-yt]'); if (b) play(b.dataset.yt, b.dataset.cap) });
  $('#pclose').onclick = () => dlg.close();
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close() });
  dlg.addEventListener('close', () => { $('#pframe').src = 'about:blank' });

  /* ---------- Locker ---------- */
  const B = D.baron;
  const line = Object.entries(B.line).map(([k, v]) => `<div><dt>${k === 'Games' ? 'Games' : k}</dt><dd>${esc(v)}</dd></div>`).join('');
  $('#lk-line').innerHTML = line; $('#lk-line2').innerHTML = line;
  $('#lk-roadline').textContent = ['UCLA', ...B.road.filter(r => !r.note && r.years !== '2016').map(r => r.team.split(' ').slice(0, -1).join(' ').replace('Los Angeles', 'LA Clippers'))].join(' → ');
  const hon = B.honours.slice(0, 3).map(h => { const m = h.match(/^(.*?)\s*\(([^)]*)\)\s*$/); return m ? [m[1], m[2]] : [h, ''] });
  $('#lk-hon').innerHTML = hon.map(([t, y]) => `<li>${esc(t)} <em>${esc(y)}</em></li>`).join('');
  $('#lk-hon2').innerHTML = B.honours.map(h => { const m = h.match(/^(.*?)\s*\(([^)]*)\)\s*$/); return `<li>${esc(m ? m[1] : h)} <em>${esc(m ? m[2] : '')}</em></li>` }).join('');
  $('#lk-road').innerHTML = B.road.map(r => `<li><b>${esc(r.team)}</b><em>${esc(r.years)}</em>${r.note ? `<span>${esc(r.note)}</span>` : r.years === '2016' ? '<span>D-League comeback</span>' : ''}</li>`).join('');
  $('#lk-facts').innerHTML = [['Born', B.born], ['Height', B.height], ['High school', B.high_school], ['College', B.college], ['Drafted', B.draft], ['Numbers', B.numbers]].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
  // 2010s draft-day bars read the real draft line ("1999, pick 3, by the Charlotte Hornets")
  { const m = B.draft.match(/^(\d{4}), pick (\d+)/); if (m) { $('#opencard').dataset.year = m[1]; $('#opencard').dataset.pick = m[2] } }
  // Topps 1972-73 team word: letters step up in size from left to right (styled per era in era.css)
  $$('.card__team').forEach(t => { t.innerHTML = [...t.textContent].map((c, i) => `<i style="--i:${i}">${c}</i>`).join('') });
  const ls = $('#lockscreen');
  [$('#opencard'), $('#openlocker')].forEach(b => b.addEventListener('click', () => ls.showModal()));
  $('#lkclose').onclick = () => ls.close();
  ls.addEventListener('click', e => { if (e.target === ls) ls.close() });

  /* ---------- Vote ---------- */
  {
    const V = ['Dominique Wilkins', 'Kevin Garnett', 'Tim Duncan', 'Hakeem Olajuwon', 'Allen Iverson', 'Steve Francis'];  // HOTG's own retired legends list
    const vl = $('#vote'), key = 'vote:' + (day + 1), mine = store.get(key, null);
    vl.innerHTML = V.map(n => `<li><b>${esc(n)}</b><button class="btn btn--sm btn--line" type="button" aria-pressed="${n === mine}">${n === mine ? 'Voted' : 'Vote'}</button></li>`).join('');
    vl.classList.toggle('is-cast', !!mine);
    vl.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || vl.classList.contains('is-cast')) return;
      b.setAttribute('aria-pressed', 'true'); b.textContent = 'Voted'; vl.classList.add('is-cast'); store.set(key, b.previousElementSibling.textContent);
    });
  }

  /* ---------- Old Head: answers only from what is on file, always with a source ---------- */
  {
    const out = $('#ohout');
    const facts = [
      { k: ['born', 'hometown', 'grew up', 'birthplace'], a: `Baron Davis was born in ${B.born}.`, s: B.src },
      { k: ['tall', 'height', 'size'], a: `He's listed at ${B.height}.`, s: B.src },
      { k: ['high school', 'crossroads', 'school'], a: `He played high school ball at ${B.high_school}.`, s: B.src },
      { k: ['college', 'ucla', 'bruins'], a: `College: ${B.college}.`, s: B.src },
      { k: ['draft', 'drafted', 'pick'], a: `He was drafted in ${B.draft}.`, s: B.src },
      { k: ['number', 'numbers', 'jersey', 'wore'], a: `He wore ${B.numbers}.`, s: B.src },
      { k: ['teams', 'played for', 'career path', 'road'], a: `His road: ${B.road.map(r => `${r.team} (${r.years})`).join(', ')}.`, s: B.src },
      { k: ['honours', 'honors', 'awards', 'all-star', 'all star', 'steals leader', 'all-nba'], a: `On file: ${B.honours.slice(0, 3).join('; ')}.`, s: B.src },
      { k: ['stats', 'averages', 'points', 'assists', 'rebounds', 'steals', 'career', 'games'], a: `Career, per game: ${B.line.Points} points, ${B.line.Assists} assists, ${B.line.Rebounds} rebounds, ${B.line.Steals} steals over ${B.line.Games} games.`, s: B.bbref },
    ];
    const momentKeys = { 1: ['kirilenko', 'dunk', 'jazz', 'utah', 'poster'], 2: ['89', 'feet', 'longest', 'half court', 'milwaukee', 'shot'], 3: ['we believe', 'mavericks', 'dallas', 'upset', 'eight seed', '8 seed'],
      4: ['top 10', 'best plays', 'highlights'], 5: ['dunk contest', 'slam dunk', 'all-star weekend', '2001'], 6: ['ucla', 'oregon', 'game winner', 'game-winner'] };
    // answer(q) -> [{ text, src, yt?, cap? }] (empty = not on file). Shared by the page and by every era's device (AIM, SMS, iMessage, assistant).
    const answer = q => {
      const t = ' ' + q.toLowerCase().replace(/[^\w\s-]/g, ' ') + ' ';
      const hits = [];
      for (const m of D.moments) { const s = (momentKeys[m.no] || []).filter(k => t.includes(k)).length; if (s) hits.push({ s: s + 1, text: `No. ${String(m.no).padStart(3, '0')} · ${m.title}. ${m.when}. ${m.note}.`, src: m.src, yt: m.yt, cap: m.title + ' · ' + m.channel }) }
      for (const f of facts) { const s = f.k.filter(k => t.includes(k)).length; if (s) hits.push({ s, text: f.a, src: f.s }) }
      for (const [a, b] of D.matchups) {
        const has = p => t.includes(p.name.toLowerCase().split(' ').slice(-1)[0].toLowerCase());
        const f = v => Number(v).toFixed(1);
        if (has(a) && has(b)) hits.push({ s: 5, text: `${a.name}: ${f(a.ppg)} points, ${f(a.apg)} assists, ${f(a.rpg)} rebounds, ${f(a.spg)} steals a game. ${b.name}: ${f(b.ppg)}, ${f(b.apg)}, ${f(b.rpg)}, ${f(b.spg)}.`, src: a.src });
      }
      hits.sort((x, y) => y.s - x.s);
      return hits.filter(h => h.s === (hits[0] || {}).s).slice(0, 2);   // only the strongest match(es)
    };
    const NONE = "That's not in the archive yet. I only answer from what HOTG has on file, so ask me about Baron's career, his moments, or a matchup.";
    const ask = q => {
      const best = answer(q);
      out.innerHTML = best.length
        ? `<p class="lab"><span class="acc">${ASSISTANT}</span> · from the archive</p>` + best.map(h => `<div class="oh__a"><p>${esc(h.text)}</p><div class="oh__acts">${h.yt ? `<button class="btn btn--sm" type="button" data-yt="${h.yt}" data-cap="${esc(h.cap)}">Watch it</button>` : ''}<a href="${esc(h.src)}" target="_blank" rel="noopener">Source</a></div></div>`).join('')
        : `<p class="lab"><span class="acc">${ASSISTANT}</span></p><div class="oh__a"><p>${NONE}</p></div>`;
    };
    window.HOTG_OH = { answer, NONE, TRY: null };
    const TRY = ['How far was the 89-foot shot?', 'Who did Baron dunk on?', 'Where did Baron go to college?', 'Baron Davis vs Steve Francis', 'What were his career stats?'];
    window.HOTG_OH.TRY = TRY;
    $('#ohtry').innerHTML = TRY.map(q => `<button type="button" class="chip">${esc(q)}</button>`).join('');
    $('#ohtry').addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) { $('#ohq').value = b.textContent; ask(b.textContent) } });
    $('#ohf').addEventListener('submit', e => { e.preventDefault(); const q = $('#ohq').value.trim(); if (q) ask(q) });
  }

  /* ---------- Inks ---------- */
  {
    const I = [['black', 'Black', '#111111'], ['red', 'Varsity red', '#D2232A'], ['royal', 'Royal', '#1F4FD1'], ['white', 'White', '#F4F3EF'], ['gold', 'Gold', '#C9A24A']];
    const inks = $('#inks');
    inks.innerHTML = I.map(([k, n, c], i) => `<button class="ink" type="button" role="radio" aria-checked="${i === 0}" aria-label="${n} ink" data-k="${k}" data-n="${n}" style="--c:${c}"><span>${n}</span></button>`).join('');
    inks.addEventListener('click', e => {
      const b = e.target.closest('.ink'); if (!b) return;
      $$('.ink').forEach(x => x.setAttribute('aria-checked', String(x === b)));
      $('#inkball').src = `img/ball-${b.dataset.k}.webp`; $('#inkball').alt = `The Official Archive Ball, ${b.dataset.n.toLowerCase()} ink`; $('#inkname').textContent = b.dataset.n + ' ink';
    });
  }

  /* ---------- 2020s daily strip: this week, today lit, solved days ticked, real countdown to tomorrow's game ---------- */
  {
    const box = $('#daily'), mon = new Date(now); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    const startUTC = Date.UTC(sy, sm - 1, sd);
    const cols = [...Array(7)].map((_, i) => {
      const d = new Date(mon); d.setDate(mon.getDate() + i);
      const n = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - startUTC) / 864e5) + 1;
      const s = n >= 1 ? store.get('bk:' + n, null) : null, isToday = d.toDateString() === now.toDateString();
      const mark = s && s.won ? '✓' : s && s.done ? '✕' : n >= 1 && d < now && !isToday ? '·' : '';
      return `<div class="daily__d${isToday ? ' is-today' : ''}"><span>${d.toLocaleDateString('en-US', { weekday: 'long' })}</span><b>${n >= 1 ? 'No. ' + String(n).padStart(3, '0') : '–'}</b><i>${mark}</i></div>`;
    }).join('');
    const tick = () => { const t = new Date(now); t.setHours(24, 0, 0, 0); const ms = Math.max(0, t - Date.now()); const h = Math.floor(ms / 36e5), m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3);
      const el = box.querySelector('.daily__t b'); if (el) el.textContent = `${h} hrs ${m} min ${s} sec` };
    box.innerHTML = `<p class="daily__t">Next game in <b></b></p><div class="daily__w">${cols}</div>`; tick(); setInterval(tick, 1000);
  }

  /* ---------- shared with nav.js (each era's device) ---------- */
  window.HOTG_APP = { D, PATHS, ASSISTANT, no, pz, mu, day, esc, store, now, play, setEra, ERAS,
    oh: window.HOTG_OH, go: id => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) } };
  document.dispatchEvent(new Event('hotg:ready'));

  /* ---------- Join ---------- */
  document.addEventListener('click', e => { const a = e.target.closest('[data-role]'); if (!a) return; const r = document.querySelector(`input[name=role][value="${a.dataset.role}"]`); if (r) r.checked = true });
  $('#joinf').addEventListener('submit', e => {
    e.preventDefault(); const role = new FormData($('#joinf')).get('role');
    $('#joinok').hidden = false;
    $('#joinok').textContent = role === 'Player' ? "Thanks. We'll send your letter." : role === 'Editor' ? "Thanks. We'll send the edit brief." : "You're in. See you tomorrow.";
  });
})();
