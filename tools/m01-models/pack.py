import json,os,struct,math
import numpy as np
from PIL import Image
BASE=os.environ.get('M01_MODELS','/tmp/m01models')
BAKED=f'{BASE}/baked'; DL=f'{BASE}/dl'
REPO=os.environ.get('TCR_REPO',os.path.expanduser('~/workspace/nascar-top/repo'))
OUT=f'{REPO}/public/assets/m01/models'; os.makedirs(OUT,exist_ok=True)
meta=json.load(open(f'{BAKED}/meta.json'))
DROP={'Plate','Plate_Back','Labels','Screens','Screen_Edge','Seat','Seat_Insert','Headliner','Carpet','Skin','Speaker','Belt','Belt_Red','Pedal'}
TINT_PREFIX=('Paint_','Box_White','Curtain_Red','Fabric_')
TINT_EXACT={'Stripe_Red'}
# texture overrides by (model,material)
OVERRIDE={
 ('barrel','Barrel_01'):f'{DL}/Barrel_01/textures/Barrel_01_oxide_grey_diff_1k.jpg',
 ('rocketbox','m002_body'):f'{DL}/rocketbox/m002_body_color.tga',
 ('rocketbox','m002_head'):f'{DL}/rocketbox/m002_head_color.tga',
 ('rocketbox','m002_opacity'):f'{DL}/rocketbox/m002_opacity_color.tga',
 ('grandstand','ST_Concrete'):f'{REPO}/public/assets/m01/textures/rough_concrete/rough_concrete_1k_diff.jpg',
 ('pit-garage','Pit_Wall'):f'{REPO}/public/assets/m01/textures/rough_concrete/rough_concrete_1k_diff.jpg',
}
def max_size(model,mat):
    if model in ('covered-car',): return 512
    if model=='rocketbox': return 512 if mat=='m002_body' else 256
    if model in ('barrel','tyre','pergola','grandstand','pit-garage'): return 256
    if model.startswith(('sit-','stand-','cheer','marshal','mechanic')): return 256
    return 128
# collect images
images={}  # key -> (path,maxsize)
for model,info in meta.items():
    for m in info['materials']:
        key=(model,m['name'])
        path=OVERRIDE.get(key) or (f"{BAKED}/tex/{m['image']}" if m['image'] else None)
        if path and os.path.exists(path): images[key]=(path,max_size(model,m['name']))
# shelf pack atlas 2048
ATLAS=2048; PAD=6
cells={}; x=y=PAD; shelf_h=0
atlas=Image.new('RGBA',(ATLAS,ATLAS),(255,255,255,255))
items=[]
for key,(path,ms) in images.items():
    im=Image.open(path).convert('RGBA')
    im.thumbnail((ms,ms),Image.LANCZOS)
    items.append((key,im))
items.sort(key=lambda kv:-kv[1].height)
for key,im in items:
    w,h=im.size
    if x+w+PAD>ATLAS: x=PAD; y+=shelf_h+PAD; shelf_h=0
    if y+h+PAD>ATLAS: raise SystemExit(f'atlas overflow at {key} y={y}')
    # edge-extend padding for mip bleed
    ext=Image.new('RGBA',(w+2*PAD,h+2*PAD))
    ext.paste(im,(PAD,PAD))
    for dx,dy,box in [(0,PAD,(0,0,1,h)),(w+PAD,PAD,(w-1,0,w,h)),(PAD,0,(0,0,w,1)),(PAD,h+PAD,(0,h-1,w,h))]:
        strip=im.crop(box)
        if dx==0 or dx==w+PAD: strip=strip.resize((PAD,h))
        else: strip=strip.resize((w,PAD))
        ext.paste(strip,(dx,dy))
    atlas.paste(ext,(x-PAD,y-PAD))
    cells[key]=(x,y,w,h)
    x+=w+PAD*2; shelf_h=max(shelf_h,h+PAD)
