// HOTG game layer. One script tag on any HOTG page adds a "Play" ticket that opens the games on top of the site,
// so the games are the way in, not a page of their own. Each game is its own small page shown in an overlay frame.
(() => {
  if (window.top !== window) return;
  const here = document.currentScript.src.replace(/play\.js.*$/, '');
  const GAMES = [
    // Posterized is off the menu until it runs on a real play (29 Oct): play/posterized/
    { k: 'who', t: 'Who Said It', d: 'Real lines from real podcasts. Guess the player.', href: 'play/who/' },
    { k: 'bk', t: 'Ball Knowledge', d: "Today's letter. Six clues, one player.", href: 'daily/?layer=1' },
  ];
  const css = `
  .hp-tix{position:fixed;z-index:2147483000;right:18px;bottom:18px;display:flex;align-items:center;gap:10px;border:0;cursor:pointer;
    background:#f4efe1;color:#1b1a17;font:700 15px/1 'Courier Prime',ui-monospace,monospace;padding:12px 16px 12px 12px;border-radius:999px;
    box-shadow:0 8px 24px -8px rgba(0,0,0,.45),0 0 0 1px rgba(0,0,0,.08)}
  .hp-tix i{width:26px;height:26px;border-radius:50%;background:#c8642b;box-shadow:inset 0 0 0 2px #1b1a17;position:relative}
  .hp-tix i::before,.hp-tix i::after{content:"";position:absolute;inset:0;border-radius:50%;border:2px solid #1b1a17;clip-path:inset(0 46% 0 46%)}
  .hp-tix i::after{clip-path:inset(46% 0 46% 0)}
  .hp-tix:hover{transform:translateY(-1px)}
  .hp-menu{position:fixed;z-index:2147483001;right:18px;bottom:76px;width:min(360px,calc(100vw - 36px));background:#f4efe1;color:#1b1a17;border-radius:14px;
    padding:8px;box-shadow:0 18px 50px -14px rgba(0,0,0,.5),0 0 0 1px rgba(0,0,0,.08);font:400 14px/1.35 'Courier Prime',ui-monospace,monospace;display:none}
  .hp-menu.on{display:block}
  .hp-menu p{margin:6px 10px 8px;font-size:12px;color:#6f6a60}
  .hp-menu button{all:unset;box-sizing:border-box;display:grid;gap:3px;width:100%;padding:12px;border-radius:9px;cursor:pointer}
  .hp-menu button:hover,.hp-menu button:focus-visible{background:#e6dfcb}
  .hp-menu b{font-size:16px}
  .hp-over{position:fixed;inset:0;z-index:2147483002;background:rgba(10,9,8,.6);display:none;align-items:center;justify-content:center;padding:18px}
  .hp-over.on{display:flex}
  .hp-frame{position:relative;width:min(1240px,100%);height:min(860px,100%);border-radius:14px;overflow:hidden;background:#111;box-shadow:0 30px 80px -20px rgba(0,0,0,.7)}
  .hp-frame iframe{width:100%;height:100%;border:0;display:block}
  .hp-x{all:unset;position:absolute;top:10px;right:10px;z-index:2;cursor:pointer;background:#f4efe1;color:#1b1a17;font:700 14px/1 'Courier Prime',monospace;padding:9px 12px;border-radius:999px}
  @media (max-width:640px){.hp-over{padding:0}.hp-frame{border-radius:0;height:100%}.hp-tix{right:12px;bottom:12px}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.append(st);
  if (!document.querySelector('link[href*="Courier+Prime"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Courier+Prime:wght@400;700&display=swap'; document.head.append(l) }
  const tix = document.createElement('button'); tix.className = 'hp-tix'; tix.type = 'button'; tix.innerHTML = '<i aria-hidden="true"></i>Play'; tix.setAttribute('aria-expanded', 'false');
  const menu = document.createElement('div'); menu.className = 'hp-menu'; menu.setAttribute('role', 'menu');
  menu.innerHTML = `<p>Games for the group chat</p>` + GAMES.map(g => `<button type="button" role="menuitem" data-k="${g.k}"><b>${g.t}</b><span>${g.d}</span></button>`).join('');
  const over = document.createElement('div'); over.className = 'hp-over'; over.innerHTML = `<div class="hp-frame" role="dialog" aria-modal="true" aria-label="HOTG game"><button class="hp-x" type="button">Close</button></div>`;
  document.body.append(tix, menu, over);
  const frame = over.firstElementChild;
  const close = () => { over.classList.remove('on'); const f = frame.querySelector('iframe'); if (f) f.remove(); tix.focus() };
  const open = k => { const g = GAMES.find(x => x.k === k); menu.classList.remove('on'); tix.setAttribute('aria-expanded', 'false');
    const f = document.createElement('iframe'); f.src = here + g.href; f.title = g.t; f.allow = 'clipboard-write; web-share; camera'; frame.append(f); over.classList.add('on') };
  tix.addEventListener('click', () => { const on = menu.classList.toggle('on'); tix.setAttribute('aria-expanded', String(on)) });
  menu.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) open(b.dataset.k) });
  frame.querySelector('.hp-x').addEventListener('click', close);
  over.addEventListener('click', e => { if (e.target === over) close() });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (over.classList.contains('on')) close(); else menu.classList.remove('on') } });
  // a game page can ask to open another (e.g. from its result card)
  window.addEventListener('message', e => { if (e.data && e.data.hotgPlay) { close(); open(e.data.hotgPlay) } });
  window.HOTG_PLAY = { open };
})();
