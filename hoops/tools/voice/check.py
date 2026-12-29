# check.py <gen>...: every surname or number clip is recognized on its own against the whole list; prints the ones heard as something else
import sys,json,os,subprocess,re
from pocketsphinx import Decoder
from cut import W,words,g2p
for g in sys.argv[1:]:
    R=json.load(open(f'{W}/clips/{g}.json'));d=Decoder(samprate=16000,loglevel='FATAL')
    for r in R:
        for w in words(r[2]):
            if d.lookup_word(w) is None: d.add_word(w,g2p(w),True)
    phr=sorted({' '.join(words(r[2])) for r in R});d.add_jsgf_string('n','#JSGF V1.0; grammar n; public <n> = '+' | '.join(phr)+';');d.activate_search('n');bad=[];ok={}
    for n,r in enumerate(R):
        b=subprocess.run(['ffmpeg','-v','error','-i',f'{W}/clips/{g}_{n}.mp3','-af',('rubberband=pitch=%s,'%os.environ['DOWN'] if os.environ.get('DOWN') else '')+'apad=pad_dur=0.2,adelay=150','-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout
        d.start_utt();d.process_raw(b,full_utt=True);d.end_utt();h=d.hyp();h=h.hypstr if h else '?';w=' '.join(words(r[2]))
        if h!=w: bad.append((n,w,h))
    # a slipped cut shows up as a run of clips heard as their neighbour
    T=[' '.join(words(r[2])) for r in R];slip=[b for b in bad if any(0<=b[0]+k<len(T) and T[b[0]+k]==b[2] for k in(-2,-1,1,2))]
    print(g,R[0][0],len(R),'heard differently',len(bad),'as a neighbour',slip,'|',' '.join(f'{a}>{b}' for _,a,b in bad)[:500])
