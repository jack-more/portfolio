// HOTG Legends Fantasy Game, digital prototype. Open five packs, build your five, then watch the game play out against a friend or the computer.
// Built on Baron's Legends Fantasy Game. Player ratings and the game engine are demo values until Baron's card list and rulebook arrive.
(() => {
const app = document.querySelector('#game') || document.querySelector('#app');
const xp = (n, why) => window.dispatchEvent(new CustomEvent('hotg-xp', {detail:{n, why}}));
const COL = {red:'#D7263D', blue:'#2E3FB0', green:'#17963F', yel:'#F5C400', ink:'#1B1714', cream:'#F8F2EC', ball:'#B04B1C'};
const bloom = (pet = COL.red, ball = COL.ball, seam = COL.cream, size = 40, cls = '') =>
  `<svg class="bl ${cls}" width="${size}" height="${size}" style="--pet:${pet};--ball:${ball};--seam:${seam}" aria-hidden="true"><use href="#bloom"/></svg>`;
const rnd = n => Math.floor(Math.random() * n), shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]] } return a };

// ---------- roles (letters from Baron's tokens; meanings are our working guess)
const ROLES = [
  {k:'PS', name:'Primary scorer', how:'Scores off offense, doubled', v:c => 2 * c.o},
  {k:'SS', name:'Secondary scorer', how:'Scores off offense plus playmaking', v:c => c.o + c.p},
  {k:'PP', name:'Primary playmaker', how:'Scores off playmaking, doubled', v:c => 2 * c.p},
  {k:'PD', name:'Primary defender', how:'Scores off defense, and takes that much off the other team', v:c => c.d},
  {k:'GG', name:'Glue guy', how:'Scores off everything, a little', v:c => Math.round((c.o + c.d + c.p) / 1.5)}];
const ROLE = Object.fromEntries(ROLES.map(r => [r.k, r]));

// ---------- legends: Baron's named honorees plus the players on HOTG's podcast roster. Ratings and cities are demo values.
const CITY = {
  'Los Angeles':['#552583', '#F5C400'], 'Chicago':['#CE1141', '#F8F2EC'], 'Seattle':['#00653A', '#F5C400'], 'New York':['#2E3FB0', '#F58426'],
  'Oakland':['#1D428A', '#FFC72C'], 'Houston':['#CE1141', '#C4CED4'], 'Detroit':['#C8102E', '#1D42BA'], 'Sacramento':['#5A2D81', '#C4CED4'],
  'Washington':['#002B5C', '#E31837'], 'Boston':['#007A33', '#F8F2EC'], 'Phoenix':['#1D1160', '#E56020'], 'San Antonio':['#1B1714', '#C4CED4'],
  'Utah':['#002B5C', '#F9A01B'], 'Orlando':['#0077C0', '#C4CED4'], 'Miami':['#98002E', '#F9A01B'], 'Philadelphia':['#006BB6', '#ED174C'],
  'Toronto':['#CE1141', '#1B1714'], 'Atlanta':['#E03A3E', '#C1D32F'], 'Oklahoma City':['#007AC1', '#EF3B24'], 'Minneapolis':['#0C2340', '#78BE20'],
  'Cleveland':['#860038', '#FDBB30'], 'Denver':['#0E2240', '#FEC524'], 'Indiana':['#002D62', '#FDBB30'], 'Memphis':['#5D76A9', '#12173F'],
  'New Jersey':['#002A60', '#CD1041'], 'Milwaukee':['#00471B', '#EEE1C6'], 'Brooklyn':['#1B1714', '#F8F2EC']};
