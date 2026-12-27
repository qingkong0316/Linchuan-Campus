// Rich 3D Sports Courts, Track, Gym, Canteen 1F & Flag Plaza Props + Interactions
// Strict draw-call budget: static parts merged per material or InstancedMesh,
// and per-venue distance/altitude culling guarantees 0 extra draw calls in distant aerial views.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const CARD_KEY='linchuan-canteen-card'
const TASTED_KEY='linchuan-canteen-tasted'
export const CANTEEN_DISHES=[
 {id:'niuzha',name:'临川牛杂',price:10,emoji:'🍜',icon:'🍜',desc:'爽辣牛杂配米粉，抚州早八魂！',note:'爽辣牛杂配米粉，抚州早八魂！'},
 {id:'paofen',name:'抚州泡粉',price:7,emoji:'🥣',icon:'🥣',desc:'骨汤浸润细滑泡粉，清香回甘！',note:'骨汤浸润细滑泡粉，清香回甘！'},
 {id:'caigeng',name:'临川菜梗',price:6,emoji:'🥬',icon:'🥬',desc:'芥菜梗脆爽开胃，临川下饭神器！',note:'芥菜梗脆爽开胃，临川下饭神器！'},
 {id:'waguan',name:'瓦罐煨汤',price:8,emoji:'🍲',icon:'🍲',desc:'炭火慢煨排骨莲藕，暖胃又补脑！',note:'炭火慢煨排骨莲藕，暖胃又补脑！'},
 {id:'miju',name:'南丰蜜桔汁',price:5,emoji:'🍊',icon:'🍊',desc:'鲜榨南丰蜜桔，酸甜解渴维C满格！',note:'鲜榨南丰蜜桔，酸甜解渴维C满格！'},
 {id:'zixi',name:'资溪手工面包',price:9,emoji:'🥐',icon:'🥐',desc:'“中国面包之乡”现烤，麦香松软！',note:'“中国面包之乡”现烤，麦香松软！'},
 {id:'ousitang',name:'抚州藕丝糖',price:4,emoji:'🍬',icon:'🍬',desc:'拉丝酥脆清甜不腻，童年校园零食！',note:'拉丝酥脆清甜不腻，童年校园零食！'},
 {id:'tanggao',name:'东乡糖糕',price:5,emoji:'🥮',icon:'🥮',desc:'外酥里糯红糖流心，课间元气甜点！',note:'外酥里糯红糖流心，课间元气甜点！'},
]
const DISHES=CANTEEN_DISHES

function aabbBox(id,cx,cy,cz,w,h,d,ry=0,walkableTop=false,jumpable=false){
 const cs=Math.abs(Math.cos(ry)),sn=Math.abs(Math.sin(ry))
 const hx=(w*cs+d*sn)*.5,hz=(w*sn+d*cs)*.5
 return {id,minX:cx-hx,maxX:cx+hx,minY:cy-h*.5,maxY:cy+h*.5,minZ:cz-hz,maxZ:cz+hz,walkableTop,jumpable}
}

function normGeo(g){
 const ng=g.index?g.toNonIndexed():g.clone()
 if(!ng.attributes.normal)ng.computeVertexNormals()
 if(!ng.attributes.uv){
  const n=ng.attributes.position.count
  ng.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2))
 }
 return ng
}
function mergeSafe(list){return mergeGeometries(list.map(normGeo),false)}
function box(w,h,d,tx=0,ty=0,tz=0,ry=0){
 const g=new T.BoxGeometry(w,h,d)
 if(ry)g.rotateY(ry)
 g.translate(tx,ty,tz)
 return g
}
function cyl(rt,rb,h,seg=10,tx=0,ty=0,tz=0,rx=0,rz=0){
 const g=new T.CylinderGeometry(rt,rb,h,seg)
 if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz)
 g.translate(tx,ty,tz)
 return g
}

function makeNetTex(cell=16,color='rgba(255,255,255,0.78)'){
 const c=document.createElement('canvas');c.width=c.height=128
 const x=c.getContext('2d')
 x.strokeStyle=color;x.lineWidth=2
 for(let i=0;i<=128;i+=cell){
  x.beginPath();x.moveTo(i,0);x.lineTo(i,128);x.stroke()
  x.beginPath();x.moveTo(0,i);x.lineTo(128,i);x.stroke()
 }
 const tex=new T.CanvasTexture(c)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace
 return tex
}

function makeBackboardTex(){
 const c=document.createElement('canvas');c.width=512;c.height=320
 const x=c.getContext('2d')
 x.fillStyle='rgba(220,242,252,0.34)';x.fillRect(0,0,512,320)
 x.strokeStyle='rgba(255,255,255,0.95)';x.lineWidth=14;x.strokeRect(10,10,492,300)
 x.lineWidth=10;x.strokeRect(184,136,144,116)
 x.fillStyle='rgba(255,255,255,0.16)';x.fillRect(22,22,468,78)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 return tex
}

function makeGlowTex(){
 const c=document.createElement('canvas');c.width=c.height=128
 const x=c.getContext('2d'),g=x.createRadialGradient(64,64,2,64,64,62)
 g.addColorStop(0,'rgba(255,250,230,0.95)');g.addColorStop(.28,'rgba(255,235,185,0.48)');g.addColorStop(1,'rgba(255,220,160,0)')
 x.fillStyle=g;x.fillRect(0,0,128,128)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 return tex
}

function makeArchCanvas(){
 const c=document.createElement('canvas');c.width=1024;c.height=256
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 function paint(clockText='00:00.00'){
  const x=c.getContext('2d')
  const g=x.createLinearGradient(0,0,1024,0)
  g.addColorStop(0,'#9d1920');g.addColorStop(.5,'#c9272b');g.addColorStop(1,'#9d1920')
  x.fillStyle=g;x.fillRect(0,0,1024,256)
  x.fillStyle='#f8d97c';x.fillRect(0,0,1024,10);x.fillRect(0,246,1024,10)
  x.textAlign='center';x.textBaseline='middle'
  x.fillStyle='#fff9e4';x.font='bold 46px "Microsoft YaHei",sans-serif'
  x.fillText('临川一中田径场 · 青春开跑',512,78)
  x.fillStyle='#101820';x.fillRect(342,130,340,92)
  x.strokeStyle='#f5cf6e';x.lineWidth=4;x.strokeRect(342,130,340,92)
  x.fillStyle='#5aff9d';x.font='bold 52px "Consolas","Microsoft YaHei",monospace'
  x.fillText(clockText,512,178)
  tex.needsUpdate=true
 }
 paint('08:00.00')
 return {tex,paint}
}

