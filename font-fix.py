# Made assets/fonts/solaimanlipi2.woff2 from SolaimanLipi 1.6.1 (SIL Open Font License): the sign u / uu now sits under the upright line of pha.
import sys,copy
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import Glyph,GlyphComponent
from fontTools.ttLib.tables import otTables as ot
SRC=sys.argv[1];OUT=sys.argv[2]
f=TTFont(SRC);g=f['glyf'];h=f['hmtx']
def bottom(n,tol=25):   # tip of the lowest upright stroke
    c=list(g[n].getCoordinates(g)[0]);m=min(y for x,y in c);t=[x for x,y in c if y<m+tol];return sum(t)/len(t),m,h[n][0]
for n in('uni09AC','uni09AE','uni09B8','uni09AA','uni09B2','uni09A8','uni09AB','uni0995','uni09AF','uni09A5'):print(n,bottom(n),'from right',round(bottom(n)[0]-bottom(n)[2]))
ref=[bottom(n)[0]-bottom(n)[2] for n in('uni09AC','uni09AE','uni09B8','uni09AA')];R=sum(ref)/len(ref)
# letters and conjuncts that end in the shape of pha: same right part
lig={}
for l in f['GSUB'].table.LookupList.Lookup:
    for s in l.SubTable:
        s=getattr(s,'ExtSubTable',s)
        if s.LookupType==4:
            for a,L in s.ligatures.items():
                for q in L:lig.setdefault(q.LigGlyph,[a]+q.Component)
def full(n,d=0):
    return [n] if n not in lig or d>6 else [z for c in lig[n] for z in full(c,d+1)]
B=[n for n in g.keys() if n=='uni09AB' or (n in lig and full(n)[-1]=='uni09AB')]
print('pha letters',[(b,full(b),[round(v) for v in bottom(b)]) for b in B])
if OUT=='-':sys.exit()
M=['uni09C1','uni09C2']
have={(tuple(v)) for v in lig.values() if len(v)==2 and v[1] in M}
K=[n for n in g.keys() if n=='uni0995' or (n in lig and full(n)[-1]=='uni0995')]
todo=[(b,m) for b in B+K for m in M if (b,m) not in have and bottom(b)[0]-bottom(b)[2]<R-250]
print('missing pairs',len(todo),[(b,full(b)) for b in K if (b,'uni09C1') not in have])
order=f.getGlyphOrder()[:];new={}
for b,m in todo:
    if m=='uni09CD' and b in K:continue
    dx=round(bottom(b)[0]-bottom(b)[2]-R)
    n='vp_'+b+'_'+m;G=Glyph();G.numberOfContours=-1;G.components=[]
    for comp,x in((b,0),(m,h[b][0]+dx)):
        c=GlyphComponent();c.glyphName=comp;c.x=x;c.y=0;c.flags=0x4;G.components.append(c)
    order.append(n);g.glyphs[n]=G;h.metrics[n]=h[b];new[(b,m)]=n
f.setGlyphOrder(order);g.glyphOrder=order
for n in new.values():g[n].recalcBounds(g)
for (b,m),n in new.items():h.metrics[n]=(h[b][0],g[n].xMin)
# put the pairs in the lookup that already holds the letter + sign pairs
L8=[s for s in f['GSUB'].table.LookupList.Lookup[8].SubTable][0];L8=getattr(L8,'ExtSubTable',L8)
for (b,m),n in new.items():
    q=ot.Ligature();q.Component=[m];q.CompCount=2;q.LigGlyph=n
    L8.ligatures.setdefault(b,[]).append(q)
if f['GDEF'].table.GlyphClassDef:
    for n in new.values():f['GDEF'].table.GlyphClassDef.classDefs[n]=2
for r in f['name'].names:
    if r.nameID in(1,4):r.string='VP Bangla (from SolaimanLipi)'
    if r.nameID==6:r.string='VPBangla'
f['maxp'].numGlyphs=len(order);f.flavor='woff2';f.save(OUT);print('made',len(new))