const P = (name, city, type, o, d, p, best, face) => ({id:name.replace(/\W/g, ''), name, city, type, o, d, p, best, face, cut:face ? face.replace('img/f/', 'img/c/').replace('.jpg', '.webp') : null, a:CITY[city][0], b:CITY[city][1]});
const F = n => 'img/f/' + n + '.jpg';
const ALL = [
  // Baron's named legends
  P('Baron Davis', 'Los Angeles', 'Floor general', 4, 2, 5, 'PP', F('baron-davis')), P('Cedric Ceballos', 'Los Angeles', 'Scorer', 5, 2, 2, 'PS'),
  P('Cuttino Mobley', 'Los Angeles', 'Scorer', 5, 2, 3, 'SS'), P('Earl Watson', 'Los Angeles', 'Floor general', 2, 3, 4, 'PP'),
  P('Quentin Richardson', 'Chicago', 'Wing shooter', 4, 3, 2, 'SS'), P('Bobby Simmons', 'Chicago', 'Glue guy', 4, 3, 2, 'GG'),
  P('Rod Strickland', 'Chicago', 'Floor general', 3, 2, 5, 'PP'), P('Jason Terry', 'Seattle', 'Sixth man', 5, 2, 3, 'PS'),
  P('Elgin Baylor', 'Seattle', 'Scorer', 5, 3, 3, 'PS'),
  // HOTG podcast roster
  P('Gilbert Arenas', 'Washington', 'Scorer', 5, 1, 3, 'PS', F('gilbert-arenas')), P('Matt Barnes', 'Los Angeles', 'Glue guy', 3, 4, 2, 'GG', F('matt-barnes')),
  P('Stephen Jackson', 'Oakland', 'Two-way wing', 4, 4, 3, 'SS'), P('Jason Richardson', 'Oakland', 'Slasher', 4, 2, 2, 'SS'),
  P('Tony Allen', 'Memphis', 'Lockdown', 2, 5, 2, 'PD', F('tony-allen')), P('Kendrick Perkins', 'Boston', 'Rim protector', 1, 5, 1, 'PD', F('kendrick-perkins')),
  P('Andre Iguodala', 'Oakland', 'Lockdown', 3, 5, 4, 'PD', F('andre-iguodala')), P('Austin Rivers', 'Los Angeles', 'Combo guard', 4, 2, 3, 'SS', F('austin-rivers')),
  P('Blake Griffin', 'Los Angeles', 'Power forward', 5, 2, 4, 'PS', F('blake-griffin')), P('Cam Johnson', 'Phoenix', 'Wing shooter', 4, 2, 2, 'SS', F('cam-johnson')),
  P('Carmelo Anthony', 'New York', 'Scorer', 5, 2, 2, 'PS', F('carmelo-anthony')), P('Chandler Parsons', 'Houston', 'Wing', 3, 2, 3, 'GG', F('chandler-parsons')),
  P('Channing Frye', 'Phoenix', 'Stretch big', 3, 2, 2, 'GG', F('channing-frye')), P('Charlie Villanueva', 'Detroit', 'Stretch big', 3, 1, 1, 'SS', F('charlie-villanueva')),
  P('Danny Green', 'San Antonio', '3-and-D wing', 3, 4, 2, 'PD', F('danny-green')), P('Darius Miles', 'Los Angeles', 'Athletic wing', 3, 3, 2, 'GG', F('darius-miles')),
  P('DeMarcus Cousins', 'Sacramento', 'Big man', 5, 3, 3, 'PS', F('demarcus-cousins')), P('Deron Williams', 'Utah', 'Floor general', 4, 2, 5, 'PP', F('deron-williams')),
  P('Derrick White', 'Boston', 'Two-way guard', 3, 5, 3, 'PD', F('derrick-white')), P('Draymond Green', 'Oakland', 'Defensive playmaker', 2, 5, 5, 'PD', F('draymond-green')),
  P('Dwight Howard', 'Orlando', 'Rim protector', 3, 5, 1, 'PD', F('dwight-howard')), P('Dwyane Wade', 'Miami', 'Scorer', 5, 4, 4, 'PS', F('dwyane-wade')),
  P('Evan Turner', 'Philadelphia', 'Point forward', 3, 2, 4, 'PP', F('evan-turner')), P('Fred VanVleet', 'Toronto', 'Floor general', 4, 3, 4, 'PP', F('fred-vanvleet')),
  P('Iman Shumpert', 'New York', 'Perimeter defender', 2, 4, 2, 'PD', F('iman-shumpert')), P('Isaiah Thomas', 'Boston', 'Scorer', 5, 1, 3, 'PS', F('isaiah-thomas')),
  P('Jalen Brunson', 'New York', 'Scorer', 5, 2, 4, 'PS', F('jalen-brunson')), P('Jason Williams', 'Sacramento', 'Showtime guard', 3, 2, 5, 'PP', F('jason-williams')),
  P('Jeff Teague', 'Atlanta', 'Floor general', 3, 2, 4, 'PP', F('jeff-teague')), P('Josh Hart', 'New York', 'Glue guy', 3, 4, 3, 'GG', F('josh-hart')),
  P('Kevin Durant', 'Oklahoma City', 'Scorer', 5, 4, 3, 'PS', F('kevin-durant')), P('Kevin Garnett', 'Minneapolis', 'Two-way big', 4, 5, 3, 'PD', F('kevin-garnett')),
  P('Kyle Kuzma', 'Los Angeles', 'Forward', 4, 2, 2, 'SS', F('kyle-kuzma')), P('LeBron James', 'Cleveland', 'Point forward', 5, 4, 5, 'PP', F('lebron-james')),
  P('Lou Williams', 'Los Angeles', 'Sixth man', 5, 1, 3, 'PS', F('lou-williams')), P('Michael Porter Jr.', 'Denver', 'Wing shooter', 4, 1, 1, 'SS', F('michael-porter-jr')),
  P('Nick Young', 'Los Angeles', 'Shooter', 4, 1, 1, 'SS', F('nick-young')), P('Patrick Beverley', 'Houston', 'Pest', 2, 5, 2, 'PD', F('patrick-beverley')),
  P('Paul George', 'Indiana', 'Two-way wing', 5, 4, 3, 'PS', F('paul-george')), P('Paul Pierce', 'Boston', 'Scorer', 5, 3, 3, 'PS', F('paul-pierce')),
  P('Raymond Felton', 'New York', 'Floor general', 3, 2, 4, 'PP', F('raymond-felton')), P('Richard Jefferson', 'New Jersey', 'Wing', 4, 3, 2, 'SS', F('richard-jefferson')),
  P('Rudy Gay', 'Memphis', 'Wing scorer', 4, 2, 2, 'SS', F('rudy-gay')), P("Shaquille O'Neal", 'Los Angeles', 'Big man', 5, 4, 2, 'PS', F('shaquille-o-neal')),
  P('Steve Nash', 'Phoenix', 'Floor general', 4, 1, 5, 'PP', F('steve-nash')), P('Thanasis Antetokounmpo', 'Milwaukee', 'Energy', 1, 3, 1, 'GG', F('thanasis-antetokounmpo')),
  P('Theo Pinson', 'Brooklyn', 'Energy', 1, 2, 2, 'GG', F('theo-pinson')), P('Tracy McGrady', 'Orlando', 'Scorer', 5, 3, 4, 'PS', F('tracy-mcgrady')),
  P('Vince Carter', 'Toronto', 'Scorer', 5, 2, 3, 'PS', F('vince-carter')), P('Zach Randolph', 'Memphis', 'Big man', 4, 3, 2, 'SS', F('zach-randolph'))];
// each game drafts from 24 legends: always some of Baron's honorees, the rest at random
const POOLSIZE = 24;
const drawPool = () => { const baron = shuffle(ALL.slice(0, 9)).slice(0, 5), rest = shuffle(ALL.slice(9)).slice(0, POOLSIZE - 5); return shuffle([...baron, ...rest]) };

// ---------- state
const TC = ['#D7263D', '#2E3FB0'];
let S;
const fresh = (mode = 'pp') => ({mode, screen:'title', cur:0, used:new Set(), pack:[], packN:0, lineup:[{}, {}], pick:null,
  score:[0, 0], q:1, box:{}, feed:[], mods:[{}, {}], speed:1, running:false});
S = fresh(); let MUTE = false; try { MUTE = !!localStorage.getItem('hotg-mute') } catch (e) {}
const nm = i => S.mode === 'cpu' ? ['You', 'CPU'][i] : S.mode === 'online' ? (S.names && S.names[i]) || (i === S.me ? 'You' : 'Friend') : ['Player 1', 'Player 2'][i];
const cleanName = n => String(n || '').replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 16);
const players = i => ROLES.map(r => S.lineup[i][r.k]).filter(Boolean);

// ---------- helpers
const chip = (k, small) => `<i class="chip ${small ? 'sm' : ''}">${k}</i>`;
const ini = c => c.name.split(' ').map(w => w[0]).join('').slice(0, 2);
const face = (c, size = 48, ring) => `<span class="fc" style="width:${size}px;height:${size}px;--a:${c.a};--b:${c.b}${ring ? `;box-shadow:0 0 0 3px ${ring}` : ''}">${c.cut ? `<img src="${c.cut}" alt="">` : `<em style="font-size:${Math.round(size * .36)}px">${ini(c)}</em>`}</span>`;
const fit = (c, r) => c.best === r;
const roleVal = (c, r) => ROLE[r].v(c) + (fit(c, r) ? 2 : 0);
function rating(i) {
  const L = S.lineup[i], ps = ROLES.map(r => L[r.k] ? roleVal(L[r.k], r.k) : 0);
  const off = ROLES.reduce((a, r) => a + (L[r.k] ? L[r.k].o + (fit(L[r.k], r.k) ? 1 : 0) : 0), 0);
  const def = ROLES.reduce((a, r) => a + (L[r.k] ? L[r.k].d + (r.k === 'PD' ? 2 : 0) : 0), 0);
  const play = ROLES.reduce((a, r) => a + (L[r.k] ? L[r.k].p : 0), 0);
  return {ovr:Math.round(40 + ps.reduce((a, b) => a + b, 0) * 1.25), off, def, play};
}