function makeScoreboardCanvas(title){
 const c=document.createElement('canvas');c.width=512;c.height=320
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 function paint(score=0,best=0,sub='按 F 开始60秒投篮'){
  const x=c.getContext('2d')
  x.fillStyle='#111922';x.fillRect(0,0,512,320)
  x.strokeStyle='#e8a93c';x.lineWidth=8;x.strokeRect(8,8,496,304)
  x.textAlign='center';x.textBaseline='middle'
  x.fillStyle='#ffe28a';x.font='bold 30px "Microsoft YaHei",sans-serif'
  x.fillText(title,256,48)
  x.fillStyle='#192634';x.fillRect(38,88,200,136);x.fillRect(274,88,200,136)
  x.fillStyle='#8fd3c5';x.font='bold 22px "Microsoft YaHei",sans-serif'
  x.fillText('本局得分',138,116);x.fillText('球场纪录',374,116)
  x.fillStyle='#ff6b3d';x.font='bold 74px "Consolas",monospace'
  x.fillText(String(score).padStart(2,'0'),138,176)
  x.fillStyle='#57f2a8';x.fillText(String(best).padStart(2,'0'),374,176)
  x.fillStyle='#d8e6f2';x.font='bold 24px "Microsoft YaHei",sans-serif'
  x.fillText(sub,256,272)
  tex.needsUpdate=true
 }
 paint(0,0)
 return {tex,paint}
}

function makeMenuLightboxTex(){
 const c=document.createElement('canvas');c.width=1024;c.height=256
 const x=c.getContext('2d')
 x.fillStyle='#fff6e2';x.fillRect(0,0,1024,256)
 const cols=['#b82924','#1d6f5c','#c4681c','#265c96','#d4741a','#7a4b2a','#a83f6b','#3c6d45']
 DISHES.forEach((d,i)=>{
  const col=i%4,row=Math.floor(i/4),ox=col*256,oy=row*128
  x.fillStyle=cols[i%cols.length];x.fillRect(ox+6,oy+6,244,116)
  x.strokeStyle='#ffe296';x.lineWidth=3;x.strokeRect(ox+10,oy+10,236,108)
  x.textAlign='center';x.textBaseline='middle'
  x.fillStyle='#ffe69e';x.font='bold 16px "Microsoft YaHei",sans-serif'
  x.fillText(`临川风味 · 窗口0${i+1}`,ox+128,oy+34)
  x.fillStyle='#ffffff';x.font='bold 27px "Microsoft YaHei",sans-serif'
  x.fillText(d.name,ox+128,oy+68)
  x.fillStyle='#fff1be';x.font='bold 20px "Microsoft YaHei",sans-serif'
  x.fillText(`¥${d.price} / 份`,ox+128,oy+100)
 })
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 return tex
}

function makeFlagTex(){
 const c=document.createElement('canvas');c.width=384;c.height=256
 const x=c.getContext('2d')
 x.fillStyle='#de2910';x.fillRect(0,0,384,256)
 const star=(cx,cy,r,rot=0)=>{
  x.save();x.translate(cx,cy);x.rotate(rot);x.fillStyle='#ffde00';x.beginPath()
  for(let i=0;i<10;i++){
   const rad=i%2?r*.38:r,a=i*Math.PI/5-Math.PI/2
   if(i===0)x.moveTo(Math.cos(a)*rad,Math.sin(a)*rad)
   else x.lineTo(Math.cos(a)*rad,Math.sin(a)*rad)
  }
  x.closePath();x.fill();x.restore()
 }
 star(64,66,34)
 ;[[128,30,.3],[152,54,.6],[152,90,0],[128,114,-.4]].forEach(([sx,sy,r])=>star(sx,sy,11,r))
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 return tex
}
function pushBench(woodArr,metalArr,benches,x,y,z,ry,label,len=2.1,obstacles=null,obsId='bench'){
 const cs=Math.cos(ry),sn=Math.sin(ry)
 woodArr.push(box(len,.07,.46,x,y+.45,z,ry))
 woodArr.push(box(len,.34,.06,x-sn*.20,y+.74,z-cs*.20,ry))
 for(const lx of [-len*.38,len*.38]){
  metalArr.push(box(.07,.44,.42,x+cs*lx,y+.22,z-sn*lx,ry))
 }
 benches.push({
  pos:{x,y:y+.04,z},
  standPos:{x:x+sn*.62,y,z:z+cs*.62},
  yaw:ry,label,
 })
 if(obstacles)obstacles.push(aabbBox(obsId,x,y+.25,z,len,.50,.48,ry,true,true))
}

