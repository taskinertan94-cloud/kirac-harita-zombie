# HDRI -> gökyüzü resmi, Poly Haven dokuları -> tek paket (RG: normal, B: ton), Blender eşyası -> sade json
import cv2,numpy as np,json
for ad,f,ex,wb in(('sinema','kloofendal_48d_partly_cloudy_puresky',.62,(.93,1.03,1.0)),('gunbatimi','belfast_sunset_puresky',.6,(1.1,1,.92)),('kapali','overcast_soil_puresky',.8,(1,1,1.02)),('dogal','kloofendal_43d_clear_puresky',.55,(1,1,1))):
    h=cv2.imread(f'gorsel/{f}.hdr',-1)[...,::-1]; H,W,_=h.shape; l=h@np.array([.2126,.7152,.0722],np.float32); y,x=np.unravel_index(cv2.GaussianBlur(np.minimum(l,3000),(0,0),4).argmax(),l.shape)
    c=h[:H//2]/np.median(l[:H//2])*ex*np.array(wb,np.float32); c=c*(1+c/9)/(1+c); s=np.clip(c,0,1)**(1/2.2); hz=s[-26:-6].reshape(-1,3).mean(0)
    cv2.imwrite(f'site/gok/{ad}.jpg',(s[...,::-1]*255).astype(np.uint8),[1,90]); print(ad,'gunes u',round(x/W,4),'yuks',round(90-180*y/H,1),'ufuk',hz.round(3).tolist(),s.shape)
L=[]
for t in('plastered_wall','box_profile_metal_sheet','clay_roof_tiles_02','leafy_grass','pavement_03'):
    d=cv2.cvtColor(cv2.imread(f'gorsel/{t}_d.jpg'),cv2.COLOR_BGR2GRAY).astype(np.float32); n=cv2.imread(f'gorsel/{t}_n.jpg'); d=d/cv2.GaussianBlur(d,(0,0),160,borderType=cv2.BORDER_WRAP if False else cv2.BORDER_REFLECT)*.5
    L.append(cv2.merge([np.clip(d*255,0,255).astype(np.uint8),n[...,1],n[...,2]]))
cv2.imwrite('site/gok/doku.jpg',np.vstack(L),[1,80,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
J=json.load(open('esya/esya.json')); o=[]
for k,e in J.items(): o.append(json.dumps([k,[round(v*1000) for v in e['p']],[round(v*100) for v in e['n']],[round(v*255) for v in e['c']],e['i']],separators=(',',':')))
open('site/esya.json','w').write('[\n'+',\n'.join(o)+'\n]')