// ---------- screens
function render() {
  const keep = S.keep; S.keep = false;
  app.innerHTML = ({title, how, packs, built, matchup, game, final, online, lobby, waiting})[S.screen]() + (S.sheet ? `<div class="sheet-bg" data-act="close"></div><div class="sheet">${S.sheet()}</div>` : '');
  if (!keep) window.scrollTo(0, 0);
  if (S.screen === 'game') mountGame();
  if (S.screen === 'packs' && S.opening !== 'done') mountPack();
  document.querySelectorAll('.pk').forEach(tilt);
}
function title() {
  const pick = ['BaronDavis', 'DwyaneWade', 'KevinGarnett'].map(id => ALL.find(c => c.id === id));
  return `<section class="ti"><div class="ti-g"></div><div class="ti-burst">${bloom(COL.cream, COL.cream, '#0D0B0A', 900)}</div>
   <div class="ti-cuts">${pick.map((c, k) => `<img class="ti-c c${k}" src="${c.cut}" alt="${c.name}">`).join('')}</div>
   <div class="ti-top"><img src="img/lockup-ondark.png" alt="History of the Game"><span>Legends only.</span></div>
   <div class="ti-copy"><h1><em>Legends</em>Fantasy<br>Game</h1><p>Open five packs. Build your five from 58 legends. Watch them play it out.</p>
    <div class="row"><button class="btn cream" data-mode="online">Play a friend online</button><button class="btn ghost-c" data-mode="pp">Same phone</button><button class="btn ghost-c" data-mode="cpu">Computer</button></div>
    <button class="link-c" data-go="how">How it works</button></div></section>`;
}
function how() {
  const st = [['Open a pack', 'Four legends come out. Pick one.'], ['Give him a role', 'Primary scorer, secondary scorer, playmaker, defender or glue guy. Players in their best role get a bonus.'],
    ['Five packs, five starters', 'Then your friend builds theirs.'], ['Tip off', 'Watch the game play out. Between quarters, each coach makes one call.']];
  return `<header class="top"><h1>How it works</h1></header><ol class="steps">${st.map((s, i) => `<li><span class="bul b${i % 4}">${i + 1}</span><div><b>${s[0]}</b><p>${s[1]}</p></div></li>`).join('')}</ol>
   <h3 class="sub">The five roles</h3><div class="roles">${ROLES.map(r => `<div>${chip(r.k)}<span><b>${r.name}</b>${r.how}.</span></div>`).join('')}</div>
   <div class="row"><button class="btn" data-mode="online">Play a friend online</button><button class="btn ghost" data-mode="pp">Same phone</button><button class="btn ghost" data-mode="cpu">Computer</button></div>`;
}
function board(i, highlight) {
  const L = S.lineup[i];
  return `<div class="lb">${ROLES.map(r => { const c = L[r.k];
    return `<div class="lb-s ${c ? 'full' : ''} ${highlight && !c ? 'open' : ''}">${chip(r.k, true)}${c ? `${face(c, 40)}<span class="lb-n"><b>${c.name}</b><em>${roleVal(c, r.k)} pts${fit(c, r.k) ? ' · best role' : ''}</em></span>` : `<span class="lb-n"><b>${r.name}</b><em>Open</em></span>`}</div>` }).join('')}</div>`;
}
function poster(c, extra = '') {
  const parts = c.name.replace(' Jr.', '\u00a0Jr.').split(' '), first = parts.length > 1 ? parts.slice(0, -1).join(' ') : '', last = parts[parts.length - 1];
  const bar = (k, v) => `<span class="ps-r"><i>${k}</i><span class="ps-b"><span style="width:${v * 20}%"></span></span><b>${v}</b></span>`;
  return `<span class="po" style="--a:${c.a};--b:${c.b}"><span class="po-g"></span><span class="po-burst">${bloom(COL.cream, COL.cream, '#0D0B0A', 300)}</span>
   ${c.cut ? `<img class="po-cut" src="${c.cut}" alt="${c.name}">` : `<span class="po-mono">${ini(c)}</span>`}
   <span class="po-city">${c.city}</span><span class="po-mark"><i></i><i></i></span>
   <span class="po-name"><em>${first}</em><b>${last}</b></span>
   <span class="po-st">${bar('OFF', c.o)}${bar('DEF', c.d)}${bar('PLAY', c.p)}</span>
   <span class="po-ft"><span>${c.type}</span>${chip(c.best, true)}</span>${extra}</span>`;
}
function bigCard(c) { const [t, l] = tierOf(c); return `<button class="pk t-${t}" data-pick="${c.id}">${poster(c)}<span class="tier">${l}</span><span class="glare"></span></button>` }
function packs() {
  const i = S.cur;
  const fl = S.flash ? `<div class="flash">${S.flash}</div>` : ''; S.flash = null;
  return fl + `<div class="stage-h" style="--t:${TC[i]}"><span>${nm(i)} · build your five</span><b>Pack ${S.packN + 1} of 5</b><em>Pick one legend, then choose his role.</em></div>
   ${board(i, true)}${S.opening !== 'done' ? packStage() : `<div class="packs">${S.pack.map(bigCard).join('')}</div>`}
   <div class="row"><button class="link" data-act="reroll">Don’t like this pack? Open a new one (${S.rerolls[i]} left)</button></div>`;
}
function roleSheet() {
  const c = S.pack.find(x => x.id === S.pick), L = S.lineup[S.cur];
  return `<div class="sh-po">${poster(c)}</div><div class="sh-h">Where does ${c.name} play?</div><div class="list">${ROLES.filter(r => !L[r.k]).sort((a, b) => roleVal(c, b.k) - roleVal(c, a.k)).map(r =>
    `<button class="lr" data-role="${r.k}">${chip(r.k)}<span class="lr-n"><b>${r.name}</b><em>${fit(c, r.k) ? 'His best role, +2' : r.how}</em></span><span class="worth">${roleVal(c, r.k)}<em>pts</em></span></button>`).join('')}</div>
   <div class="sh-b"><button class="btn ghost" data-act="close">Pick someone else</button></div>`;
}
function built() {
  const i = S.cur, R = rating(i), other = 1 - i;
  const next = S.mode === 'online' ? 'Lock in my five' : S.mode === 'cpu' ? 'See the matchup' : i === 0 ? `Pass to ${nm(1)}` : 'See the matchup';
  return `<div class="stage-h" style="--t:${TC[i]}"><span>${nm(i)}</span><b>Your five is set</b><em>Team rating ${R.ovr}</em></div>${board(i)}
   <div class="bar"><span></span><button class="btn" data-act="builtnext">${next}</button></div>`;
}
function teamCard(i) {
  const R = rating(i);
  return `<div class="tc" style="--t:${TC[i]}"><div class="tc-h"><b>${nm(i)}</b><span class="ovr">${R.ovr}</span></div>
   <div class="tc-r"><span>Offense<b>${R.off}</b></span><span>Defense<b>${R.def}</b></span><span>Playmaking<b>${R.play}</b></span></div>
   <div class="tc-p">${ROLES.map(r => { const c = S.lineup[i][r.k]; return `<div>${face(c, 34)}<span><b>${c.name}</b><em>${r.k}</em></span></div>` }).join('')}</div></div>`;
}
function matchup() {
  return `<header class="top"><h1>The matchup</h1><p>Four quarters. Between quarters, each coach makes one call.</p></header>
   <div class="mu">${teamCard(0)}<div class="vs">vs</div>${teamCard(1)}</div><div class="bar"><span></span><button class="btn" data-act="tip">Tip off</button></div>`;
}
// ---------- the game view
const POS = [[66, 50], [80, 18], [80, 82], [88, 34], [88, 66]];           // PP, PS, SS, GG, PD spots attacking the right hoop
const ROLEORD = ['PP', 'PS', 'SS', 'GG', 'PD'];
function game() {
  const tok = i => ROLES.map(r => { const c = S.lineup[i][r.k]; return `<div class="tk t${i}" id="tk-${i}-${r.k}" title="${c.name}">${face(c, 38, TC[i])}<b class="tn">${short(c.name)}</b></div>` }).join('');
  return `<div class="sb big"><div class="sb-t"><span style="color:#F27C8A">${nm(0)}</span><b id="s0">${S.score[0]}</b></div><div class="sb-q" id="qq">Q${S.q}</div><div class="sb-t"><b id="s1">${S.score[1]}</b><span style="color:#8FA0F5">${nm(1)}</span></div></div>
   <div class="court" id="court"><svg viewBox="0 0 940 500" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="rgba(248,242,236,.55)" stroke-width="3">
    <rect x="6" y="6" width="928" height="488" rx="4"/><line x1="470" y1="6" x2="470" y2="494"/><circle cx="470" cy="250" r="62"/>
    <rect x="6" y="170" width="170" height="160"/><rect x="764" y="170" width="170" height="160"/><path d="M6 40 L80 40 A230 230 0 0 1 80 460 L6 460"/><path d="M934 40 L860 40 A230 230 0 0 0 860 460 L934 460"/></g>
    <g fill="#F8F2EC"><circle cx="46" cy="250" r="9"/><circle cx="894" cy="250" r="9"/></g></svg>
    <div class="ctr">${bloom(COL.red, COL.ball, COL.cream, 70)}</div>${tok(0)}${tok(1)}<div class="ball" id="ball"></div><div class="pop" id="pop"></div></div>
   <div class="ctl"><button class="btn ghost sm" data-act="speed">${S.speed === 1 ? 'Speed 1x' : 'Speed 4x'}</button><button class="btn ghost sm" data-act="skip">Skip to end of quarter</button></div>
   <div class="feed" id="feed">${S.feed.slice(0, 40).map(l => `<div class="fl ${l.c || ''}">${l.t}</div>`).join('')}</div>`;
}
function final() {
  const w = S.score[0] > S.score[1] ? 0 : 1, all = [0, 1].flatMap(i => players(i).map(c => ({c, i, ...(S.box[c.id] || {pts:0, ast:0, stk:0})})));
  const mvp = all.slice().sort((a, b) => (b.pts + b.ast * 1.5 + b.stk * 2) - (a.pts + a.ast * 1.5 + a.stk * 2))[0];
  const bx = i => `<div class="rs-col" style="border-top:6px solid ${TC[i]}"><h3>${nm(i)} <span>${S.score[i]}</span></h3>${all.filter(x => x.i === i).map(x =>
    `<div class="rs-l">${face(x.c, 28)}<span class="nm">${x.c.name}</span><span class="bxs">${x.pts} pts · ${x.ast} ast${x.stk ? ' · ' + x.stk + ' stl/blk' : ''}</span></div>`).join('')}</div>`;
  return `<div class="stage-h" style="--t:${TC[w]}"><span>Final</span><b>${nm(w)} ${S.mode === 'cpu' && w === 0 ? 'win' : 'wins'} ${S.score[w]}–${S.score[1 - w]}</b><em>${S.ot ? 'After overtime' : 'Four quarters'}</em></div>
   <div class="mvp">${face(mvp.c, 64, TC[mvp.i])}<div><span>Player of the game</span><b>${mvp.c.name}</b><em>${mvp.pts} points, ${mvp.ast} assists</em></div></div>
   <div class="rs">${bx(0)}${bx(1)}</div>
   <div class="xp"><svg class="xpb" viewBox="0 0 640 640" aria-hidden="true">${xpPetals(8)}</svg><div><b>XP added to your bloom</b><p>Every game, story and question fills your bloom toward real rewards. Tap the bloom at the top to see yours.</p></div></div>
   <div class="row"><button class="btn" data-act="again">Rematch</button><button class="btn ghost" data-go="title">Home</button></div>`;
}
function callSheet() {
  const i = S.calling, opts = S.callOpts;
  return `<div class="sh-h" style="color:${TC[i]}">${nm(i)}: make your call</div><p class="fine" style="margin:-6px 0 12px">End of ${S.q > 4 ? 'overtime' : 'Q' + S.q}. ${nm(0)} ${S.score[0]}, ${nm(1)} ${S.score[1]}. One call for next quarter.</p>
   <div class="list">${opts.map((o, k) => `<button class="lr" data-call="${k}"><span class="qc-ic" style="background:${o.col}">${o.ic}</span><span class="lr-n"><b>${o.t}</b><em>${o.d}</em></span></button>`).join('')}</div>`;
}
function xpPetals(n) {
  let defs = '<defs>', g = '';
  for (let i = 0; i < 8; i++) { const a0 = (-90 + i * 45) * Math.PI / 180, a1 = (-90 + (i + 1) * 45) * Math.PI / 180, R = 460, cx = 320, cy = 322;
    defs += `<clipPath id="xw${i}"><path d="M${cx} ${cy} L${(cx + R * Math.cos(a0)).toFixed(1)} ${(cy + R * Math.sin(a0)).toFixed(1)} A${R} ${R} 0 0 1 ${(cx + R * Math.cos(a1)).toFixed(1)} ${(cy + R * Math.sin(a1)).toFixed(1)} Z"/></clipPath>`;
    g += `<g clip-path="url(#xw${i})"><use href="#bloom" style="--pet:${i < n ? COL.red : '#3A332E'};--ball:${n >= 8 ? COL.ball : '#3A332E'};--seam:#1B1714"/></g>` }
  return defs + '</defs>' + g;
}
const short = n => n.replace(' Jr.', '').split(' ').slice(-1)[0];

