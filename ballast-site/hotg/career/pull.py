import json, time
from nba_api.stats.endpoints import leagueleaders, franchisehistory
out = {}
fh = franchisehistory.FranchiseHistory(timeout=60).get_normalized_dict()
json.dump(fh, open('franchise.json', 'w'))
print('franchise rows', len(fh['FranchiseHistory']))
for y in range(1973, 2025):
    s = f'{y}-{str(y+1)[2:]}'
    try:
        d = leagueleaders.LeagueLeaders(season=s, per_mode48='PerGame', stat_category_abbreviation='PTS', timeout=60).get_normalized_dict()['LeagueLeaders']
        out[s] = [{k: r[k] for k in ('PLAYER', 'TEAM', 'GP', 'PTS', 'REB', 'AST', 'STL', 'BLK', 'FG3M') if k in r} for r in d[:60]]
        print(s, len(d), d[0]['PLAYER'], d[0]['PTS'])
    except Exception as e: print(s, 'fail', str(e)[:80])
    time.sleep(1.2)
json.dump(out, open('leaders.json', 'w'))
