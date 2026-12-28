import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const ROOM_X0=-21.73,ROOM_X1=-17.28,ROOM_W=ROOM_X1-ROOM_X0,ROOM_D=2.55
const DOOR_X=-16.32,DOOR_Z_OFF=1.00,C5_DOOR_X=57.68
const BASE_Y_FALLBACK=[0.5,3.6,7.2,10.8,14.4,18.0]
const BLD_DEF=[
 {id:'TEACH_W1',nZ0:103.20,sZ0:107.20,zFront:112.58,c5Z:109.70},
 {id:'TEACH_W2',nZ0:148.20,sZ0:152.20,zFront:157.58,c5Z:154.70},
 {id:'TEACH_W3',nZ0:191.70,sZ0:195.70,zFront:201.08,c5Z:198.20},
 {id:'TEACH_W4',nZ0:235.20,sZ0:239.20,zFront:244.58,c5Z:241.70},
]

function boxG(w,h,d,tx=0,ty=0,tz=0){
 const g=new T.BoxGeometry(w,h,d)
 g.translate(tx,ty,tz)
 return g
}

function colG(g,hex){
 const out=g.index?g.toNonIndexed():g.clone()
 if(out.attributes.uv)out.deleteAttribute('uv')
 const c=new T.Color(hex),n=out.attributes.position.count
 const arr=new Float32Array(n*3)
 for(let i=0;i<n;i++){arr[i*3]=c.r;arr[i*3+1]=c.g;arr[i*3+2]=c.b}
 out.setAttribute('color',new T.BufferAttribute(arr,3))
 return out
}

function makeTileTex(){
 const c=document.createElement('canvas');c.width=c.height=256
 const x=c.getContext('2d')
 x.fillStyle='#cdd4d9';x.fillRect(0,0,256,256)
 const s=64
 for(let r=0;r<4;r++)for(let k=0;k<4;k++){
  x.fillStyle=(r+k)%2?'#dbe2e6':'#d2dade'
  x.fillRect(k*s+2,r*s+2,s-4,s-4)
  x.fillStyle='rgba(255,255,255,0.22)'
  x.fillRect(k*s+4,r*s+4,s-10,6)
  x.fillStyle='rgba(80,98,110,0.12)'
  for(let d=0;d<6;d++)x.fillRect(k*s+10+(d*13)%44,r*s+14+(d*19)%38,3,3)
 }
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.repeat.set(4,2)
 return tex
}

