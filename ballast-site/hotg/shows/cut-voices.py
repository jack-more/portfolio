"""Cut each panel line's audio from its clip: ../room/v/p/<k>-<video id>-<start in tenths>.mp3. Internal only, like the clips.
Downloads each short's audio once (no cookies), then cuts start..end with ffmpeg and evens the loudness. Run after build-panel.py, then run build-panel.py again."""
import json, os, subprocess, sys, concurrent.futures as cf
here = os.path.dirname(os.path.abspath(__file__)); work = sys.argv[1]; os.makedirs(work, exist_ok=True)
V = f'{here}/../room/v/p'; os.makedirs(V, exist_ok=True)
P = json.load(open(f'{here}/panel.json'))
jobs = [(k, i, l) for k, L in P.items() for i, l in enumerate(L) if l.get('start') is not None and l.get('end') and not os.path.exists(f"{V}/{k}-{l['id']}-{round(float(l['start'])*10)}.mp3")]
ids = sorted({l['id'] for _, _, l in jobs})
def get(vid):
    if any(f.startswith(vid + '.') for f in os.listdir(work)): return vid, True
    r = subprocess.run(['uvx', '--from', 'yt-dlp[default]', 'yt-dlp', '-f', 'bestaudio', '-o', f'{work}/{vid}.%(ext)s', f'https://www.youtube.com/watch?v={vid}'], capture_output=True, timeout=300)
    import time; time.sleep(4)
    return vid, r.returncode == 0
with cf.ThreadPoolExecutor(1) as ex: got = dict(ex.map(get, ids))
ok = 0
for k, i, l in jobs:
    src = next((f'{work}/{f}' for f in os.listdir(work) if f.startswith(l['id'] + '.')), None)
    if not src: continue
    s, e = max(0, float(l['start']) - .1), float(l['end']) + .25
    r = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{s:.2f}', '-to', f'{e:.2f}', '-i', src, '-af', 'loudnorm=I=-16:TP=-1.5,afade=t=in:d=0.05,areverse,afade=t=in:d=0.12,areverse', '-ac', '1', '-b:a', '96k', f"{V}/{k}-{l['id']}-{round(float(l['start'])*10)}.mp3"])
    ok += r.returncode == 0
print(len(ids), 'clips,', sum(got.values()), 'downloaded;', ok, 'of', len(jobs), 'lines cut')