// ---------- the pack opening: tear the foil, flip each card
const tierOf = c => ALL.indexOf(c) < 9 ? ['rose', 'HOTG honoree'] : c.o + c.d + c.p >= 12 ? ['gold', 'Hall of Famer'] : c.o + c.d + c.p >= 10 ? ['silver', 'All-Star'] : ['base', 'Legend'];
function cardBack() {
  return `<span class="cb"><span class="cb-pat"></span><span class="cb-m">${bloom('#E2B85A', '#E2B85A', '#16120F', 120)}</span><span class="cb-l">History of the Game</span></span>`;
}
function packStage() {
  return `<div class="pstage" id="pstage">
   <button class="mute" id="mute" aria-label="Sound">${MUTE ? 'Sound off' : 'Sound on'}</button>
   <div class="pack tilt" id="pack">
    <div class="pack-top" id="ptop"><span class="crimp"></span><span class="tl"><span id="tearfill"></span></span><span class="tear-tip">Swipe across to tear</span></div>
    <div class="pack-body"><span class="foil"></span><span class="pk-burst">${bloom(COL.cream, COL.cream, '#0D0B0A', 420)}</span><span class="pk-shade"></span>
     <img class="pk-lock" src="img/lockup-ondark.png" alt="History of the Game"><span class="pk-t">Legends pack</span><span class="pk-s">4 legends inside</span></div>
    <span class="crimp bot"></span></div>
   <div class="stack" id="stack">${S.pack.map((c, i) => { const [t, l] = tierOf(c);
     return `<div class="fcard t-${t}" data-i="${i}" style="--i:${i};--a:${c.a};--b:${c.b}"><div class="fin"><div class="fface fback">${cardBack()}</div><div class="fface ffront">${poster(c)}</div></div><span class="tier">${l}</span></div>` }).join('')}</div>
   <div class="burst" id="burst"></div></div>
   <p class="hint" id="hint">Swipe across the top of the pack to tear it open</p>
   <div class="row center"><button class="btn ghost sm" id="tapopen">Tap to open</button></div>`;
}
// sound: made on the fly with Web Audio, nothing to download
let AC = null;
const ac = () => { if (MUTE) return null; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume() } catch (e) { AC = null } return AC };
function noise(dur, f0, f1, vol) { const a = ac(); if (!a) return; const n = a.createBufferSource(), buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); n.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(f0, a.currentTime); f.frequency.exponentialRampToValueAtTime(f1, a.currentTime + dur);
  const g = a.createGain(); g.gain.value = vol; n.connect(f).connect(g).connect(a.destination); n.start() }
