import json, time
from nba_api.stats.static import teams
from nba_api.stats.endpoints import teamyearbyyearstats
rec = {}
for t in teams.get_teams():
    for a in range(3):
        try:
            d = teamyearbyyearstats.TeamYearByYearStats(team_id=t['id'], timeout=60).get_normalized_dict()['TeamStats']; break
        except Exception as e: time.sleep(5); d = []
    for r in d:
        rec.setdefault(r['YEAR'], []).append([f"{r['TEAM_CITY']} {r['TEAM_NAME']}", r['WINS'], r['LOSSES'], r.get('NBA_FINALS_APPEARANCE')])
    print(t['full_name'], len(d)); time.sleep(1)
json.dump(rec, open('records.json', 'w'))
