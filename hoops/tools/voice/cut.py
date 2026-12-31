# cut.py <gen>: raw/<gen>.mp3 + raw/<gen>.json {voice,tag,rows:[[category,text]]} -> clips/<gen>_<n>.mp3, clips/<gen>.json. hq in the json keeps the full sound (used for the player, who is heard up close)
# A local recognizer lines the known words up with the audio, each cut lands in the quietest spot between two lines, and each clip is matched for loudness.
import sys,json,re,subprocess,os,numpy as np
from pocketsphinx import Decoder
W=os.environ.get('WORK','/tmp/bdvoice');SR=16000;H=80
NUM='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split();TEN=[0,0,'twenty','thirty','forty']
say=lambda n:NUM[n] if n<20 else TEN[n//10]+(' '+NUM[n%10] if n%10 else '')
words=lambda t:re.findall(r"[a-z']+",re.sub(r'\d+',lambda m:say(int(m[0])),t.lower().replace('-',' ')))
def main(g):
    P=json.load(open(f'{W}/raw/{g}.json'));T=[r[1] for r in P['rows']];N=len(T);src=f'{W}/raw/{g}.mp3';os.makedirs(W+'/clips',exist_ok=True)
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',src,'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True).stdout,np.int16).astype(float)/32768;x=np.concatenate([x,np.random.randn(SR//2)*1e-4])
    e=np.sqrt(np.convolve(x**2,np.ones(320)/320,'same')[::H]+1e-12);le=np.log(e+1e-4)
    d=Decoder(samprate=SR,loglevel='FATAL',beam=1e-80,pbeam=1e-80,wbeam=1e-60)
    toks=[];own=[]
    for n,t in enumerate(T):
        for w in words(t):
            if d.lookup_word(w) is None: d.add_word(w,g2p(w),True)
            toks.append(w);own.append(n)
    pcm=(x*32767).astype(np.int16).tobytes();d.set_align_text(' '.join(toks));d.start_utt();d.process_raw(pcm,full_utt=True);d.end_utt()
    seg=[(re.sub(r'\(\d+\)','',s.word),s.start_frame*.01,s.end_frame*.01+.01) for s in (d.seg() or []) if not re.match(r'<|\[|\+',s.word)]
    if P.get('times'): A=P['times'] # word timings that came with the take
    elif len(seg)!=len(toks): print(g,'ALIGN FAILED',len(seg),len(toks));return 1
    else:
        A=[None]*N
        for (w,a,b),n in zip(seg,own): A[n]=[a if A[n] is None else A[n][0],b]
    cuts=[max(0,A[0][0]-.1)]
    for n in range(N-1): # quietest 30 ms near the join
        a=max(cuts[-1]+.12,A[n][1]-.12,(A[n][0]+A[n][1])/2);b=max(min(A[n+1][0]+.08,(A[n+1][0]+A[n+1][1])/2),a+.06);i,j=int(a*SR/H),int(b*SR/H);k=np.convolve(le[i:j],np.ones(6)/6,'same');cuts.append((i+int(k.argmin()))*H/SR)
    cuts.append(len(x)/SR)
    for k,t in P.get('fix',{}).items(): cuts[int(k)]=t
    R=[];rate=np.median([(b-a)/max(3,len(t)) for (a,b),t in zip(A,T)]);bad=0
    for n in range(N):
        a,b=cuts[n],cuts[n+1];s=e[int(a*SR/H):int(b*SR/H)];th=max(.004,s.max()*.03);on=np.where(s>th)[0]
        if not len(on): print('  ',g,n,'EMPTY',T[n]);R.append([P['voice'],P['rows'][n][0],T[n],0,0]);bad+=1;continue
        a,b=a+max(0,on[0]*H/SR-.03),min(b,a+on[-1]*H/SR+.08);c=x[int(a*SR):int(b*SR)]
        v=np.sqrt(np.mean(c[np.abs(c)>.01]**2));gain=min(.115/v,.89/np.abs(c).max());o=f'{W}/clips/{g}_{n}.mp3'
        hz,br=('44100','96k') if P.get('hq') else ('24000','40k');subprocess.run(['ffmpeg','-v','error','-y','-ss',f'{a:.3f}','-to',f'{b:.3f}','-i',src,'-ac','1','-ar',hz,'-af',f'volume={gain:.3f},afade=t=in:d=0.012,afade=t=out:st={b-a-.04:.3f}:d=0.04','-c:a','libmp3lame','-b:a',br,'-write_xing','0','-id3v2_version','0',o])
        q=(b-a)/max(3,len(T[n]))/rate;edge=le[max(0,int(cuts[n]*SR/H)-2):int(cuts[n]*SR/H)+3].mean()
        f=[] if .4<q<2.4 else [f'len x{q:.1f}']
        if n and edge>np.log(.02): f.append(f'loud join {np.exp(edge):.3f}')
        if f: bad+=1;print('  ',g,n,f,f'{a:.2f}-{b:.2f}',T[n])
        R.append([P['voice'],P['rows'][n][0],T[n],round(b-a,2),round(a,2)])
    json.dump(R,open(f'{W}/clips/{g}.json','w'));print(g,P['voice'],N,'clips,',bad,'flagged');return 0
L=dict(a='AE',b='B',c='K',d='D',e='EH',f='F',g='G',h='HH',i='IH',j='JH',k='K',l='L',m='M',n='N',o='OW',p='P',q='K',r='R',s='S',t='T',u='UW',v='V',w='W',x='K S',y='IY',z='Z')
def g2p(w): return ' '.join(L[c] for c in re.sub(r'(.)\1',r'\1',re.sub("[^a-z]",'',w)))
if __name__=='__main__': [main(g) for g in sys.argv[1:]]
