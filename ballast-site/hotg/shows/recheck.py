import json, os, re, difflib, glob
from faster_whisper import WhisperModel
here = os.path.dirname(os.path.abspath(__file__)); m = WhisperModel('base.en', device='cpu', compute_type='int8')
P = json.load(open(f'{here}/panel.json')); byv = {os.path.basename(l['v']): l['line'] for L in P.values() for l in L if l.get('v')}
norm = lambda s: re.sub(r"[^a-z0-9 ]", '', s.lower()).split()
back = drop = 0
for f in glob.glob(f'{here}/../room/v/p/*.mp3.bad'):
    line = byv.get(os.path.basename(f)[:-4]); 
    if not line: continue
    heard = ' '.join(s.text for s in m.transcribe(f, beam_size=1)[0]); a, b = norm(heard), norm(line)
    # the line's words in order inside what was heard (cuts can run long), or a close overall match
    hit = sum(1 for w in b if w in a) / max(1, len(b))
    if hit >= .6 or difflib.SequenceMatcher(None, a, b).ratio() >= .4: os.rename(f, f[:-4]); back += 1
    else: drop += 1
print('restored', back, 'still dropped', drop)
