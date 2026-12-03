import json, time
from nba_api.stats.endpoints import leagueleaders
out = {}
for cat in ('REB', 'AST'):
    for y in range(1973, 2025):
        s = f'{y}-{str(y+1)[2:]}'
        try:
            d = leagueleaders.LeagueLeaders(season=s, per_mode48='PerGame', stat_category_abbreviation=cat, timeout=60).get_normalized_dict()['LeagueLeaders']
            out.setdefault(cat, {})[s] = [{'PLAYER': r['PLAYER'], 'TEAM': r['TEAM'], cat: r[cat]} for r in d[:30]]
        except Exception as e: print(cat, s, 'fail', str(e)[:60])
        time.sleep(1.0)
json.dump(out, open('leaders2.json', 'w')); print('ok', {k: len(v) for k, v in out.items()})
