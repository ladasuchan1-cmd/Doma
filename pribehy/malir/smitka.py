"""python smitka.py z.png do.png – prázdný papír kolem malby: smaže drobná smítka a šedé mapy, samotné malby se nedotkne"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
z,do=sys.argv[1:3]; a=np.asarray(Image.open(z).convert('RGB')).astype(np.float32); L=a.mean(-1)
pap=nd.median_filter(L,31); m=(pap-L>16)|(a.max(-1)-a.min(-1)>26)|(L<214); s,n=nd.label(nd.binary_dilation(m,iterations=2)); v=nd.sum(m,s,range(1,n+1)); velke=np.isin(s,1+np.where(v>900)[0])
P=np.pad(velke,130); uv=nd.binary_fill_holes(nd.distance_transform_edt(~P)<100); uv=(nd.distance_transform_edt(uv)>98)[130:-130,130:-130]; d=nd.distance_transform_edt(~uv)      # vzdálenost od malby
bod=(pap-L>7)&(d>3); s,n=nd.label(nd.binary_dilation(bod,iterations=1)); v=nd.sum(bod,s,range(1,n+1)); bod=np.isin(s,1+np.where(v<=90)[0]); k=np.clip(nd.gaussian_filter(bod.astype(float),.8)*1.7,0,1)[...,None]
r=np.random.default_rng(3).normal(0,1.1,L.shape)[...,None]; o=a*(1-k)+(np.stack([nd.median_filter(a[...,i],21) for i in range(3)],-1)+r)*k
w=(d>6).astype(np.float32); g=np.stack([nd.gaussian_filter(o[...,i]*w,7)/(nd.gaussian_filter(w,7)+1e-3) for i in range(3)],-1); t=np.clip((d-9)/16,0,1)[...,None]; o=o+(np.array([252.5,252.5,252])-g)*t      # šedé mapy ven, zrno papíru zůstane
Image.fromarray(o.clip(0,255).round().astype(np.uint8)).save(do); print(z,int((v<=90).sum()),'smítek, malba',round(float(uv.mean()),2))
