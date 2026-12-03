// HOTG print: the 70s paper, the 80s weekly and the 90s monthly. The publication is the whole page; places are its sections.
// Content comes from ../../data.js (window.HOTG) and ../roster.js (HOTG_ROSTER, HOTG_ASK). Nothing here is sent anywhere.
(() => {
  const ERA = document.documentElement.dataset.era;
  const D = window.HOTG, R = window.HOTG_ROSTER[ERA], ASK = window.HOTG_ASK, B = D.baron;
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const p3 = n => String(n).padStart(3, '0');
  const store = { get(k, d) { try { const v = localStorage.getItem('hotg:' + k); return v ? JSON.parse(v) : d } catch { return d } },
                  set(k, v) { try { localStorage.setItem('hotg:' + k, JSON.stringify(v)) } catch {} } };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- the day (same rule as era.js, so progress is shared) ---------- */
  const now = new Date(), [sy, sm, sd] = D.start.split('-').map(Number);
  let day = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(sy, sm - 1, sd)) / 864e5);
  const qd = new URLSearchParams(location.search).get('day'); if (qd !== null && !isNaN(+qd)) day = +qd - 1;
  day = Math.max(0, day);
  const pz = D.puzzles[day % D.puzzles.length], no = 'No. ' + p3(day + 1), mu = D.matchups[day % D.matchups.length];
  const prevPz = day > 0 ? D.puzzles[(day - 1) % D.puzzles.length] : null;
  const longDate = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const monthYear = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const mdY = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  // YouTube's own frame grabs (hq1-3) where the uploaded thumbnail is a modern graphic; chosen by eye on 29 Oct 2026
  const FRAME = { '9pf0818mCzQ': 'hq2', 'Nm8xoY8HSn0': 'hq1', 'MQkOEQKoMKo': 'hq2', 'FpTHp4fCKBc': 'hq3', 'yrmsnPgUklE': 'hq3', '6LQ-0Sp3mlM': 'hq2' };
  const thumb = id => `https://i.ytimg.com/vi/${id}/${FRAME[id] || 'hqdefault'}.jpg`;
  const sur = n => n.split(' ').slice(-1)[0];
  const firstClue = pz.clues[0];
  const honour = h => { const m = h.match(/^(.*?)\s*\(([^)]*)\)\s*$/); return m ? [m[1], m[2]] : [h, ''] };
  const INKS = ['Black', 'Gold', 'Red', 'Royal', 'White'];
  const ROLES = [['Fan', 'Fan', 'Play, vote, collect.'], ['Player', 'Player', 'For retired players.'], ['Editor', 'Editor', 'Cut the moments.']];
  let uid = 0; const id = p => p + (++uid);
  // the three paths, in the site's own words (era.js PATHS)
  const PATHS = [
    ['Fan', 'Play, vote, collect.', 'For everybody who loves the game. A new game every day, a vote on who gets invited next, and first look at every drop.', ['Ball Knowledge, every day', 'The daily matchup', 'A vote on the next locker', 'First look at drops']],
    ['Hooper', 'For retired players.', 'For retired players. Claim your locker, put bounties on your moments, react to the best edits, and build a channel that belongs to you.', ['Your locker and your letter', 'Bounties on your moments', 'The best editors cutting your tape', 'Your own drops']],
    ['Editor', 'Cut the moments.', 'For the cutters. Pick up bounties, cut the moments, and get your name on the work when the player posts it.', ['Bounties from players', 'Your credit on every post', 'The player sees every cut', 'Rep that opens bigger jobs']]];
  const all = s => pages.flatMap(p => $$(s, p));

  /* ---------- shared pieces; each era styles them ---------- */
  const bk = () => { const i = id('bk'); return `<div class="bk" data-bk>
      <ol class="bk-clues"></ol>
      <form class="bk-form" data-form="bk" autocomplete="off">
        <label class="bk-lab" for="${i}">Answer</label>
        <span class="bk-blank"><input class="bk-in" id="${i}" name="g" type="text" spellcheck="false" autocomplete="off" autocapitalize="words" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${i}s"><ul class="bk-sug" id="${i}s" role="listbox" hidden></ul></span>
        <button class="bk-go" type="submit">Check</button>
      </form>
      <p class="bk-left"></p>
      <ul class="bk-miss" aria-label="Your misses"></ul>
      <div class="bk-done" hidden></div>
    </div>` };
  const tapeRows = [['ppg', 'Points'], ['apg', 'Assists'], ['rpg', 'Rebounds'], ['spg', 'Steals']];
  const tape = () => `<div class="tape" data-tape>
      <table class="tape-t"><thead><tr><th>${esc(mu[0].name)}</th><th></th><th>${esc(mu[1].name)}</th></tr></thead><tbody>
      ${tapeRows.map(([k, l]) => { const a = mu[0][k], b = mu[1][k]; return `<tr><td class="${a > b ? 'lead' : ''}">${a.toFixed(1)}</td><th>${l}</th><td class="${b > a ? 'lead' : ''}">${b.toFixed(1)}</td></tr>` }).join('')}
      </tbody></table>
      <p class="tape-src">Career averages per game. Source: ${esc(D.snapshot)}.</p>
      <form class="vote" data-form="vote">
        <p class="vote-q">Who's better? Mark one.</p>
        ${mu.map((m, i) => `<label class="vote-o"><input type="radio" name="v" value="${i}"><span class="box vote-box"></span><span class="vote-n">${esc(m.name)}</span></label>`).join('')}
        <button class="vote-go" type="submit">Cast your ballot</button>
      </form>
      <p class="vote-ok" hidden></p>
    </div>`;
  const askForm = () => `<form class="ask" data-form="ask">
      <p class="ask-dear">Dear ${esc(R.first)},</p>
      <textarea class="ask-q" name="q" rows="4" required aria-label="Your question for ${esc(R.name)}"></textarea>
      <div class="ask-from"><label><span>Your name</span><input name="n" type="text" autocomplete="name"></label>
      <label><span>Phone or email</span><input name="c" type="text" autocomplete="email"></label></div>
      <button class="ask-go" type="submit">Mail it</button>
      <div class="ask-ok" hidden><p class="ask-ok1">Your letter is in. The best questions run in a coming issue.</p><p class="ask-ok2">${esc(ASK.sent(R.name))}</p></div>
    </form>`;
  const askFine = () => `<p class="fine">${R.pick ? esc(ASK.pickNote) + ' ' : ''}Photo: ${esc(R.credit)}.</p>`;
  const joinForm = (btn = 'Mail it') => `<form class="join" data-form="join">
      <fieldset class="join-roles"><legend>I am a</legend>
      ${ROLES.map(([v, l, d], i) => `<label class="join-r"><input type="radio" name="role" value="${v}"${i ? '' : ' checked'}><span class="box"></span><b>${l}</b> <span class="d">${d}</span></label>`).join('')}
      </fieldset>
      <label class="join-c"><span>Email or phone</span><input name="c" type="text" autocomplete="email" required></label>
      <button class="join-go" type="submit">${btn}</button>
      <p class="join-ok" hidden>Received. This is a prototype: nothing is mailed, and nobody will contact you.</p>
    </form>`;
  const dropForm = (btn = 'Mail coupon') => `<form class="drop" data-form="drop">
      <fieldset class="drop-inks"><legend>Ink</legend>${INKS.map((k, i) => `<label><input type="checkbox" name="ink" value="${k}"${i === 2 ? ' checked' : ''}><span class="box"></span>${k}</label>`).join('')}</fieldset>
      <label class="drop-c"><span>Email or phone</span><input name="c" type="text" autocomplete="email" required></label>
      <button class="drop-go" type="submit">${btn}</button>
      <p class="drop-ok" hidden>Coupon received. This is a prototype: nothing is mailed and nothing is charged.</p>
    </form>`;
  const watch = (m, label = 'Watch') => `<button class="watch" type="button" data-yt="${m.yt}" data-cap="${esc((m.title || m.what) + ' · ' + m.channel)}">${label}</button>`;
  const recordRows = Object.entries(B.line);
  const facts = [['Born', B.born], ['Height', B.height], ['High school', B.high_school], ['College', B.college], ['Drafted', B.draft], ['Numbers', B.numbers]];
  const roadNote = r => r.note || (r.years === '2016' ? 'D-League' : '');
  const pool = [...D.pool].sort((a, b) => sur(a).localeCompare(sur(b)) || a.localeCompare(b));

  /* ================= 1970s: the daily paper, Section D ================= */
  const P70 = () => {
    const folio = (pg, odd) => `<div class="folio ${odd ? 'odd' : ''}"><b>Page ${pg}</b><span>HISTORY OF THE GAME, ${esc(longDate)}</span></div>`;
    const jump = (t, pg) => `<button class="jump" type="button" data-go="${pg}">Please turn to Page ${pg}</button>`;
    const idx = [['Ball Knowledge', '2D'], ['Tale of the Tape', '2D'], ['The pool', '2D'], ['Archive', '3D'], ['On the air', '3D'], ["Baron's locker", '4D'], [`Ask ${R.first}`, '5D'], ['Drops', '5D'], ['Three ways in', '5D'], ['Subscribe', '5D']];
    const m1 = D.moments[0];
    return [
      { id: '1D', html: `
        <header class="flag">
          <div class="secbox"><span>SECTION</span><b>D</b></div>
          <div class="plate"><p class="name">History of the Game</p><p class="dl">${esc(longDate.toUpperCase())}</p></div>
          <p class="secword">Sports</p>
          <div class="ear"><b>Today</b><span>Ball Knowledge ${no}</span><span>Page 2D</span></div>
        </header>
        <p class="kicker">From the archive, No. ${p3(m1.no)}</p>
        <h1 class="banner">Davis dunks over Kirilenko</h1>
        <article class="story s-l">
          <h2 class="hed">Six clues, one player</h2>
          <p class="deck">Ball Knowledge ${no} is on Page 2D</p>
          <p class="by">BY THE PUZZLE EDITOR</p>
          <p>Today's puzzle is a player. The first clue is printed here and on Page 2D. Write in a name; every miss prints the next clue, six in all.</p>
          <p class="clue1"><b>FIRST CLUE —</b> ${esc(firstClue[0])}: ${esc(firstClue[1])}</p>
          <p>Every answer is one of the ${D.pool.length} players in the pool, listed in agate on the same page.</p>
          ${prevPz ? `<p class="noin">Yesterday's answer: <b>${esc(prevPz.name)}</b>.</p>` : ''}
          ${jump('', '2D')}
        </article>
        <figure class="art lead">
          <img src="img/ht-dunk.webp" alt="Baron Davis dunks over Andrei Kirilenko">
          <p class="credit">San Francisco Chronicle photo</p>
          <figcaption><b>OVER KIRILENKO —</b> Baron Davis of the Golden State Warriors dunks over Utah's Andrei Kirilenko in Game 3 of the Western Conference semifinals, ${esc(m1.when)}. Watch it on Page 3D.</figcaption>
        </figure>
        <article class="story s-r">
          <h2 class="hed">Write to ${esc(R.name)}</h2>
          <p class="deck">Ask ${esc(R.first)} runs on Page 5D</p>
          <figure class="mug"><img src="img/ht-${R.k}.webp" alt="${esc(R.name)}"><figcaption>${esc(R.name.toUpperCase())}</figcaption></figure>
          <p>${esc(R.line)}</p>
          <p>Send him a question on the letter form on Page 5D. The best questions run in a coming issue.</p>
          ${jump('', '5D')}
        </article>
        <div class="low"><div class="lowl">
        <aside class="index">
          <h3>Where to look</h3>
          <ul>${idx.map(([t, p]) => `<li><button type="button" data-go="${p}"><b>${esc(t)}</b><i></i><span>${p}</span></button></li>`).join('')}</ul>
        </aside>
        <aside class="rail">
          <h3>Sports Scoreboard</h3>
          <p class="rl-h">TODAY'S MATCHUP</p>
          <p class="rl-n">${esc(mu[0].name)} vs. ${esc(mu[1].name)}</p>
          <table class="agt">${tapeRows.map(([k, l]) => `<tr><th>${l}</th><td>${mu[0][k].toFixed(1)}</td><td>${mu[1][k].toFixed(1)}</td></tr>`).join('')}</table>
          <p class="rl-s">Career averages. Ballot on Page 2D.</p>
          ${prevPz ? `<p class="rl-h">BALL KNOWLEDGE</p><p class="rl-t">No. ${p3(day)}: ${esc(prevPz.name)}. Today: ${no}, Page 2D.</p>` : ''}
          <p class="rl-h">ON THE AIR</p>
          ${D.talk.map(t => `<p class="rl-t"><b>${esc(t.channel)}</b> — ${esc(t.what)}. Page 3D.</p>`).join('')}
          <p class="rl-h">FAN EDITS</p>
          ${D.edits.map(t => `<p class="rl-t"><b>${esc(t.what)}</b>, cut by ${esc(t.channel)}. Page 3D.</p>`).join('')}
        </aside></div><div class="lowr">
        <figure class="art second">
          <img src="img/ht-baron.webp" alt="Baron Davis, Golden State Warriors">
          <p class="credit">HOTG archive photo</p>
          <figcaption><b>BARON DAVIS —</b> Golden State Warriors, 2005 to 2008. Born in ${esc(B.born.split(',')[0])}; ${esc(B.college.replace(/ \(.*/, ''))}; drafted third by Charlotte in 1999. His locker, Page 4D.</figcaption>
        </figure>
        <div class="ad ad-drop" data-go="5D" role="button" tabindex="0">
          <img src="img/ht-ball.webp" alt="">
          <div><p class="ad-k">EDITION 001</p><p class="ad-h">The Official Archive Ball</p><p>In five inks. Numbered. Never restocked.</p><p class="ad-s">Coupon on Page 5D</p></div>
        </div>
        <div class="ad ad-join" data-go="5D" role="button" tabindex="0">
          <p class="ad-h">Join History of the Game</p>
          <p>${ROLES.map(r => `<b>${r[1]}.</b> ${r[2]}`).join(' ')}</p>
          <p class="ad-s">Clip the coupon on Page 5D</p>
        </div></div></div>` },
      { id: '2D', html: `${folio('2D')}
        <section class="puzzle">
          <header class="ph"><h2>Ball Knowledge</h2><p>${no} · ${esc(longDate)}</p></header>
          <p class="rules"><b>WHO IS HE?</b> Read the first clue and write in a player. Each miss prints the next clue. Six clues, six guesses. Every answer is in the pool below.</p>
          ${bk()}
          ${prevPz ? `<p class="yday">Yesterday's answer: <b>${esc(prevPz.name)}</b></p>` : ''}
        </section>
        <section class="tapebox">
          <h2>Tale of the Tape</h2>
          <p class="sub">Today's matchup</p>
          ${tape()}
        </section>
        <section class="poolbox">
          <h3><b>THE POOL —</b> Every Ball Knowledge answer is one of these ${D.pool.length} players.</h3>
          <ul class="agate">${pool.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
        </section>` },
      { id: '3D', html: `${folio('3D', 1)}
        <header class="standing"><h2>From the Archive</h2><p>Every moment gets a number. Six from Baron Davis's career, with the film.</p></header>
        ${D.moments.map((m, i) => `<figure class="mo mo${i + 1}">
          <span class="ph-ht"><img src="${thumb(m.yt)}" alt="" loading="lazy"></span>
          <figcaption><b>No. ${p3(m.no)} · ${esc(m.title.toUpperCase())} —</b> ${esc(m.when)}. ${esc(m.note)}. ${watch(m)} <span class="vc">Video: ${esc(m.channel)}</span></figcaption>
        </figure>`).join('')}
        ${[['On the air', 'Baron Davis on the podcasts', D.talk, t => [t.channel, t.what]], ['Fan edits', 'Cut by the fans', D.edits, t => [t.what, 'Cut by ' + t.channel]]].map(([h, sub, list, f]) =>
          `<header class="listing"><h3>${h}</h3><p class="lsub">${sub}</p></header>` + list.map(t => `<figure class="mo sm">
          <span class="ph-ht"><img src="${thumb(t.yt)}" alt="" loading="lazy"></span>
          <figcaption><b>${esc(f(t)[0].toUpperCase())} —</b> ${esc(f(t)[1])}. ${watch(t)}</figcaption>
        </figure>`).join('')).join('')}
` },
      { id: '4D', html: `${folio('4D')}
        <header class="standing"><h2>The Locker</h2><p>One player's record, as it stands</p></header>
        <h1 class="lk-name">Baron Davis</h1>
        <p class="lk-deck">From Crossroads School and UCLA to the Delaware 87ers</p>
        <figure class="art lk-art"><img src="img/ht-baroncut.webp" alt="Baron Davis"><p class="credit">HOTG archive photo</p>
          <figcaption><b>BARON DAVIS —</b> in the Warriors' No. 5. He wore ${esc(B.numbers)} in his career.</figcaption></figure>
        <aside class="record">
          <h3>Career</h3>
          <table class="agt">${recordRows.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>
          <p class="note">Per game, except games. Regular season.</p>
          <h3>Vitals</h3>
          <dl>${facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
        </aside>
        <section class="road"><h3>The road</h3>
          <ul>${B.road.map(r => `<li><b>${esc(r.team)}</b> — ${esc(r.years)}${roadNote(r) ? `. ${esc(roadNote(r))}` : ''}.</li>`).join('')}</ul></section>
        <section class="hons"><h3>Honours</h3>
          <ul>${B.honours.map(h => { const [t, y] = honour(h); return `<li>${esc(t)}${y ? ` <span>(${esc(y)})</span>` : ''}</li>` }).join('')}</ul></section>
        <p class="src">Source: ${esc(D.snapshot)}. ${esc(B.src.replace('https://', ''))}</p>` },
      { id: '5D', html: `${folio('5D', 1)}
        <section class="column">
          <header class="sig"><img src="img/ht-${R.k}.webp" alt="${esc(R.name)}"><div><h2>Ask ${esc(R.first)}</h2><p>${esc(R.name.toUpperCase())}</p></div></header>
          <p class="col-dek">${esc(R.line)}</p>
          <p>This is the column where you write to ${esc(R.name)}. Put your question in the letter form below and mail it. The best questions run in a coming issue.</p>
          <div class="letter">${askForm()}</div>
          ${askFine()}
        </section>
        <section class="ad ad-mail">
          <p class="am-k">EDITION 001</p>
          <h2>The Official Archive Ball</h2>
          <img src="img/ht-ball.webp" alt="The Official Archive Ball">
          <p class="am-l">In five inks: ${INKS.join(', ')}.</p>
          <p class="am-n">Numbered. Never restocked.</p>
          <div class="coupon">${dropForm()}</div>
          <p class="am-f">History of the Game · Edition 001</p>
        </section>
        <header class="standing ways"><h2>Three ways in</h2><p>History of the Game is for fans, for retired players and for the people who cut the film.</p></header>
        ${PATHS.map(([t, l, d, g]) => `<article class="way"><h3>${t}</h3><p class="way-l">${l}</p><p>${esc(d)}</p><ul>${g.map(x => `<li>${esc(x)}</li>`).join('')}</ul></article>`).join('')}
        <section class="coupon sub-coupon">
          <div class="cp-l"><p class="cp-k">SUBSCRIBE</p><h3>Join History of the Game</h3><p>Fill in the coupon and mail it. Pick the one that fits you.</p></div>
          ${joinForm('Mail this coupon')}
        </section>` },
    ];
  };

  /* ================= 1980s: the weekly ================= */
  const P80 = () => {
    const folio = (n, left) => `<p class="folio ${left ? 'l' : 'r'}">${left ? `<b>${n}</b> HOTG / ${esc(mdY.toUpperCase())}` : `HOTG / ${esc(mdY.toUpperCase())} <b>${n}</b>`}</p>`;
    const run = t => `<p class="runhead">${t}</p>`;
    const CT = [['14', 'Ball Knowledge', `${no}. Six clues, one player. Every miss prints the next clue.`, 'by the puzzle editor'],
                ['15', 'Tale of the Tape', `${mu[0].name} vs. ${mu[1].name}. Career averages, and your ballot.`, ''],
                ['22', 'The Archive', `Six moments, numbered: ${D.moments.slice(0, 3).map(m => m.title).join(', ')} and more, with the film.`, ''],
                ['36', 'The Locker', `Baron Davis, from Crossroads School to the Delaware 87ers. His record as it stands.`, '']];
    return [
      { id: 'cover', cls: 'cover', html: `
        <img class="cv-photo" src="../../img/baron-warriors.webp" alt="Baron Davis">
        <header class="cv-mast"><p class="cv-logo">HOTG</p><p class="cv-sub">HISTORY OF THE GAME</p><p class="cv-date">${esc(mdY.toUpperCase())}</p></header>
        <div class="cv-lines">
          <p class="cv-main"><span>Inside the locker</span>Baron Davis</p>
          <p class="cv-sm"><b>Ball Knowledge ${no}</b> Six clues, one player</p>
          <p class="cv-sm"><b>Ask ${esc(R.name)}</b> Write in</p>
          <p class="cv-sm"><b>Edition 001</b> The Official Archive Ball</p>
        </div>` },
      { id: 'p2', cls: 'ad-page', html: `
        <div class="ad80">
          <p class="a-k">NOW FROM HOTG · EDITION 001</p>
          <h2>The Official<br>Archive Ball</h2>
          <img class="hero-ball" src="../../img/ball-red.webp" alt="The Official Archive Ball, red ink">
          <div class="balls">${INKS.map(k => `<figure><img src="../../img/ball-${k.toLowerCase()}.webp" alt="${k} ink ball"><figcaption>${k}</figcaption></figure>`).join('')}</div>
          <p class="a-n">Five inks. Numbered. Never restocked.</p>
          <div class="coupon"><p class="cp-h">Send me first word on Edition 001</p>${dropForm('Mail coupon')}</div>
        </div>` },
      { id: 'contents', cls: 'contents', html: `
        <h2 class="ct-word">Contents</h2>
        <p class="ct-date"><b>${esc(mdY.toUpperCase())}</b> <i>Volume 1, ${no}</i> <span>Cover: Baron Davis, Golden State Warriors</span></p>
        <ol class="ct-list">${CT.map(([n, t, d, by]) => `<li><button type="button" data-go="${n === '15' ? '15' : n}"><span class="n">${n}</span><span class="t">${esc(t)}</span><span class="d">${esc(d)}</span>${by ? `<span class="by">${esc(by)}</span>` : ''}</button></li>`).join('')}</ol>
        <div class="ct-dept"><h3>Departments</h3>
          <ul>${[['2', 'Drops'], ['48', `Ask ${R.first}`], ['49', 'Subscribe']].map(([n, t]) => `<li><button type="button" data-go="${n}"><span class="n">${n}</span>${esc(t)}</button></li>`).join('')}</ul></div>
        <figure class="ct-ph"><img src="../../img/dunk-sfchron.webp" alt="Baron Davis dunks over Andrei Kirilenko"><span class="tag">22</span>
          <figcaption>Over Kirilenko, ${esc(D.moments[0].when)}. Archive No. 001 ...22</figcaption></figure>
        ${folio(3)}` },
      { id: '14', cls: 'dept', html: `
        ${run('BALL KNOWLEDGE')}
        <header class="dh"><p class="dh-k">Ball Knowledge</p><p class="dh-no">${no}</p></header>
        <h2 class="q-h">Who is he?</h2>
        <p class="q-d">Read the first clue, then write in a player. Each miss prints the next clue. Six clues, six guesses. Every answer is one of the ${D.pool.length} players in the HOTG pool.</p>
        ${bk()}
        ${prevPz ? `<p class="yday">Last issue's answer: <b>${esc(prevPz.name)}</b></p>` : ''}
        ${folio(14, 1)}` },
      { id: '15', cls: 'dept', html: `
        ${run('TALE OF THE TAPE')}
        <h2 class="tt-h"><span>${esc(mu[0].name)}</span><i>vs.</i><span>${esc(mu[1].name)}</span></h2>
        <p class="tt-d">Two players, four numbers, one ballot. Mark your pick and mail it in. We don't print the count.</p>
        ${tape()}
        ${folio(15)}` },
      { id: '22', cls: 'open-l', html: `
        <img class="bleed" src="../../img/dunk-sfchron.webp" alt="Baron Davis dunks over Andrei Kirilenko">
        <p class="ol-cap"><b>No. 001.</b> ${esc(D.moments[0].title)}, ${esc(D.moments[0].when)}. ${esc(D.moments[0].note)}. ${watch(D.moments[0])}</p>
        <p class="folio l on-photo"><b>22</b></p>` },
      { id: '23', cls: 'open-r', html: `
        <p class="kick">THE ARCHIVE</p>
        <h2 class="op-h">Every<br>Moment<br>Gets a<br>Number</h2>
        <p class="op-d">Six from Baron Davis's career, from UCLA to the We Believe Warriors. Each one with the film.</p>
        <ol class="mlist">${D.moments.slice(1).map(m => `<li><img src="${thumb(m.yt)}" alt="" loading="lazy"><div><p class="ml-t"><b>No. ${p3(m.no)}</b> ${esc(m.title)}</p><p class="ml-d">${esc(m.when)}. ${esc(m.note)}.</p>${watch(m)}</div></li>`).join('')}</ol>
        <div class="air"><p><b>On the air:</b> ${D.talk.map(t => `${esc(t.channel)}, ${esc(t.what.replace(/^On /, 'on '))} ${watch(t)}`).join(' · ')}</p>
        <p><b>Fan edits:</b> ${D.edits.map(t => `${esc(t.what)} by ${esc(t.channel)} ${watch(t)}`).join(' · ')}</p></div>
        ${folio(23)}` },
      { id: '36', cls: 'open-l lk', html: `
        <img class="bleed" src="../../img/baron-cut.webp" alt="Baron Davis">
        <p class="folio l"><b>36</b> HOTG / ${esc(mdY.toUpperCase())}</p>` },
      { id: '37', cls: 'lk-r', html: `
        <p class="kick">THE LOCKER</p>
        <h2 class="lk-h">Baron Davis</h2>
        <p class="lk-d">Los Angeles. Crossroads School. UCLA. Drafted third in 1999. Here is his record, as it stands.</p>
        <table class="rec">${recordRows.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>
        <p class="rec-n">Per game, except games. Regular season.</p>
        <div class="lk-cols">
          <div><h3>The road</h3><ul class="road">${B.road.map(r => `<li><b>${esc(r.team)}</b> ${esc(r.years)}${roadNote(r) ? ` <i>${esc(roadNote(r))}</i>` : ''}</li>`).join('')}</ul></div>
          <div><h3>Honours</h3><ul class="hons">${B.honours.slice(0, 7).map(h => { const [t, y] = honour(h); return `<li>${esc(t)}${y ? ` <i>${esc(y)}</i>` : ''}</li>` }).join('')}</ul>
          <h3>Vitals</h3><dl>${facts.slice(1).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div>
        </div>
        <p class="src">Source: ${esc(D.snapshot)}</p>
        ${folio(37)}` },
      { id: '48', cls: 'dept ask80', html: `
        ${run('LETTERS')}
        <header class="ah"><img src="img/ht-${R.k}.webp" alt="${esc(R.name)}"><div><h2>Ask ${esc(R.first)}</h2><p class="ah-n">${esc(R.name)}</p><p class="ah-l">${esc(R.line)}</p></div></header>
        <p class="ah-how">Write to ${esc(R.name)}. Put your question on the form, sign it and mail it. The best questions run in a coming issue.</p>
        <div class="letter">${askForm()}</div>
        ${askFine()}
        ${folio(48, 1)}` },
      { id: '49', cls: 'card-page', html: `
        <div class="card80">
          <p class="c-k">BUSINESS REPLY CARD</p>
          <p class="c-h">Join History of the Game</p>
          <p class="c-d">Tick the box that fits, fill in the line, and drop the card in the mail.</p>
          ${joinForm('Mail this card')}
          <p class="c-f">No postage necessary if mailed in this prototype. Nothing is sent.</p>
        </div>
        <div class="ways80"><p class="kick">THREE WAYS IN</p>
          ${PATHS.map(([t, l, d]) => `<div class="w"><h3>${t}</h3><p>${esc(d)}</p></div>`).join('')}</div>
        ${folio(49)}` },
    ];
  };

  /* ================= 1990s: the monthly ================= */
  const P90 = () => {
    const folio = (n, left) => `<p class="folio ${left ? 'l' : 'r'}">${left ? `<b>${p3(n)}</b> HOTG · ${esc(monthYear.toUpperCase())}` : `HOTG · ${esc(monthYear.toUpperCase())} <b>${p3(n)}</b>`}</p>`;
    const bug = t => `<p class="bug"><b>HOTG</b> ${t}</p>`;
    const CT = [['024', 'Ball Knowledge', `${no}. Six clues. One player. Every miss prints the next clue.`],
                ['025', 'Tale of the Tape', `${mu[0].name} vs. ${mu[1].name}. The numbers, and your vote.`],
                ['040', 'The Archive', `Every moment gets a number.`, D.moments.map(m => m.title)],
                ['056', 'The Locker', `Baron Davis. The road, the honours, the line.`]];
    return [
      { id: 'cover', cls: 'cover', html: `
        <p class="cv-logo">HOTG</p>
        <p class="cv-tag">HISTORY OF THE GAME · ${esc(monthYear.toUpperCase())}</p>
        <img class="cv-cut" src="../../img/baron-cut.webp" alt="Baron Davis">
        <div class="cv-lines">
          <p class="cv-a">Ball Knowledge<br>${no}</p>
          <p class="cv-b">Ask<br>${esc(R.name)}</p>
          <p class="cv-c">${esc(sur(mu[0].name))}<br>vs. ${esc(sur(mu[1].name))}</p>
          <p class="cv-d">Edition 001</p>
        </div>
        <p class="cv-main"><span>Baron</span><span>Davis</span></p>
        <p class="cv-deck">Inside the locker.</p>` },
      { id: '008', cls: 'ad90', html: `
        <p class="a-top">EDITION 001</p>
        <div class="a-band"><img class="a-hero" src="../../img/ball-black.webp" alt="The Official Archive Ball, black ink"><div class="a-balls">${INKS.map(k => `<figure><img src="../../img/ball-${k.toLowerCase()}.webp" alt="${k} ink ball"><figcaption>${k}</figcaption></figure>`).join('')}</div></div>
        <h2>The Official<br>Archive Ball.</h2>
        <p class="a-n">Five inks. Numbered. <em>Never restocked.</em></p>
        <div class="coupon">${dropForm('Send it')}</div>` },
      { id: '009', cls: 'contents', html: `
        <h2 class="ct-word">CONTENTS</h2>
        <p class="ct-date">${esc(monthYear.toUpperCase())} • ${no.toUpperCase()}</p>
        <ol class="ct-list">${CT.map(([n, t, d, sub]) => `<li><button type="button" data-go="${n}"><span class="n">${+n}</span><span class="t">${esc(t)}</span><span class="d">${esc(d)}</span>${sub ? `<span class="subl">${sub.map(s => `• ${esc(s)}`).join(' ')}</span>` : ''}</button></li>`).join('')}</ol>
        <h3 class="ct-dh">DEPARTMENTS</h3>
        <ul class="ct-dept">${[['008', 'Drops'], ['072', `Ask ${R.first}`], ['073', 'Join']].map(([n, t]) => `<li><button type="button" data-go="${n}"><span class="n">${+n}</span>${esc(t)}</button></li>`).join('')}</ul>
        <p class="ct-cred">ON THE COVER: Baron Davis, Golden State Warriors.</p>
        ${folio(9)}` },
      { id: '024', cls: 'game', html: `
        ${bug('PLAY')}
        <h2 class="g-h">Ball<br>Knowledge</h2>
        <p class="g-no">${no}</p>
        <p class="g-d">Who is he? Read the first clue and write in a player. Miss and the next clue prints. Six clues. Six guesses.</p>
        ${bk()}
        ${prevPz ? `<p class="yday">LAST TIME: <b>${esc(prevPz.name)}</b></p>` : ''}
        ${folio(24, 1)}` },
      { id: '025', cls: 'game tape90', html: `
        ${bug('PLAY')}
        <h2 class="t-h">Tale<br>of the<br>Tape</h2>
        <p class="t-names"><span>${esc(mu[0].name)}</span><i>vs.</i><span>${esc(mu[1].name)}</span></p>
        ${tape()}
        ${folio(25)}` },
      { id: '040', cls: 'open90', html: `
        <h2 class="o-h"><span>EVERY</span><span>MOMENT</span><span>GETS A</span><span>NUMBER</span></h2>
        <img class="o-ph" src="../../img/dunk-sfchron.webp" alt="Baron Davis dunks over Andrei Kirilenko">
        <p class="o-d">THE ARCHIVE. SIX FROM BARON DAVIS'S CAREER, <em>NUMBERED</em>, WITH THE FILM. NO. 001: ${esc(D.moments[0].title.toUpperCase())}, ${esc(D.moments[0].when.toUpperCase())}. ${watch(D.moments[0])}</p>
        ${folio(40, 1)}` },
      { id: '041', cls: 'grid90', html: `
        ${bug('ARCHIVE')}
        <ol class="mgrid">${D.moments.slice(1).map(m => `<li><span class="mg-ph"><img src="${thumb(m.yt)}" alt="" loading="lazy"><b>${p3(m.no)}</b></span><p class="mg-t">${esc(m.title)}</p><p class="mg-d">${esc(m.when)}. ${esc(m.note)}.</p>${watch(m)}</li>`).join('')}</ol>
        <div class="air"><h3>ON THE AIR</h3><ul>${D.talk.map(t => `<li><b>${esc(t.channel)}</b> ${esc(t.what)} ${watch(t)}</li>`).join('')}</ul>
        <h3>FAN EDITS</h3><ul>${D.edits.map(t => `<li><b>${esc(t.channel)}</b> ${esc(t.what)} ${watch(t)}</li>`).join('')}</ul></div>
        ${folio(41)}` },
      { id: '056', cls: 'lk90', html: `
        <p class="lk-num">5</p>
        <img class="lk-cut" src="../../img/baron-cut.webp" alt="Baron Davis">
        <h2 class="lk-h"><span>THE</span> LOCKER</h2>
        ${folio(56, 1)}` },
      { id: '057', cls: 'lk90r', html: `
        ${bug('LOCKERS')}
        <h2 class="lr-h">Baron Davis</h2>
        <p class="lr-d">Born in ${esc(B.born)}. ${esc(B.height)}. Crossroads School, then UCLA. Drafted ${esc(B.draft.replace(/^(\d{4}), pick (\d+), by the /, '$1, pick $2, by the '))}.</p>
        <div class="rec">${recordRows.map(([k, v]) => `<div><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('')}</div>
        <p class="rec-n">Per game, except games. Regular season.</p>
        <h3>THE ROAD</h3><ol class="road">${B.road.map(r => `<li><b>${esc(r.team)}</b> <span>${esc(r.years)}</span></li>`).join('')}</ol>
        <h3>HONOURS</h3><ul class="hons">${B.honours.slice(0, 6).map(h => { const [t, y] = honour(h); return `<li>${esc(t)}${y ? ` <span>${esc(y)}</span>` : ''}</li>` }).join('')}</ul>
        <p class="src">SOURCE: ${esc(D.snapshot.toUpperCase())}</p>
        ${folio(57)}` },
      { id: '072', cls: 'ask90', html: `
        ${bug('ASK')}
        <h2 class="as-h"><span>ASK</span> ${esc(R.first.toUpperCase())}</h2>
        <figure class="as-ph"><img src="img/ht-${R.k}.webp" alt="${esc(R.name)}"><figcaption>${esc(R.name)}. ${esc(R.line)}</figcaption></figure>
        <p class="as-d">Got a question for ${esc(R.name)}? Write it below. The best questions run in a coming issue.</p>
        <div class="letter"><p class="q-mark">Q:</p>${askForm()}</div>
        ${askFine()}
        ${folio(72, 1)}` },
      { id: '073', cls: 'card90', html: `
        <div class="crd">
          <p class="c-h">JOIN<br>HOTG</p>
          <p class="c-d">Pick your side. Fill it in. Send it.</p>
          ${joinForm('Send it')}
        </div>
        <ol class="ways90">${PATHS.map(([t, l, d], i) => `<li><b>${p3(i + 1)}</b><h3>${t}</h3><p>${esc(d)}</p></li>`).join('')}</ol>
        ${folio(73)}` },
    ];
  };

  const PAGES = ({ '70s': P70, '80s': P80, '90s': P90 })[ERA]();

  /* ---------- build the pages once; turning moves them between slots ---------- */
  const book = $('#book'), stage = $('#stage'), table = $('#table'), slotL = $('#slotL'), slotR = $('#slotR'), leaf = $('#leaf');
  const fFront = $('.front', leaf), fBack = $('.back', leaf);
  const pages = PAGES.map((p, i) => {
    const el = document.createElement('section');
    el.className = `pg ${p.cls || ''} ${ERA === '70s' ? 'np' : 'mag'}`.trim();
    el.dataset.id = p.id; el.dataset.i = i;
    el.innerHTML = ERA === '70s' ? `<div class="np-in">${p.html}</div>` : p.html;
    return el;
  });
  const verso = () => { const v = document.createElement('section'); v.className = 'pg verso ' + (ERA === '70s' ? 'np' : 'mag'); return v };
  const isPhone = () => matchMedia('(max-width: 700px)').matches;
  let single = true, views = [], cur = 0, busy = false;
  const buildViews = () => {
    single = ERA === '70s' || isPhone();
    views = single ? pages.map((_, i) => [null, i]) : [[null, 0]];
    if (!single) for (let i = 1; i < pages.length; i += 2) views.push([i, i + 1 < pages.length ? i + 1 : null]);
    document.documentElement.classList.toggle('single', single);
  };
  const viewOf = i => views.findIndex(v => v.includes(i));
  const put = (slot, i) => { $$(':scope > .pg', slot).forEach(p => p.remove()); if (i !== null && i !== undefined && pages[i]) slot.prepend(pages[i]) };
  const show = v => {
    const [l, r] = views[v]; put(slotL, l); put(slotR, r);
    book.dataset.l = l === null ? 'none' : 'page'; book.dataset.r = r === null ? 'none' : 'page';
    stage.classList.toggle('closed-l', !single && l === null); stage.classList.toggle('closed-r', !single && r === null);
    $('#ePrev').hidden = v === 0; $('#eNext').hidden = v === views.length - 1;
    const p = pages[r ?? l]; $('#live').textContent = 'Page ' + (p ? p.dataset.id : '');
    try { history.replaceState(null, '', `?era=${ERA}#${pages[r ?? l].dataset.id}`) } catch {}
  };

  /* ---------- fit to the window ---------- */
  const PW = ERA === '70s' ? 920 : 600, PH = ERA === '70s' ? 1416 : 800;
  const fit = () => {
    const wasSingle = single, at = views[cur] ? (views[cur][1] ?? views[cur][0]) : 0;
    buildViews();
    if (wasSingle !== single || !views.length) cur = Math.max(0, viewOf(at));
    if (isPhone()) { book.style.cssText = ''; stage.style.cssText = ''; show(cur); return }
    const bw = single ? PW : PW * 2;
    const s = ERA === '70s' ? Math.min(1.25, (innerWidth - 140) / PW) : Math.min((innerHeight - 36) / PH, (innerWidth - 60) / bw, 1.6);
    // zoom, not transform: the type is laid out at the final size and stays sharp
    book.style.cssText = `width:${bw}px;height:${PH}px;zoom:${s}`;
    stage.style.cssText = `width:${bw * s}px;height:${PH * s}px;--pw:${PW * s}px`;
    show(cur);
  };

  /* ---------- the page turn ---------- */
  const ease = 'cubic-bezier(.45,.05,.3,1)';
  const turn = to => {
    if (busy || to === cur || to < 0 || to >= views.length) return;
    const fwd = to > cur, [cl, cr] = views[cur], [tl, tr] = views[to];
    const done = () => { leaf.hidden = true; book.classList.remove('turning'); fFront.querySelector('.pg')?.remove(); fBack.querySelector('.pg')?.remove(); leaf.style.transform = ''; cur = to; show(cur); busy = false;
      if (ERA === '70s' && !isPhone()) table.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }) };
    if (reduce || !leaf.animate) { cur = to; show(cur); if (ERA === '70s') table.scrollTop = 0; return }
    busy = true;
    const mount = (face, i, blank) => { face.querySelector('.pg')?.remove(); face.prepend(i === null || i === undefined ? (blank ? verso() : document.createElement('i')) : pages[i]) };
    if (single) {
      if (fwd) { put(slotR, tr); mount(fFront, cr); mount(fBack, null, true) }
      else { put(slotR, cr); mount(fFront, tr); mount(fBack, null, true) }
    } else {
      if (fwd) { put(slotL, cl); put(slotR, tr); mount(fFront, cr, true); mount(fBack, tl, true) }
      else { put(slotL, tl); put(slotR, cr); mount(fFront, tr, true); mount(fBack, cl, true) }
      // a closed magazine sits centred; it slides over as it opens
      stage.classList.toggle('closed-l', tl === null); stage.classList.toggle('closed-r', tr === null);
    }
    leaf.hidden = false;
    // perspective from the middle of what you can see (the 70s page is taller than the window)
    if (ERA === '70s' && !isPhone()) { const s = book.getBoundingClientRect().height / PH, y = (table.scrollTop + innerHeight / 2 - stage.offsetTop) / s; book.style.perspectiveOrigin = `50% ${y}px` }
    book.classList.add('turning');
    const D0 = fwd ? 0 : -180, D1 = fwd ? -180 : 0, T = single ? 760 : 900;
    const kf = [{ transform: `rotateY(${D0}deg)` }, { transform: `rotateY(${(D0 + D1) / 2}deg) translateZ(${single ? 30 : 18}px)`, offset: .5 }, { transform: `rotateY(${D1}deg)` }];
    const a = leaf.animate(kf, { duration: T, easing: ease, fill: 'forwards' });
    const sh = [{ opacity: 0 }, { opacity: .55, offset: .5 }, { opacity: 0 }];
    $('.front .shade', leaf).animate(fwd ? [{ opacity: 0 }, { opacity: .5 }] : [{ opacity: .5 }, { opacity: 0 }], { duration: T, easing: ease, fill: 'forwards' });
    $('.back .shade', leaf).animate(fwd ? [{ opacity: .5 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: .5 }], { duration: T, easing: ease, fill: 'forwards' });
    $('.cast', slotR).animate(sh, { duration: T, easing: ease });
    // one page at a time: the turned page is laid aside. Fade the faces, never the leaf (opacity on the leaf flattens the 3D)
    if (single) [fFront, fBack].forEach(f => f.animate(fwd ? [{ opacity: 1 }, { opacity: 1, offset: .72 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1, offset: .28 }, { opacity: 1 }], { duration: T, easing: 'linear' }));
    a.onfinish = done;
  };
  const next = () => turn(cur + 1), prev = () => turn(cur - 1);
  const go = pid => { const i = pages.findIndex(p => p.dataset.id === pid); if (i < 0) return; const v = viewOf(i); if (v !== cur) turn(v); else if (ERA === '70s') pages[i].scrollIntoView?.({ block: 'start' }) };
  $('#eNext').addEventListener('click', next); $('#ePrev').addEventListener('click', prev);
  document.addEventListener('keydown', e => {
    if (e.target.closest('input,textarea,select') || !$('#tv').hidden) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); next() } else if (e.key === 'ArrowLeft') { e.preventDefault(); prev() }
  });
  // phone: swipe to turn
  { let x0 = 0, y0 = 0, t0 = 0;
    book.addEventListener('touchstart', e => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; t0 = Date.now() }, { passive: true });
    book.addEventListener('touchend', e => { const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4 && Date.now() - t0 < 800) dx < 0 ? next() : prev() }, { passive: true });
  }

  /* ---------- Ball Knowledge (key hotg:bk:<day+1>, same as era.js) ---------- */
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
  const bkKey = 'bk:' + (day + 1), MAX = pz.clues.length;
  let st = store.get(bkKey, { g: [], done: false, won: false });
  const bkRender = fresh => all('[data-bk]').forEach(el => {
    const open = st.done ? MAX : Math.min(st.g.length + 1, MAX);
    $('.bk-clues', el).innerHTML = pz.clues.map(([k, v], i) => i < open
      ? `<li class="on${fresh && i === open - 1 && !st.done ? ' new' : ''}"><span class="n">${i + 1}</span><b class="k">${esc(k)}</b><span class="v">${esc(v)}</span></li>`
      : `<li class="off"><span class="n">${i + 1}</span><b class="k">${esc(k)}</b><span class="v" aria-label="Prints after miss ${i}"></span></li>`).join('');
    $('.bk-miss', el).innerHTML = st.g.filter(g => norm(g) !== norm(pz.name)).map(g => `<li><s>${esc(g)}</s></li>`).join('');
    $('.bk-left', el).textContent = st.done ? '' : `${MAX - st.g.length} of ${MAX} guesses left`;
    $('.bk-form', el).hidden = st.done;
    const dn = $('.bk-done', el);
    if (!st.done) { dn.hidden = true; return }
    dn.hidden = false;
    dn.innerHTML = `<p class="bd-k">${st.won ? `Solved in ${st.g.length} of ${MAX}` : 'Out of clues. It was'}</p><p class="bd-n">${esc(pz.name)}</p>
      <p class="bd-sq" aria-label="${st.g.map(g => norm(g) === norm(pz.name) ? 'hit' : 'miss').join(', ')}">${st.g.map(g => `<i class="${norm(g) === norm(pz.name) ? 'hit' : 'miss'}"></i>`).join('')}</p>
      <p class="bd-a"><button type="button" class="bd-share">Copy your result</button> <a href="${esc(pz.src)}" target="_blank" rel="noopener">Read his story</a></p>`;
  });
  const shareTxt = () => { const sq = st.g.map(g => norm(g) === norm(pz.name) ? '🏀' : '⬛').join('');
    return `History of the Game · Ball Knowledge ${no}\n${sq} ${st.won ? st.g.length : 'X'}/${MAX}\n${location.origin}${location.pathname.replace(/eras\/print\/.*/, '')}` };
  const guess = (name, form) => {
    if (st.done || !name || st.g.some(g => norm(g) === norm(name))) return;
    st.g.push(name);
    if (norm(name) === norm(pz.name)) { st.done = true; st.won = true } else if (st.g.length >= MAX) st.done = true;
    store.set(bkKey, st); bkRender(true);
    const inp = form && $('.bk-in', form); if (inp && !st.done) { inp.value = ''; inp.focus() }
  };
  let opts = [], sel = -1;
  const sugClose = f => { const u = $('.bk-sug', f); u.hidden = true; $('.bk-in', f).setAttribute('aria-expanded', 'false'); sel = -1 };
  document.addEventListener('input', e => {
    const inp = e.target.closest('.bk-in'); if (!inp) return;
    const f = inp.form, u = $('.bk-sug', f), q = norm(inp.value); if (!q) return sugClose(f);
    const tried = new Set(st.g.map(norm)), a = [], b = [];
    for (const n of D.pool) { const m = norm(n); if (tried.has(m)) continue; if (m.split(' ').some(w => w.startsWith(q)) || m.startsWith(q)) a.push(n); else if (m.includes(q)) b.push(n) }
    opts = a.concat(b).slice(0, 6); sel = opts.length ? 0 : -1;
    u.innerHTML = opts.map((n, i) => `<li role="option" aria-selected="${i === sel}">${esc(n)}</li>`).join('');
    u.hidden = !opts.length; inp.setAttribute('aria-expanded', String(!!opts.length));
  });
  document.addEventListener('keydown', e => {
    const inp = e.target.closest('.bk-in'); if (!inp) return; const u = $('.bk-sug', inp.form); if (u.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length; [...u.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === sel))) }
    if (e.key === 'Escape') sugClose(inp.form);
  });
  document.addEventListener('mousedown', e => { const li = e.target.closest('.bk-sug li'); if (li) { e.preventDefault(); const f = li.closest('form'); guess(li.textContent, f); sugClose(f) } });
  document.addEventListener('focusout', e => { const inp = e.target.closest?.('.bk-in'); if (inp) setTimeout(() => sugClose(inp.form), 150) });

  /* ---------- Matchup (key hotg:mu:<day+1>; no totals are shown, because there are none) ---------- */
  const muKey = 'mu:' + (day + 1);
  const voteRender = () => { const v = store.get(muKey, null); all('[data-tape]').forEach(el => {
    const f = $('.vote', el), ok = $('.vote-ok', el);
    if (v === null) { f.classList.remove('is-cast'); ok.hidden = true; return }
    f.classList.add('is-cast'); $$('input', f).forEach(i => { i.checked = +i.value === v; i.disabled = true }); $('.vote-go', f).hidden = true;
    ok.hidden = false; ok.textContent = `Your ballot is in for ${mu[v].name}. A new matchup tomorrow.`;
  }) };

  /* ---------- forms ---------- */
  const askKey = 'ask:' + ERA;
  document.addEventListener('submit', e => {
    const f = e.target; e.preventDefault();
    const kind = f.dataset.form;
    if (kind === 'bk') {
      const inp = $('.bk-in', f), u = $('.bk-sug', f), exact = D.pool.find(n => norm(n) === norm(inp.value));
      const pick = !u.hidden && sel >= 0 ? opts[sel] : exact;
      if (pick) { guess(pick, f); sugClose(f) } else if (inp.value.trim()) { inp.select(); all('.bk-left').forEach(l => l.textContent = 'Pick a name from the list') }
    } else if (kind === 'vote') {
      const c = $('input:checked', f); if (!c) { $('.vote-q', f).classList.add('nudge'); return }
      store.set(muKey, +c.value); voteRender();
    } else if (kind === 'ask') {
      const q = f.q.value.trim(); if (!q) return f.q.focus();
      const kept = store.get(askKey, []); kept.push({ q, at: new Date().toISOString() }); store.set(askKey, kept);
      f.classList.add('sent'); $$('textarea,input', f).forEach(i => i.readOnly = true); $('.ask-go', f).hidden = true; $('.ask-ok', f).hidden = false;
    } else if (kind === 'join' || kind === 'drop') {
      const c = f.c; if (!c.value.trim()) return c.focus();
      f.classList.add('sent'); $$('input', f).forEach(i => i.disabled = true); $(`.${kind}-go`, f).hidden = true; $(`.${kind}-ok`, f).hidden = false;
    }
  });
  document.addEventListener('click', e => {
    const s = e.target.closest('.bd-share');
    if (s) { (async () => { try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ text: shareTxt() }); else { await navigator.clipboard.writeText(shareTxt()); s.textContent = 'Copied' } } catch { s.textContent = 'Copy failed' } })(); return }
    const g = e.target.closest('[data-go]'); if (g && !e.target.closest('input,textarea,label')) { go(g.dataset.go); return }
    const y = e.target.closest('[data-yt]'); if (y) { openTV(y.dataset.yt, y.dataset.cap); return }
  });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-go][role=button]')) { e.preventDefault(); go(e.target.dataset.go) } });

  /* ---------- the film: a dark overlay over the page ---------- */
  const tv = $('#tv'), tvf = $('#tvf');
  const openTV = (yt, cap) => { tvf.src = `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`; $('#tvcap').textContent = cap; tv.hidden = false; $('#tvx').focus() };
  const closeTV = () => { tv.hidden = true; tvf.src = 'about:blank' };
  $('#tvx').addEventListener('click', closeTV);
  tv.addEventListener('click', e => { if (e.target === tv) closeTV() });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !tv.hidden) closeTV() });

  /* ---------- start ---------- */
  bkRender(false); voteRender();
  { const kept = store.get(askKey, []); /* a kept letter stays on the page */ if (kept.length) all('form.ask').forEach(f => { f.q.value = kept[kept.length - 1].q; f.classList.add('sent'); $$('textarea,input', f).forEach(i => i.readOnly = true); $('.ask-go', f).hidden = true; $('.ask-ok', f).hidden = false }) }
  buildViews();
  const start = pages.findIndex(p => p.dataset.id === decodeURIComponent(location.hash.slice(1)));
  cur = start > 0 ? viewOf(start) : 0;
  fit();
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(fit, 120) });
  document.fonts?.ready.then(() => document.documentElement.classList.add('fonts'));
  // once, on a fresh open: the corner of the page lifts so you know it turns
  if (!reduce && cur === 0 && !isPhone()) setTimeout(() => { const e = $('#eNext'); e.classList.add('hint'); setTimeout(() => e.classList.remove('hint'), 1600) }, 1400);
  // on a phone the page nudges once toward the swipe
  if (!reduce && cur === 0 && isPhone()) setTimeout(() => $('.pg', slotR)?.animate([{ transform: 'none' }, { transform: 'translateX(-22px) rotateY(-4deg)', offset: .45 }, { transform: 'none' }], { duration: 900, easing: 'ease-in-out' }), 1300);
  window.HOTG_PRINT = { go, next, prev, turn, get cur() { return cur }, views: () => views, pages };
})();
