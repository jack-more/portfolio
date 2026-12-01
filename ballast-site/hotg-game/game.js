// HOTG Legends Fantasy Game, digital prototype. Two players on one device (pass and play), or one player against the computer.
// Flow follows Baron's quick-start cards: build your 8, draw a scenario, start your 5, draw 4, coach, lock, score, four quarters, ties go to overtime.
// Player ratings and the scoring numbers are demo values until Baron's card list and rulebook arrive. No player images are used.
(() => {
const app = document.querySelector('#app');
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
const P = (name, city, type, o, d, p, best, face) => ({id:name.replace(/\W/g, ''), name, city, type, o, d, p, best, face, a:CITY[city][0], b:CITY[city][1]});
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

// ---------- scenarios (one shared, drawn before tip-off)
const SCEN = [
  {t:'Playoff intensity', d:'Defense travels. Every defender’s stop counts double.', mod:{stop:2}},
  {t:'Run and gun', d:'Fast pace. Playmakers and secondary scorers get +2.', mod:{pp:2, ss:2}},
  {t:'Home crowd', d:'The building is loud. The team that’s behind gets +4 each quarter.', mod:{trail:4}},
  {t:'Rivalry night', d:'Big games make big moments. Every Moment is worth +2 more.', mod:{moment:2}},
  {t:'Shootout', d:'Shooters cook. A primary scorer in their best role gets +4 instead of +2.', mod:{psfit:2}},
  {t:'Back-to-back', d:'Tired legs. Bench players recover 2 energy instead of 1.', mod:{rest:2}}];

// ---------- quarter deck
const DECK = [
  ...Array(5).fill({k:'boost', t:'Boost', d:'+3 to one active player this quarter.', target:'any'}),
  ...Array(3).fill({k:'energy', t:'Second wind', d:'+1 energy to one player.', target:'any'}),
  ...Array(2).fill({k:'timeout', t:'Timeout', d:'+1 energy to your whole active five.', target:'none'}),
  {k:'moment', role:'PS', t:'Buzzer beater', d:'Moment: +6 to your primary scorer.', target:'none'},
  {k:'moment', role:'SS', t:'And-one', d:'Moment: +5 to your secondary scorer.', target:'none'},
  {k:'moment', role:'PP', t:'No-look dime', d:'Moment: +6 to your primary playmaker.', target:'none'},
  {k:'moment', role:'PD', t:'Chase-down block', d:'Moment: +5 to your primary defender, and +2 stop.', target:'none'},
  {k:'moment', role:'GG', t:'Hustle play', d:'Moment: +5 to your glue guy.', target:'none'},
  ...Array(2).fill({k:'mboost', t:'Moment boost', d:'+3 to an active Moment. Only this can stack on a Moment.', target:'none'})];
const SNAKE = [0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0];

// ---------- state
let S;
const team = () => ({team:[], roles:{}, hand:[], played:[], energy:{}});
const fresh = (mode = 'pp') => ({mode, screen:'title', pool:drawPool(), pick:0, owner:{}, scen:null, q:0, score:[0, 0], T:[team(), team()], cur:0,
  sel:null, pending:null, last:null, after:null});
S = fresh();
const NAMES = () => S.mode === 'cpu' ? ['You', 'CPU'] : ['Player 1', 'Player 2'];
const me = () => S.T[S.cur], nm = i => NAMES()[i];

// ---------- view helpers
const chip = (k, small) => `<i class="chip ${small ? 'sm' : ''}" data-k="${k}">${k}</i>`;
const pips = e => `<span class="pips">${[0, 1, 2].map(i => `<i class="${i < e ? 'on' : ''}"></i>`).join('')}<b>${e}</b></span>`;
const short = n => n.split(' ').slice(-1)[0];
function card(c, o = {}) {
  const e = o.energy ?? null, role = o.role ? chip(o.role, true) : '', own = o.own ? `<span class="own o${o.own - 1}">${o.ownName}</span>` : '';
  return `<button class="card ${o.cls || ''}" data-id="${c.id}" style="--a:${c.a};--b:${c.b}" ${o.dis ? 'disabled' : ''}>${own}
   <span class="c-top"><span class="c-city">${bloom(c.b, c.b, c.a, 26)}</span><span class="c-name"><b>${c.name}</b><em>${c.city}</em></span>${role}</span>
   <span class="c-art">${c.face ? `<img class="face" src="${c.face}" alt="${c.name}" loading="lazy">` : `<span class="mono">${bloom(c.a, COL.ball, COL.cream, 70, 'big')}<em>${c.name.split(' ').map(w => w[0]).join('')}</em></span>`}<span class="c-type">${c.type}</span></span>
   <span class="c-stats"><span><em>Off</em><b>${c.o}</b></span><span><em>Def</em><b>${c.d}</b></span><span><em>Play</em><b>${c.p}</b></span></span>
   <span class="c-foot"><span>Best as ${c.best}</span>${e === null ? '' : pips(e)}</span></button>`;
}
const qlabel = q => ({moment:'Moment', mboost:'Moment boost', energy:'Energy', timeout:'Timeout', boost:'Boost'})[q.k];
const qcard = (q, i, o = {}) => `<button class="qc qc-${q.k} ${o.cls || ''}" data-i="${i}" ${o.dis ? 'disabled' : ''}><span class="qc-t">${qlabel(q)}</span><b>${q.t}</b><span>${q.d}</span></button>`;
const qname = () => S.q > 4 ? 'OT' : 'Q' + Math.max(1, S.q);
const scoreboard = () => `<div class="sb"><div class="sb-t"><span>${nm(0)}</span><b>${S.score[0]}</b></div><div class="sb-q">${qname()}</div><div class="sb-t"><b>${S.score[1]}</b><span>${nm(1)}</span></div></div>`;
const head = (t, sub) => `<header class="top">${bloom(COL.red, COL.ball, COL.cream, 34)}<div><h1>${t}</h1>${sub ? `<p>${sub}</p>` : ''}</div></header>`;
const whose = () => S.mode === 'pp' ? `<span class="who o${S.cur}">${nm(S.cur)}</span>` : '';

// ---------- screens
function render() { app.innerHTML = ({title, how, draft, scenario, handoff, lineup, coach, result, end})[S.screen](); window.scrollTo(0, 0) }
function title() {
  return `<section class="title"><img class="t-lock" src="img/lockup-crop.png" alt="History of the Game">
   <div class="hero"><img class="hero-ball" src="img/ball-a.jpg" alt="The HOTG ball">
    <div class="hero-copy"><span class="hero-tag">Starter set · two coaches</span><h1>Legends<br>Fantasy Game</h1>
     <p>Draft your eight from 58 legends, start your five and outscore each other over four quarters.</p>
     <div class="row"><button class="btn cream" data-mode="pp">Play a friend</button><button class="btn ghost-c" data-mode="cpu">Play the computer</button></div>
     <button class="link-c" data-go="how">How it works</button></div></div>
   <p class="fine">Digital prototype · demo ratings and scoring · rules from Baron’s quick start</p></section>`;
}
function how() {
  const steps = [['Build your 8', 'Take turns drafting legends until each coach has eight. Everyone starts at 3 energy.'], ['Draw a scenario', 'One shared scenario changes the game before tip-off.'],
    ['Start your 5', 'Field five, bench three. Give each starter a role: PS, SS, PP, PD and GG.'], ['Draw 4', 'Each quarter each coach draws four cards and can play two.'],
    ['Lock and score', 'Both coaches lock their five. Starters score from their role, then lose 1 energy; the bench gets 1 back.'], ['Four quarters', 'Highest score wins. A tie goes to overtime.']];
  return head('How it works') + `<ol class="steps">${steps.map((s, i) => `<li><span class="bul b${i % 4}">${i + 1}</span><div><b>${s[0]}</b><p>${s[1]}</p></div></li>`).join('')}</ol>
   <div class="roles">${ROLES.map(r => `<div>${chip(r.k)}<span><b>${r.name}</b>${r.how}. +2 in the card’s best role. Half value at 0 energy.</span></div>`).join('')}</div>
   <p class="fine">With a friend, pass the phone when asked so each coach sets a lineup and plays cards in private. Role meanings, ratings and scoring are stand-ins until Baron’s rulebook and card list.</p>
   <div class="row"><button class="btn" data-mode="pp">Play a friend</button><button class="btn ghost" data-mode="cpu">Play the computer</button></div>`;
}
function draft() {
  const done = S.pick >= 16, who = SNAKE[S.pick];
  const sub = done ? 'Both rosters are set.' : `${nm(who)} ${S.mode === 'cpu' && who === 0 ? 'pick' : 'picks'} next · pick ${S.pick + 1} of 16`;
  return head('Build your 8', sub) + `<div class="drafted">${[0, 1].map(i => `<div><span class="own o${i}">${nm(i)}</span><b>${S.T[i].team.length} / 8</b></div>`).join('')}</div>
   <div class="grid">${S.pool.map(c => { const o = S.owner[c.id]; return card(c, {cls:o !== undefined ? 'taken' : '', dis:done || o !== undefined, own:o !== undefined ? o + 1 : 0, ownName:o !== undefined ? nm(o) : ''}) }).join('')}</div>
   <div class="bar"><span>${done ? 'Draft complete' : nm(who) + ' on the clock'}</span><button class="btn" data-act="draftdone" ${done ? '' : 'disabled'}>Draw the scenario</button></div>`;
}
function scenario() {
  return head('The scenario', 'Drawn before tip-off. It applies to both teams.') +
   `<div class="scen"><img src="img/board-hoop.jpg" alt=""><div><span class="tag">Scenario</span><h2>${S.scen.t}</h2><p>${S.scen.d}</p></div></div>
   <div class="row"><button class="btn" data-act="startq">Start your 5</button></div>`;
}
function handoff() {
  return `<section class="hand-off">${bloom(COL.red, COL.ball, COL.cream, 96)}<h1>Pass to ${nm(S.cur)}</h1><p>${nm(1 - S.cur)}, no peeking. ${S.after === 'lineup' ? 'Set your five in private.' : 'Play your cards in private.'}</p>
   <button class="btn" data-act="ready">I’m ${nm(S.cur)}</button></section>`;
}
function lineup() {
  const T = me(), need = ROLES.filter(r => !T.roles[r.k]);
  return head(`${S.q > 4 ? 'Overtime' : 'Quarter ' + S.q}: start your 5`, 'Tap a player, then tap a role. Tap a filled role to clear it.') + whose() + scoreboard() +
   `<div class="slots">${ROLES.map(r => { const id = T.roles[r.k], c = id && T.team.find(x => x.id === id);
     return `<button class="slot ${c ? 'full' : ''}" data-role="${r.k}">${chip(r.k)}<span>${c ? `<b>${c.name}</b><em>${r.name} · worth ${val(c, r.k, T)}</em>` : `<b>${r.name}</b><em>Empty</em>`}</span></button>` }).join('')}</div>
   <h3 class="sub">Your eight</h3><div class="grid">${T.team.map(c => { const r = roleOf(T, c.id);
     return card(c, {energy:T.energy[c.id], role:r, cls:(S.sel === c.id ? 'sel' : '') + (r ? ' active' : ' bench')}) }).join('')}</div>
   <div class="bar"><button class="btn ghost" data-act="auto">Best lineup</button><button class="btn" data-act="lineupdone" ${need.length ? 'disabled' : ''}>Coach the quarter</button></div>`;
}
function coach() {
  const T = me(), left = 2 - T.played.length;
  return head(`${S.q > 4 ? 'Overtime' : 'Quarter ' + S.q}: coach`, S.pending ? 'Now tap one of your starters for that card.' : (left ? `Play up to ${left} card${left === 1 ? '' : 's'}, then lock your 5.` : 'Both cards played. Lock your 5.')) + whose() + scoreboard() +
   `<div class="scen-mini"><span class="tag">Scenario</span><b>${S.scen.t}</b><span>${S.scen.d}</span></div>
   <h3 class="sub">Your hand</h3><div class="hand">${T.hand.map((q, i) => qcard(q, i, {cls:S.pending && S.pending.i === i ? 'sel' : '', dis:!left || !playable(T, q)})).join('')}</div>
   ${T.played.length ? `<h3 class="sub">Played</h3><div class="played">${T.played.map(p => `<span>${p.t}${p.on ? ' → ' + p.on : ''}</span>`).join('')}</div>` : ''}
   <h3 class="sub">Your five</h3><div class="grid five">${ROLES.map(r => { const c = T.team.find(x => x.id === T.roles[r.k]); return card(c, {energy:T.energy[c.id], role:r.k, cls:S.pending ? 'target' : ''}) }).join('')}</div>
   <div class="bar"><button class="btn ghost" data-act="back">Change lineup</button><button class="btn" data-act="lock">Lock your 5</button></div>`;
}
function result() {
  const L = S.last, col = (i, x) => `<div class="rs-col"><h3>${nm(i)}</h3>${x.lines.map(l => `<div class="rs-l">${chip(l.role, true)}<span class="nm">${l.name}</span><b>${l.pts}</b></div>`).join('')}
    ${x.plays.length ? `<div class="rs-pl">${x.plays.map(p => `<span>${p}</span>`).join('')}</div>` : ''}
    ${x.extra.map(e => `<div class="rs-l ex"><span class="nm">${e[0]}</span><b>${e[1] > 0 ? '+' : ''}${e[1]}</b></div>`).join('')}<div class="rs-tot"><span>Quarter</span><b>${x.total}</b></div></div>`;
  const last = S.q >= 4 && S.score[0] !== S.score[1];
  return head(`${L.q > 4 ? 'Overtime' : 'Quarter ' + L.q} scored`, 'The HOTG engine adds a hot-hand roll of 0 to 4 for each side.') + scoreboard() +
   `<div class="rs">${col(0, L.r[0])}${col(1, L.r[1])}</div><div class="row"><button class="btn" data-act="next">${last ? 'Final score' : S.q >= 4 ? 'Go to overtime' : 'Next quarter'}</button></div>`;
}
function end() {
  const w = S.score[0] > S.score[1] ? 0 : 1, petals = S.mode === 'cpu' ? (w === 0 ? 8 : 4) : 8;
  return `<section class="final">${head(`${nm(w)} ${S.mode === 'cpu' && w === 0 ? 'win' : 'wins'}`, `Final ${S.score[0]} – ${S.score[1]}${S.q > 4 ? ' after overtime' : ''}`)}
   <div class="xp"><svg class="xpb" viewBox="0 0 640 640" aria-hidden="true">${xpPetals(petals)}</svg><div><b>+${petals === 8 ? 500 : 250} XP</b><p>${petals} of 8 petals filled. In the full HOTG app, XP from games fills your bloom toward real rewards.</p></div></div>
   <div class="row"><button class="btn" data-act="again">Rematch</button><button class="btn ghost" data-go="title">Home</button></div></section>`;
}
function xpPetals(n) {
  let defs = '<defs>', g = '';
  for (let i = 0; i < 8; i++) { const a0 = (-90 + i * 45) * Math.PI / 180, a1 = (-90 + (i + 1) * 45) * Math.PI / 180, R = 460, cx = 320, cy = 322;
    defs += `<clipPath id="xw${i}"><path d="M${cx} ${cy} L${(cx + R * Math.cos(a0)).toFixed(1)} ${(cy + R * Math.sin(a0)).toFixed(1)} A${R} ${R} 0 0 1 ${(cx + R * Math.cos(a1)).toFixed(1)} ${(cy + R * Math.sin(a1)).toFixed(1)} Z"/></clipPath>`;
    g += `<g clip-path="url(#xw${i})"><use href="#bloom" style="--pet:${i < n ? COL.red : '#3A332E'};--ball:${n >= 8 ? COL.ball : '#3A332E'};--seam:#1B1714"/></g>` }
  return defs + '</defs>' + g;
}

// ---------- rules engine
const roleOf = (T, id) => Object.keys(T.roles).find(k => T.roles[k] === id) || null;
function val(c, role, T) {
  let v = ROLE[role].v(c);
  if (role === c.best) v += 2 + (role === 'PS' && S.scen.mod.psfit ? S.scen.mod.psfit : 0);
  const m = S.scen.mod[role.toLowerCase()]; if ((role === 'PP' || role === 'SS') && m) v += m;
  if (T && T.energy[c.id] === 0) v = Math.floor(v / 2);
  return v;
}
const playable = (T, q) => q.k !== 'mboost' || T.played.some(p => p.k === 'moment');
function scoreSide(T, O, trail) {
  const lines = [], extra = []; let total = 0; const boosts = {}; let moments = 0;
  T.played.forEach(p => {
    if (p.k === 'boost') boosts[p.id] = (boosts[p.id] || 0) + 3;
    if (p.k === 'moment') moments += (p.role === 'PS' || p.role === 'PP' ? 6 : 5) + (S.scen.mod.moment || 0);
    if (p.k === 'mboost') moments += 3;
  });
  ROLES.forEach(r => { const c = T.team.find(x => x.id === T.roles[r.k]); const v = val(c, r.k, T) + (boosts[c.id] || 0);
    lines.push({role:r.k, name:c.name, pts:v}); total += v });
  if (moments) { extra.push(['Moments', moments]); total += moments }
  const pd = O.team.find(x => x.id === O.roles.PD), stop = (pd ? pd.d * (S.scen.mod.stop || 1) : 0) + (O.played.some(p => p.k === 'moment' && p.role === 'PD') ? 2 : 0);
  if (stop) { extra.push([`Their defender’s stop`, -stop]); total -= stop }
  if (trail) { extra.push(['Home crowd', trail]); total += trail }
  const hot = rnd(5); extra.push(['Hot hand', hot]); total += hot;
  return {lines, extra, total:Math.max(0, total), plays:T.played.map(p => p.t + (p.on ? ' → ' + p.on : ''))};
}
function applyCard(T, q, id) {
  if (q.k === 'energy') T.energy[id] = Math.min(3, T.energy[id] + 1);
  if (q.k === 'timeout') Object.values(T.roles).forEach(x => T.energy[x] = Math.min(3, T.energy[x] + 1));
  const c = id && T.team.find(x => x.id === id);
  T.played.push({...q, id, on:c ? short(c.name) : ''});
}
function scoreQuarter() {
  const tr = S.scen.mod.trail || 0, lead = Math.sign(S.score[0] - S.score[1]);
  const r0 = scoreSide(S.T[0], S.T[1], lead < 0 ? tr : 0), r1 = scoreSide(S.T[1], S.T[0], lead > 0 ? tr : 0);
  S.score[0] += r0.total; S.score[1] += r1.total; S.last = {q:S.q, r:[r0, r1]};
  S.T.forEach(T => { const act = Object.values(T.roles);
    T.team.forEach(c => T.energy[c.id] = act.includes(c.id) ? Math.max(0, T.energy[c.id] - 1) : Math.min(3, T.energy[c.id] + (S.scen.mod.rest || 1)));
    T.played = []; T.hand = [] });
  S.screen = 'result';
}
// ---------- the computer coach
function bestLineup(T) {
  T.roles = {}; const used = new Set();
  ['PS', 'PD', 'PP', 'SS', 'GG'].forEach(r => { let best = null, bv = -1;
    T.team.forEach(c => { if (used.has(c.id)) return; const v = val(c, r, T) + T.energy[c.id]; if (v > bv) { bv = v; best = c } });
    T.roles[r] = best.id; used.add(best.id) });
}
function cpuCoach(T) {
  bestLineup(T);
  const hand = T.hand.slice().sort((a, b) => (b.k === 'moment') - (a.k === 'moment'));
  for (const q of hand) { if (T.played.length >= 2) break; if (!playable(T, q)) continue;
    let id = null; if (q.k === 'boost') id = T.roles.PS;
    if (q.k === 'energy') id = T.team.slice().sort((a, b) => T.energy[a.id] - T.energy[b.id])[0].id;
    applyCard(T, q, id) }
}
function cpuPick() {
  const T = S.T[1], have = new Set(T.team.map(c => c.best));
  const free = S.pool.filter(c => S.owner[c.id] === undefined);
  const score = c => Math.max(...ROLES.map(r => ROLE[r.k].v(c) + (r.k === c.best ? 2 : 0))) + (have.has(c.best) ? 0 : 3);
  return free.sort((a, b) => score(b) - score(a))[0];
}
function take(c) { S.owner[c.id] = SNAKE[S.pick]; S.T[SNAKE[S.pick]].team.push(c); S.pick += 1;
  while (S.mode === 'cpu' && S.pick < 16 && SNAKE[S.pick] === 1) { const k = cpuPick(); S.owner[k.id] = 1; S.T[1].team.push(k); S.pick += 1 } }

// ---------- flow
function beginQuarter() { S.T.forEach(T => T.hand = shuffle(DECK).slice(0, 4)); S.cur = 0; S.after = 'lineup'; S.screen = S.mode === 'pp' ? 'handoff' : 'lineup' }
function afterLineup() {
  if (S.mode === 'cpu') { S.screen = 'coach'; return }
  if (S.cur === 0) { S.cur = 1; S.after = 'lineup'; S.screen = 'handoff' } else { S.cur = 0; S.after = 'coach'; S.screen = 'handoff' }
}
function afterLock() {
  if (S.mode === 'cpu') { cpuCoach(S.T[1]); return scoreQuarter() }
  if (S.cur === 0) { S.cur = 1; S.after = 'coach'; S.screen = 'handoff' } else scoreQuarter();
}

// ---------- input
app.addEventListener('click', e => {
  const mode = e.target.closest('[data-mode]'), go = e.target.closest('[data-go]'), act = e.target.closest('[data-act]');
  if (mode) { S = fresh(mode.dataset.mode); S.screen = 'draft'; return render() }
  if (go) { S.screen = go.dataset.go; return render() }
  if (act) return action(act.dataset.act);
  const cd = e.target.closest('.card'), sl = e.target.closest('.slot'), qc = e.target.closest('.qc');
  if (S.screen === 'draft' && cd && !cd.disabled) { take(S.pool.find(c => c.id === cd.dataset.id)); return render() }
  if (S.screen === 'lineup') { const T = me();
    if (cd) { S.sel = S.sel === cd.dataset.id ? null : cd.dataset.id; return render() }
    if (sl) { const r = sl.dataset.role;
      if (S.sel) { Object.keys(T.roles).forEach(k => { if (T.roles[k] === S.sel) delete T.roles[k] }); T.roles[r] = S.sel; S.sel = null } else delete T.roles[r];
      return render() } }
  if (S.screen === 'coach') { const T = me();
    if (qc && !qc.disabled) { const i = +qc.dataset.i, q = T.hand[i];
      if (q.target === 'any') { S.pending = S.pending && S.pending.i === i ? null : {i}; return render() }
      applyCard(T, q, null); T.hand.splice(i, 1); S.pending = null; return render() }
    if (cd && S.pending) { const q = T.hand[S.pending.i]; applyCard(T, q, cd.dataset.id); T.hand.splice(S.pending.i, 1); S.pending = null; return render() } }
});
function action(a) {
  if (a === 'draftdone') { S.T.forEach(T => T.team.forEach(c => T.energy[c.id] = 3)); S.scen = SCEN[rnd(SCEN.length)]; S.screen = 'scenario' }
  else if (a === 'startq') { S.q = 1; beginQuarter() }
  else if (a === 'ready') S.screen = S.after;
  else if (a === 'auto') { bestLineup(me()); S.sel = null }
  else if (a === 'lineupdone') { S.sel = null; if (S.fromCoach) { S.fromCoach = false; S.screen = 'coach' } else afterLineup() }
  else if (a === 'back') { S.pending = null; S.fromCoach = true; S.screen = 'lineup' }
  else if (a === 'lock') { S.pending = null; afterLock() }
  else if (a === 'next') { if (S.q >= 4 && S.score[0] !== S.score[1]) S.screen = 'end'; else { S.q += 1; beginQuarter() } }
  else if (a === 'again') { const m = S.mode; S = fresh(m); S.screen = 'draft' }
  render();
}
render();
window.__hotg = {get S() { return S }, action, render};
})();