function buildTrack(mats,benches,obstacles){
 const g=new T.Group()
 const red=[],white=[],dark=[],wood=[],nets=[]
 // 1. Iconic Start/Finish Timing Arch spanning west home straightaway (x=-151.6..-140.6, z=165)
 const ax=-146.1,az=165.0
 for(const [i,px] of [[0,ax-5.4],[1,ax+5.4]]){
  red.push(box(.56,5.2,.56,px,2.65,az))
  white.push(box(.74,.28,.74,px,.18,az),box(.64,.16,.64,px,5.25,az))
  obstacles?.push(aabbBox(`track-arch-post-${i}`,px,2.65,az,.74,5.3,.74,0,false,false))
 }
 red.push(box(11.4,.42,.58,ax,5.38,az))
 white.push(box(11.6,.12,.64,ax,5.62,az),box(11.2,.12,.62,ax,4.16,az))
 dark.push(box(9.6,1.16,.18,ax,4.76,az))
 const archCanvas=makeArchCanvas()
 const archMat=new T.MeshStandardMaterial({map:archCanvas.tex,roughness:.32,emissive:0x321210,emissiveIntensity:.55})
 const archFront=new T.Mesh(new T.PlaneGeometry(9.4,1.12),archMat)
 archFront.position.set(ax,4.76,az+.11)
 const archBack=archFront.clone();archBack.position.z=az-.11;archBack.rotation.y=Math.PI
 g.add(archFront,archBack)
 // 2. Six-lane starting blocks at sprint start line (z=92)
 for(let ln=0;ln<6;ln++){
  const sx=-149.8+ln*1.55
  red.push(box(.10,.06,.78,sx,.08,92.0))
  dark.push(box(.24,.18,.14,sx,.14,91.82),box(.24,.16,.14,sx,.13,92.18))
 }
 // 3. Red/white hurdle racks along outer east lane (x=-50.6)
 for(const hz of [98,116,134,152,170]){
  white.push(box(1.18,.08,.06,-50.6,.98,hz))
  red.push(box(.26,.085,.07,-50.9,.98,hz),box(.26,.085,.07,-50.3,.98,hz))
  dark.push(box(.06,.92,.06,-51.14,.50,hz),box(.06,.92,.06,-50.06,.50,hz),box(.06,.05,.52,-51.14,.08,hz+.22),box(.06,.05,.52,-50.06,.08,hz+.22))
 }
 // 4. Two infield soccer goalposts + translucent net frames + 4 corner flags
 for(const [gi,[gz,dir]] of [[86.0,-1],[184.5,1]].entries()){
  const cx=-99.75,gw=7.32,gh=2.44,gd=2.1
  white.push(box(.12,gh,.12,cx-gw/2,gh/2+.08,gz),box(.12,gh,.12,cx+gw/2,gh/2+.08,gz),box(gw+.12,.12,.12,cx,gh+.08,gz))
  white.push(box(.07,gh,.07,cx-gw/2,gh/2+.08,gz+dir*gd),box(.07,gh,.07,cx+gw/2,gh/2+.08,gz+dir*gd),box(gw,.07,.07,cx,gh+.08,gz+dir*gd))
  white.push(box(.07,.07,gd,cx-gw/2,gh+.08,gz+dir*gd/2),box(.07,.07,gd,cx+gw/2,gh+.08,gz+dir*gd/2))
  obstacles?.push(
   aabbBox(`goal-${gi}-fl`,cx-gw/2,gh/2+.08,gz,.22,gh,.22,0,false,false),
   aabbBox(`goal-${gi}-fr`,cx+gw/2,gh/2+.08,gz,.22,gh,.22,0,false,false),
   aabbBox(`goal-${gi}-bl`,cx-gw/2,gh/2+.08,gz+dir*gd,.18,gh,.18,0,false,false),
   aabbBox(`goal-${gi}-br`,cx+gw/2,gh/2+.08,gz+dir*gd,.18,gh,.18,0,false,false),
   aabbBox(`goal-${gi}-back`,cx,gh/2+.08,gz+dir*gd,gw,.24,.16,0,false,false)
  )
  nets.push(new T.PlaneGeometry(gw,gh).translate(cx,gh/2+.08,gz+dir*gd))
  nets.push(new T.PlaneGeometry(gd,gh).rotateY(Math.PI/2).translate(cx-gw/2,gh/2+.08,gz+dir*gd/2))
  nets.push(new T.PlaneGeometry(gd,gh).rotateY(Math.PI/2).translate(cx+gw/2,gh/2+.08,gz+dir*gd/2))
  nets.push(new T.PlaneGeometry(gw,gd).rotateX(-Math.PI/2).translate(cx,gh+.08,gz+dir*gd/2))
 }
 for(const [fx,fz] of [[-136.5,84],[-63.0,84],[-136.5,186.5],[-63.0,186.5]]){
  white.push(cyl(.022,.025,1.45,6,fx,.80,fz))
  red.push(box(.34,.22,.02,fx+.17,1.40,fz))
 }
 // 5. Trackside coach benches (sittable!) + hydration cooler + field distance markers
 for(const [bi,bz] of [122,135,148].entries())pushBench(wood,dark,benches,-151.6,.05,bz,Math.PI/2,'田径场教练席',2.2,obstacles,`track-bench-w-${bi}`)
 pushBench(wood,dark,benches,-48.4,.05,135,-Math.PI/2,'田径场东侧看席',2.2,obstacles,'track-bench-e-0')
 red.push(cyl(.28,.26,.68,10,-151.5,.98,141.5))
 white.push(cyl(.29,.29,.08,10,-151.5,1.35,141.5))
 dark.push(box(.72,.60,.72,-151.5,.35,141.5))
 obstacles?.push(aabbBox('track-cooler',-151.5,.70,141.5,.74,1.35,.74,0,true,true))
 for(const mz of [92,128,165,198]){
  white.push(box(.10,.68,.46,-139.2,.40,mz))
  red.push(box(.12,.22,.40,-139.2,.56,mz))
 }
 g.add(new T.Mesh(mergeSafe(red),mats.red),new T.Mesh(mergeSafe(white),mats.white),
  new T.Mesh(mergeSafe(dark),mats.dark),new T.Mesh(mergeSafe(wood),mats.wood),
  new T.Mesh(mergeSafe(nets),mats.goalNet))
 return {group:g,center:new T.Vector3(-99.75,0,135.25),setTrackClock:t=>archCanvas.paint(t)}
}

