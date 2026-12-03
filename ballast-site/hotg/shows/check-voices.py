"""Transcribe every cut voice (faster-whisper base.en) and compare it to the bubble text; drops a voice whose words don't match (<0.6)."""
import json, os, re, sys, difflib
from faster_whisper import WhisperModel
here = os.path.dirname(os.path.abspath(__file__))
P = json.load(open(f'{here}/panel.json')); m = WhisperModel('base.en', device='cpu', compute_type='int8')
norm = lambda s: re.sub(r"[^a-z0-9 ]", '', s.lower()).split()
bad = []; n = 0
for k, L in P.items():
    for l in L:
        if not l.get('v'): continue
        f = os.path.normpath(f"{here}/{l['v']}"); segs, _ = m.transcribe(f, beam_size=1)
        heard = ' '.join(s.text for s in segs); r = difflib.SequenceMatcher(None, norm(heard), norm(l['line'])).ratio(); n += 1
        if r < .6: bad.append((k, round(r, 2), l['line'][:60], heard[:60])); os.rename(f, f + '.bad')
print(n, 'checked,', len(bad), 'dropped'); [print(b) for b in bad]
