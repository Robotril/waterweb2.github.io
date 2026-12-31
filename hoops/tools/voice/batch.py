# Prints the lines for one voice in batches: python3 batch.py E 26 -> the text to send, one blank line between clips.
import sys
def rows(f='script.txt'):
    v=None;R=[]
    for l in open(f):
        l=l.strip()
        if not l or l[0]=='#': continue
        if l[0]=='@': v=l[2:]; continue
        k,t=l.split(':',1); R+=[(v,k,x.strip()) for x in t.split('|')]
    return R
if __name__=='__main__':
    R=[r for r in rows(sys.argv[3] if len(sys.argv)>3 else 'script.txt') if r[0]==sys.argv[1]]; n=int(sys.argv[2])
    for i in range(0,len(R),n): print(f'=== {sys.argv[1]}{i//n}\n'+'\n\n'.join(r[2] for r in R[i:i+n]))