function chime(notes, vol = .08) { const a = ac(); if (!a) return; notes.forEach((hz, k) => { const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + k * .07;
  o.type = 'triangle'; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .7); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .75) }) }
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p) } catch (e) {} };
// tilt and foil glare that follow the finger or the mouse
function tilt(el) {
  const mv = e => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--rx', ((.5 - y) * 16).toFixed(1) + 'deg'); el.style.setProperty('--ry', ((x - .5) * 18).toFixed(1) + 'deg');
    el.style.setProperty('--mx', (x * 100).toFixed(0) + '%'); el.style.setProperty('--my', (y * 100).toFixed(0) + '%') };
  el.addEventListener('pointermove', mv); el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg') });
}
function mountPack() {
  const pack = $('pack'), top = $('ptop'); if (!pack) return;
  tilt(pack);
  let down = false, x0 = 0, prog = 0, last = 0;
  top.addEventListener('pointerdown', e => { down = true; x0 = e.clientX; top.setPointerCapture(e.pointerId); ac() });
  top.addEventListener('pointermove', e => { if (!down) return; const w = top.getBoundingClientRect().width;
    const p = Math.min(1, Math.abs(e.clientX - x0) / (w * .7)); if (p > prog) { prog = p; $('tearfill').style.width = (prog * 100) + '%'; pack.style.setProperty('--tear', prog);
      if (prog - last > .08) { last = prog; noise(.09, 2400, 900, .12); buzz(6) } }
    if (prog >= 1) { down = false; openIt() } });
  top.addEventListener('pointerup', () => { down = false });
  $('tapopen').onclick = openIt;
  $('mute').onclick = () => { MUTE = !MUTE; try { localStorage.setItem('hotg-mute', MUTE ? '1' : '') } catch (e) {} $('mute').textContent = MUTE ? 'Sound off' : 'Sound on' };
  $('stack').addEventListener('click', revealNext);
}
function openIt() {
  if (S.opened) return; S.opened = true; xp(5, 'Pack opened');
  const pack = $('pack'), stage = $('pstage');
  noise(.35, 3000, 500, .22); buzz([18, 30, 24]);
  pack.classList.add('torn'); $('tapopen').style.visibility = 'hidden';
  setTimeout(() => { stage.classList.add('dealt'); $('hint').textContent = 'Tap the stack to flip each card'; noise(.25, 600, 300, .08) }, 620);
}
function revealNext() {
  if (!S.opened || S.revealing) return;
  const k = S.revealed || 0, cards = [...document.querySelectorAll('.fcard')], el = cards[3 - k]; if (!el) return;
  S.revealing = true;
  const c = S.pack[+el.dataset.i], [t] = tierOf(c);
  el.classList.add('flip'); noise(.16, 900, 2600, .07); buzz(t === 'base' ? 10 : t === 'silver' ? [12, 40, 12] : [20, 40, 20, 40, 40]);
  setTimeout(() => { petals(t); chime(t === 'gold' ? [523, 659, 784, 1047] : t === 'rose' ? [587, 740, 880, 1175] : t === 'silver' ? [523, 659, 784] : [440, 554], t === 'base' ? .05 : .09) }, 260);
  setTimeout(() => { el.classList.add('laid'); el.style.setProperty('--slot', k); S.revealed = k + 1; S.revealing = false;
    if (S.revealed >= 4) { $('hint').textContent = 'All four are out'; setTimeout(() => { S.opening = 'done'; S.keep = true; render() }, 1100) } }, 1250);
}
function petals(t) {
  const b = $('burst'); if (!b) return; const col = t === 'gold' ? ['#F5C400', '#FFE7A8', '#D9AE4E'] : t === 'rose' ? ['#D7263D', '#F05A6C', '#F8F2EC'] : t === 'silver' ? ['#E8ECF2', '#AEB6C2', '#F8F2EC'] : ['#F8F2EC', '#D7263D'];
  const n = t === 'base' ? 10 : 22;
  for (let k = 0; k < n; k++) { const p = document.createElement('span'); p.className = 'pt'; const ang = Math.random() * Math.PI * 2, d = 120 + Math.random() * (t === 'base' ? 120 : 260);
    p.style.setProperty('--dx', (Math.cos(ang) * d).toFixed(0) + 'px'); p.style.setProperty('--dy', (Math.sin(ang) * d).toFixed(0) + 'px'); p.style.setProperty('--r', (Math.random() * 540 - 270).toFixed(0) + 'deg');
    p.innerHTML = bloom(col[k % col.length], col[(k + 1) % col.length], 'transparent', 10 + Math.random() * 18); b.appendChild(p); setTimeout(() => p.remove(), 1300) }
  b.classList.remove('glow', 'g-gold', 'g-rose', 'g-silver'); void b.offsetWidth; b.classList.add('glow', 'g-' + t);
}

