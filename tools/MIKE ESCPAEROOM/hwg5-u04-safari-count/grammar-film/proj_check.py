import sys; import numpy as np
sys.argv=['x','noop']
src=open('face_proj.py',encoding='utf8').read().rsplit('main()',1)[0].replace('Path(__file__)',"Path('face_proj.py')")
exec(src)
import os; name=os.environ.get('N','girl'); d=np.load(f'mouths/{name}/proj.npz'); P,UV,I=d['P'],d['UV'],d['I']; XY=front_xy(P,*d['y'])
sel=np.where((XY[I].min(1)<N).all(1)&(XY[I].max(1)>0).all(1)&(P[I,2].mean(1)>0))[0]
vs=['base.png','half','open','oh','blink']; Ts=[np.asarray(Image.open(f'mouths/{name}/base.png' if v=='base.png' else f'mouths/{os.environ.get('P',name)}_{v}.jpg')).astype(float) for v in vs]
Z=np.full((N,N),-1e9); U=np.zeros((N,N,2))
for k,ys,xs,B in raster(XY,I[sel],N):
    f=I[sel[k]]; z=B@P[f,2]; w=z>Z[ys,xs]; ys,xs,B,z=ys[w],xs[w],B[w],z[w]; Z[ys,xs]=z; U[ys,xs]=B@UV[f]
S=Image.new('RGB',(1500,1000))
for i,T in enumerate(Ts):
    c=bil(T,U[:,:,0].ravel()*(T.shape[0]-1),U[:,:,1].ravel()*(T.shape[0]-1)).reshape(N,N,3); S.paste(Image.fromarray(c.clip(0,255).astype(np.uint8)).resize((500,500)),((i%3)*500,i//3*500))
S.save(f'mouths/{name}/check.jpg')