print('atlas used height',y+shelf_h,'images',len(cells))
atlas.save(f'{OUT}/atlas.webp',quality=88,method=6)
def srgb(c): return tuple(min(1.0,max(0.0,v))**(1/2.2) for v in c)
header={'version':1,'atlas':[ATLAS,ATLAS],'models':{}}
blobs=[]; offset=0
for model,info in meta.items():
    d=np.load(f'{BAKED}/{model}.npz')
    pos,nor,uv,mat=d['pos'],d['nor'],d['uv'],d['mat']
    keep=np.ones(len(pos),dtype=bool)
    for i,m in enumerate(info['materials']):
        if m['name'] in DROP: keep &= mat!=i
    # drop degenerate tris after filtering whole tris only (keep is per-corner, material per tri)
    pos,nor,uv,mat=pos[keep],nor[keep],uv[keep],mat[keep]
    # per-corner attributes from material
    tone=np.ones((len(pos),3),dtype=np.float32); tint=np.zeros(len(pos),dtype=np.float32)
    gloss=np.zeros(len(pos),dtype=np.float32); auv=np.zeros((len(pos),2),dtype=np.float32)
    auv[:]=[2/PATLAS if False else 2/ATLAS,2/ATLAS]
    for i,m in enumerate(info['materials']):
        sel=mat==i
        if not sel.any(): continue
        name=m['name']
        is_tint=name.startswith(TINT_PREFIX) or name in TINT_EXACT or model in ('barrel','tyre')
        tint[sel]=1.0 if is_tint else 0.0
        if is_tint:
            tone[sel]=[0.55,0.55,0.55] if name=='Stripe_Red' else [1,1,1]
        else:
            tone[sel]=srgb(m['color'][:3])
        if name=='Glass': tone[sel]=[0.10,0.14,0.18]
        gloss[sel]=min(1.0,max(0.0,(1-m['rough'])*0.75+m['metal']*0.45))
        if name=='Glass': gloss[sel]=0.92
        cell=cells.get((model,name))
        if cell:
            cx,cy,w,h=cell
            u=np.mod(uv[sel,0],1.0); v=np.mod(uv[sel,1],1.0)
            auv[sel,0]=(cx+u*w)/ATLAS
            auv[sel,1]=1-(cy+(1-v)*h)/ATLAS
            if not is_tint and m['color'][:3]!=[1,1,1]:
                tone[sel]=srgb(m['color'][:3])
    # weld
    key=np.concatenate([np.round(pos*2000),np.round(nor*200),np.round(auv*4000),
                        np.round(tone*255),np.round(tint[:,None]*255),np.round(gloss[:,None]*255)],axis=1)
    _,first,inverse=np.unique(key,axis=0,return_index=True,return_inverse=True)
    order=np.argsort(first); remap=np.empty(len(first),dtype=np.int32); remap[order]=np.arange(len(first))
    verts=first[order]; index=remap[inverse].astype(np.uint16)
    assert len(verts)<65536, (model,len(verts))
    vpos,vnor,vuv,vtone,vtint,vgloss=pos[verts],nor[verts],auv[verts],tone[verts],tint[verts],gloss[verts]
    mn=vpos.min(0); mx=vpos.max(0); span=np.maximum(mx-mn,1e-6)
    qpos=np.round((vpos-mn)/span*65535).astype(np.uint16)
    qnor=np.round(np.clip(vnor,-1,1)*127).astype(np.int8)
    quv=np.round(np.clip(vuv,0,1)*65535).astype(np.uint16)
    qtone=np.round(np.clip(vtone,0,1)*255).astype(np.uint8)
    blob=np.zeros((len(verts),24),dtype=np.uint8)
    blob[:,0:6]=qpos.view(np.uint8).reshape(len(verts),6)
    blob[:,6:9]=qnor.view(np.uint8)
    blob[:,10:14]=quv.view(np.uint8).reshape(len(verts),4)
    blob[:,14:17]=qtone
    blob[:,17]=np.round(vtint*255).astype(np.uint8)
    blob[:,18]=np.round(vgloss*255).astype(np.uint8)
    header['models'][model]={'bbox':[mn.tolist(),mx.tolist()],'offset':offset,'verts':int(len(verts)),
                             'indexOffset':offset+len(blob)*24,'indexCount':int(len(index)),'tris':int(len(index)//3)}
    blobs.append(blob.tobytes()); blobs.append(index.tobytes())
    offset+=len(blob)*24+len(index)*2
    print(model,'tris',len(index)//3,'verts',len(verts),'bbox',np.round(mn,2),np.round(mx,2))
hj=json.dumps(header).encode()
if len(hj)%2==0: hj+=b' '
with open(f'{OUT}/pack.bin','wb') as f:
    f.write(b'TCRM1'); f.write(struct.pack('<I',len(hj))); f.write(hj)
    for b in blobs: f.write(b)
print('pack.bin',os.path.getsize(f'{OUT}/pack.bin'),'atlas.webp',os.path.getsize(f'{OUT}/atlas.webp'))
