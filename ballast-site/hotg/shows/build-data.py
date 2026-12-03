import json, re, unicodedata, os
D='/Users/jackmorello/Desktop/jackmorellodotcom/ballast-site/hotg/shows/'
shows=json.load(open(D+'shows.json')); sh=json.load(open('shorts.json')); HL=json.load(open('highlights.json'))
Q=json.load(open('quotes.json')) if os.path.exists('quotes.json') else {}
BY=json.load(open('quotes_by.json')) if os.path.exists('quotes_by.json') else {}
vis=[s for s in shows if s['status']!='ended' and (s['youtube'] or s['apple'] or s['spotify'])]
def slug(n): n=unicodedata.normalize('NFD',n).encode('ascii','ignore').decode().lower(); return re.sub(r'[^a-z0-9]+','-',n).strip('-')
def clean(t):
    t=re.sub(r'#\S+','',t or ''); t=re.sub(r'[\U0001F000-\U0001FFFF☀-➿️‍]','',t); return re.sub(r'\s+',' ',t).strip(' -|·')
NICK={'Nick Young':['Swaggy'],"Shaquille O'Neal":['Shaq'],'Gilbert Arenas':['Gil','Agent Zero'],'Jason Williams':['White Chocolate','J-Will','J Will'],
 'Kevin Garnett':['KG','Garnett'],'Dwyane Wade':['D-Wade','D Wade','Wade'],'Lou Williams':['Lou Will','Lou Williams'],'Carmelo Anthony':['Melo','Carmelo'],
 'Tracy McGrady':['T-Mac','TMac','McGrady'],'DeMarcus Cousins':['Boogie'],'J.R. Smith':['JR Smith','J.R.','JR'],'LeBron James':['LeBron','Bron'],
 'Kendrick Perkins':['Perk','Perkins'],'Iman Shumpert':['Shump','Shumpert'],'Dwight Howard':['Dwight'],'Draymond Green':['Draymond','Dray'],
 'Zach Randolph':['Z-Bo','Zbo','Z Bo'],'Stephen Jackson':['Stak','Stephen Jackson','Stak5'],'Vince Carter':['Vince','VC'],'Paul Pierce':['Pierce'],
 'Matt Barnes':['Barnes'],'Jeff Teague':['Teague'],'Patrick Beverley':['Pat Bev','Beverley'],'Richard Jefferson':['RJ','Jefferson'],'Channing Frye':['Frye'],
 'Charlie Villanueva':['Villanueva'],'Raymond Felton':['Felton'],'Theo Pinson':['Theo'],'Thanasis Antetokounmpo':['Thanasis'],'Blake Griffin':['Blake'],
 'Steve Nash':['Nash'],'Paul George':['PG'],'Isaiah Thomas':['Isaiah'],'Brendan Haywood':['Haywood'],'Byron Scott':['Byron'],'Kyle Kuzma':['Kuz','Kuzma'],
 'Josh Hart':['Hart'],'Jalen Brunson':['Brunson'],'Michael Porter Jr.':['MPJ'],'Derrick White':['D White'],'Fred VanVleet':['FVV','VanVleet'],
 'Danny Green':['Danny Green'],'Deron Williams':['Deron'],'Cam Johnson':['Cam Johnson'],'Quentin Richardson':['Q Rich','Quentin'],'Darius Miles':['Darius Miles'],
 'Austin Rivers':['Austin Rivers'],'Tony Allen':['Tony Allen'],'Chandler Parsons':['Parsons'],'Tim Legler':['Legler'],'Rudy Gay':['Rudy Gay'],'Trae Young':['Trae']}
AMBIG={'Green','Smith','Williams','Johnson','Young','Thomas','White','Allen','James','Miles','Rivers','Scott','Hart','Gay'}
def terms(n, own):
    first,last=n.split()[0],n.split()[-1].replace('Jr.','').strip() or n.split()[-2]
    if n.endswith('Jr.'): last=n.split()[-2]
    t=[n]+NICK.get(n,[])
    if last not in AMBIG: t.append(last)
    if own: t.append(first)
    return t
