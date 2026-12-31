# talk.py: turns talk.txt and context.txt into takes. python3 talk.py prompt <gen> prints what to send, and writes raw/<gen>.json for cut.py
# talk.py pack <file> <gen>: adds the cut clips to audio/<file>.mp3 and js/says.js (new files start empty, old ones only grow, so older pages keep working)
import json,os,re,sys
H=os.path.dirname(os.path.abspath(__file__));R=H+'/../..';W=os.environ['WORK'];key=lambda k:re.sub('[^a-z0-9]+',' ',k.lower()).strip();plain=lambda t:re.sub(r'\[[^\]]*\]\s*','',t).strip()
A=dict(M='A',E='A',W='A',D='B',F='B',X='B');TONE=dict(A='[energetic play-by-play] ',B='[lively commentary] ')
def talk(v):
    on=0;L=[]
    for l in open(H+'/talk.txt'):
        l=l.strip()
        if l[:1]=='@': on=l[1:]==v
        elif on and l and l[0]!='#': c,_,s=l.partition(' = ');L.append((c,s or c))
    return L
def ctx(v,f='context'):
    on=0;L=[]
    for l in open(f'{H}/{f}.txt'):
        l=l.strip()
        if l[:1]=='@': on=l[1:]==A[v]
        elif on and l and l[0]!='#': k,t=l.split(':',1);L+=[(k,x.strip()) for x in t.split('|')]
    return L if f!='context' else L+([('avgn',f'is averaging {n} a game.') for n in range(4,31)] if A[v]=='A' else [('lastn',f'had {n} last time out.') for n in range(4,35)])
if sys.argv[1]=='prompt':
    g=sys.argv[2];v=g[1:]
    F=dict(c='context',f='fans',n='draft',e='night') # cM: season context, fM: crowd favorites, nM: draft night, eM: a normal night. sm and sf are the other sideline reporters, with the same questions
    if g[0] in F and v in A: L=ctx(v,F[g[0]]);t=TONE[A[v]]+'\n\n'.join(x for _,x in L);J=dict(voice=v,rows=[[k,x] for k,x in L])
    else: old=re.search(r'"%s":(\{[^{}]*\})'%v,open(R+'/js/says.js').read());old=json.loads(old[1]) if old else {};L=[x for x in talk('me' if v[:2]=='me' else 't' if v in('t1','t2') else 'side' if v in('sm','sf','sideb','sidec') else v) if key(x[0]) not in old];t='\n\n'.join(s for _,s in L);J=dict(voice=v,hq=1,rows=[[c,plain(s)] for c,s in L])
    json.dump(J,open(f'{W}/raw/{g}.json','w'));print(t)
else:
    f,g=sys.argv[2:4];p=R+'/js/says.js';s=open(p).read();m=re.search(r'"%s":(\{.*?\})(,?)$'%f,s,re.M) or re.search(r'"%s":(\{[^{}]*\})'%f,s);d=json.loads(m[1]) if m else {};a=f'{R}/audio/{f}.mp3';b=open(a,'rb').read() if d else b''
    for n,r in enumerate(json.load(open(f'{W}/clips/{g}.json'))):
        assert r[3]>0;k=key(r[1])
        if k in d: continue
        c=open(f'{W}/clips/{g}_{n}.mp3','rb').read();d[k]=[len(b),len(c),r[3]];b+=c
    open(a,'wb').write(b);j=f'"{f}":'+json.dumps(d,separators=(',',':'));s=s.replace(m[0].rstrip(','),j,1) if m else s.replace('SAYS = {','SAYS = {'+j+',\n',1);open(p,'w').write(s);print(f,len(d),len(b))
