// HOTG eras: the iPhone. ?era=2010s → iOS 7 on an iPhone 5s; ?era=2020s → iOS 18 on a current iPhone (dark mode).
// Content from ../../data.js (window.HOTG) and ../roster.js (HOTG_ROSTER, HOTG_ASK). Nothing here speaks for a player.
(() => {
  const D = window.HOTG, ASK = window.HOTG_ASK, html = document.documentElement;
  const ERA = html.dataset.era, OS7 = ERA === '2010s', P = window.HOTG_ROSTER[ERA];
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = { get(k, d) { try { const v = localStorage.getItem('hotg:' + k); return v ? JSON.parse(v) : d } catch { return d } },
                  set(k, v) { try { localStorage.setItem('hotg:' + k, typeof v === 'string' ? v : JSON.stringify(v)) } catch {} } };
  const ses = { get(k) { try { return sessionStorage.getItem('hotg:ph:' + ERA + ':' + k) } catch { return null } }, set(k) { try { sessionStorage.setItem('hotg:ph:' + ERA + ':' + k, '1') } catch {} } };
  const qs = new URLSearchParams(location.search);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- the day (same maths and storage keys as era.js, so progress is shared) ---------- */
  const now = new Date(), [sy, sm, sd] = D.start.split('-').map(Number);
  let day = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(sy, sm - 1, sd)) / 864e5);
  const qd = qs.get('day'); if (qd !== null && !isNaN(+qd)) day = +qd - 1;
  day = Math.max(0, day);
  const pz = D.puzzles[day % D.puzzles.length], NO = 'No. ' + String(day + 1).padStart(3, '0'), mu = D.matchups[day % D.matchups.length];
  const BKKEY = 'bk:' + (day + 1), MUKEY = 'mu:' + (day + 1), ASKKEY = 'ask:' + P.k, MAX = pz.clues.length;
  const SNAP = D.snapshot || 'Wikipedia';
  const thumb = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  const B = D.baron;

  /* ---------- elements ---------- */
  const device = $('#device'), screen = $('#screen'), home = $('#home'), apps = $('#apps'), sb = $('#sb'), banner = $('#banner'), lock = $('#lock'),
    kb = $('#kb'), hudEl = $('#hud'), alertEl = $('#alert'), homebar = $('#homebar'), assist = $('#assist'), off = $('#off'), wallImg = $('#wallimg');
  const WALL = `img/wall-${ERA}.webp`;
  wallImg.src = WALL;

  /* ---------- fit: a phone at nearly full height on a desktop; the whole screen on a phone ---------- */
  let SCALE = 1;
  const isBare = () => html.classList.contains('bare');
  const fit = () => {
    html.classList.toggle('bare', matchMedia('(max-width: 700px)').matches);
    if (isBare()) { SCALE = 1; return }
    const dw = device.offsetWidth, dh = device.offsetHeight;
    SCALE = Math.min(innerHeight * .95 / dh, innerWidth * .9 / dw);
    device.style.setProperty('--s', SCALE.toFixed(4));
  };
  fit(); addEventListener('resize', fit);
  const W = () => screen.clientWidth, H = () => screen.clientHeight;
  const rectIn = el => { const r = el.getBoundingClientRect(), s = screen.getBoundingClientRect(); return { x: (r.left - s.left) / SCALE, y: (r.top - s.top) / SCALE, w: r.width / SCALE, h: r.height / SCALE } };
  const SR = () => (isBare() || OS7) ? 0 : 55;

  /* ---------- glyphs (our own; no Apple or trademark marks) ---------- */
  const GL = {
    ball: '<circle class="gs" cx="30" cy="30" r="16"/><path class="gs" d="M14 30h32M30 14v32M19.6 18.6c5.4 6 5.4 16.8 0 22.8M40.4 18.6c-5.4 6-5.4 16.8 0 22.8"/>',
    compare: '<path class="gs" d="M30 13v34"/><rect class="gs" x="15.5" y="25" width="8.5" height="20" rx="1.5"/><rect class="gs" x="36" y="17" width="8.5" height="28" rx="1.5"/>',
    play: '<circle class="gs" cx="30" cy="30" r="16"/><path class="gf" d="M26 22.4v15.2L38.2 30z"/>',
    locker: '<rect class="gs" x="19.5" y="12" width="21" height="36" rx="2.5"/><path class="gs" d="M24.5 18.5h11M24.5 22.5h11M24.5 26.5h11M35.5 33v6"/>',
    bag: '<path class="gs" d="M17.5 24h25l-2.2 21.5H19.7z"/><path class="gs" d="M24 24v-3.2a6 6 0 0 1 12 0V24"/>',
    join: '<circle class="gs" cx="26" cy="23" r="7"/><path class="gs" d="M13.5 44.5c0-7.5 5.6-12 12.5-12s12.5 4.5 12.5 12"/><path class="gs" d="M44 18v11M38.5 23.5h11"/>',
    bubble: '<path class="gf" d="M30 14c10.5 0 19 6.9 19 15.5S40.5 45 30 45c-2.4 0-4.6-.3-6.7-1-2.3 1.9-5.4 3.2-9.2 3.6 1.9-1.8 3.2-3.8 3.7-6C13.6 38.8 11 34.5 11 29.5 11 20.9 19.5 14 30 14z"/>',
  };
  const gsvg = g => `<svg viewBox="0 0 60 60" aria-hidden="true">${GL[g]}</svg>`;
  const I = {
    back: () => OS7 ? '<svg width="13" height="21" viewBox="0 0 13 21" aria-hidden="true"><path d="M11 1.5 2 10.5l9 9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      : '<svg width="12" height="21" viewBox="0 0 12 21" aria-hidden="true"><path d="M10 2 2 10.5l8 8.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    chev: '<svg class="chev" width="8" height="13" viewBox="0 0 8 13" aria-hidden="true"><path d="M1.5 1.5 6.5 6.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    mag: '<svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true"><circle cx="6.3" cy="6.3" r="5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="m10 10 3.8 3.8" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    x: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="currentColor"/><path d="m6.6 6.6 6.8 6.8m0-6.8-6.8 6.8" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>',
    close: '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="m1.5 1.5 9 9m0-9-9 9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    share: '<svg width="19" height="25" viewBox="0 0 19 25" aria-hidden="true"><path d="M6 9H3.5A1.5 1.5 0 0 0 2 10.5v11A1.5 1.5 0 0 0 3.5 23h12a1.5 1.5 0 0 0 1.5-1.5v-11A1.5 1.5 0 0 0 15.5 9H13M9.5 15V1.5M5.5 5.5l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    check: '<svg class="check" width="15" height="13" viewBox="0 0 15 13" aria-hidden="true"><path d="M1.5 7 5.5 11 13.5 1.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    ok: '<svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true"><path d="M10 23l8 8 16-18" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    play: '<svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true"><path d="M2 1.5v15L15 9z" fill="#fff"/></svg>',
    cam7: '<svg width="24" height="18" viewBox="0 0 24 18" aria-hidden="true"><path d="M2.5 4.5h4l2-2.5h7l2 2.5h4a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-19a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="12" cy="10" r="3.8" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
    plus: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v12M2 8h12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    up: '<svg class="up" width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><path d="M7 14.5V2M1.8 7 7 1.8 12.2 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    mic: '<svg class="mic" width="14" height="20" viewBox="0 0 14 20" aria-hidden="true"><rect x="4" y="1" width="6" height="11" rx="3" fill="currentColor"/><path d="M1.5 9a5.5 5.5 0 0 0 11 0M7 14.5V18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    torch: '<svg width="14" height="24" viewBox="0 0 14 24" aria-hidden="true"><path d="M2 2h10v4l-2.5 4v12h-5V10L2 6z" fill="none" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><circle cx="7" cy="15" r="1.4" fill="#fff"/></svg>',
    cam: '<svg width="24" height="19" viewBox="0 0 24 19" aria-hidden="true"><path d="M3 5h4l2-3h6l2 3h4a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 21 17H3a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 3 5z" fill="none" stroke="#fff" stroke-width="1.6"/><circle cx="12" cy="11" r="3.6" fill="none" stroke="#fff" stroke-width="1.6"/></svg>',
    watch: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 6.3v7.4l6-3.7z" fill="currentColor"/></svg>',
    bag: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 7h13l-1.2 11H4.7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M7 7V5.5a3 3 0 0 1 6 0V7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    book: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M2.5 4c2.8-.9 5.3-.6 7.5 1 2.2-1.6 4.7-1.9 7.5-1v12c-2.8-.9-5.3-.6-7.5 1-2.2-1.6-4.7-1.9-7.5-1zM10 5v12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    globe: '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="9" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M2 11h18M11 2c3 3 3 15 0 18M11 2c-3 3-3 15 0 18" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
  };
  const STATUS = OS7
    ? { wifi: '<svg width="14" height="11" viewBox="0 0 14 11" aria-hidden="true"><path d="M1 4a8.5 8.5 0 0 1 12 0M3.1 6.2a5.5 5.5 0 0 1 7.8 0M5.2 8.4a2.5 2.5 0 0 1 3.6 0" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
        batt: '<svg width="25" height="11" viewBox="0 0 25 11" aria-hidden="true"><rect x=".5" y=".5" width="21.5" height="10" rx="2" fill="none" stroke="currentColor"/><rect x="2" y="2" width="18.5" height="7" rx=".8" fill="currentColor"/><path d="M23 3.6v3.8c.9-.3 1.4-1 1.4-1.9s-.5-1.6-1.4-1.9z" fill="currentColor"/></svg>' }
    : { bars: '<svg width="18" height="12" viewBox="0 0 18 12" aria-hidden="true"><rect x="0" y="7.5" width="3" height="4.5" rx=".9" fill="currentColor"/><rect x="5" y="5" width="3" height="7" rx=".9" fill="currentColor"/><rect x="10" y="2.5" width="3" height="9.5" rx=".9" fill="currentColor"/><rect x="15" y="0" width="3" height="12" rx=".9" fill="currentColor"/></svg>',
        wifi: '<svg width="16" height="12" viewBox="0 0 16 12" aria-hidden="true"><path d="M8 11.6 5.6 9.2a3.4 3.4 0 0 1 4.8 0zM3.6 7.2A6.2 6.2 0 0 1 12.4 7.2l1.5-1.5a8.4 8.4 0 0 0-11.8 0zM.2 3.8a11 11 0 0 1 15.6 0L14.3 5.3a8.9 8.9 0 0 0-12.6 0z" fill="currentColor"/></svg>',
        batt: '<svg width="27" height="13" viewBox="0 0 27 13" aria-hidden="true"><rect x=".5" y=".5" width="23" height="12" rx="3.8" fill="none" stroke="currentColor" stroke-opacity=".4"/><rect x="2" y="2" width="20" height="9" rx="2.5" fill="currentColor"/><path d="M25 4.4v4.2c.8-.3 1.4-1.1 1.4-2.1s-.6-1.8-1.4-2.1z" fill="currentColor" fill-opacity=".45"/></svg>' };

  /* ---------- clock ---------- */
  const clock = ap => { const d = new Date(); let h = d.getHours(); const m = String(d.getMinutes()).padStart(2, '0'), a = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${m}${ap ? ' ' + a : ''}` };
  const longDate = () => new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const drawSB = () => {
    sb.innerHTML = OS7
      ? `<span class="sb-l"><span class="sig"><i></i><i></i><i></i><i></i><i class="o"></i></span>HOTG ${STATUS.wifi}</span><span class="sb-c">${clock(true)}</span><span class="sb-r">100% ${STATUS.batt}</span>`
      : `<span class="sb-l">${clock(false)}</span><span class="sb-r">${STATUS.bars}${STATUS.wifi}${STATUS.batt}</span>`;
    $$('[data-clock]').forEach(e => e.textContent = clock(false));
  };
  drawSB(); setInterval(drawSB, 10000);

  /* ---------- the apps ---------- */
  const APPS = {
    bk: { name: 'Ball Knowledge', g: 'ball' }, mu: { name: 'Matchup', g: 'compare' }, arc: { name: 'Archive', g: 'play' }, lk: { name: 'Lockers', g: 'locker' },
    dr: { name: 'Drops', g: 'bag' }, jn: { name: 'Join', g: 'join' }, ms: { name: 'Ask ' + P.first, g: 'bubble' },
  };
  const bkState = () => store.get(BKKEY, { g: [], done: false, won: false });
  const icon = (id, opts = {}) => {
    const a = APPS[id], badge = id === 'bk' && !bkState().done ? '<b class="badge">1</b>' : '';
    return `<button type="button" class="app" data-app="${id}" aria-label="${esc(a.name)}"><span class="ic ic-${id}">${gsvg(a.g)}${badge}</span>${opts.label === false ? '' : `<span class="lbl">${esc(a.name)}</span>`}</button>`;
  };
  const surname = n => n.split(' ').slice(-1)[0];
  const drawHome = () => {
    if (OS7) {
      home.innerHTML = `<div class="h7"><div class="h7-grid">${['arc', 'lk', 'dr', 'jn'].map(id => icon(id)).join('')}</div>
        <div class="h7-dots" aria-hidden="true"><i></i></div><div class="h7-dock"><div class="h7-dock-row">${['ms', 'bk', 'mu'].map(id => icon(id)).join('')}</div></div></div>`;
    } else {
      const st = bkState(), pick = store.get(MUKEY, null);
      const open = st.done ? MAX : Math.min(st.g.length + 1, MAX), cl = pz.clues[open - 1];
      const foot = st.won ? `<span class="wd-f ok">Solved in ${st.g.length}</span>` : st.done ? '<span class="wd-f">Out of guesses</span>' : `<span class="wd-f">${MAX - st.g.length} of ${MAX} guesses left</span>`;
      home.innerHTML = `<div class="h18"><div class="h18-grid">
        <div class="wslot"><button type="button" class="wd wd-bk" data-app="bk" aria-label="Ball Knowledge widget"><span class="wd-k"><svg viewBox="0 0 60 60" style="--g:#FF9F0A" class="ic-g" aria-hidden="true"><g style="stroke-width:4">${GL.ball}</g></svg>${esc(NO)}</span>
          <span class="wd-l">Clue ${open} · ${esc(cl[0])}</span><span class="wd-v">${esc(cl[1])}</span>${foot}</button><span class="lbl">Ball Knowledge</span></div>
        <div class="wslot"><button type="button" class="wd wd-mu" data-app="mu" aria-label="Matchup widget"><span class="wd-k"><svg viewBox="0 0 60 60" style="--g:#BF5AF2" class="ic-g" aria-hidden="true"><g style="stroke-width:4">${GL.compare}</g></svg>Matchup</span>
          <span class="wd-names">${esc(mu[0].name)}<span>vs</span>${esc(mu[1].name)}</span>${pick === null ? '<span class="wd-f">Who had the better career?</span>' : `<span class="wd-f ok">You picked ${esc(surname(mu[pick].name))}</span>`}</button><span class="lbl">Matchup</span></div>
        ${['arc', 'lk', 'dr', 'jn'].map(id => icon(id)).join('')}</div>
        <button type="button" class="h18-search" data-spot>${I.mag}Search</button>
        <div class="h18-dock">${['ms', 'bk', 'mu'].map(id => icon(id, { label: false })).join('')}</div></div>`;
    }
  };
  drawHome();
  const iconFor = id => $(`.app[data-app="${id}"] .ic`, home);

  /* ---------- status bar colour ---------- */
  let cur = null; const wins = {};
  const setSB = () => {
    let v = 'light';
    if (!lock.hidden) v = 'light';
    else if (cur && OS7) v = 'dark';
    screen.dataset.sb = v;
  };

  /* ---------- pages + navigation ---------- */
  const NAVT = { duration: OS7 ? 380 : 420, easing: 'cubic-bezier(.2,.8,.2,1)' };
  const mkPage = ({ title, right = '', left = '', body = '', large = false, cls = '', backTitle }) => {
    const el = document.createElement('section'); el.className = `page ${cls}${large ? ' has-lt' : ''}`; el.dataset.title = title; if (backTitle) el.dataset.backTitle = backTitle;
    el.innerHTML = `<header class="nb"><div class="nb-in">${left}<h1 class="nb-t">${esc(title)}</h1><div class="nb-r">${right}</div></div></header><div class="scroll">${large ? `<h2 class="lt">${esc(title)}</h2>` : ''}${body}</div>`;
    const sc = $('.scroll', el), nb = $('.nb', el);
    if (!OS7) { const upd = () => nb.classList.toggle('solid', sc.scrollTop > (large ? 40 : 1)); sc.addEventListener('scroll', upd, { passive: true }); el._upd = upd }
    return el;
  };
  const addBack = (win, pg) => {
    const prev = win.stack[win.stack.length - 1]; if (!prev || $('.nb-back', pg)) return;
    const t = prev.dataset.backTitle || prev.dataset.title;
    $('.nb-in', pg).insertAdjacentHTML('afterbegin', `<button type="button" class="nb-back" data-back>${I.back()}<span>${esc(t.length > 11 ? 'Back' : t)}</span></button>`);
  };
  const push = (win, pg, anim = true) => {
    addBack(win, pg);
    const prev = win.stack[win.stack.length - 1];
    win.el.appendChild(pg); win.stack.push(pg);
    if (!prev) return pg;
    if (anim && !reduced) {
      pg.style.boxShadow = '-8px 0 24px rgba(0,0,0,.14)';
      pg.animate([{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], NAVT).onfinish = () => { pg.style.boxShadow = '' };
      prev.animate([{ transform: 'translateX(0)', filter: 'brightness(1)' }, { transform: 'translateX(-30%)', filter: 'brightness(.9)' }], NAVT).onfinish = () => { if (win.stack.includes(prev) && win.stack[win.stack.length - 1] !== prev) prev.style.visibility = 'hidden' };
    } else prev.style.visibility = 'hidden';
    return pg;
  };
  const pop = (win, anim = true, fromX = 0) => {
    if (win.stack.length < 2) return;
    const top = win.stack.pop(), prev = win.stack[win.stack.length - 1];
    prev.style.visibility = ''; prev.style.transform = ''; top.style.transform = '';
    if (anim && !reduced) {
      const w = W();
      top.animate([{ transform: `translateX(${fromX}px)` }, { transform: 'translateX(100%)' }], NAVT).onfinish = () => top.remove();
      prev.animate([{ transform: `translateX(${-.3 * w + fromX * .3}px)` }, { transform: 'translateX(0)' }], NAVT);
    } else top.remove();
    blurInput();
  };
  // modal (full-screen, slides up), used by the video player
  const present = (win, pg) => {
    win.el.appendChild(pg); win.modal = pg; setSB();
    if (!reduced) pg.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.25,1)' });
    if (OS7) screen.dataset.sb = 'dark';
  };
  const dismiss = (win, anim = true) => {
    const pg = win.modal; if (!pg) return; win.modal = null; blurInput();
    const fr = $('iframe', pg); if (fr) fr.src = 'about:blank';
    if (pg.classList.contains('shwrap')) {
      if (!anim || reduced) return pg.remove();
      $('.sheet-dim', pg).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
      $('.sheet', pg).animate([{ transform: 'translateY(0)' }, { transform: 'translateY(105%)' }], { duration: 320, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }).onfinish = () => pg.remove();
      return;
    }
    if (anim && !reduced) pg.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(100%)' }], { duration: 340, easing: 'cubic-bezier(.4,0,.6,1)' }).onfinish = () => pg.remove();
    else pg.remove();
  };

  // iOS 18: a medium-detent sheet with a grabber over a dimmed page. iOS 7: a full-screen modal with Cancel / Done.
  const presentSheet = (win, { title, ok, body }) => {
    const head = `<button type="button" class="sh-l" data-dismiss>Cancel</button><b class="sh-t">${esc(title)}</b><button type="button" class="sh-r" data-sheet-ok>${esc(ok)}</button>`;
    if (OS7) {
      const pg = document.createElement('section'); pg.className = 'page modal7';
      pg.innerHTML = `<header class="nb"><div class="nb-in">${head}</div></header><div class="scroll">${body}</div>`;
      present(win, pg); return pg;
    }
    const w = document.createElement('div'); w.className = 'shwrap';
    w.innerHTML = `<div class="sheet-dim" data-dismiss></div><section class="sheet" role="dialog" aria-label="${esc(title)}"><i class="grab"></i><header class="sh-h">${head}</header><div class="sh-body">${body}</div></section>`;
    win.el.appendChild(w); win.modal = w;
    if (!reduced) { $('.sheet-dim', w).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); $('.sheet', w).animate([{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], { duration: 440, easing: 'cubic-bezier(.2,.9,.25,1)' }) }
    return w;
  };

  /* ---------- open / close with the zoom from the icon ---------- */
  const getWin = id => {
    if (wins[id]) return wins[id];
    const el = document.createElement('div'); el.className = 'appwin aw-' + id; el.hidden = true; el.dataset.app = id;
    el.innerHTML = `<div class="splash ic-${id}" style="background:${OS7 ? 'inherit' : '#1c1c1e'}"><span class="ic ic-${id}" style="width:100%;height:auto;aspect-ratio:1;background:none;box-shadow:none">${gsvg(APPS[id].g)}</span></div>`;
    apps.appendChild(el);
    const win = wins[id] = { id, el, stack: [], modal: null, splash: $('.splash', el) };
    if (OS7) win.splash.style.background = getComputedStyle($('.ic-' + id, home) || document.body).backgroundImage;
    BUILD[id](win);
    return win;
  };
  const geom = (from) => {
    const w = W(), h = H(), r = rectIn(from), s = r.w / w, vh = r.h / s, top = (h - vh) / 2;
    const rad = (parseFloat(getComputedStyle(from).borderTopLeftRadius) || 14) / s;
    return { transform: `translate(${r.x}px, ${r.y - top * s}px) scale(${s})`, clipPath: `inset(${top}px 0px ${top}px 0px round ${rad}px)` };
  };
  const full = () => ({ transform: 'translate(0px, 0px) scale(1)', clipPath: `inset(0px 0px 0px 0px round ${SR()}px)` });
  const DUR = OS7 ? 430 : 500, EASE = OS7 ? 'cubic-bezier(.4,.05,.2,1)' : 'cubic-bezier(.2,.95,.3,1)';
  let busy = false;
  const homeAnim = (from, dir) => {
    const ic = rectIn(from), o = `${ic.x + ic.w / 2}px ${ic.y + ic.h / 2}px`;
    home.style.transformOrigin = o;
    const a = OS7 ? [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.9)', opacity: 0 }] : [{ transform: 'scale(1)', opacity: 1, filter: 'blur(0px)' }, { transform: 'scale(.92)', opacity: .25, filter: 'blur(5px)' }];
    if (dir < 0) a.reverse();
    home.animate(a, { duration: DUR, easing: EASE });
    $('.wall').animate(dir > 0 ? [{ scale: 1 }, { scale: OS7 ? 1.12 : 1.04 }] : [{ scale: OS7 ? 1.12 : 1.04 }, { scale: 1 }], { duration: DUR, easing: EASE });
  };
  const openApp = async (id, { from, instant = false, then } = {}) => {
    if (busy) return; if (cur === id) { then && then(wins[id]); return }
    if (cur) closeApp({ instant: true });
    hideBanner(); if (spot) spotClose();
    const isW = from && from.classList.contains('wd');
    const win = getWin(id); cur = id; win.el.hidden = false; setSB();
    const src = from && from.isConnected ? from : isW ? $(`.wd[data-app="${id}"]`, home) : iconFor(id);
    if (then) then(win);
    if (instant || reduced || !src) { screen.classList.add('in-app'); win.splash.style.opacity = 0; return }
    busy = true;
    const a = win.el.animate([geom(src), full()], { duration: DUR, easing: EASE });
    win.splash.animate([{ opacity: 1 }, { opacity: 1, offset: .12 }, { opacity: 0, offset: .55 }, { opacity: 0 }], { duration: DUR });
    homeAnim(src, 1);
    await a.finished.catch(() => {}); busy = false;
    if (cur === id) screen.classList.add('in-app');
  };
  const closeApp = async ({ instant = false } = {}) => {
    if (!cur) return; const win = wins[cur], id = cur; cur = null;
    blurInput(); kbHide();
    if (win.modal) dismiss(win, false);
    screen.classList.remove('in-app'); setSB();
    const to = iconFor(id);
    if (instant || reduced || !to) { win.el.hidden = true; win.el.style.transform = win.el.style.clipPath = ''; return }
    busy = true;
    // start from where the window is now (mid-swipe it has inline values), so clip-path interpolates instead of snapping
    const start = win.el.style.transform ? { transform: win.el.style.transform, clipPath: win.el.style.clipPath } : full();
    const a = win.el.animate([start, geom(to)], { duration: OS7 ? 400 : 460, easing: EASE, fill: 'forwards' });
    win.splash.animate([{ opacity: 0 }, { opacity: 0, offset: .45 }, { opacity: 1 }], { duration: OS7 ? 400 : 460, fill: 'forwards' });
    homeAnim(to, -1);
    await a.finished.catch(() => {});
    win.el.hidden = true; a.cancel(); win.el.style.transform = win.el.style.clipPath = ''; win.splash.getAnimations().forEach(x => x.cancel()); win.splash.style.opacity = 0;
    busy = false;
  };
  const switchApp = (id, then) => { if (cur) closeApp({ instant: true }); openApp(id, { then }) };

  /* ---------- system UI: alert, HUD, banner ---------- */
  const alertBox = (t, m, b = 'OK') => new Promise(res => {
    alertEl.innerHTML = `<div class="al" role="alertdialog" aria-label="${esc(t)}"><p class="al-t">${esc(t)}</p><p class="al-m">${esc(m)}</p><button type="button" class="al-b">${esc(b)}</button></div>`;
    alertEl.hidden = false; blurInput();
    $('.al-b', alertEl).onclick = () => { alertEl.hidden = true; res() };
  });
  let hudT;
  const hud = t => { hudEl.innerHTML = `${I.ok}${esc(t)}`; hudEl.hidden = false; clearTimeout(hudT); hudT = setTimeout(() => hudEl.hidden = true, 1400) };
  let banT;
  const showBanner = ({ app, title, text }) => {
    banner.innerHTML = OS7
      ? `<span class="ic ic-${app}">${gsvg(APPS[app].g)}</span><span class="bn"><b>${esc(title)}</b>${esc(text)}</span>`
      : `<span class="ic ic-${app}">${gsvg(APPS[app].g)}</span><span class="bn"><span class="bn-h"><b>${esc(APPS[app].name)}</b><time>now</time></span><b>${esc(title)}</b><br>${esc(text)}</span>`;
    banner.dataset.app = app; banner.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => banner.classList.add('in')));
    clearTimeout(banT); banT = setTimeout(hideBanner, 5600);
  };
  function hideBanner() { if (banner.hidden) return; banner.classList.remove('in'); clearTimeout(banT); setTimeout(() => { if (!banner.classList.contains('in')) banner.hidden = true }, 450) }
  {
    let y0 = null, moved = false;
    banner.addEventListener('pointerdown', e => { y0 = e.clientY; moved = false; banner.setPointerCapture(e.pointerId) });
    banner.addEventListener('pointermove', e => { if (y0 === null) return; const dy = (e.clientY - y0) / SCALE; if (Math.abs(dy) > 6) moved = true; if (dy < 0) banner.style.transform = `translateY(${dy}px)` });
    banner.addEventListener('pointerup', e => { const dy = (e.clientY - (y0 ?? e.clientY)) / SCALE; y0 = null; banner.style.transform = ''; if (dy < -20) return hideBanner(); if (!moved) { const a = banner.dataset.app; hideBanner(); openApp(a) } });
  }

  /* ---------- keyboard (desktop phone only) ---------- */
  const KB = { inp: null, shift: true, num: false, sym: false, h: OS7 ? 216 : 336 };
  const LET = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'], NUM = ['1234567890', '-/:;()$&@"', ".,?!'"], SYM = ['[]{}#%^*+=', '_\\|~<>€£¥•', ".,?!'"];
  const kbDraw = () => {
    const rows = KB.num ? (KB.sym ? SYM : NUM) : LET, cap = c => (OS7 || KB.shift) && !KB.num ? c.toUpperCase() : c;
    const key = c => `<span class="key" data-k="${esc(c)}">${esc(cap(c))}</span>`;
    const w = OS7 ? [36, 77, 154, 77] : [42, 87, 196, 87];
    const typed = KB.inp ? KB.inp.value.split(/\s+/).pop() : '';
    kb.innerHTML = `<div class="kb-pred"><span>${typed ? `“${esc(typed)}”` : ''}</span><span></span><span></span></div>
      <div class="kb-row">${[...rows[0]].map(key).join('')}</div><div class="kb-row">${[...rows[1]].map(key).join('')}</div>
      <div class="kb-row" style="justify-content:space-between"><span class="key sp${KB.shift && !KB.num ? ' on' : ''}" data-k="shift" style="width:${w[0]}px">${KB.num ? (KB.sym ? '123' : '#+=') : '<svg width="18" height="17" viewBox="0 0 18 17"><path d="M9 1.5 1.8 9H6v6.5h6V9h4.2z" fill="' + (KB.shift && !OS7 ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>'}</span>
        <span style="display:flex;gap:6px">${[...rows[2]].map(key).join('')}</span><span class="key sp" data-k="del" style="width:${w[0]}px"><svg width="23" height="17" viewBox="0 0 23 17"><path d="M7 1.5h13.5a1.5 1.5 0 0 1 1.5 1.5v11a1.5 1.5 0 0 1-1.5 1.5H7L1 8.5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="m10.5 5.5 6 6m0-6-6 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span></div>
      <div class="kb-row"><span class="key sp" data-k="num" style="width:${w[1]}px">${KB.num ? 'ABC' : '123'}</span><span class="key" data-k=" " style="width:${w[2]}px;font-size:${OS7 ? 15 : 16}px">space</span>${KB.inp && ['go', 'search'].includes(KB.inp.enterKeyHint) ? `<span class="key sp go" data-k="ret" style="width:${w[3]}px">${OS7 ? KB.inp.enterKeyHint[0].toUpperCase() + KB.inp.enterKeyHint.slice(1) : KB.inp.enterKeyHint}</span>` : `<span class="key sp" data-k="ret" style="width:${w[3]}px">return</span>`}</div>
      <div class="kb-bot">${I.globe}<span style="width:22px;display:grid;place-items:center">${I.mic.replace('class="mic"', '')}</span></div>`;
  };
  const autoShift = () => { const v = KB.inp ? KB.inp.value : ''; KB.shift = !v || /[.!?]\s$/.test(v) };
  const kbShow = inp => { if (isBare()) return; KB.inp = inp; autoShift(); KB.num = false; kbDraw(); kb.classList.add('on'); screen.style.setProperty('--kb', KB.h + 'px'); screen.classList.add('kbon');
    const sc = inp.closest('.scroll'); if (sc && inp.closest('.page.chat')) setTimeout(() => sc.scrollTop = sc.scrollHeight, 30) };
  function kbHide() { kb.classList.remove('on'); screen.style.setProperty('--kb', '0px'); screen.classList.remove('kbon'); KB.inp = null }
  function blurInput() { const a = document.activeElement; if (a && a.tagName === 'INPUT' && screen.contains(a)) a.blur() }
  screen.addEventListener('focusin', e => { if (e.target.tagName === 'INPUT') kbShow(e.target) });
  screen.addEventListener('focusout', () => setTimeout(() => { const a = document.activeElement; if (!(a && a.tagName === 'INPUT' && screen.contains(a))) kbHide() }, 60));
  kb.addEventListener('pointerdown', e => {
    e.preventDefault(); const k = e.target.closest('.key'), i = KB.inp; if (!k || !i) return;
    const c = k.dataset.k;
    // the keyboard redraws as you type, so press feedback goes on the redrawn key
    setTimeout(() => { const n = [...kb.querySelectorAll('.key')].find(x => x.dataset.k === c); if (n) { n.classList.add('down'); setTimeout(() => n.classList.remove('down'), 110) } }, 0);
    const put = s => { const a = i.selectionStart ?? i.value.length, b = i.selectionEnd ?? a; i.setRangeText(s, a, b, 'end'); i.dispatchEvent(new Event('input', { bubbles: true })) };
    if (c === 'shift') { if (KB.num) KB.sym = !KB.sym; else KB.shift = !KB.shift; return kbDraw() }
    if (c === 'num') { KB.num = !KB.num; KB.sym = false; return kbDraw() }
    if (c === 'del') { const a = i.selectionStart, b = i.selectionEnd; if (a === b && a > 0) i.setRangeText('', a - 1, a, 'end'); else i.setRangeText('', a, b, 'end'); i.dispatchEvent(new Event('input', { bubbles: true })); autoShift(); return kbDraw() }
    if (c === 'ret') { if (i.form) i.form.requestSubmit(); autoShift(); return kbDraw() }
    put(KB.shift && !KB.num ? c.toUpperCase() : c); autoShift(); kbDraw();
  });
  screen.addEventListener('input', e => { if (e.target === KB.inp && kb.classList.contains('on')) { autoShift(); kbDraw() } });

  /* ---------- shared bits ---------- */
  const initials = n => n.replace(/[^A-Za-z' ]/g, '').split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
  const cell = (inner, cls = '') => `<div class="cell ${cls}">${inner}</div>`;
  const grp = (h, rows, f = '', cls = '') => `<section class="grp ${cls}">${h ? `<h3 class="gh">${esc(h)}</h3>` : ''}<div class="gl">${rows}</div>${f ? `<p class="gf">${f}</p>` : ''}</section>`;
  const fmtTS = ts => { const d = new Date(ts), t = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? `<b>Today</b> ${t}` : `<b>${d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</b> ${t}` };
  const shareText = (st) => {
    const sq = st.g.map(g => norm(g) === norm(pz.name) ? '🏀' : '⬛').join('');
    return { sq, txt: `History of the Game · Ball Knowledge ${NO}\n${sq} ${st.won ? st.g.length : 'X'}/${MAX}\n${new URL('../?era=' + ERA, location.href).href}` };
  };
  const doShare = async txt => {
    try { if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ text: txt }); return } } catch { return }
    try { await navigator.clipboard.writeText(txt); hud('Copied') } catch { hud('Copied') }
  };
  const vidPlayer = (win, m) => {
    const pg = document.createElement('section'); pg.className = 'page player';
    const t = m.title || m.what;
    pg.innerHTML = `<div class="pl-top"><button type="button" data-dismiss aria-label="Close">${OS7 ? 'Done' : I.close}</button><b>${esc(t)}</b></div>
      <div class="pl-frame"><iframe src="https://www.youtube-nocookie.com/embed/${esc(m.yt)}?autoplay=1&playsinline=1&rel=0&modestbranding=1" title="${esc(t)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen; compute-pressure" allowfullscreen></iframe></div>
      <div class="pl-cap"><b>${esc(t)}</b><span>${m.when ? esc(m.when) + ' · ' : ''}${m.no ? 'Video' : 'Cut by'}: ${esc(m.channel)} on YouTube</span></div>`;
    present(win, pg);
  };

  /* ---------- the seven apps ---------- */
  const BUILD = {};

  // Ball Knowledge: today's puzzle
  BUILD.bk = win => {
    const pg = mkPage({ title: 'Ball Knowledge', large: true, right: `<button type="button" data-share aria-label="Share" disabled>${I.share}</button>`,
      body: `<p class="pg-sub bk-sub">${esc(NO)} · ${esc(new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }))}</p>
        <form class="srch" autocomplete="off"><label class="srch-f">${I.mag}<input type="text" placeholder="Guess the player" aria-label="Guess the player" autocapitalize="words" spellcheck="false" enterkeyhint="go" role="combobox" aria-expanded="false"></label><ul class="sug" role="listbox" hidden></ul></form>
        <p class="bk-left"></p>
        <div class="bk-done" hidden></div>
        <section class="grp"><h3 class="gh">Clues</h3><div class="gl bk-clues"></div><p class="gf">Six clues, one player. A new clue opens after each miss.</p></section>
        <section class="grp bk-mg" hidden><h3 class="gh">Misses</h3><div class="gl bk-miss"></div></section>
        <p class="gf" style="margin-top:22px">Clues from <a href="${esc(pz.src)}" target="_blank" rel="noopener">Wikipedia</a>, fetched 27 Oct 2026.</p>` });
    push(win, pg, false);
    const inp = $('input', pg), sug = $('.sug', pg), form = $('form', pg), sh = $('[data-share]', pg);
    let st = bkState(), opts = [], sel = -1;
    const render = fresh => {
      const open = st.done ? MAX : Math.min(st.g.length + 1, MAX);
      $('.bk-clues', pg).innerHTML = pz.clues.map(([k, v], i) => i < open
        ? cell(`<span class="n">${i + 1}</span><span class="stack"><span class="k">${esc(k)}</span><span class="t">${esc(v)}</span></span>`, 'clue' + (fresh && i === open - 1 && !st.done ? ' new' : ''))
        : cell(`<span class="n">${i + 1}</span><span class="stack"><span class="k">${esc(k)}</span><span class="t">Opens after miss ${i}</span></span>`, 'clue cl-lock')).join('');
      const misses = st.g.filter(g => norm(g) !== norm(pz.name));
      $('.bk-mg', pg).hidden = !misses.length;
      $('.bk-miss', pg).innerHTML = misses.map(g => cell(`${I.x}<span>${esc(g)}</span>`, 'miss')).join('');
      $('.bk-left', pg).textContent = st.done ? '' : `${OS7 ? NO + ' · ' : ''}${MAX - st.g.length} of ${MAX} guesses left`;
      form.hidden = st.done; sh.disabled = !st.done;
      const done = $('.bk-done', pg);
      if (st.done) {
        const { sq } = shareText(st);
        done.hidden = false;
        done.innerHTML = `<p class="k">${st.won ? `Solved in ${st.g.length} of ${MAX}` : 'Out of guesses. It was'}</p><p class="nm">${esc(pz.name)}</p><p class="sq">${sq}</p>
          <button type="button" class="btn fill" data-share>${I.share.replace('width="19" height="25"', 'width="15" height="20"')}Share Result</button>
          <button type="button" class="btn gray" data-go="mu">Today's Matchup</button>
          <p class="gf" style="text-align:center;padding-top:12px"><a href="${esc(pz.src)}" target="_blank" rel="noopener">Read his story on Wikipedia</a></p>`;
      } else done.hidden = true;
      drawHome();
    };
    const closeSug = () => { sug.hidden = true; inp.setAttribute('aria-expanded', 'false'); sel = -1 };
    const guess = name => {
      if (st.done || !name || st.g.some(g => norm(g) === norm(name))) return;
      st.g.push(name);
      const right = norm(name) === norm(pz.name);
      if (right) { st.done = true; st.won = true } else if (st.g.length >= MAX) st.done = true;
      store.set(BKKEY, st); inp.value = ''; closeSug();
      if (!right) { const f = $('.srch-f', pg); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake') }
      render(true);
      if (st.done) { blurInput(); $('.scroll', pg).scrollTo({ top: 0, behavior: 'smooth' }) }
    };
    inp.addEventListener('input', () => {
      const q = norm(inp.value); if (!q) return closeSug();
      const tried = new Set(st.g.map(norm)), a = [], b = [];
      for (const n of D.pool) { const m = norm(n); if (tried.has(m)) continue; if (m.split(' ').some(w => w.startsWith(q)) || m.startsWith(q)) a.push(n); else if (m.includes(q)) b.push(n) }
      opts = a.concat(b).slice(0, 5); sel = opts.length ? 0 : -1;
      sug.innerHTML = opts.map((n, i) => `<li role="option" aria-selected="${i === sel}">${esc(n).replace(new RegExp('(' + q.split(' ').map(w => w.replace(/[^a-z]/g, '')).filter(Boolean).join('|') + ')', 'i'), '<b>$1</b>')}</li>`).join('');
      sug.hidden = !opts.length; inp.setAttribute('aria-expanded', String(!!opts.length));
    });
    inp.addEventListener('keydown', e => {
      if (sug.hidden) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length; [...sug.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === sel))) }
      if (e.key === 'Escape') { e.stopPropagation(); closeSug() }
    });
    sug.addEventListener('pointerdown', e => { const li = e.target.closest('li'); if (li) { e.preventDefault(); guess(opts[[...sug.children].indexOf(li)]) } });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const exact = D.pool.find(n => norm(n) === norm(inp.value)), pick = !sug.hidden && sel >= 0 ? opts[sel] : exact;
      if (pick) guess(pick); else if (inp.value.trim()) $('.bk-left', pg).textContent = 'Pick a name from the list';
    });
    pg.addEventListener('click', e => { if (e.target.closest('[data-share]') && st.done) doShare(shareText(st).txt) });
    render(false);
  };

  // Matchup: today's two players; your vote is kept on this phone, no totals shown
  BUILD.mu = win => {
    const ROWS = [['ppg', 'Points'], ['apg', 'Assists'], ['rpg', 'Rebounds'], ['spg', 'Steals']];
    const pg = mkPage({ title: 'Matchup', large: true, body: `<p class="pg-sub">${esc(new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }))}</p>
      <p class="mu-q">Who had the better career?</p>
      <div class="mu-pick">${mu.map((p, i) => `<button type="button" class="mu-c" data-i="${i}" aria-pressed="false"><span class="mono">${esc(initials(p.name))}</span><b>${esc(p.name)}</b><span class="tapl">Pick</span></button>`).join('')}</div>
      <div class="mu-out"></div>` });
    push(win, pg, false);
    const show = mine => {
      $$('.mu-c', pg).forEach((b, i) => { b.setAttribute('aria-pressed', String(i === mine)); b.disabled = true; $('.tapl', b).innerHTML = i === mine ? 'Your pick' : '&nbsp;' });
      const v = (p, k) => typeof p[k] === 'number' ? p[k].toFixed(1) : '–';
      $('.mu-out', pg).innerHTML = grp('Career, per game',
        cell(`<span class="names">${esc(surname(mu[0].name))}</span><em></em><span class="names">${esc(surname(mu[1].name))}</span>`) +
        ROWS.map(([k, l]) => { const a = mu[0][k], b = mu[1][k]; return cell(`<span class="${a > b ? 'lead' : ''}">${v(mu[0], k)}</span><em>${l}</em><span class="${b > a ? 'lead' : ''}">${v(mu[1], k)}</span>`) }).join(''),
        `You picked ${esc(mu[mine].name)}. New matchup tomorrow.<br>Career averages from Wikipedia, fetched 27 Oct 2026: <a href="${esc(mu[0].src)}" target="_blank" rel="noopener">${esc(surname(mu[0].name))}</a>, <a href="${esc(mu[1].src)}" target="_blank" rel="noopener">${esc(surname(mu[1].name))}</a>.`, 'tape');
    };
    pg.addEventListener('click', e => { const b = e.target.closest('.mu-c'); if (!b || b.disabled) return; const i = +b.dataset.i; store.set(MUKEY, i); show(i); drawHome() });
    const saved = store.get(MUKEY, null); if (saved !== null) show(saved);
  };

  // Archive: the moments, Baron on podcasts, fan edits; videos play in the phone's own player
  BUILD.arc = win => {
    const SETS = { m: D.moments, t: D.talk, e: D.edits };
    const card = (m, k, i) => `<button type="button" class="vid" data-set="${k}" data-i="${i}"><span class="vid-img"><img src="${m.poster ? '../../' + m.poster : thumb(m.yt)}" alt="" loading="lazy"><span class="pl">${I.play}</span></span>
      <span class="vid-meta"><b>${esc(m.title || m.what)}</b><span>${m.when ? esc(m.when) + ' · ' : ''}${k === 'e' ? 'Cut by ' : ''}${esc(m.channel)}</span>${m.note ? `<p>${esc(m.note)}</p>` : ''}</span></button>`;
    const pg = mkPage({ title: 'Archive', large: true, body: `<div class="segwrap"><div class="seg" role="tablist"><button type="button" role="tab" aria-selected="true" data-k="m">Moments</button><button type="button" role="tab" aria-selected="false" data-k="t">Talk</button><button type="button" role="tab" aria-selected="false" data-k="e">Edits</button></div></div>
      <div class="vids"></div><p class="gf" style="margin-top:16px">Videos play from YouTube. Each one is credited to the channel that posted it.</p>` });
    push(win, pg, false);
    const list = k => { $('.vids', pg).innerHTML = SETS[k].map((m, i) => card(m, k, i)).join(''); $$('.seg button', pg).forEach(b => b.setAttribute('aria-selected', String(b.dataset.k === k))) };
    list('m');
    pg.addEventListener('click', e => {
      const s = e.target.closest('.seg button'); if (s) return list(s.dataset.k);
      const v = e.target.closest('.vid'); if (v) vidPlayer(win, SETS[v.dataset.set][+v.dataset.i]);
    });
  };

  // Lockers: Baron's card (his locker is the one that's open)
  const PHOTOS = [['../../img/baron-warriors.webp', 'Baron Davis, Golden State Warriors'], ['../../img/baron-cut.webp', 'Baron Davis, Warriors 5']];
  BUILD.lk = win => {
    const list = mkPage({ title: 'Lockers', large: true, body: grp('', `<button type="button" class="cell ms-row" data-open-card><img class="av" src="../img/baron.webp" alt="" style="width:40px;height:40px"><span class="stack" style="flex:1"><b style="font-weight:${OS7 ? 500 : 600}">Baron Davis</b><span class="sub2">HOTG partner · locker open</span></span>${I.chev}</button>`,
      'More lockers open as players join. Hoopers can request theirs in Join.') });
    push(win, list, false);
    const facts = [['Born', B.born], ['Height', B.height], ['High school', B.high_school], ['College', B.college], ['Drafted', B.draft], ['Numbers', B.numbers]];
    const head = OS7
      ? `<div class="lk7"><img class="av" src="../img/baron.webp" alt="Baron Davis"><div><b>Baron Davis</b><span>Point guard</span><span>HOTG partner</span></div></div>`
      : `<div class="poster"><img src="../../img/baron-warriors.webp" alt="Baron Davis in a Warriors jersey"><h2>Baron Davis</h2><p>Point guard · HOTG partner</p>
         <div class="qa"><button type="button" data-goto="arc">${I.watch}Watch</button><button type="button" data-goto="dr">${I.bag}Drops</button><a href="${esc(B.src)}" target="_blank" rel="noopener">${I.book}Wikipedia</a></div></div>`;
    const card = mkPage({ title: 'Baron Davis', cls: OS7 ? 'plain' : 'card18', body: head +
      grp('Career, per game', `<dl class="line">${Object.entries(B.line).map(([k, v]) => `<div><dd>${esc(v)}</dd><dt>${esc(k)}</dt></div>`).join('')}</dl>`) +
      grp('', facts.map(([k, v]) => cell(`<span class="fld"><span class="k">${esc(k)}</span><span class="val">${esc(v)}</span></span>`)).join('')) +
      grp('Road', B.road.map(r => cell(`<span class="stack"><span>${esc(r.team)}</span>${r.note ? `<span class="sub2">${esc(r.note)}</span>` : ''}</span><span class="v">${esc(r.years)}</span>`)).join(''), '', 'road') +
      grp('Honours', B.honours.map(h => cell(esc(h))).join(''), '', 'hon') +
      grp('Photos', `<div class="photos">${PHOTOS.map(([s, a], i) => `<button type="button" data-photo="${i}" aria-label="${esc(a)}"><img src="${s}" alt="" loading="lazy"></button>`).join('')}</div>`) +
      (OS7 ? grp('', `<button type="button" class="cell act l" data-goto="arc">Watch his moments</button><a class="cell act l" href="${esc(B.src)}" target="_blank" rel="noopener" style="text-decoration:none">Read on Wikipedia</a>`) : '') +
      `<p class="gf" style="margin-top:16px">From Wikipedia, fetched 27 Oct 2026.</p>` });
    push(win, card, false);
    win.el.addEventListener('click', e => {
      if (e.target.closest('[data-open-card]')) { const c = mkPage({ title: 'Baron Davis', cls: OS7 ? 'plain' : 'card18', body: $('.scroll', card).innerHTML }); push(win, c); return }
      const ph = e.target.closest('[data-photo]');
      if (ph) { const i = +ph.dataset.photo, p = mkPage({ title: `${i + 1} of ${PHOTOS.length}`, cls: 'photo', body: '' }); $('.scroll', p).innerHTML = `<img src="${PHOTOS[i][0]}" alt="${esc(PHOTOS[i][1])}">`; push(win, p) }
    });
  };

  // Drops: Edition 001, the Official Archive Ball, five inks
  const INKS = [['black', 'Black', '#111111'], ['red', 'Varsity red', '#D2232A'], ['royal', 'Royal', '#1F4FD1'], ['white', 'White', '#F4F3EF'], ['gold', 'Gold', '#C9A24A']];
  BUILD.dr = win => {
    const pg = mkPage({ title: 'Drops', large: true, body: `<div class="galw"><div class="gal">${INKS.map(([k, n]) => `<img src="../../img/ball-${k}.webp" alt="The Official Archive Ball, ${esc(n.toLowerCase())} ink" loading="lazy">`).join('')}</div><div class="gdots">${INKS.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div></div>
      <div class="pad"><p class="dr-k">Edition 001</p><h2 class="dr-t">Official Archive Ball</h2><p class="dr-p">One stamp, five inks. Every ball is numbered, and the edition is never restocked.</p>
        <div class="inks" role="radiogroup" aria-label="Ink">${INKS.map(([k, n, c], i) => `<button type="button" role="radio" aria-checked="${!i}" aria-label="${esc(n)}" data-i="${i}" style="--c:${c}"></button>`).join('')}</div>
        <p class="inkname">Ink: <b>Black</b></p>
        <div class="dr-ctas"><button type="button" class="btn fill" data-join>Join the drop</button><p class="fine">Price on release.</p></div></div>
      ${grp('Coming: one of one', `<div class="concept"><img src="../../img/ball-written-comp.webp" alt="Concept: a basketball with Baron Davis's road written on it in marker" loading="lazy"></div>` + cell(`<span class="stack"><span>The player's ball</span><span class="sub2">The player writes his road on a game ball, in his own hand. One ball, one buyer.</span></span>`), 'Shown as a concept. The real one is written by Baron.')}` });
    push(win, pg, false);
    const gal = $('.gal', pg);
    const setInk = (i, scroll) => {
      $$('.inks button', pg).forEach((b, j) => b.setAttribute('aria-checked', String(i === j)));
      $$('.gdots i', pg).forEach((d, j) => d.classList.toggle('on', i === j));
      $('.inkname b', pg).textContent = INKS[i][1];
      if (scroll) gal.scrollTo({ left: i * gal.clientWidth, behavior: reduced ? 'auto' : 'smooth' });
    };
    gal.addEventListener('scroll', () => { const i = Math.round(gal.scrollLeft / gal.clientWidth); setInk(Math.max(0, Math.min(INKS.length - 1, i)), false) }, { passive: true });
    pg.addEventListener('click', e => {
      const b = e.target.closest('.inks button'); if (b) return setInk(+b.dataset.i, true);
      if (e.target.closest('[data-join]')) dropSheet(win);
    });
  };
  const dropSheet = win => {
    const i = Math.max(0, $$('.aw-dr .inks button').findIndex(b => b.getAttribute('aria-checked') === 'true')), [k, n] = INKS[i];
    const sh = presentSheet(win, { title: 'Join the drop', ok: 'Join', body: `
      ${grp('', `<div class="cell"><img src="../../img/ball-${k}.webp" alt="" style="width:52px;height:52px;border-radius:8px;background:#fff;object-fit:contain;flex:none"><span class="stack"><span>Official Archive Ball</span><span class="sub2">Edition 001 · ${esc(n)} ink · Price on release</span></span></div>`)}
      <form class="sh-f" autocomplete="off">${grp('Email or phone', cell(`<input type="text" inputmode="email" placeholder="you@example.com or phone" aria-label="Email or phone" enterkeyhint="go" autocapitalize="off" spellcheck="false">`), 'You get a text or an email when Edition 001 opens. Nothing else.')}</form>` });
    const inp = $('input', sh), f = $('.sh-f', sh);
    const go = async () => {
      const c = inp.value.trim();
      if (!/@.+\./.test(c) && c.replace(/\D/g, '').length < 7) { const x = inp.closest('.cell'); x.classList.remove('shake'); void x.offsetWidth; x.classList.add('shake'); inp.focus(); return }
      store.set('join', { c, role: 'Fan', ink: k });
      await alertBox('Saved on this phone', 'This is a prototype, so nothing was sent.');
      dismiss(win);
    };
    f.addEventListener('submit', e => { e.preventDefault(); go() });
    $('[data-sheet-ok]', sh).addEventListener('click', go);
    setTimeout(() => inp.focus(), reduced ? 0 : 420);
  };

  // Join: email or phone + a role; nothing is sent in the prototype
  const PATHS = [['Fan', 'Fan', 'Play, vote, collect.'], ['Player', 'Hooper', 'For retired players.'], ['Editor', 'Editor', 'Cut the moments.']];
  BUILD.jn = win => {
    const saved = store.get('join', null);
    const pg = mkPage({ title: 'Join', large: true, body: `<div class="jn-h"><span class="ic ic-jn">${gsvg('join')}</span><b>Join HOTG</b><p>One game a day. New moments. First look at every drop.</p></div>
      <form class="jn-f" autocomplete="off">
        ${grp("I'm a", PATHS.map(([v, l, d]) => `<button type="button" class="cell role" role="radio" data-role="${v}" aria-checked="${(saved ? saved.role : 'Fan') === v}"><span class="stack"><span>${esc(l)}</span><span class="sub2">${esc(d)}</span></span>${I.check}</button>`).join(''))}
        ${grp('Email or phone', cell(`<input type="text" name="c" inputmode="email" placeholder="you@example.com or phone" aria-label="Email or phone" enterkeyhint="go" autocapitalize="off" spellcheck="false">`), 'We use it to send your invite and the daily game. Nothing else.')}
        <div class="pad" style="margin-top:14px"><button type="submit" class="btn fill">Join</button></div>
        <p class="gf jn-saved" ${saved ? '' : 'hidden'}>${saved ? `Saved on this phone: ${esc(saved.c)} as ${esc(PATHS.find(p => p[0] === saved.role)[1])}.` : ''}</p>
      </form>` });
    push(win, pg, false);
    const setRole = v => $$('.role', pg).forEach(b => b.setAttribute('aria-checked', String(b.dataset.role === v)));
    win.setRole = setRole;
    pg.addEventListener('click', e => { const r = e.target.closest('.role'); if (r) setRole(r.dataset.role) });
    $('form', pg).addEventListener('submit', async e => {
      e.preventDefault();
      const inp = $('input', pg), c = inp.value.trim(), role = ($('.role[aria-checked="true"]', pg) || {}).dataset?.role || 'Fan';
      if (!/@.+\./.test(c) && c.replace(/\D/g, '').length < 7) { const f = inp.closest('.cell'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); inp.focus(); return }
      store.set('join', { c, role }); inp.value = '';
      const s = $('.jn-saved', pg); s.hidden = false; s.textContent = `Saved on this phone: ${c} as ${PATHS.find(p => p[0] === role)[1]}.`;
      await alertBox('Saved on this phone', 'This is a prototype, so nothing was sent.');
    });
  };

  // Messages: "Ask <first name>". Your question is kept; the reply is the system's honest status, never his words.
  BUILD.ms = win => {
    const thread = () => store.get(ASKKEY, []);
    const listPg = mkPage({ title: 'Messages', large: true, body: `<div class="ms-list">${grp('', '<div class="ms-rows"></div>')}</div>` });
    const drawList = () => {
      const t = thread(), last = t[t.length - 1];
      $('.ms-rows', listPg).innerHTML = `<button type="button" class="cell ms-row" data-thread><img class="av" src="../${esc(P.photo)}" alt=""><span class="stack"><span class="top"><b>${esc(P.name)}</b><time>${last ? new Date(last.ts).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : ''}</time></span><span class="pv">${last ? esc(last.x) : `Ask ${esc(P.first)} anything about the game.`}</span></span>${I.chev}</button>`;
    };
    push(win, listPg, false); drawList();
    const who = OS7 ? '' : `<button type="button" class="who" data-info aria-label="Contact info"><img class="av" src="../${esc(P.photo)}" alt=""><span>${esc(P.name)} ${I.chev.replace('class="chev"', 'style="color:rgba(235,235,245,.6);width:6px"')}</span></button>`;
    const th = mkPage({ title: OS7 ? P.name : '', cls: 'chat plain', backTitle: P.first, right: OS7 ? '<button type="button" data-info>Contact</button>' : '', body: `<div class="thread" aria-live="polite"></div>` });
    $('.nb-in', th).insertAdjacentHTML('beforeend', who);
    th.insertAdjacentHTML('beforeend', `<form class="cmp" autocomplete="off">${OS7 ? `<span class="cam" aria-hidden="true">${I.cam7}</span>` : `<span class="plus" aria-hidden="true">${I.plus}</span>`}
      ${OS7 ? '<input type="text" placeholder="Text Message" aria-label="Message" enterkeyhint="send"><button type="submit" class="send" disabled>Send</button>'
        : `<span class="fld2"><input type="text" placeholder="Text Message" aria-label="Message" enterkeyhint="send"><button type="submit" class="send" disabled aria-label="Send">${I.up}${I.mic}</button></span>`}</form>`);
    push(win, th, false);
    const box = $('.thread', th), sc = $('.scroll', th), inp = $('.cmp input', th), send = $('.cmp .send', th);
    const draw = () => {
      const t = thread();
      if (!t.length) { box.innerHTML = `<p class="sys">Ask ${esc(P.first)} anything about the game.</p>`; return }
      let h = '', prev = 0;
      t.forEach((m, i) => {
        if (i === 0 || m.ts - prev > 30 * 60e3) h += `<p class="ts">${fmtTS(m.ts)}</p>`;
        prev = m.ts;
        h += `<p class="bub tail">${esc(m.x)}</p>`;
        if (i === t.length - 1) h += '<p class="rcpt">Delivered</p>';
        h += `<p class="sys">${esc(ASK.sent(P.name))}</p>`;
        if (i === 0 && P.pick) h += `<p class="sys">${esc(ASK.pickNote)}</p>`;
      });
      box.innerHTML = h;
    };
    draw();
    const toEnd = () => requestAnimationFrame(() => sc.scrollTop = sc.scrollHeight);
    toEnd();
    inp.addEventListener('input', () => { send.disabled = !inp.value.trim() });
    $('.cmp', th).addEventListener('submit', async e => {
      e.preventDefault(); const x = inp.value.trim(); if (!x) return;
      inp.value = ''; send.disabled = true;
      const t = thread(), first = !t.length, ts = Date.now(); t.push({ x, ts }); store.set(ASKKEY, t);
      if (first) box.innerHTML = '';
      $$('.rcpt', box).forEach(r => r.remove());
      const prevTs = t.length > 1 ? t[t.length - 2].ts : 0;
      if (first || ts - prevTs > 30 * 60e3) box.insertAdjacentHTML('beforeend', `<p class="ts">${fmtTS(ts)}</p>`);
      box.insertAdjacentHTML('beforeend', `<p class="bub tail pop">${esc(x)}</p>`); toEnd();
      if (OS7) { const bar = document.createElement('i'); bar.className = 'sendbar'; $('.nb', th).appendChild(bar); bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(.7)', offset: .6 }, { transform: 'scaleX(1)' }], { duration: 640, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => bar.remove() }
      await wait(650); box.insertAdjacentHTML('beforeend', '<p class="rcpt fade">Delivered</p>'); toEnd();
      await wait(800); box.insertAdjacentHTML('beforeend', `<p class="sys fade">${esc(ASK.sent(P.name))}</p>`);
      if (first && P.pick) box.insertAdjacentHTML('beforeend', `<p class="sys fade">${esc(ASK.pickNote)}</p>`);
      toEnd(); drawList();
    });
    const info = () => {
      const howto = ASK.sent(P.name).replace(/^Sent\.\s*/, '');
      const p = mkPage({ title: OS7 ? 'Info' : '', cls: OS7 ? '' : 'info', body: `<div class="cinfo"><img class="av" src="../${esc(P.photo)}" alt="${esc(P.name)}"><b>${esc(P.name)}</b><p>${esc(P.line)}</p></div>
        ${grp('', cell(`<span class="fld"><span class="k">How asking works</span><span class="val" style="font-size:15px;line-height:20px">${esc(howto)}</span></span>`))}
        ${grp('', cell(`<span class="fld"><span class="k">Contact photo</span><span class="val credit">${esc(P.credit)}</span></span>`))}` });
      push(win, p);
    };
    win.el.addEventListener('click', e => {
      if (e.target.closest('[data-thread]')) { push(win, th); toEnd(); return }
      if (e.target.closest('[data-info]')) info();
    });
  };

  /* ---------- one click handler for everything on the screen ---------- */
  screen.addEventListener('click', e => {
    const t = e.target;
    if (busy) return;
    const back = t.closest('[data-back]'); if (back && cur) return pop(wins[cur]);
    if (t.closest('[data-dismiss]') && cur) return dismiss(wins[cur]);
    const go = t.closest('[data-goto]'); if (go) return switchApp(go.dataset.goto);
    const g2 = t.closest('[data-go]'); if (g2) return switchApp(g2.dataset.go);
    if (t.closest('[data-spot]')) return spotOpen();
    const a = t.closest('.home [data-app]'); if (a) { const src = a.classList.contains('wd') ? a : $('.ic', a); return openApp(a.dataset.app, { from: src }) }
  });
  // the inherited back-swipe from the left edge
  {
    let drag = null;
    apps.addEventListener('pointerdown', e => {
      const win = wins[cur]; if (!win || win.modal || win.stack.length < 2 || busy) return;
      const x = (e.clientX - screen.getBoundingClientRect().left) / SCALE; if (x > 24) return;
      const top = win.stack[win.stack.length - 1], prev = win.stack[win.stack.length - 2];
      drag = { win, top, prev, x0: e.clientX, dx: 0, live: false, id: e.pointerId };
    });
    apps.addEventListener('pointermove', e => {
      if (!drag) return; drag.dx = Math.max(0, (e.clientX - drag.x0) / SCALE);
      if (!drag.live) { if (drag.dx < 8) return; drag.live = true; drag.prev.style.visibility = ''; try { apps.setPointerCapture(drag.id) } catch {} }
      drag.top.style.transform = `translateX(${drag.dx}px)`; drag.prev.style.transform = `translateX(${-.3 * W() + drag.dx * .3}px)`;
    });
    const end = () => {
      if (!drag) return; const { win, top, prev, dx, live } = drag; drag = null; if (!live) return;
      if (dx > W() * .33) { pop(win, true, dx); return }
      top.animate([{ transform: `translateX(${dx}px)` }, { transform: 'translateX(0)' }], NAVT).onfinish = () => { top.style.transform = '' };
      prev.animate([{ transform: `translateX(${-.3 * W() + dx * .3}px)` }, { transform: 'translateX(-30%)' }], NAVT).onfinish = () => { prev.style.transform = ''; prev.style.visibility = 'hidden' };
      top.style.transform = ''; prev.style.transform = 'translateX(-30%)';
    };
    apps.addEventListener('pointerup', end); apps.addEventListener('pointercancel', end);
  }

  /* ---------- home: button (iOS 7), AssistiveTouch (iOS 7 on a phone), swipe up from the bar (iOS 18) ---------- */
  const goHome = () => { if (!off.hidden) return wake(); if (!lock.hidden) return; if (!alertEl.hidden) return; if (cur) closeApp() };
  $('#hwhome').addEventListener('click', goHome);
  {
    // AssistiveTouch: tap = Home; drag it up or down the edge; it dims when idle, like the real one
    let t0 = null, moved = false, idleT;
    const idle = () => { clearTimeout(idleT); assist.classList.remove('idle'); idleT = setTimeout(() => assist.classList.add('idle'), 2500) };
    idle();
    assist.addEventListener('pointerdown', e => { t0 = e.clientY; moved = false; idle(); assist.setPointerCapture(e.pointerId) });
    assist.addEventListener('pointermove', e => { if (t0 === null) return; if (Math.abs(e.clientY - t0) > 6) moved = true; if (moved) { const y = Math.max(30, Math.min(H() - 90, e.clientY - screen.getBoundingClientRect().top - 28)); assist.style.setProperty('--aty', y + 'px') } });
    assist.addEventListener('pointerup', () => { const m = moved; t0 = null; idle(); if (!m) goHome() });
  }
  addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented) { if (spot) spotClose(); else if (!alertEl.hidden) $('.al-b', alertEl).click(); else if (cur && wins[cur].modal) dismiss(wins[cur]); else goHome() } });
  {
    let g = null;
    homebar.addEventListener('pointerdown', e => {
      if (busy) return;
      g = { y0: e.clientY, dy: 0, target: !lock.hidden ? 'lock' : cur ? 'app' : null }; if (!g.target) { g = null; return }
      homebar.setPointerCapture(e.pointerId);
    });
    homebar.addEventListener('pointermove', e => {
      if (!g) return; g.dy = Math.min(0, (e.clientY - g.y0) / SCALE);
      if (g.target === 'lock') $('.lock-in', lock).style.transform = `translateY(${g.dy}px)`;
      else { const w = wins[cur].el, p = Math.min(1, -g.dy / H());
        if (!g.home) { g.home = true; screen.classList.remove('in-app') }
        home.style.opacity = (.25 + .75 * Math.min(1, p * 2.2)).toFixed(3); home.style.filter = `blur(${(5 * (1 - Math.min(1, p * 2.2))).toFixed(2)}px)`;
        w.style.transform = `translate(${W() * p * .25}px, ${g.dy * .55 + H() * p * .2}px) scale(${1 - p * .5})`; w.style.clipPath = `inset(0px 0px 0px 0px round ${SR() + p * 80}px)` }
    });
    const end = () => {
      if (!g) return; const { dy, target } = g; g = null;
      if (target === 'lock') { if (dy < -50 || dy === 0) unlock(); else $('.lock-in', lock).animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 300, easing: 'ease-out' }).onfinish = () => $('.lock-in', lock).style.transform = ''; return }
      const w = wins[cur]; if (!w) return;
      home.style.opacity = home.style.filter = '';
      if (dy < -40 || dy === 0) closeApp();
      else { screen.classList.add('in-app'); w.el.animate([{ transform: w.el.style.transform, clipPath: w.el.style.clipPath }, full()], { duration: 320, easing: EASE }); w.el.style.transform = w.el.style.clipPath = '' }
    };
    homebar.addEventListener('pointerup', end); homebar.addEventListener('pointercancel', end);
  }

  /* ---------- lock screens ---------- */
  const bkNote = () => { const st = bkState(); return st.done ? { t: `${NO}: done for today`, x: 'A new player tomorrow. Six clues, six guesses.' } : { t: `${NO} is up`, x: 'Six clues, one player. You get six guesses.' } };
  const showLock = () => {
    hideBanner(); blurInput(); kbHide();
    const n = bkNote();
    lock.innerHTML = `<div class="lwall"><img src="${WALL}" alt=""></div><div class="lock-in">${OS7
      ? `<span class="l7-grab" style="top:24px"></span><div class="l7-top"><p class="l7-time" data-clock>${clock(false)}</p><p class="l7-date">${esc(longDate())}</p></div>
         <button type="button" class="l7-slide" data-unlock><i>›</i>slide to unlock</button><span class="l7-grab" style="bottom:8px;width:30px;height:4px"></span><span class="l7-cam">${I.cam}</span>`
      : `<div class="l18-top"><p class="l18-date">${esc(longDate())}</p><p class="l18-time" data-clock>${clock(false)}</p></div>
         <button type="button" class="l18-note" data-note><span class="ic ic-bk">${gsvg('ball')}</span><span class="nb2"><span class="h"><b>Ball Knowledge</b><time>now</time></span><b>${esc(n.t)}</b><br>${esc(n.x)}</span></button>
         <span class="l18-q l" aria-hidden="true">${I.torch}</span><span class="l18-q r" aria-hidden="true">${I.cam}</span><span class="l18-hint">Swipe up to open</span>`}</div>`;
    lock.hidden = false; screen.classList.add('locked'); setSB();
  };
  const unlock = (then) => {
    if (lock.hidden) return;
    const inr = $('.lock-in', lock);
    const done = () => { lock.hidden = true; lock.innerHTML = ''; screen.classList.remove('locked'); setSB(); ses.set('unlocked'); then && then() };
    if (reduced) return done();
    const a = OS7 ? [{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(100%)', opacity: 1 }] : [{ transform: getComputedStyle(inr).transform === 'none' ? 'translateY(0)' : getComputedStyle(inr).transform }, { transform: 'translateY(-110%)' }];
    inr.animate(a, { duration: 380, easing: 'cubic-bezier(.3,.6,.2,1)', fill: 'forwards' });
    $('.lwall', lock).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, fill: 'forwards' });
    if (!cur) home.animate([{ transform: 'scale(1.12)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 440, easing: 'cubic-bezier(.2,.9,.3,1)' });
    setTimeout(done, 380);
  };
  lock.addEventListener('click', e => {
    if (e.target.closest('[data-note]')) return unlock(() => openApp('bk'));
    if (OS7 && !e.target.closest('[data-unlock]')) return;
    if (!lockDrag.moved) unlock();
  });
  const lockDrag = { x0: null, y0: null, moved: false };
  lock.addEventListener('pointerdown', e => { if (e.target.closest('[data-note]')) return; lockDrag.x0 = e.clientX; lockDrag.y0 = e.clientY; lockDrag.moved = false });
  lock.addEventListener('pointermove', e => {
    if (lockDrag.x0 === null) return; const inr = $('.lock-in', lock); if (!inr) return;
    const dx = (e.clientX - lockDrag.x0) / SCALE, dy = (e.clientY - lockDrag.y0) / SCALE;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) lockDrag.moved = true;
    if (OS7) inr.style.transform = `translateX(${Math.max(0, dx)}px)`; else inr.style.transform = `translateY(${Math.min(0, dy)}px)`;
  });
  const lockEnd = e => {
    if (lockDrag.x0 === null) return; const inr = $('.lock-in', lock);
    const dx = (e.clientX - lockDrag.x0) / SCALE, dy = (e.clientY - lockDrag.y0) / SCALE; lockDrag.x0 = null;
    if (!inr || !lockDrag.moved) return;
    if ((OS7 && dx > 90) || (!OS7 && dy < -70)) unlock();
    else { inr.animate([{ transform: inr.style.transform }, { transform: 'none' }], { duration: 280, easing: 'ease-out' }); inr.style.transform = '' }
  };
  lock.addEventListener('pointerup', lockEnd); lock.addEventListener('pointercancel', lockEnd);

  // the side button (sleep/wake): screen off, then the lock screen
  function wake() { off.hidden = true; showLock() }
  $('#power').addEventListener('click', () => { if (!off.hidden) return wake(); if (busy) return; hideBanner(); blurInput(); kbHide(); alertEl.hidden = true; off.hidden = false });

  /* ---------- iOS 7 parallax: the wallpaper moves against the pointer (device tilt on a phone) ---------- */
  if (OS7 && !reduced) {
    const wall = $('.wall');
    const set = (x, y) => { wall.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` };
    addEventListener('pointermove', e => { if (isBare()) return; set((e.clientX / innerWidth - .5) * -18, (e.clientY / innerHeight - .5) * -18) }, { passive: true });
    addEventListener('deviceorientation', e => { if (e.gamma == null) return; set(Math.max(-1, Math.min(1, e.gamma / 30)) * -14, Math.max(-1, Math.min(1, (e.beta - 45) / 30)) * -14) });
  }

  /* ---------- Spotlight (iOS 18: the home screen's Search button). Searches the apps and the archive. ---------- */
  let spot = null;
  const ALLV = [...D.moments.map(m => ['m', m]), ...D.talk.map(m => ['t', m]), ...D.edits.map(m => ['e', m])];
  function spotOpen() {
    if (OS7 || spot) return;
    spot = document.createElement('div'); spot.className = 'spot';
    spot.innerHTML = `<div class="spot-res"></div><form class="spot-bar" autocomplete="off"><label class="srch-f">${I.mag}<input type="text" placeholder="Search" aria-label="Search" enterkeyhint="search" spellcheck="false"></label></form>`;
    screen.insertBefore(spot, apps);
    const inp = $('input', spot), res = $('.spot-res', spot);
    const draw = () => {
      const q = norm(inp.value);
      const apps_ = Object.keys(APPS).filter(id => !q || norm(APPS[id].name).includes(q) || (id === 'ms' && norm(P.name).includes(q)) || (id === 'lk' && 'baron davis'.includes(q)));
      const vids = q ? ALLV.filter(([, m]) => norm([m.title, m.what, m.note, m.channel, m.when].join(' ')).includes(q)).slice(0, 6) : [];
      res.innerHTML = (apps_.length ? `<p class="spot-h">${q ? 'Apps' : 'Suggestions'}</p><div class="spot-apps">${apps_.slice(0, 8).map(id => icon(id)).join('')}</div>` : '') +
        (vids.length ? `<p class="spot-h">Archive</p><div class="gl spot-list">${vids.map(([k, m]) => `<button type="button" class="cell" data-sv="${k}:${ALLV.findIndex(x => x[1] === m)}"><img src="${m.poster ? '../../' + m.poster : thumb(m.yt)}" alt=""><span class="stack"><span>${esc(m.title || m.what)}</span><span class="sub2">${esc(m.channel)}${m.when ? ' · ' + esc(m.when) : ''}</span></span></button>`).join('')}</div>` : '') +
        (q && !apps_.length && !vids.length ? `<p class="spot-none">No results for “${esc(inp.value.trim())}”</p>` : '');
    };
    draw(); inp.addEventListener('input', draw);
    spot.addEventListener('submit', e => { e.preventDefault(); const f = $('.spot-res [data-app], .spot-res [data-sv]', spot); if (f) f.click() });
    spot.addEventListener('click', e => {
      const a = e.target.closest('.spot-res [data-app]'); if (a) { e.stopPropagation(); const id = a.dataset.app; spotClose(); return openApp(id) }
      const v = e.target.closest('[data-sv]'); if (v) { e.stopPropagation(); const m = ALLV[+v.dataset.sv.split(':')[1]][1]; spotClose(); return openApp('arc', { then: w => setTimeout(() => vidPlayer(w, m), DUR) }) }
      if (!e.target.closest('.spot-bar') && !e.target.closest('.spot-list')) spotClose();
    });
    if (!reduced) { spot.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 }); home.animate([{ transform: 'scale(1)' }, { transform: 'scale(.96)' }], { duration: 260, easing: EASE, fill: 'forwards' }) }
    inp.focus();
  }
  function spotClose() {
    if (!spot) return; const s = spot; spot = null; blurInput(); kbHide();
    home.getAnimations().forEach(a => a.cancel());
    if (reduced) return s.remove();
    s.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180 }).onfinish = () => s.remove();
  }

  /* ---------- boot ---------- */
  setSB();
  const deep = qs.get('app') || (location.hash === '#ask' ? 'ms' : null);
  if (deep && APPS[deep]) { ses.set('unlocked'); openApp(deep, { instant: true }) }
  else if (qs.get('lock') === '1' || (!OS7 && !ses.get('unlocked'))) showLock();
  else if (OS7 && !ses.get('banner')) setTimeout(() => { if (cur || !lock.hidden || !off.hidden) return; ses.set('banner'); const n = bkNote(); showBanner({ app: 'bk', title: 'Ball Knowledge', text: `${n.t}. ${n.x}` }) }, 1600);

  // the frame can open a place: frame.contentWindow.postMessage({ hotg: 'open', app: 'ms' }, '*')  (bk, mu, arc, lk, dr, jn, ms)
  addEventListener('message', e => {
    const d = e.data; if (!d || d.hotg !== 'open' || !APPS[d.app]) return;
    const go = () => { if (!off.hidden) off.hidden = true; if (!lock.hidden) return unlock(() => switchApp(d.app)); switchApp(d.app) };
    go();
  });
  // tiny hooks for testing and for the frame
  window.HOTG_PHONE = { openApp, closeApp, unlock, showLock, era: ERA, push: (id, title) => { const w = wins[id]; if (w) push(w, mkPage({ title })) } };
})();
