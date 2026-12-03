"""said.json: the Who Said It pool. Hand-picked from shows/panel.json for being funny or nonsensical (5 Nov 2026).
Every line is a real line from the clip it links to; the speaker was checked when the line was mined."""
import json, os, random
here = os.path.dirname(os.path.abspath(__file__))
P = json.load(open(f'{here}/../shows/panel.json')); S = json.load(open(f'{here}/../shows/shows.json'))
PICK = """andre-iguodala 8|austin-rivers 0 1|barnes 0 7|blake 3 5 7 8 9|brendan-haywood 1 2 5 8|charles-barkley 0 1 2 6 7|channing-frye 0 5|charlie-villanueva 3|
danny-green 0 2 7|demarcus-cousins 2 6 7|derrick-white 4 7 8|draymond-green 0 4|dwight-howard 2|evan-turner 1 3 4 5|fred-vanvleet 2|gil 2 8 9 12|
iman-shumpert 0 2 4 5|isaiah-thomas 0|j-r-smith 1 3 5|jackson 0 4 8|jalen-brunson 1|jason-williams 0 1 3 5 6 7|jeff-teague 0 2 4 5 9 15|
josh-hart 0 2 5 8 9|jrich 0 5|kendrick-perkins 0 1 2 3 6|kevin-durant 3 9|kg 2 4 6 8 9 11|kyle-kuzma 0 7|lebron-james 1 6|lou-williams 1 3 4 5 6|
michael-porter-jr 0 8|nick 1 2 4 6 7|patrick-beverley 3 4 6 8 9|paul-george 0 7|raja-bell 8|raymond-felton 0 4|richard-jefferson 5|rudy-gay 0 1 4|
shaquille-o-neal 0 1 2 4 6|steve-nash 4 6|tallen 0|theo-pinson 3 4|trae-young 1|zach-randolph 2|baron 5 10 16 20"""
B0 = {'Baron Davis': 'baron', 'Stephen Jackson': 'jackson', 'Matt Barnes': 'barnes', 'Jason Richardson': 'jrich', 'Paul Pierce': 'pierce', 'Tony Allen': 'tallen', 'Blake Griffin': 'blake', 'Kevin Garnett': 'kg', 'Gilbert Arenas': 'gil', 'Nick Young': 'nick'}
showname = {s['id']: s['name'] for s in S}
names = {}
import re
slug = lambda n: re.sub(r'[^a-z0-9]+', '-', n.lower().replace("'", '')).strip('-')
for s in S:
    for h in s['hosts']:
        k = B0.get(h['name']) or ('shaquille-o-neal' if h['name'] == "Shaquille O'Neal" else slug(h['name']))
        names.setdefault(k, h['name'])
for n, k in B0.items(): names[k] = n
Q = []
for part in PICK.replace('\n', '').split('|'):
    k, *ix = part.split()
    for i in map(int, ix):
        l = P[k][i]
        Q.append({'k': k, 'name': names.get(k, k), 'line': l['line'].replace('‘', '“').replace('’', '”'), 'id': l['id'], 'start': l.get('start'), 'show': showname.get(l.get('show'), ''), **({'v': l['v']} if l.get('v') else {})})
random.Random(1105).shuffle(Q)   # a fixed order: day n plays quotes 5n .. 5n+4
# no player twice in one day's five
out, rest = [], Q[:]
while rest:
    day = out[len(out) - len(out) % 5:]
    j = next((i for i, q in enumerate(rest) if q['k'] not in {x['k'] for x in day}), 0)
    out.append(rest.pop(j))
Q = out[:len(out) - len(out) % 5]
json.dump({'start': '2026-11-05', 'q': Q, 'who': sorted({q['k'] for q in Q})}, open(f'{here}/said.json', 'w'), separators=(',', ':'))
print(len(Q), 'quotes,', len({q['k'] for q in Q}), 'players,', sum('v' in q for q in Q), 'with voice,', len(Q) // 5, 'days')