function buildBasketballArea(cfg,mats,benches,hoopOut,obstacles){
 const g=new T.Group()
 const wood=[],dark=[],dummy=new T.Object3D()
 const hoops=cfg.hoops
 // 1. Instanced white woven net cones + tempered-glass backboards on every existing hoop
 const netGeo=new T.CylinderGeometry(.225,.145,.44,12,1,true)
 const netIm=new T.InstancedMesh(netGeo,mats.hoopNet,hoops.length)
 const boardGeo=new T.BoxGeometry(1.80,1.06,.045)
 const boardIm=new T.InstancedMesh(boardGeo,mats.backboard,hoops.length)
 hoops.forEach(([hx,hz,dir],i)=>{
  dummy.position.set(hx,2.80,hz);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix()
  netIm.setMatrixAt(i,dummy.matrix)
  const bz=hz-dir*.34
  dummy.position.set(hx,3.38,bz);dummy.rotation.set(0,dir>0?0:Math.PI,0);dummy.updateMatrix()
  boardIm.setMatrixAt(i,dummy.matrix)
  obstacles?.push(aabbBox(`${cfg.id}-hoop-pole-${i}`,hx,1.65,hz-dir*.95,.42,3.2,.42,0,false,false))
  hoopOut.push({
   id:`${cfg.id}-${i}`,court:cfg.id,courtName:cfg.title,
   rim:[hx,3.03,hz],boardZ:bz,normalZ:dir,
   shootPos:[hx,.05,hz+dir*5.0],
  })
 })
 netIm.instanceMatrix.needsUpdate=boardIm.instanceMatrix.needsUpdate=true
 g.add(netIm,boardIm)
 // 2. Courtside electronic LED scoreboard stand
 const [sx,sz,sry]=cfg.scoreboard
 dark.push(box(.12,2.2,.12,sx-.9,1.15,sz,sry),box(.12,2.2,.12,sx+.9,1.15,sz,sry),box(2.16,1.38,.14,sx,1.98,sz,sry))
 obstacles?.push(aabbBox(`${cfg.id}-scoreboard`,sx,1.38,sz,2.2,2.68,.36,sry,false,false))
 const sb=makeScoreboardCanvas(cfg.title)
 const sbMat=new T.MeshStandardMaterial({map:sb.tex,roughness:.25,emissive:0x1b2430,emissiveIntensity:.65})
 const sbMesh=new T.Mesh(new T.PlaneGeometry(2.04,1.26),sbMat)
 sbMesh.position.set(sx+Math.sin(sry)*.085,1.98,sz+Math.cos(sry)*.085);sbMesh.rotation.y=sry
 g.add(sbMesh)
 // 3. Sittable wooden team benches
 cfg.benches.forEach(([bx,bz,bry],i)=>pushBench(wood,dark,benches,bx,.05,bz,bry,cfg.title+'替补席',2.3,obstacles,`${cfg.id}-bench-${i}`))
 // 4. Ball racks with orange basketballs (1 InstancedMesh)
 const ballPts=[]
 cfg.racks.forEach(([rx,rz,rry],i)=>{
  const cs=Math.cos(rry),sn=Math.sin(rry)
  dark.push(box(1.38,.06,.42,rx,.14,rz,rry),box(1.38,.05,.42,rx,.56,rz,rry),box(1.38,.05,.42,rx,.98,rz,rry))
  for(const lx of [-.66,.66])dark.push(box(.06,1.02,.42,rx+cs*lx,.54,rz-sn*lx,rry))
  for(const ry of [.71,1.13])for(const lx of [-.42,0,.42])ballPts.push([rx+cs*lx,ry,rz-sn*lx])
  obstacles?.push(aabbBox(`${cfg.id}-rack-${i}`,rx,.62,rz,1.42,1.20,.48,rry,true,true))
 })
 const ballsIm=new T.InstancedMesh(new T.SphereGeometry(.125,10,8),mats.ball,ballPts.length)
 ballPts.forEach(([x,y,z],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();ballsIm.setMatrixAt(i,dummy.matrix)})
 ballsIm.instanceMatrix.needsUpdate=true
 g.add(ballsIm)
 // 5. Night court floodlight poles + additive glow halos (halos visible only at night)
 const haloIm=new T.InstancedMesh(new T.PlaneGeometry(5.6,5.6),mats.floodGlow,cfg.lights.length)
 cfg.lights.forEach(([lx,lz],i)=>{
  dark.push(cyl(.10,.14,8.2,8,lx,4.15,lz),box(1.3,.32,.36,lx,8.25,lz))
  obstacles?.push(aabbBox(`${cfg.id}-light-${i}`,lx,4.15,lz,.38,8.2,.38,0,false,false))
  dummy.position.set(lx,8.1,lz);dummy.rotation.set(-Math.PI*.35,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix()
  haloIm.setMatrixAt(i,dummy.matrix)
 })
 haloIm.instanceMatrix.needsUpdate=true
 haloIm.visible=false
 g.add(haloIm,new T.Mesh(mergeSafe(wood),mats.wood),new T.Mesh(mergeSafe(dark),mats.dark))
 return {group:g,center:new T.Vector3(cfg.center[0],0,cfg.center[1]),halos:haloIm,setScore:(s,b,sub)=>sb.paint(s,b,sub)}
}
function buildTennis(mats,benches,obstacles){
 const g=new T.Group()
 const white=[],dark=[],wood=[],nets=[]
 // Two side-by-side tennis courts centered at x=-180.1 and x=-159.4, net at z=-119.25
 ;[-180.1,-159.4].forEach((cx,ci)=>{
  dark.push(cyl(.045,.05,1.12,8,cx-6.1,.61,-119.25),cyl(.045,.05,1.12,8,cx+6.1,.61,-119.25))
  obstacles?.push(
   aabbBox(`tennis-post-${ci}-l`,cx-6.1,.61,-119.25,.24,1.15,.24,0,false,false),
   aabbBox(`tennis-post-${ci}-r`,cx+6.1,.61,-119.25,.24,1.15,.24,0,false,false)
  )
  white.push(box(12.2,.075,.045,cx,1.02,-119.25))
  nets.push(new T.PlaneGeometry(12.1,.94).translate(cx,.54,-119.25))
 })
 // Elevated umpire chair between the two courts at [-169.75, 0.05, -119.25]
 const ux=-169.75,uz=-119.25
 dark.push(
  box(.06,2.15,.06,ux-.38,1.12,uz-.35),box(.06,2.15,.06,ux+.38,1.12,uz-.35),
  box(.06,1.80,.06,ux-.38,.95,uz+.35),box(.06,1.80,.06,ux+.38,.95,uz+.35),
  box(.82,.06,.74,ux,1.72,uz),box(.82,.06,.74,ux,.95,uz)
 )
 for(let r=0;r<4;r++)dark.push(box(.76,.045,.05,ux,.38+r*.36,uz+.35))
 wood.push(box(.72,.08,.56,ux,1.80,uz-.02),box(.72,.52,.07,ux,2.08,uz-.28))
 white.push(box(1.10,.06,1.05,ux,2.72,uz-.06))
 dark.push(box(.04,.64,.04,ux-.38,2.42,uz-.35),box(.04,.64,.04,ux+.38,2.42,uz-.35))
 obstacles?.push(aabbBox('tennis-umpire-chair',ux,1.40,uz,.92,2.75,.86,0,false,false))
 // Courtside player benches (sittable!)
 pushBench(wood,dark,benches,ux,.05,-112.2,Math.PI/2,'网球场球员休息席',2.2,obstacles,'tennis-bench-0')
 pushBench(wood,dark,benches,ux,.05,-126.2,-Math.PI/2,'网球场球员休息席',2.2,obstacles,'tennis-bench-1')
 g.add(new T.Mesh(mergeSafe(white),mats.white),new T.Mesh(mergeSafe(dark),mats.dark),
  new T.Mesh(mergeSafe(wood),mats.wood),new T.Mesh(mergeSafe(nets),mats.goalNet))
 return {group:g,center:new T.Vector3(-169.75,0,-119.25)}
}

function buildGym(mats,benches,obstacles){
 const g=new T.Group()
 const white=[],dark=[],wood=[],nets=[]
 // 3 showcase badminton courts right under the tournament banner (x=-99, -89, -79; z=-3.7..9.7; net at z=3.0)
 ;[-99.0,-89.0,-79.0].forEach((cx,ci)=>{
  // Crisp court floor boundary accents (y=0.118 to avoid z-fighting with GLB floor)
  white.push(
   box(6.16,.012,.06,cx,.118,-3.7),box(6.16,.012,.06,cx,.118,9.7),
   box(.06,.012,13.4,cx-3.05,.118,3.0),box(.06,.012,13.4,cx+3.05,.118,3.0),
   box(6.10,.012,.05,cx,.118,1.02),box(6.10,.012,.05,cx,.118,4.98),
   box(.05,.012,13.4,cx,.118,3.0)
  )
  // Net posts + crisp white top tape + translucent badminton net
  dark.push(cyl(.032,.038,1.56,8,cx-3.12,.88,3.0),cyl(.032,.038,1.56,8,cx+3.12,.88,3.0))
  obstacles?.push(
   aabbBox(`gym-net-post-${ci}-l`,cx-3.12,.88,3.0,.20,1.56,.20,0,false,false),
   aabbBox(`gym-net-post-${ci}-r`,cx+3.12,.88,3.0,.20,1.56,.20,0,false,false)
  )
  white.push(box(6.24,.065,.035,cx,1.62,3.0))
  nets.push(new T.PlaneGeometry(6.20,.78).translate(cx,1.21,3.0))
 })
 // Courtside flip-scoreboard at [-84.0, 0.10, 12.6] (central walkway)
 dark.push(box(.96,.06,.48,-84.0,.92,12.6),box(.06,.82,.06,-84.38,.51,12.6),box(.06,.82,.06,-83.62,.51,12.6))
 obstacles?.push(aabbBox('gym-scoreboard',-84.0,.82,12.6,1.02,1.52,.54,0,false,false))
 const flip=makeScoreboardCanvas('风雨操场 · 羽球节奏赛')
 flip.paint(0,0,'按 F 开始羽毛球对打')
 const flipMat=new T.MeshStandardMaterial({map:flip.tex,roughness:.30,emissive:0x10221e,emissiveIntensity:.45})
 const flipMesh=new T.Mesh(new T.PlaneGeometry(.92,.56),flipMat)
 flipMesh.position.set(-84.0,1.24,12.68)
 g.add(flipMesh)
 // Bleacher bench rows (sittable!) along north wall & east walkway
 ;[-106,-94,-82,-70].forEach((bx,i)=>pushBench(wood,dark,benches,bx,.10,-12.6,0,'风雨操场观众席',2.6,obstacles,`gym-bench-n-${i}`))
 pushBench(wood,dark,benches,-73.2,.10,12.6,-Math.PI/2,'风雨操场球员席',2.4,obstacles,'gym-bench-e-0')
 // Equipment rack (rackets + shuttle tubes) at [-93.6, 0.10, 12.6]
 dark.push(box(1.4,.06,.48,-93.6,.22,12.6),box(1.4,.06,.48,-93.6,1.02,12.6),box(.06,1.08,.48,-94.26,.64,12.6),box(.06,1.08,.48,-92.94,.64,12.6))
 obstacles?.push(aabbBox('gym-equip-rack',-93.6,.74,12.6,1.44,1.35,.52,0,true,true))
 white.push(cyl(.045,.045,.42,8,-93.9,1.26,12.6),cyl(.045,.045,.42,8,-93.6,1.26,12.6),cyl(.045,.045,.42,8,-93.3,1.26,12.6))
 g.add(new T.Mesh(mergeSafe(white),mats.white),new T.Mesh(mergeSafe(dark),mats.dark),
  new T.Mesh(mergeSafe(wood),mats.wood),new T.Mesh(mergeSafe(nets),mats.goalNet))
 return {group:g,center:new T.Vector3(-87.25,.1,11.5),setGymScore:(r,b)=>flip.paint(r,b,`连击 ${r} · 最高 ${b}`)}
}

function readCardBalance(){
 try{const v=parseFloat(localStorage.getItem(CARD_KEY));return Number.isFinite(v)?v:100}catch{return 100}
}
function saveCardBalance(v){
 try{localStorage.setItem(CARD_KEY,v.toFixed(2))}catch{}
}

function readTastedSet(){
 try{
  const raw=JSON.parse(localStorage.getItem(TASTED_KEY)||'[]')
  return new Set(Array.isArray(raw)?raw:[])
 }catch{return new Set()}
}
function saveTastedSet(s){
 try{localStorage.setItem(TASTED_KEY,JSON.stringify([...s]))}catch{}
}

function buildCanteen(mats,benches,{audio,toast,profile},obstacles){
 const g=new T.Group()
 const steel=[],dark=[],dummy=new T.Object3D()
 // Featured specialty serving counter bays in south-east & south-west lobby wings (clear of [1,0.5,9] entry & z<=5 tables)
 const bays=[[-10.5,11.6,Math.PI],[11.5,11.6,Math.PI]]
 bays.forEach(([bx,bz],bi)=>{
  steel.push(box(7.8,.94,.95,bx,.97,bz),box(7.8,.08,1.06,bx,1.46,bz))
  dark.push(box(7.8,.08,.12,bx,2.42,bz+.32),box(.08,1.9,.08,bx-3.8,1.5,bz+.32),box(.08,1.9,.08,bx+3.8,1.5,bz+.32))
  // Card reader terminal on counter
  dark.push(box(.32,.26,.22,bx+2.4,1.62,bz-.24))
  obstacles?.push(aabbBox(`canteen-counter-${bi}`,bx,1.0,bz,7.8,1.0,1.06,0,true,false))
 })
 // Illuminated menu lightboxes ("临川牛杂粉", "抚州瓦罐汤", "家常小炒", "营养套餐")
 const menuTex=makeMenuLightboxTex()
 const menuMat=new T.MeshStandardMaterial({map:menuTex,roughness:.25,emissive:0xffe4b8,emissiveMap:menuTex,emissiveIntensity:.62})
 const lbGeos=[
  new T.PlaneGeometry(7.6,1.18).rotateY(Math.PI).translate(-10.5,2.92,11.35),
  new T.PlaneGeometry(7.6,1.18).rotateY(Math.PI).translate(11.5,2.92,11.35),
  new T.PlaneGeometry(14.0,1.65).translate(3.0,3.18,-39.55), // north main stall bay
 ]
 g.add(new T.Mesh(mergeSafe(lbGeos),menuMat))
 // Instanced stainless-steel dining tables & stools (sittable!) in clean open bays
 const tableCoords=[[-17.5,8.6],[-12.5,8.6],[11.5,8.4],[16.5,8.4],[21.5,8.4],[-17.5,11.2],[19.5,11.2]]
 const tableG=mergeSafe([box(1.55,.06,.78,0,.76,0),box(.06,.74,.06,-.68,.37,-.32),box(.06,.74,.06,.68,.37,-.32),box(.06,.74,.06,-.68,.37,.32),box(.06,.74,.06,.68,.37,.32)])
 const tableIm=new T.InstancedMesh(tableG,mats.steel,tableCoords.length)
 const stoolPts=[]
 tableCoords.forEach(([tx,tz],i)=>{
  dummy.position.set(tx,.50,tz);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix()
  tableIm.setMatrixAt(i,dummy.matrix)
  obstacles?.push(aabbBox(`canteen-table-${i}`,tx,.89,tz,1.55,.79,.78,0,true,true))
  for(const dz of [-.62,.62])for(const dx of [-.42,.42])stoolPts.push([tx+dx,.50,tz+dz,dz>0?Math.PI:0])
  benches.push({pos:{x:tx-.42,y:.52,z:tz+.62},standPos:{x:tx-.42,y:.50,z:tz+1.05},yaw:Math.PI,label:'食堂一楼不锈钢餐位'})
 })
 tableIm.instanceMatrix.needsUpdate=true
 const stoolG=mergeSafe([cyl(.17,.17,.05,10,0,.46,0),cyl(.035,.04,.44,8,0,.22,0)])
 const stoolIm=new T.InstancedMesh(stoolG,mats.stool,stoolPts.length)
 stoolPts.forEach(([x,y,z],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();stoolIm.setMatrixAt(i,dummy.matrix)})
 stoolIm.instanceMatrix.needsUpdate=true
 // Also register sit anchors along the existing maple tables near the entrance (z=3..5)
 for(const tx of [-6,0,2,8])benches.push({pos:{x:tx,y:.52,z:5.6},standPos:{x:tx,y:.50,z:6.3},yaw:Math.PI,label:'食堂一楼枫木餐桌'})
 g.add(tableIm,stoolIm,new T.Mesh(mergeSafe(steel),mats.steel),new T.Mesh(mergeSafe(dark),mats.dark))
 let balance=readCardBalance()
 const tastedFallback=readTastedSet()
 const getTastedDishes=()=>{
  const pList=profile?.getState?.()?.dishes
  return Array.isArray(pList)?new Set(pList):tastedFallback
 }
 function orderDish(idx=0){
  const dish=DISHES[idx%DISHES.length]
  if(balance<dish.price){
   balance+=50;saveCardBalance(balance)
   audio?.playChime?.()
   return {ok:true,balance,dish,msg:`校园卡余额不足，已自动充值 ¥50！当前余额 ¥${balance.toFixed(2)}`}
  }
  balance=Math.max(0,balance-dish.price);saveCardBalance(balance)
  let newlyTasted=false,badgeUnlocked=false
  if(profile?.markCollected){
   const r=profile.markCollected('dishes',dish.id,15)
   newlyTasted=!!r?.added
   if(newlyTasted&&r.count>=DISHES.length){
    badgeUnlocked=true
    profile.addCredits?.(60,'解锁「一中干饭王」徽章')
   }
  }else if(!tastedFallback.has(dish.id)){
   tastedFallback.add(dish.id);saveTastedSet(tastedFallback)
   newlyTasted=true
   if(tastedFallback.size>=DISHES.length)badgeUnlocked=true
  }
  const count=getTastedDishes().size
  if(badgeUnlocked){
   audio?.playChime?.()
   return {ok:true,balance,dish,newlyTasted,badgeUnlocked,count,msg:`解锁「一中干饭王」徽章！集齐 ${DISHES.length}/${DISHES.length} 道临川美食 +60 奖励学分！`}
  }
  audio?.playStamp?.()
  const colTag=newlyTasted?` · 新图鉴 +15学分 (${count}/${DISHES.length})`:''
  return {ok:true,balance,dish,newlyTasted,count,msg:`${dish.emoji} 刷卡成功 · ${dish.name}（-¥${dish.price}，余额 ¥${balance.toFixed(2)}）${colTag} · ${dish.desc}`}
 }
 function topUp(amt=50){
  balance+=amt;saveCardBalance(balance);audio?.playChime?.()
  return {ok:true,balance,msg:`虚拟校园卡充值 +¥${amt}，当前余额 ¥${balance.toFixed(2)}`}
 }
 return {group:g,center:new T.Vector3(3.75,.5,-17.75),orderDish,topUp,getBalance:()=>balance,getTastedDishes:()=>[...getTastedDishes()],dishes:DISHES}
}

function buildFlagPlaza(scene,mats,{audio,toast},obstacles){
 const g=new T.Group()
 const flagMat=new T.MeshStandardMaterial({map:makeFlagTex(),roughness:.62,side:T.DoubleSide,emissive:0x320504,emissiveIntensity:.18})
 const flagGeo=new T.PlaneGeometry(3.2,2.1,10,2);flagGeo.translate(1.6,0,0)
 const flagMesh=new T.Mesh(flagGeo,flagMat)
 flagMesh.position.set(105.04,17.6,65.06)
 // Small ceremonial speaker/control plinth at base of flagpole
 const plinth=new T.Mesh(mergeSafe([box(.74,.96,.52,105.0,.52,66.85),box(.84,.08,.62,105.0,1.02,66.85)]),mats.dark)
 obstacles?.push(
  aabbBox('flag-pedestal',105.0,.45,65.0,1.45,.90,1.45,0,true,true),
  aabbBox('flag-control-plinth',105.0,.53,66.85,.86,1.06,.64,0,true,true)
 )
 g.add(flagMesh,plinth)
 let staticFlag=null,raising=false,progress=1,lastChime=0
 const findStaticFlag=()=>{
  if(staticFlag)return staticFlag
  scene.traverse(o=>{if(o.isMesh&&o.userData?.id==='FLAG'&&o.material?.name==='朱红')staticFlag=o})
  return staticFlag
 }
 function startCeremony(){
  const sf=findStaticFlag();if(sf)sf.visible=false
  raising=true;progress=0;lastChime=0
  flagMesh.position.y=2.6
  audio?.playChime?.()
  return {ok:true,msg:'升旗仪式开始 · 全体肃立，注目礼！'}
 }
 function resetFlag(){
  raising=false;progress=0;flagMesh.position.y=2.6
  const sf=findStaticFlag();if(sf)sf.visible=false
  return {ok:true,msg:'国旗已降至旗杆底部，随时可再次升旗'}
 }
 function update(t,dt){
  if(raising){
   progress=Math.min(1,progress+dt/10.5)
   flagMesh.position.y=2.6+15.0*progress
   if(t-lastChime>2.6&&progress<0.98){lastChime=t;audio?.playChime?.()}
   if(progress>=1){
    raising=false;audio?.playChime?.();toast?.('国旗升至旗杆顶端 · 临川一中加油！')
   }
  }
  flagMesh.rotation.y=Math.sin(t*2.4)*.14
  flagMesh.scale.x=1-.03*Math.sin(t*3.8)
 }
 return {group:g,center:new T.Vector3(105,8,65),startCeremony,resetFlag,isRaising:()=>raising,update}
}
const BN_HOOPS=[]
for(const hx of [-217.19,-197.56,-177.94,-158.31]){
 BN_HOOPS.push([hx,-29.34,-1],[hx,-55.42,1],[hx,-65.08,-1],[hx,-91.17,1])
}
const BS_HOOPS=[]
for(const hx of [-114.63,-94.88,-75.13,-55.38]){
 BS_HOOPS.push([hx,229.21,1],[hx,255.29,-1])
}

const TRACK_CHECKPOINTS=[
 [-146.1,.05,130.0],[-146.1,.05,86.0],[-124.0,.05,54.5],[-76.0,.05,54.5],
 [-53.5,.05,94.0],[-53.5,.05,156.0],[-78.0,.05,215.5],[-146.1,.05,165.0],
]
const GATE_RUSH_CHECKPOINTS=[
 [103.75,.05,272.0],[103.75,.05,236.0],[103.75,.05,196.0],
 [103.75,.05,156.0],[66.0,.05,156.0],[24.9,.05,160.2],
]

export function buildVenues(scene,{onRegisterInteract,audio,toast,profile}={}){
 const mats={
  red:new T.MeshStandardMaterial({color:0xb82026,roughness:.52,metalness:.08}),
  white:new T.MeshStandardMaterial({color:0xf3f5f7,roughness:.48,metalness:.06}),
  dark:new T.MeshStandardMaterial({color:0x2b333d,roughness:.40,metalness:.55}),
  wood:new T.MeshStandardMaterial({color:0xa36e42,roughness:.68,metalness:.04}),
  steel:new T.MeshStandardMaterial({color:0xc9d2d8,roughness:.28,metalness:.72}),
  stool:new T.MeshStandardMaterial({color:0xd8573b,roughness:.46,metalness:.10}),
  ball:new T.MeshStandardMaterial({color:0xd86220,roughness:.64,metalness:.04}),
  goalNet:new T.MeshBasicMaterial({map:makeNetTex(16,'rgba(255,255,255,0.72)'),transparent:true,opacity:.72,side:T.DoubleSide,depthWrite:false}),
  hoopNet:new T.MeshBasicMaterial({map:makeNetTex(14,'rgba(255,255,255,0.92)'),transparent:true,opacity:.88,side:T.DoubleSide,depthWrite:false}),
  backboard:new T.MeshStandardMaterial({map:makeBackboardTex(),transparent:true,opacity:.78,roughness:.12,metalness:.18,depthWrite:false}),
  floodGlow:new T.MeshBasicMaterial({map:makeGlowTex(),transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.85,side:T.DoubleSide}),
 }
 const benches=[],hoops=[],obstacles=[]
 // Include existing main-avenue campus benches from scene.js so sitting works campus-wide!
 for(const z of [110,150,190,230]){
  benches.push({pos:{x:93.2,y:.05,z},standPos:{x:94.0,y:.05,z},yaw:Math.PI/2,label:'主干道林荫长椅'})
  benches.push({pos:{x:113.8,y:.05,z},standPos:{x:113.0,y:.05,z},yaw:-Math.PI/2,label:'主干道林荫长椅'})
 }
 for(const z of [-22,-55,-88])benches.push({pos:{x:171.5,y:.05,z},standPos:{x:172.3,y:.05,z},yaw:Math.PI/2,label:'宿舍区林荫长椅'})
 const track=buildTrack(mats,benches,obstacles)
 const bNorth=buildBasketballArea({
  id:'B_N',title:'北篮球场',center:[-187.75,-60.25],hoops:BN_HOOPS,
  scoreboard:[-168.0,-60.25,0],
  benches:[[-217.2,-60.25,0],[-197.6,-60.25,Math.PI],[-177.9,-60.25,0],[-158.3,-60.25,Math.PI]],
  racks:[[-187.8,-60.25,0],[-207.4,-60.25,0]],
  lights:[[-225.5,-94],[-187.8,-94],[-149.8,-94],[-225.5,-26],[-187.8,-26],[-149.8,-26]],
 },mats,benches,hoops,obstacles)
 const bSouth=buildBasketballArea({
  id:'B_S',title:'南篮球场',center:[-85,242.25],hoops:BS_HOOPS,
  scoreboard:[-85.0,226.4,0],
  benches:[[-104.8,226.5,0],[-65.2,226.5,0],[-104.8,258.0,Math.PI],[-65.2,258.0,Math.PI]],
  racks:[[-94.9,226.5,0],[-75.1,258.0,0]],
  lights:[[-123.0,226.5],[-85.0,226.5],[-47.0,226.5],[-123.0,258.0],[-85.0,258.0],[-47.0,258.0]],
 },mats,benches,hoops,obstacles)
 const tennis=buildTennis(mats,benches,obstacles)
 const gym=buildGym(mats,benches,obstacles)
 const canteen=buildCanteen(mats,benches,{audio,toast,profile},obstacles)
 const flag=buildFlagPlaza(scene,mats,{audio,toast},obstacles)
 const managed=[
  {v:track,maxDist:130,maxY:44},{v:bNorth,maxDist:120,maxY:44},{v:bSouth,maxDist:115,maxY:44},
  {v:tennis,maxDist:110,maxY:44},{v:gym,maxDist:92,maxY:36},{v:canteen,maxDist:92,maxY:36},
  {v:flag,maxDist:122,maxY:44},
 ]
 for(const {v} of managed){v.group.visible=false;scene.add(v.group)}
 let theme=0
 function setTheme(i){
  theme=i
  bNorth.halos.visible=i===2&&bNorth.group.visible
  bSouth.halos.visible=i===2&&bSouth.group.visible
 }
 function update(t,dt,camPos,lightTheme){
  if(typeof lightTheme==='number'&&lightTheme!==theme)setTheme(lightTheme)
  if(camPos){
   const cy=camPos.y??0
   for(const m of managed){
    const d=camPos.distanceTo?camPos.distanceTo(m.v.center):Math.hypot(camPos.x-m.v.center.x,cy-m.v.center.y,camPos.z-m.v.center.z)
    m.v.group.visible=cy<m.maxY&&d<m.maxDist
   }
   bNorth.halos.visible=theme===2&&bNorth.group.visible
   bSouth.halos.visible=theme===2&&bSouth.group.visible
  }
  if(flag.group.visible||flag.isRaising())flag.update(t,dt||.016)
 }
 const courtsInfo={
  hoops,benches,
  track:{center:[-99.75,135.25],archPos:[-146.1,.05,165.0],checkpoints:TRACK_CHECKPOINTS},
  gateRush:{startPos:[103.75,.05,302.0],checkpoints:GATE_RUSH_CHECKPOINTS},
  badminton:{center:[-89.0,.10,3.0],netZ:3.0,netY:1.55,playerPos:[-89.0,.10,7.2],aiPos:[-89.0,.10,-1.2],bounds:{x0:-92.0,x1:-86.0,z0:-3.5,z1:9.5}},
  canteen:{counterPos:[11.5,.5,11.0],orderDish:canteen.orderDish,topUp:canteen.topUp,getBalance:canteen.getBalance,getTastedDishes:canteen.getTastedDishes,dishes:canteen.dishes},
  flag:{pos:[105,0,65],startCeremony:flag.startCeremony,resetFlag:flag.resetFlag,isRaising:flag.isRaising},
  setScoreboard(courtId,score,best,sub){(courtId==='B_N'?bNorth:bSouth).setScore(score,best,sub)},
  setGymScore:(r,b)=>gym.setGymScore(r,b),
  setTrackClock:txt=>track.setTrackClock(txt),
 }
 function registerInteractions(interact,minigames,sitApi){
  if(!interact)return
  const sit=sitApi||interact.sitState
  // 1. Campus-wide nearest bench sitting hotspot
  let nearestBench=null
  interact.registerHotspot({
   id:'campus-bench-sit',radius:2.2,yRange:1.4,priority:1,
   near(x,y,z){
    let best=null,bd=2.2
    for(const b of benches){
     if(Math.abs(y-b.pos.y)>1.2)continue
     const d=Math.hypot(x-b.pos.x,z-b.pos.z)
     if(d<bd){bd=d;best=b}
    }
    nearestBench=best
    return best?bd:false
   },
   label:()=>`坐下休息 · ${nearestBench?.label||'长椅'}`,
   onTrigger:()=>nearestBench?(sit?.sitAt?.({...nearestBench,seatId:'campus-bench'}),{ok:true,silent:true}):null,
  })
  // 2. Flag Plaza ceremony hotspot + zone bar
  interact.registerHotspot({
   id:'flag-ceremony',zone:'flag',pos:[105,0,66.8],radius:4.5,yRange:2.5,priority:4,
   label:()=>flag.isRaising()?'升旗进行中…':'举行升旗仪式',
   onTrigger:()=>flag.isRaising()?{ok:false,msg:'国旗正在冉冉升起，请行注目礼！'}:flag.startCeremony(),
  })
  interact.registerZone({
   id:'flag',title:'升旗台互动',priority:3,
   contains:(x,y,z)=>Math.hypot(x-105,z-65)<10&&y<4,
   actions:[
    {id:'flagRaise',name:'升旗仪式',icon:'flag',label:'升起五星红旗',getState:()=>flag.isRaising(),onTrigger:()=>flag.startCeremony()},
    {id:'flagReset',name:'降旗重置',icon:'flag',label:'将国旗复位至旗杆底部',onTrigger:()=>flag.resetFlag()},
   ],
  })
  // 3. Canteen 1F ordering hotspot + smart 2-page 8-dish zone bar
  let dishIdx=0,dishPage=0
  interact.registerHotspot({
   id:'canteen-order',zone:'canteen',pos:[11.5,.5,10.6],radius:4.2,yRange:2.0,priority:4,
   label:()=>`刷卡点餐：${DISHES[dishIdx%DISHES.length].name}（已尝 ${canteen.getTastedDishes().length}/${DISHES.length} · 余额 ¥${canteen.getBalance().toFixed(0)}）`,
   onTrigger:()=>canteen.orderDish(dishIdx++),
  })
  interact.registerZone({
   id:'canteen',title:'食堂一楼 · 临川风味',priority:5,
   contains:(x,y,z)=>x>=-25&&x<=32&&z>=-48&&z<=14&&y>=0&&y<=3.6,
   actions:[
    ...DISHES.map((d,i)=>({
     id:'dish_'+d.id,
     name:()=>`${canteen.getTastedDishes().includes(d.id)?'✓':d.emoji}${d.name.slice(0,4)}`,
     icon:'food',
     visible:()=>Math.floor(i/4)===dishPage,
     getState:()=>canteen.getTastedDishes().includes(d.id),
     label:()=>`${d.emoji} ${d.name} ¥${d.price}（${canteen.getTastedDishes().includes(d.id)?'已品尝':'首尝+15学分'}）· ${d.desc}`,
     onTrigger:()=>canteen.orderDish(i),
    })),
    {id:'dishPage',name:()=>`菜谱 ${dishPage+1}/2`,icon:'sparkle',label:'切换另一页4道抚州特色菜',onTrigger:()=>{dishPage=1-dishPage;interact.refresh?.();return {ok:true,silent:true}}},
    {id:'cardTopup',name:'充值¥50',icon:'sparkle',label:()=>`虚拟校园卡充值（余额 ¥${canteen.getBalance().toFixed(2)}）`,onTrigger:()=>canteen.topUp(50)},
   ],
  })
  if(minigames?.registerInteractions)minigames.registerInteractions(interact,courtsInfo)
  onRegisterInteract?.(interact,courtsInfo)
 }
 return {update,registerInteractions,setTheme,courtsInfo,dishes:CANTEEN_DISHES,getObstacles:()=>obstacles,groups:{track:track.group,bNorth:bNorth.group,bSouth:bSouth.group,tennis:tennis.group,gym:gym.group,canteen:canteen.group,flag:flag.group}}
}