// ---------- packs
function openPack() {
  const free = ALL.filter(c => !S.used.has(c.id) && (!S.mine || S.mine.has(c.id)));
  const baron = shuffle(free.filter(c => ALL.indexOf(c) < 9)), rest = shuffle(free.filter(c => ALL.indexOf(c) >= 9));
  S.pack = shuffle([...(Math.random() < .6 && baron.length ? [baron[0]] : []), ...rest]).slice(0, 4);
  S.opening = 'sealed'; S.opened = false; S.revealed = 0; S.revealing = false;
}
function place(c, r) { S.lineup[S.cur][r] = c; S.used.add(c.id); S.packN += 1; S.pick = null; S.sheet = null;
  if (S.packN >= 5) { S.screen = 'built'; return } openPack(); S.flash = `${c.name} is your ${ROLE[r].name.toLowerCase()}.` }
function cpuBuild() {
  const L = S.lineup[1];
  for (let n = 0; n < 5; n++) { openPack();
    let best = null, bv = -1; S.pack.forEach(c => ROLES.forEach(r => { if (L[r.k]) return; const v = roleVal(c, r.k); if (v > bv) { bv = v; best = [c, r.k] } }));
    L[best[1]] = best[0]; S.used.add(best[0].id) }
}

// ---------- the sim
const wpick = (arr, w) => { const t = arr.reduce((a, x) => a + w(x), 0); let r = R() * t; for (const x of arr) { r -= w(x); if (r <= 0) return x } return arr[arr.length - 1] };
const SHOOTW = {PS:2, SS:1.6, PP:1.2, GG:1, PD:.7};
const isShooter = c => /Shooter|Sixth|Scorer|Slasher|Combo|Wing/.test(c.type);
function possession(o) {
  const d = 1 - o, L = S.lineup[o], D = S.lineup[d], M = S.mods[o], DM = S.mods[d];
  const off = ROLES.map(r => ({c:L[r.k], r:r.k})), def = ROLES.map(r => ({c:D[r.k], r:r.k}));
  const defAvg = def.reduce((a, x) => a + x.c.d, 0) / 5 + (fit(D.PD, 'PD') ? .3 : 0);
  const ev = {o, steps:[]};
  const pp = L.PP;
  if (R() < .09 + (defAvg - 3) * .03) { const thief = wpick(def, x => x.c.d * (x.r === 'PD' ? 2 : 1)).c, loser = wpick(off, x => 6 - x.c.p).c;
    bx(thief).stk++; ev.kind = 'to'; ev.from = loser; ev.thief = thief; ev.t = `${thief.name} picks off ${short(loser.name)}`; return ev }
  const sh = wpick(off, x => x.c.o * SHOOTW[x.r] * (fit(x.c, x.r) ? 1.25 : 1) * (M.boost === x.c.id ? 1.35 : 1));
  const three = R() < (isShooter(sh.c) ? .38 : .18);
  let p = .47 + (sh.c.o - 3) * .055 - (defAvg - 3) * .045 + (fit(sh.c, sh.r) ? .04 : 0) + (M.hot ? .04 : 0) - (DM.lock === sh.c.id ? .12 : 0) - (three ? .11 : 0);
  p = Math.max(.18, Math.min(.72, p));
  const made = R() < p, passer = sh.c !== pp && R() < .62 ? (R() < .6 ? pp : wpick(off.filter(x => x.c !== sh.c), x => x.c.p).c) : null;
  ev.kind = made ? 'make' : 'miss'; ev.sh = sh.c; ev.passer = passer; ev.pts = made ? (three ? 3 : 2) : 0;
  if (made) { bx(sh.c).pts += ev.pts; if (passer) bx(passer).ast++;
    ev.t = `${sh.c.name} ${three ? 'drains a three' : ['scores inside', 'hits the pull-up', 'finishes at the rim', 'knocks down the jumper'][Math.floor(R() * 4)]}${passer ? `, assist ${short(passer.name)}` : ''}`; }
  else { const blk = !three && R() < .12 ? wpick(def, x => x.c.d).c : null; if (blk) bx(blk).stk++;
    ev.t = blk ? `${blk.name} blocks ${short(sh.c.name)}` : `${sh.c.name} misses ${three ? 'from three' : 'the jumper'}`; ev.blk = blk;
    if (R() < .26) { const reb = wpick(off, x => x.c.d + (x.r === 'GG' || x.r === 'PD' ? 2 : 0)).c; ev.t += `. ${short(reb.name)} with the offensive board`; ev.again = true } }
  return ev;
}
const bx = c => S.box[c.id] || (S.box[c.id] = {pts:0, ast:0, stk:0});

