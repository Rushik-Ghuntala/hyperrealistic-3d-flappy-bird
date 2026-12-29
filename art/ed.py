import sys
def ed(p,rs):
    t=open(p).read()
    for a,b in rs:
        assert t.count(a)==1,(p,t.count(a),a[:80]); t=t.replace(a,b)
    open(p,'w').write(t)