def hit(title,ts): return any(re.search(r'(?<![A-Za-z])'+re.escape(x)+r'(?![A-Za-z])',title,re.I if len(x)>3 else 0) for x in ts)
BLOCK=re.compile(r'diddy|cocaine|bunny ranch|jared from subway|samaki|skinhead|n\*\*|nigg|epstein',re.I)
MOM={}
for s in vis:
    MOM[s['id']]=[{'id':r['id'],'title':clean(r['title']),'views':r['views'],**({'quote':Q[r['id']]} if Q.get(r['id']) else {}),**({'by':BY[r['id']]} if Q.get(r['id']) and BY.get(r['id']) else {})} for r in sh.get(s['id'],[]) if r['views'] and not BLOCK.search(r['title'] or '') and r['id']!='UCXm6lxeX2I']
P={}
for s in vis:
    for h in s['hosts']:
        if not h.get('nba'): continue
        k=slug(h['name']); P.setdefault(k,{'name':h['name'],'shows':[],'moments':[],'highlights':[]})
        if s['id'] not in P[k]['shows']: P[k]['shows'].append(s['id'])
for k,p in P.items():
    seen=set()
    for s in vis:
        own=s['id'] in p['shows']; solo=own and len([h for h in s['hosts'] if h.get('nba')])<=2
        ts=terms(p['name'],own)
        for m in MOM.get(s['id'],[]):
            if m['id'] in seen: continue
            named = hit(m['title'],ts)
            his = solo or m.get('by')==p['name'] or (own and named)
            if his or named: seen.add(m['id']); p['moments'].append({**m,'show':s['id'],'rel':'his' if his else 'about'})
    last=p['name'].replace(' Jr.','').split()[-1]
    hl=[v for v in HL.get(p['name'],[]) if (v['dur'] or 0)>90 and re.search(re.escape(last),v['title'] or '',re.I) and re.search(r'highlight|plays|mix|reel|bag work|top \d+|dunks|best of|career',v['title'] or '',re.I) and not re.search(r'podcast|reacts?|interview|#shorts|funn|stories|story|guess|talks?|says|show|episode',v['title'] or '',re.I)]
    hl.sort(key=lambda v:-v['views']); p['highlights']=[{k2:v[k2] for k2 in ('id','title','views','channel')} for v in hl[:3]]
ST=json.load(open('baron_stories.json'))
def cap(q): q=re.sub(r'\b(ah|uh|um)\b ?','',q.strip().rstrip('.'),flags=re.I); q=re.sub(r'\s+',' ',q).strip(); q=re.sub(r'\b(\w+) \1\b',r'\1',q,flags=re.I); return q[:1].upper()+q[1:]
MOM['locker-room']=[{'id':x['id'],'start':x['start'],'end':x['end'],'clip':1,'title':x['title'],'quote':cap(x['quote']) if len(x['quote'].split())>=4 else '','by':x['teller'] if x['teller'] in ('Baron Davis','Paul Pierce','Matt Barnes','Tony Allen') else '','views':0,'strength':x['strength']} for x in sorted(ST,key=lambda x:-x['strength'])]
bk=slug('Baron Davis'); P.setdefault(bk,{'name':'Baron Davis','shows':[],'moments':[],'highlights':[]})
if 'locker-room' not in P[bk]['shows']: P[bk]['shows'].insert(0,'locker-room')
P[bk]['moments']=[{**m,'show':'locker-room','rel':'his'} for m in MOM['locker-room'] if m['by']=='Baron Davis']+[m for m in P[bk]['moments'] if m.get('show')!='locker-room']
for k,p in P.items():
    if k!=bk:
        for m in MOM['locker-room']:
            if m['by']==p['name'] and not any(x['id']==m['id'] and x.get('start')==m['start'] for x in p['moments']): p['moments'].append({**m,'show':'locker-room','rel':'his'})
hl=sorted([v for v in HL.get('Baron Davis',[]) if (v['dur'] or 0)>90 and v['views']>100000],key=lambda v:-v['views'])
P[bk]['highlights']=[{k2:v[k2] for k2 in ('id','title','views','channel')} for v in hl[:3]]
json.dump(MOM,open(D+'moments.json','w'),ensure_ascii=False)
json.dump(P,open(D+'players.json','w'),ensure_ascii=False)
print(len(P),'players'); 
for k,p in sorted(P.items(),key=lambda x:-len(x[1]['moments']))[:60]: print(f"{p['name']:24} shows={len(p['shows'])} moments={len(p['moments'])} hl={len(p['highlights'])}")