// ---------- animation
let timer = null;
const $ = id => document.getElementById(id);
function spot(i, r, attackingRight, onD) {
  const [x, y] = POS[ROLEORD.indexOf(r)]; const xx = onD ? x + 5 : x;
  return attackingRight ? [xx, y] : [100 - xx, y];
}
function setTokens(o) {
  ROLES.forEach(r => { [0, 1].forEach(i => { const el = $(`tk-${i}-${r.k}`); if (!el) return; const right = o === 0;
    const [x, y] = spot(i, r.k, right, i !== o); el.style.left = x + '%'; el.style.top = y + '%' }) });
}
function ballTo(x, y) { const b = $('ball'); if (b) { b.style.left = x + '%'; b.style.top = y + '%' } }
function tokPos(i, c) { const r = Object.keys(S.lineup[i]).find(k => S.lineup[i][k] === c); const el = $(`tk-${i}-${r}`); return el ? [parseFloat(el.style.left), parseFloat(el.style.top)] : [50, 50] }
function pop(txt, x, y, col) { const p = $('pop'); if (!p) return; p.textContent = txt; p.style.left = x + '%'; p.style.top = y + '%'; p.style.background = col; p.classList.remove('on'); void p.offsetWidth; p.classList.add('on') }
function feed(t, c) { S.feed.unshift({t, c}); const f = $('feed'); if (f) { const d = document.createElement('div'); d.className = 'fl ' + (c || ''); d.textContent = t; f.prepend(d); while (f.children.length > 40) f.lastChild.remove() } }
function mountGame() { setTokens(S.poss % 2); const h = S.poss % 2 === 0 ? [94, 50] : [6, 50]; ballTo(50, 50); if (S.running) loop() }
const QPOSS = 40;
function step() {
  const o = S.poss % 2, ev = possession(o), dt = S.speed === 1 ? 1 : .25, hoop = o === 0 ? [95, 50] : [5, 50];
  if (ev.kind === 'make') S.score[o] += ev.pts; if (!ev.again) S.poss++; S.qposs++;
  const sc = S.score.slice();
  setTokens(o);
  const seq = [];
  if (ev.kind === 'to') { seq.push(() => ballTo(...tokPos(o, ev.from))); seq.push(() => { ballTo(...tokPos(1 - o, ev.thief)); pop('Steal', ...tokPos(1 - o, ev.thief), TC[1 - o]); feed(ev.t, 'd' + (1 - o)) }) }
  else {
    seq.push(() => ballTo(...tokPos(o, ev.passer || ev.sh)));
    if (ev.passer) seq.push(() => ballTo(...tokPos(o, ev.sh)));
    seq.push(() => { ballTo(...hoop); if (ev.kind === 'make') { $('s' + o).textContent = sc[o]; pop('+' + ev.pts, hoop[0] + (o ? 4 : -4), 38, TC[o]); feed(`${ev.t}. ${sc[0]}–${sc[1]}`, 'o' + o) }
      else { if (ev.blk) pop('Block', ...hoop, TC[1 - o]); feed(ev.t, '') } });
  }
  let k = 0; const run = () => { if (!S.running) return; if (k < seq.length) { seq[k++](); timer = setTimeout(run, 380 * dt) } else timer = setTimeout(tick, 260 * dt) };
  run();
}
function tick() {
  if (!S.running) return;
  if (S.qposs >= QPOSS) return endQuarter();
  step();
}
function loop() { clearTimeout(timer); tick() }
function endQuarter() {
  S.running = false; S.mods = [{}, {}];
  const last = S.q >= 4 && S.score[0] !== S.score[1];
  feed(`End of ${S.q > 4 ? 'overtime' : 'Q' + S.q}: ${nm(0)} ${S.score[0]}, ${nm(1)} ${S.score[1]}`, 'qe');
  if (last) { S.screen = 'final'; const me = S.mode === 'online' ? S.me : 0, won = S.score[me] > S.score[1 - me];
    xp(S.mode === 'pp' ? 100 : won ? 150 : 75, S.mode === 'pp' ? 'Game played' : won ? 'Game won' : 'Game played'); return setTimeout(render, 900) }
  if (S.q >= 4) S.ot = true;
  S.calling = S.mode === 'online' ? S.me : 0; S.callOpts = calls(S.calling); S.sheet = callSheet; S.keep = true; setTimeout(render, 700);
}
function calls(i) {
  const L = S.lineup[i], O = S.lineup[1 - i];
  const star = players(i).slice().sort((a, b) => b.o - a.o)[0], theirs = players(1 - i).slice().sort((a, b) => b.o - a.o)[0];
  return [{t:`Feed ${star.name}`, d:'He gets more shots and hits more of them next quarter.', ic:'↑', col:COL.red, f:m => m.boost = star.id},
    {t:`Lock down ${theirs.name}`, d:'Your defense sticks to their best scorer next quarter.', ic:'■', col:COL.blue, f:(m, mo) => mo.lock = theirs.id},
    {t:'Run your offense', d:'Better looks for the whole team next quarter.', ic:'●', col:COL.green, f:m => m.hot = 1}];
}
function nextQuarter() { S.q += 1; S.qposs = 0; S.sheet = null; S.running = true; S.screen = 'game'; feed(S.q > 4 ? 'Overtime' : `Quarter ${S.q}`, 'qe'); render() }

// ---------- online: two phones, one game. The server only stores names, lineups and calls; both phones run the same seeded game.
const API = '/api/hotg-room';
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
function R() { return S.rng ? S.rng() : Math.random() }
let poller = null;
const stopPoll = () => { clearInterval(poller); poller = null };
const startPoll = fn => { stopPoll(); fn(); poller = setInterval(fn, 1500) };
const saved = () => { try { return localStorage.getItem('hotg-name') || '' } catch (e) { return '' } };
const save = n => { try { localStorage.setItem('hotg-name', n) } catch (e) {} };
async function api(body) {
  const r = await fetch(API, {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(body)});
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'error'), {data:j}); return j;
}
const room = async () => { const r = await fetch(`${API}?code=${S.code}`, {cache:'no-store'}); if (!r.ok) throw new Error('lost'); return r.json() };
function setMeta(meta) {
  S.seed = meta.seed; S.names = meta.names.map(n => n ? cleanName(n) : null);
  const order = shuffleSeeded(ALL.map(c => c.id), mulberry(meta.seed + 7));
  S.mine = new Set(order.filter((_, k) => k % 2 === S.me));
}
function shuffleSeeded(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
function online() {
  const join = S.joinCode || '';
  return `<header class="top"><h1>Play a friend online</h1><p>Each of you plays on your own phone.</p></header>
   <label class="fld"><span>Your name</span><input id="nm" maxlength="16" placeholder="Jack" value="${saved()}" autocomplete="nickname"></label>
   ${S.err ? `<p class="err">${S.err}</p>` : ''}
   ${join ? `<div class="row"><button class="btn" data-act="join">Join game ${join}</button></div>` :
   `<div class="row"><button class="btn" data-act="create">Start a game</button></div>
    <p class="fine">You’ll get a link to text your friend.</p>
    <div class="or"><span>or join with a code</span></div>
    <label class="fld"><span>Game code</span><input id="cd" maxlength="4" placeholder="ABCD" autocapitalize="characters" style="text-transform:uppercase"></label>
    <div class="row"><button class="btn ghost" data-act="join">Join game</button></div>`}`;
}
function lobby() {
  const link = location.origin + location.pathname + '?join=' + S.code;
  return `<div class="stage-h" style="--t:${TC[0]}"><span>Game ${S.code}</span><b>Send this to your friend</b><em>The game starts when they join.</em></div>
   <div class="code">${S.code}</div><div class="linkbox">${link}</div>
   <div class="row"><button class="btn" data-act="share">Text the link</button><button class="btn ghost" data-act="copy">Copy link</button></div>
   <p class="wait"><i></i>Waiting for your friend to join</p>`;
}
function waiting() { return `<div class="stage-h" style="--t:${TC[S.me]}"><span>Game ${S.code}</span><b>${S.waitTitle}</b><em>${S.waitSub || ''}</em></div><p class="wait"><i></i>${S.waitLine}</p>` }
async function createGame() {
  const name = cleanName(document.getElementById('nm').value); if (!name) { S.err = 'Add your name first.'; return render() } save(name);
  try { const j = await api({op:'create', name}); S.code = j.code; S.me = 0; S.cur = 0; setMeta(j.meta); S.err = null; S.screen = 'lobby'; render();
    startPoll(async () => { const r = await room(); if (r.meta.names[1]) { stopPoll(); setMeta(r.meta); startDraft() } });
  } catch (e) { S.err = 'Couldn’t start a game. Check your connection and try again.'; render() }
}
async function joinGame() {
  const name = cleanName(document.getElementById('nm').value), cd = (S.joinCode || (document.getElementById('cd') || {}).value || '').toUpperCase().trim();
  if (!name) { S.err = 'Add your name first.'; return render() } if (!/^[A-Z]{4}$/.test(cd)) { S.err = 'Game codes are four letters.'; return render() } save(name);
  try { const j = await api({op:'join', code:cd, name}); S.code = cd; S.me = 1; S.cur = 1; setMeta(j.meta); S.err = null; history.replaceState(null, '', location.pathname); startDraft() }
  catch (e) { S.err = e.message === 'full' ? 'That game already has two coaches.' : e.message === 'no such game' ? 'No game with that code.' : 'Couldn’t join. Check your connection.'; render() }
}
function startDraft() { S.rerolls = [2, 2]; S.packN = 0; S.screen = 'packs'; openPack(); S.flash = `You’re playing ${nm(1 - S.me)}. Build your five.`; render() }
async function sendLineup() {
  const L = S.lineup[S.me], ids = Object.fromEntries(ROLES.map(r => [r.k, L[r.k].id]));
  S.screen = 'waiting'; S.waitTitle = 'Your five is in'; S.waitSub = `Game ${S.code}`; S.waitLine = `Waiting for ${nm(1 - S.me)} to finish drafting`; render();
  try { await api({op:'lineup', code:S.code, p:S.me, lineup:ids}) } catch (e) { S.waitLine = 'Couldn’t send your five. Retrying…' }
  startPoll(async () => { const r = await room(); const o = r['l' + (1 - S.me)]; if (!r['l' + S.me]) api({op:'lineup', code:S.code, p:S.me, lineup:ids}).catch(() => {});
    if (o) { stopPoll(); const L2 = {}; ROLES.forEach(x => L2[x.k] = ALL.find(c => c.id === o[x.k])); if (ROLES.some(x => !L2[x.k])) return; S.lineup[1 - S.me] = L2; S.screen = 'matchup'; render() } });
}
async function onlineCall(k) {
  const q = S.q, me = S.me;
  S.sheet = () => `<div class="sh-h">Call made</div><p class="wait"><i></i>Waiting for ${nm(1 - me)}’s call</p>`; S.keep = true; render();
  api({op:'call', code:S.code, p:me, q, k}).catch(() => {});
  startPoll(async () => { const r = await room(); const a = r.calls[`${q}-0`], b = r.calls[`${q}-1`];
    if (r.calls[`${q}-${me}`] === undefined) api({op:'call', code:S.code, p:me, q, k}).catch(() => {});
    if (a === undefined || b === undefined) return; stopPoll();
    [a, b].forEach((kk, i) => { const o = calls(i)[kk]; o.f(S.mods[i], S.mods[1 - i]); feed(`${nm(i)}: ${o.t}`, 'c' + i) });
    nextQuarter() });
}
async function share() {
  const link = location.origin + location.pathname + '?join=' + S.code, text = `Play me in the HOTG Legends Fantasy Game. Code ${S.code}: ${link}`;
  if (navigator.share) { try { await navigator.share({title:'HOTG Legends Fantasy Game', text, url:link}); return } catch (e) {} }
  copy(link);
}
function copy(t) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { S.flash = 'Link copied.'; }).catch(() => { S.flash = 'Copy the link above.' }).finally(() => { const f = document.createElement('div'); f.className = 'flash'; f.textContent = S.flash; app.prepend(f); setTimeout(() => f.remove(), 2200); S.flash = null }) }

