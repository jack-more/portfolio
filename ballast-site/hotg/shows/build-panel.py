"""panel.json: for every player at the table, real lines he said on a show, each with the clip it came from.
Sources: the mined lines (scratchpad panel/out/<k>.json: video id, start, end, line, attribution, tags)
and the attributed quotes already in moments.json. Voice: ../room/v/p/<k>-<video id>-<start in tenths>.mp3 when it has been cut.
Run: python3 build-panel.py <panel_out_dir>"""
import json, os, re, sys, glob
here = os.path.dirname(os.path.abspath(__file__))
out_dir = sys.argv[1]
heads = json.load(open(f'{here}/../room/img/h25/heads.json'))
shows = json.load(open(f'{here}/shows.json'))
mom = json.load(open(f'{here}/moments.json'))
roster = json.load(open(os.path.join(os.path.dirname(out_dir.rstrip('/')), 'roster.json')))
B0 = {'Baron Davis': 'baron', 'Stephen Jackson': 'jackson', 'Matt Barnes': 'barnes', 'Jason Richardson': 'jrich', 'Paul Pierce': 'pierce', 'Tony Allen': 'tallen', 'Blake Griffin': 'blake', 'Kevin Garnett': 'kg', 'Gilbert Arenas': 'gil', 'Nick Young': 'nick'}
slug = lambda n: re.sub(r'[^a-z0-9]+', '-', n.lower().replace("'", '')).strip('-')
key = lambda n: B0.get(n) or ('shaquille-o-neal' if n == "Shaquille O'Neal" else slug(n))
vid2show = {m['id']: sid for sid, ms in mom.items() for m in ms}
home = {r['k']: (r['shows'][0]['id'] if r['shows'] else None) for r in roster}
P = {}
def add(k, d):
    if k not in heads: return
    L = P.setdefault(k, [])
    if any(x['line'].lower() == d['line'].lower() for x in L): return
    L.append(d)
for f in sorted(glob.glob(f'{out_dir}/*.json')):
    k = os.path.basename(f)[:-5]
    try: rows = json.load(open(f))
    except Exception: continue
    for r in rows:
        if not r.get('line') or not r.get('id'): continue
        add(k, {'line': r['line'].strip(), 'id': r['id'], 'start': r.get('start'), 'end': r.get('end'), 'tags': [t.lower() for t in r.get('tags', [])][:8],
                'show': vid2show.get(r['id']) or r.get('show') or home.get(k)})
for sid, ms in mom.items():
    for m in ms:
        if m.get('quote') and m.get('by'):
            add(key(m['by']), {'line': m['quote'], 'id': m['id'], 'start': m.get('start'), 'end': m.get('end'), 'tags': [], 'show': sid})
for k, L in P.items():
    for i, l in enumerate(L):
        if l.get('start') is None: continue
        n = f"{k}-{l['id']}-{round(float(l['start'])*10)}.mp3"
        if os.path.exists(f'{here}/../room/v/p/{n}'): l['v'] = f'../room/v/p/{n}'
json.dump(P, open(f'{here}/panel.json', 'w'), separators=(',', ':'))
print(len(P), 'players,', sum(map(len, P.values())), 'lines,', sum(1 for L in P.values() for l in L if l.get('v')), 'with voice')
print(sorted(((k, len(L)) for k, L in P.items()), key=lambda x: -x[1]))