function makePlaqueAtlas(){
 const c=document.createElement('canvas');c.width=512;c.height=512
 const x=c.getContext('2d')
 const rows=[
  {bg:'#1b5ea8',bd:'#e8f4ff',icon:'M',title:'男卫生间 · MEN',sub:'West Restroom',fg:'#ffffff'},
  {bg:'#b84a68',bd:'#fff0f4',icon:'W',title:'女卫生间 · WOMEN',sub:'West Restroom',fg:'#ffffff'},
  {bg:'#24323b',bd:'#e8c56b',icon:'O',title:'教师办公室',sub:'TEACHER OFFICE · 请勿喧哗',fg:'#fff3cf'},
 ]
 const rh=170
 rows.forEach((r,i)=>{
  const y0=i*rh
  x.fillStyle=r.bg;x.fillRect(0,y0,512,rh)
  x.strokeStyle=r.bd;x.lineWidth=7;x.strokeRect(10,y0+10,492,rh-20)
  x.strokeStyle=r.bd;x.globalAlpha=.45;x.lineWidth=2;x.strokeRect(20,y0+20,472,rh-40);x.globalAlpha=1
  const ix=78,iy=y0+rh/2
  x.fillStyle=r.bd
  if(r.icon==='M'||r.icon==='W'){
   x.beginPath();x.arc(ix,iy-28,15,0,Math.PI*2);x.fill()
   if(r.icon==='M'){
    x.fillRect(ix-15,iy-8,30,30);x.fillRect(ix-12,iy+22,9,24);x.fillRect(ix+3,iy+22,9,24)
   }else{
    x.beginPath();x.moveTo(ix-10,iy-8);x.lineTo(ix+10,iy-8);x.lineTo(ix+22,iy+26);x.lineTo(ix-22,iy+26);x.closePath();x.fill()
    x.fillRect(ix-9,iy+26,6,20);x.fillRect(ix+3,iy+26,6,20)
   }
  }else{
   x.strokeStyle=r.bd;x.lineWidth=4;x.strokeRect(ix-24,iy-24,48,48)
   x.font='bold 30px "STKaiti","KaiTi",serif';x.textAlign='center';x.textBaseline='middle'
   x.fillText('师',ix,iy+2)
  }
  x.textAlign='center';x.textBaseline='middle';x.fillStyle=r.fg
  x.font=r.icon==='O'?'bold 48px "Microsoft YaHei",sans-serif':'bold 44px "Microsoft YaHei",sans-serif'
  x.fillText(r.title,296,y0+68)
  x.font='600 21px "Microsoft YaHei",sans-serif';x.fillStyle=r.bd
  x.fillText(r.sub,296,y0+118)
 })
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

function buildWainscotParts(){
 const p=[]
 p.push(colG(boxG(.04,1.25,ROOM_D-.04,.04,.625,ROOM_D/2),0xd8e2e6))
 p.push(colG(boxG(ROOM_W-.08,1.25,.04,ROOM_W/2,.625,.04),0xd8e2e6))
 p.push(colG(boxG(ROOM_W-.08,1.25,.04,ROOM_W/2,.625,ROOM_D-.04),0xd8e2e6))
 p.push(colG(boxG(.04,1.25,.64,ROOM_W-.04,.625,.34),0xd8e2e6))
 p.push(colG(boxG(.04,1.25,1.18,ROOM_W-.04,.625,1.94),0xd8e2e6))
 // Accent trim cap along wainscot top
 p.push(colG(boxG(.055,.045,ROOM_D-.04,.045,1.26,ROOM_D/2),0x7c97a8))
 p.push(colG(boxG(ROOM_W-.08,.045,.055,ROOM_W/2,1.26,.045),0x7c97a8))
 p.push(colG(boxG(ROOM_W-.08,.045,.055,ROOM_W/2,1.26,ROOM_D-.045),0x7c97a8))
 return p
}

function addToiletUnit(parts,x,z,dirX=1,dirZ=0){
 // Ceramic tank + bowl oriented along (dirX, dirZ)
 if(dirX!==0){
  parts.push(colG(boxG(.22,.64,.40,x+.12*dirX,.58,z),0xf7f9fa))
  parts.push(colG(boxG(.48,.38,.36,x+.44*dirX,.20,z),0xffffff))
  parts.push(colG(boxG(.42,.04,.32,x+.46*dirX,.40,z),0xdfe6ea))
 }else{
  parts.push(colG(boxG(.40,.64,.22,x,0.58,z+.12*dirZ),0xf7f9fa))
  parts.push(colG(boxG(.36,.38,.48,x,.20,z+.44*dirZ),0xffffff))
  parts.push(colG(boxG(.32,.04,.42,x,.40,z+.46*dirZ),0xdfe6ea))
 }
}

function addVanityUnit(parts,cx,zWall,side){
 // Marble counter vanity (1.84m × 0.48m × 0.84m) against south wall (side=-1 faces -Z)
 const vz=zWall+side*.26
 parts.push(colG(boxG(1.86,.72,.44,cx,.36,vz),0xebeef0))
 parts.push(colG(boxG(1.92,.06,.50,cx,.75,vz),0xc8d0d6))
 parts.push(colG(boxG(1.86,.08,.06,cx,.82,zWall+side*.03),0xc8d0d6))
 // Dual white ceramic basins recessed on countertop
 for(const dx of [-.48,.48]){
  parts.push(colG(boxG(.46,.04,.32,cx+dx,.79,vz),0xffffff))
  parts.push(colG(boxG(.36,.02,.22,cx+dx,.775,vz),0xd8e4eb))
 }
 // Mirror backing frame above vanity
 parts.push(colG(boxG(1.78,.86,.03,cx,1.52,zWall+side*.035),0x6c7c86))
}

function buildMenGeo(){
 const p=buildWainscotParts()
 // 2 stall partitions along west wall facing +X
 const pCol=0x7fa3bc,dCol=0x5f88a6,barCol=0x9ba6ad
 p.push(colG(boxG(1.12,1.82,.04,.64,1.02,1.27),pCol))
 p.push(colG(boxG(1.12,1.82,.04,.64,1.02,.08),pCol))
 p.push(colG(boxG(1.12,1.82,.04,.64,1.02,2.46),pCol))
 for(const sz of [.67,1.86]){
  p.push(colG(boxG(.045,1.76,1.04,1.18,1.00,sz),dCol))
  p.push(colG(boxG(.05,.045,1.16,1.18,1.94,sz),barCol))
  addToiletUnit(p,.14,sz,1,0)
 }
 // 2 white ceramic wall-hung urinals + 3 privacy dividers on north wall
 for(const ux of [1.96,2.88]){
  p.push(colG(boxG(.36,.58,.24,ux,.78,.18),0xffffff))
  p.push(colG(boxG(.28,.12,.30,ux,.56,.26),0xf2f6f8))
  p.push(colG(boxG(.22,.02,.22,ux,.52,.28),0xdce4e9))
 }
 for(const dx of [1.50,2.42,3.34]){
  p.push(colG(boxG(.038,.98,.44,dx,.84,.28),0xeef3f6))
 }
 // Dual marble sink vanity on south wall
 addVanityUnit(p,2.60,ROOM_D-.04,-1)
 return mergeGeometries(p)
}

function buildWomenGeo(){
 const p=buildWainscotParts()
 const pCol=0xd4a4b2,dCol=0xc08295,barCol=0xa89ea3
 // 2 stall partitions along west wall facing +X
 p.push(colG(boxG(1.12,1.82,.04,.64,1.02,1.27),pCol))
 p.push(colG(boxG(1.12,1.82,.04,.64,1.02,.08),pCol))
 p.push(colG(boxG(1.12,1.82,.04,.64,1.02,2.46),pCol))
 for(const sz of [.67,1.86]){
  p.push(colG(boxG(.045,1.76,1.04,1.18,1.00,sz),dCol))
  p.push(colG(boxG(.05,.045,1.16,1.18,1.94,sz),barCol))
  addToiletUnit(p,.14,sz,1,0)
 }
 // 3rd stall along north wall facing +Z (leaves doorway at lx=4.45, lz=0.7..1.3 clear)
 p.push(colG(boxG(.04,1.82,1.08,1.26,1.02,.60),pCol))
 p.push(colG(boxG(.04,1.82,1.08,2.38,1.02,.60),pCol))
 p.push(colG(boxG(1.02,1.76,.045,1.82,1.00,1.12),dCol))
 p.push(colG(boxG(1.14,.045,.05,1.82,1.94,1.12),barCol))
 addToiletUnit(p,1.82,.14,0,1)
 // Dual marble sink vanity on south wall
 addVanityUnit(p,2.60,ROOM_D-.04,-1)
 return mergeGeometries(p)
}

function buildChromeParts(isMen){
 const p=[]
 p.push(boxG(1.68,.76,.016,2.60,1.52,ROOM_D-.095))
 for(const dx of [-.48,.48]){
  const fx=2.60+dx
  p.push(boxG(.032,.18,.032,fx,.88,ROOM_D-.13))
  p.push(boxG(.032,.032,.13,fx,.96,ROOM_D-.19))
  p.push(boxG(.055,.012,.055,fx,.785,ROOM_D-.30))
 }
 for(const sz of [.67,1.86])p.push(boxG(.03,.12,.03,1.22,1.02,sz+.34))
 if(isMen){
  for(const ux of [1.96,2.88]){
   p.push(boxG(.04,.16,.04,ux,1.14,.10))
   p.push(boxG(.08,.06,.06,ux,1.18,.12))
  }
 }else p.push(boxG(.03,.12,.03,2.14,1.02,1.16))
 return p
}

function makePlaqueQuad(w,h,rowIdx,x,y,z,ry=0){
 const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv
 const vTop=1-(rowIdx*170)/512,vBot=1-((rowIdx+1)*170)/512
 for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)>.5?vTop:vBot)
 if(ry)g.rotateY(ry)
 g.translate(x,y,z)
 return g
}