// ---------- input
app.addEventListener('click', e => {
  const t = s => e.target.closest(s);
  const mode = t('[data-mode]'), go = t('[data-go]'), act = t('[data-act]');
  if (mode) { if (mode.dataset.mode === 'online') { stopPoll(); S = fresh('online'); S.screen = 'online'; return render() } S = fresh(mode.dataset.mode); S.rerolls = [2, 2]; S.screen = 'packs'; openPack(); return render() }
  if (go) { S.running = false; clearTimeout(timer); S.screen = go.dataset.go; S.sheet = null; return render() }
  if (act) return action(act.dataset.act);
  const pk = t('[data-pick]'); if (pk) { S.pick = pk.dataset.pick; S.sheet = roleSheet; S.keep = true; return render() }
  const ro = t('[data-role]'); if (ro) { place(S.pack.find(x => x.id === S.pick), ro.dataset.role); return render() }
  const cl = t('[data-call]'); if (cl && S.mode === 'online') return onlineCall(+cl.dataset.call);
  if (cl) { const o = S.callOpts[+cl.dataset.call], i = S.calling; o.f(S.mods[i], S.mods[1 - i]); feed(`${nm(i)}: ${o.t}`, 'c' + i);
    if (S.mode === 'pp' && i === 0) { S.calling = 1; S.callOpts = calls(1); S.keep = true; return render() }
    if (S.mode === 'cpu') { const c = calls(1)[rnd(3)]; c.f(S.mods[1], S.mods[0]); feed(`${nm(1)}: ${c.t}`, 'c1') }
    return nextQuarter() }
});
function action(a) {
  if (a === 'create') return createGame();
  if (a === 'join') return joinGame();
  if (a === 'share') return share();
  if (a === 'copy') return copy(location.origin + location.pathname + '?join=' + S.code);
  if (a === 'close') { if (S.screen === 'game') return; S.sheet = null; S.keep = true }
  else if (a === 'reroll') { if (S.rerolls[S.cur] > 0) { S.rerolls[S.cur]--; openPack() } S.keep = true }
  else if (a === 'builtnext') {
    if (S.mode === 'online') return sendLineup();
    if (S.mode === 'cpu') { cpuBuild(); S.screen = 'matchup' }
    else if (S.cur === 0) { S.cur = 1; S.packN = 0; openPack(); S.screen = 'packs' } else S.screen = 'matchup' }
  else if (a === 'tip') { if (S.mode === 'online') S.rng = mulberry(S.seed); S.screen = 'game'; S.q = 1; S.poss = 0; S.qposs = 0; S.running = true; feed('Tip-off. Quarter 1', 'qe') }
  else if (a === 'speed') { S.speed = S.speed === 1 ? 4 : 1; const b = e => 0; document.querySelector('[data-act=speed]').textContent = S.speed === 1 ? 'Speed 1x' : 'Speed 4x'; return }
  else if (a === 'skip') { clearTimeout(timer); while (S.qposs < QPOSS) { const o = S.poss % 2, ev = possession(o); if (ev.kind === 'make') S.score[o] += ev.pts; feed(ev.kind === 'make' ? `${ev.t}. ${S.score[0]}–${S.score[1]}` : ev.t, ev.kind === 'make' ? 'o' + o : ''); if (!ev.again) S.poss++; S.qposs++ }
    ['s0', 's1'].forEach((id, i) => { const el = $(id); if (el) el.textContent = S.score[i] }); S.running = true; return endQuarter() }
  else if (a === 'again') { if (S.mode === 'online') { stopPoll(); S = fresh('online'); S.screen = 'online'; return render() } const m = S.mode; S = fresh(m); S.rerolls = [2, 2]; S.screen = 'packs'; openPack() }
  render();
}
const jc = new URLSearchParams(location.search).get('join');
if (jc && /^[A-Za-z]{4}$/.test(jc)) { S = fresh('online'); S.joinCode = jc.toUpperCase(); S.screen = 'online' }
render();
window.__hotg = {get S() { return S }, action, render};
window.HOTG_ALL = ALL;
})();
