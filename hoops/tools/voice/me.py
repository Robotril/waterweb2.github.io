# me.py: packs the player's four voices. clips/me<0-3>_<n>.mp3 -> audio/me<0-3>.mp3 and the me0-me3 rows of js/says.js. Each line is found by the caption the game shows, so the recording may add an "uh" or an "I mean".
import json,os,re
W=os.environ['WORK'];H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..');p=H+'/js/says.js';s=open(p).read()
KEYS=[l.strip() for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'player.txt')) if l.strip() and l[0]!='#']
s=re.sub(r'^"(p|me)[0-3]":.*\n','',s,flags=re.M);out=''
for i in range(4):
    R=json.load(open(f'{W}/clips/me{i}.json'));b=b'';d={};assert len(R)==len(KEYS)
    for n,(r,k) in enumerate(zip(R,KEYS)): c=open(f'{W}/clips/me{i}_{n}.mp3','rb').read();d[re.sub('[^a-z0-9]+',' ',k.lower()).strip()]=[len(b),len(c),r[3]];b+=c
    open(f'{H}/audio/me{i}.mp3','wb').write(b);out+=f'"me{i}":'+json.dumps(d,separators=(',',':'))+',\n';print(i,len(b),sum(r[3] for r in R))
s=s.replace('"m1":',out+'"m1":',1);open(p,'w').write(s)
