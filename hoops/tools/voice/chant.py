# chant.py <gen>...: builds audio/ref.mp3, a whole building chanting "Ref, you suck!", out of the last clip of each take (single voices shouting it: "[shouting] REF, YOU SUCK!")
import json,os,subprocess,sys,numpy as np
W=os.environ['WORK'];H=os.path.dirname(os.path.abspath(__file__));SR=44100;rng=np.random.default_rng(7);BEAT=.46;BAR=int(BEAT*6*SR);N=4
def wav(g,rate):
    r=json.load(open(f'{W}/clips/{g}.json'));f=f'{W}/clips/{g}_{len(r)-1}.mp3'
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-af',f'asetrate={int(SR*rate)},aresample={SR}','-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True).stdout,np.int16)/32768
    e=np.convolve(np.abs(x),np.ones(441)/441,'same');on=np.where(e>e.max()*.12)[0];x=x[on[0]:on[-1]+2000]
    want=BEAT*2.75*SR;t=len(x)/want;p=subprocess.run(['ffmpeg','-v','error','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-af',f'atempo={min(2,max(.6,t)):.3f}','-f','s16le','-'],input=(x*32767).astype(np.int16).tobytes(),capture_output=True).stdout # everyone lands the words on the same beats
    x=np.frombuffer(p,np.int16)/32768;return x/np.sqrt((x**2).mean())
V=[(g,r) for g in sys.argv[1:] for r in (.9,.96,1.0,1.05,1.12)];T=[wav(*v) for v in V];L=BAR*N;out=np.zeros((L,2))
for b in range(N):
    for x in T:
        for _ in range(2):
            a=int(b*BAR+max(0,rng.normal(.05,.035))*SR);pan=rng.random();g=rng.uniform(.3,1);idx=(a+np.arange(len(x)))%L;out[idx,0]+=x*g*np.cos(pan*1.57);out[idx,1]+=x*g*np.sin(pan*1.57)
    for k in (3.5,4,4.5,5): # clap, clap, clap-clap between the shouts
        for _ in range(60):
            a=int((b*BAR+k*BEAT*SR)+rng.normal(.01,.018)*SR);n=int(.03*SR);c=rng.standard_normal(n)*np.exp(-np.arange(n)/SR*170)*rng.uniform(.6,2.4);pan=rng.random();idx=(a+np.arange(n))%L;out[idx,0]+=c*np.cos(pan*1.57);out[idx,1]+=c*np.sin(pan*1.57)
n=int(1.5*SR);t=np.arange(n)/SR
for c in (0,1): # a big room, wrapped around so the loop has no seam
    ir=rng.standard_normal(n)*np.exp(-t*4.2);ir=np.convolve(ir,np.ones(6)/6,'same');ir/=np.sqrt((ir**2).sum());w=np.fft.irfft(np.fft.rfft(out[:,c])*np.fft.rfft(ir,L),L);out[:,c]=out[:,c]*.55+w*.75
out/=np.sqrt((out**2).mean());out=np.tanh(out*.2)*.9
subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-b:a','80k',H+'/../../audio/ref.mp3'],input=(out*32767).astype(np.int16).tobytes(),check=True)
print('audio/ref.mp3',round(L/SR,2),'s')