function resolveFloorsByBuilding(plan){
 const decks=Array.isArray(plan?.decks)?plan.decks:[]
 const rooms=Array.isArray(plan?.classrooms)?plan.classrooms:[]
 return BLD_DEF.map(def=>{
  const wcDecks=decks.filter(d=>!d.steps&&Math.abs(d.x0-ROOM_X0)<.15&&Math.abs(d.x1-ROOM_X1)<.15&&d.z0>=def.nZ0-1&&d.z0<=def.sZ0+1)
  const ys=[...new Set(wcDecks.map(d=>Math.round(d.y0*100)/100))].sort((a,b)=>a-b)
  const floorYs=ys.length>=6?ys.slice(0,6):BASE_Y_FALLBACK
  const c5Sample=rooms.find(r=>r[0]===def.id&&r[1]===3&&r[3]>=57)
  const zFront=c5Sample?-c5Sample[9]:def.zFront
  const c5DoorX=c5Sample?c5Sample[8]:C5_DOOR_X
  return {...def,floorYs,zFront,c5DoorX}
 })
}

export function buildRestrooms(scene,plan){
 const tileMat=new T.MeshStandardMaterial({map:makeTileTex(),roughness:.58,metalness:.03,emissive:0x22262a,emissiveIntensity:.20})
 const fixtureMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.44,metalness:.06,emissive:0x202428,emissiveIntensity:.18})
 const chromeMat=new T.MeshStandardMaterial({color:0xdde6ec,roughness:.14,metalness:.88})
 const plaqueMat=new T.MeshStandardMaterial({map:makePlaqueAtlas(),roughness:.36,metalness:.14})
 const floorG=new T.PlaneGeometry(ROOM_W,ROOM_D);floorG.rotateX(-Math.PI/2);floorG.translate(ROOM_W/2,.018,ROOM_D/2)
 const menG=buildMenGeo(),womenG=buildWomenGeo()
 const menChromeG=mergeGeometries(buildChromeParts(true)),womenChromeG=mergeGeometries(buildChromeParts(false))
 const buildings=[],obstacles=[],dummy=new T.Object3D()
 for(const b of resolveFloorsByBuilding(plan)){
  const wcGrp=new T.Group(),c5Grp=new T.Group()
  const wcBounds=new T.Box3(new T.Vector3(ROOM_X0-.5,0,b.nZ0-.5),new T.Vector3(-16.20,22.0,b.sZ0+ROOM_D+.5))
  const plaqueBounds=new T.Box3(new T.Vector3(C5_DOOR_X-.85,0,b.c5Z-.95),new T.Vector3(C5_DOOR_X+.85,22.0,b.c5Z+.95))
  const nF=b.floorYs.length
  const floorIM=new T.InstancedMesh(floorG,tileMat,nF*2)
  const menIM=new T.InstancedMesh(menG,fixtureMat,nF)
  const womenIM=new T.InstancedMesh(womenG,fixtureMat,nF)
  const menCrIM=new T.InstancedMesh(menChromeG,chromeMat,nF)
  const womenCrIM=new T.InstancedMesh(womenChromeG,chromeMat,nF)
  const wcGeos=[],c5Geos=[]
  b.floorYs.forEach((y0,fi)=>{
   // North = WOMEN, South = MEN
   dummy.position.set(ROOM_X0,y0,b.sZ0);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix()
   floorIM.setMatrixAt(fi*2,dummy.matrix)
   menIM.setMatrixAt(fi,dummy.matrix)
   menCrIM.setMatrixAt(fi,dummy.matrix)
   dummy.position.set(ROOM_X0,y0,b.nZ0);dummy.updateMatrix()
   floorIM.setMatrixAt(fi*2+1,dummy.matrix)
   womenIM.setMatrixAt(fi,dummy.matrix)
   womenCrIM.setMatrixAt(fi,dummy.matrix)

   // Doorway plaques facing east (+X) outside west stair landing
   wcGeos.push(makePlaqueQuad(.66,.24,0,DOOR_X,y0+2.46,b.sZ0+DOOR_Z_OFF,Math.PI/2))
   wcGeos.push(makePlaqueQuad(.66,.24,1,DOOR_X,y0+2.46,b.nZ0+DOOR_Z_OFF,Math.PI/2))
   // Sole closed C5 Teacher Office plaque facing west (-X) into E-zone corridor (Fig 2 item 2)
   const c5Y=fi===0?0.30:y0
   c5Geos.push(makePlaqueQuad(.98,.33,2,C5_DOOR_X,c5Y+2.68,b.c5Z,-Math.PI/2))

   // Light interior fixture obstacles (keep x ∈ [-18.0, -16.2] doorway entries 100% clear)
   for(const z0 of [b.sZ0,b.nZ0]){
    obstacles.push(new T.Box3(new T.Vector3(ROOM_X0,y0,z0),new T.Vector3(ROOM_X0+1.22,y0+1.95,z0+ROOM_D)))
    obstacles.push(new T.Box3(new T.Vector3(ROOM_X0+1.65,y0,z0+ROOM_D-.55),new T.Vector3(ROOM_X0+3.55,y0+.90,z0+ROOM_D)))
   }
   obstacles.push(new T.Box3(new T.Vector3(ROOM_X0+1.26,y0,b.nZ0),new T.Vector3(ROOM_X0+2.40,y0+1.95,b.nZ0+1.16)))
  })

  ;[floorIM,menIM,womenIM,menCrIM,womenCrIM].forEach(im=>{im.instanceMatrix.needsUpdate=true;wcGrp.add(im)})
  wcGrp.add(new T.Mesh(mergeGeometries(wcGeos),plaqueMat))
  c5Grp.add(new T.Mesh(mergeGeometries(c5Geos),plaqueMat))
  wcGrp.visible=false;c5Grp.visible=false
  scene.add(wcGrp,c5Grp)
  buildings.push({id:b.id,wcGrp,wcBounds,c5Grp,plaqueBounds})
 }

 return {
  update(camera,frustum){
   const eye=camera.position
   for(const b of buildings){
    const wcInView=!frustum||frustum.intersectsBox(b.wcBounds)
    b.wcGrp.visible=wcInView&&b.wcBounds.distanceToPoint(eye)<=28
    const c5InView=!frustum||frustum.intersectsBox(b.plaqueBounds)
    b.c5Grp.visible=c5InView&&b.plaqueBounds.distanceToPoint(eye)<=32
   }
  },
  getObstacles(){return obstacles},
 }
}
