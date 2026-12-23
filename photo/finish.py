"""Revelado: limpia manchas de color del denoiser, añade grano mínimo y exporta WebP."""
import cv2
import numpy as np
import sys
src,dst=sys.argv[1],sys.argv[2]
for a,b in (('hero','hero'),('herot','hero-t'),('day','day'),('night','night'),('plate','plate'),('pad','pad'),('band','band'),('lay','lay'),('family','family'),('dayt','day-t'),('nightt','night-t')):
    import os
    if not os.path.exists(f'{src}/{a}.png'):
        continue
    i=cv2.imread(f'{src}/{a}.png')
    h,w=i.shape[:2]
    l=cv2.cvtColor(i,cv2.COLOR_BGR2LAB)
    s=cv2.resize(l,(w//4,h//4),interpolation=cv2.INTER_AREA)
    ab=[cv2.resize(cv2.bilateralFilter(s[...,k].astype(np.float32),-1,5,16),(w,h),interpolation=cv2.INTER_CUBIC) for k in(1,2)]
    e=cv2.GaussianBlur((np.abs(cv2.Laplacian(l[...,0].astype(np.float32),cv2.CV_32F,ksize=3))>9).astype(np.float32),(0,0),5)
    m=np.clip(e*4,0,1)
    o=l.astype(np.float32)
    for k in(1,2):
        o[...,k]=o[...,k]*m+ab[k-1]*(1-m)
    o[...,0]+=cv2.GaussianBlur(np.random.default_rng(2).normal(0,1.5,(h,w)).astype(np.float32),(0,0),.6)
    o=cv2.cvtColor(np.clip(o,0,255).astype(np.uint8),cv2.COLOR_LAB2BGR)
    cv2.imwrite(f'{dst}/{b}.webp',o,[cv2.IMWRITE_WEBP_QUALITY,88])
