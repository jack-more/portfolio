// Who you can ask in each era: one Warrior per decade, because the brand starts from Baron's Warriors years.
// These are picks to pitch, not signed players (Baron is the partner). Facts are kept to what's on their Wikipedia pages.
// Photos: Wikimedia Commons (licence and author below) cropped to a square; Baron's is from HOTG's own cutout.
window.HOTG_ROSTER = {
  '70s':   { k: 'barry',    name: 'Rick Barry',      first: 'Rick',  line: 'Warriors. 1975 NBA champion and Finals MVP. Hall of Fame.', photo: 'img/barry.webp',
             credit: 'Corey Carter, CC BY 2.0, commons.wikimedia.org/wiki/File:Rick_Barry.jpg', pick: true },
  '80s':   { k: 'mullin',   name: 'Chris Mullin',    first: 'Chris', line: 'Warriors, 1985 to 1997. Run TMC. Ran the front office when Baron arrived in 2005.', photo: 'img/mullin.webp',
             credit: 'U.S. Navy, public domain, commons.wikimedia.org/wiki/File:Chris_Mullin.jpg', pick: true },
  '90s':   { k: 'hardaway', name: 'Tim Hardaway',    first: 'Tim',   line: 'Warriors, 1989 to 1996. Run TMC. Five-time All-Star.', photo: 'img/hardaway.webp',
             credit: 'TonyTheTiger, CC BY-SA 4.0, commons.wikimedia.org/wiki/File:20150902_Quest_Multisport_clinic_Tim_Hardaway_(1).JPG', pick: true },
  '2000s': { k: 'baron',    name: 'Baron Davis',     first: 'Baron', line: 'Warriors, 2005 to 2008. We Believe.', photo: 'img/baron.webp',
             credit: 'HOTG', pick: false },
  '2010s': { k: 'nick',     name: 'Nick Young',      first: 'Nick',  line: "Warriors, 2018 champion. Co-hosts Gil's Arena.", photo: 'img/nick.webp',
             credit: 'Keith Allison, CC BY-SA 2.0, commons.wikimedia.org/wiki/File:Nick_Young_Lakers.jpg', pick: true },
  '2020s': { k: 'iguodala', name: 'Andre Iguodala',  first: 'Andre', line: 'Warriors. Four titles, 2015 Finals MVP. Retired in 2023.', photo: 'img/iguodala.webp',
             credit: 'All-Pro Reels, CC BY-SA 2.0, commons.wikimedia.org/wiki/File:Heat_Andre_Iguodala_(cropped).jpg', pick: true },
};
// What happens when you ask: the question is kept, the player answers the best ones on video. Nobody's words are made up.
window.HOTG_ASK = {
  sent: name => `Sent. ${name} answers the best questions on video, and you'll get a text when yours is up.`,
  pickNote: 'Prototype: nothing is sent, and this player is a pick, not signed.',
};
