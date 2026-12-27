import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

function makePlaqueTex(){
 const c=document.createElement('canvas');c.width=512;c.height=360
 const x=c.getContext('2d')
 // White stone plaque with crisp crimson-red double border matching Photo 5!
 x.fillStyle='#f4f0e8';x.fillRect(0,0,512,360)
 x.strokeStyle='#9e1f24';x.lineWidth=14;x.strokeRect(16,16,480,328)
 x.strokeStyle='#b83236';x.lineWidth=3;x.strokeRect(32,32,448,296)
 // Small golden emblem header
 x.fillStyle='#9e1f24';x.font='bold 34px "Microsoft YaHei",serif';x.textAlign='center';x.textBaseline='middle'
 x.fillText('临川一中',256,108)
 x.strokeStyle='#c8a45c';x.lineWidth=3;x.beginPath();x.moveTo(136,144);x.lineTo(376,144);x.stroke()
 x.fillStyle='#8c1a1f';x.font='bold 104px "KaiTi","Microsoft YaHei",serif'
 x.fillText('若士楼',256,238)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

function makeRedWallTex(){
 const c=document.createElement('canvas');c.width=1024;c.height=640
 const x=c.getContext('2d')
 // Vibrant crimson-red gradient matching Photo 6's iconic focal wall!
 const g=x.createLinearGradient(0,0,1024,640)
 g.addColorStop(0,'#b81c20');g.addColorStop(.55,'#d22624');g.addColorStop(1,'#961418')
 x.fillStyle=g;x.fillRect(0,0,1024,640)
 // Subtle golden decorative wave ribbons at bottom
 x.fillStyle='rgba(246,204,96,0.28)'
 x.beginPath();x.moveTo(0,510);x.quadraticCurveTo(290,430,580,520);x.quadraticCurveTo(840,590,1024,480);x.lineTo(1024,640);x.lineTo(0,640);x.closePath();x.fill()
 x.fillStyle='rgba(255,222,126,0.22)'
 x.beginPath();x.moveTo(0,550);x.quadraticCurveTo(360,490,720,575);x.lineTo(1024,520);x.lineTo(1024,640);x.lineTo(0,640);x.closePath();x.fill()
 // Top circular golden emblems
 ;[412,512,612].forEach(cx=>{
  x.beginPath();x.arc(cx,118,30,0,Math.PI*2);x.strokeStyle='#f7d87a';x.lineWidth=4;x.stroke()
  x.beginPath();x.arc(cx,118,16,0,Math.PI*2);x.fillStyle='rgba(247,216,122,0.55)';x.fill()
 })
 x.textAlign='center';x.textBaseline='middle'
 x.fillStyle='#ffe89e';x.font='bold 74px "KaiTi","Microsoft YaHei",serif'
 x.fillText('临川一中红色快乐驿站',512,248)
 x.fillStyle='#fff4d8';x.font='bold 32px "Microsoft YaHei",sans-serif'
 x.fillText('学生社团活动中心',512,324)
 x.strokeStyle='rgba(255,226,140,0.65)';x.lineWidth=3
 x.beginPath();x.moveTo(220,368);x.lineTo(804,368);x.stroke()
 x.font='bold 36px "Microsoft YaHei",sans-serif';x.fillStyle='#fff6de'
 x.fillText('1F   团委 · 社团大厅',512,424)
 x.fillText('2F   阅览 · 书画展厅',512,482)
 x.fillText('3F   报告 · 学术会议',512,540)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

const SCREEN_THEMES=[
 {id:'opening',name:'开学典礼',bg:['#8a141c','#b81f28','#690d14'],accent:'#f7d87a',top:'江西省临川第一中学 · 新学年',title:'开 学 典 礼',sub:'崇德求实 · 砥砺奋进 · 逐梦启航'},
 {id:'gaokao',name:'高三百日誓师',bg:['#7b1111','#c42b1c','#520b0b'],accent:'#ffe28a',top:'临川一中 · 高三年级',title:'百 日 誓 师 大 会',sub:'十年磨剑 · 今朝试锋 · 决胜高考'},
 {id:'club',name:'社团文化节',bg:['#0f4c4c','#18796b','#0b3136'],accent:'#ffd57e',top:'临川一中红色快乐驿站 · 团委',title:'社 团 文 化 节',sub:'青春绽放 · 声动临川 · 逐光而行'},
 {id:'lecture',name:'学术报告厅',bg:['#12274a','#1c3f73','#0e1f3b'],accent:'#f6d982',top:'江西省临川第一中学 · 若士楼',title:'阶 梯 教 室 · 报 告 厅',sub:'崇德求实 · 博学创新'},
]

function drawScreen(canvas,idx){
 const th=SCREEN_THEMES[idx%SCREEN_THEMES.length]
 const x=canvas.getContext('2d')
 const g=x.createLinearGradient(0,0,1024,460)
 g.addColorStop(0,th.bg[0]);g.addColorStop(.5,th.bg[1]);g.addColorStop(1,th.bg[2])
 x.fillStyle=g;x.fillRect(0,0,1024,460)
 x.strokeStyle=th.accent;x.globalAlpha=.72;x.lineWidth=6;x.strokeRect(22,22,980,416)
 x.lineWidth=2;x.strokeRect(36,36,952,388);x.globalAlpha=1
 x.textAlign='center';x.textBaseline='middle'
 x.fillStyle=th.accent;x.font='bold 34px "Microsoft YaHei",serif'
 x.fillText(th.top,512,130)
 x.fillStyle='#ffffff';x.font='bold 64px "Microsoft YaHei",sans-serif'
 x.fillText(th.title,512,238)
 x.fillStyle='rgba(242,246,252,0.88)';x.font='28px "Microsoft YaHei",sans-serif'
 x.fillText(th.sub,512,334)
}

function makeScreenTex(idx=3){
 const c=document.createElement('canvas');c.width=1024;c.height=460
 drawScreen(c,idx)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 return {tex,canvas:c}
}

function makeWoodTex(base='#966238',grain='#6e4321',hi='#b47d4e'){
 const c=document.createElement('canvas');c.width=256;c.height=256
 const x=c.getContext('2d')
 x.fillStyle=base;x.fillRect(0,0,256,256)
 for(let i=0;i<64;i++){
  const px=(i*4.1)%256
  x.fillStyle=i%3===0?hi:grain
  x.globalAlpha=.14+(i%5)*.035
  x.fillRect(px,0,1.5+(i%3),256)
 }
 x.globalAlpha=.12;x.strokeStyle=grain;x.lineWidth=1.4
 for(let i=0;i<18;i++){
  x.beginPath();x.moveTo(i*15,0)
  x.bezierCurveTo(i*15+6,85,i*15-5,170,i*15+3,256);x.stroke()
 }
 const tex=new T.CanvasTexture(c)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace
 return tex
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

function boxGeo(w,h,d,tx=0,ty=0,tz=0){
 const g=new T.BoxGeometry(w,h,d);g.translate(tx,ty,tz);return g
}

export function buildHall(scene,rails){
 const group=new T.Group()
 const center=new T.Vector3(172,8,248)

 // 1. "临川一中 · 若士楼" red-bordered white stone plaque moved south to outer colonnade arch rim[22] (Fig. 2).
 const theta=22*Math.PI/32
 const nx=Math.cos(theta),nz=Math.sin(theta)
 const plaque=new T.Mesh(new T.BoxGeometry(1.72,1.22,.08),new T.MeshLambertMaterial({map:makePlaqueTex()}))
 plaque.position.set(172+25*nx+.80*nx,6.2,255+20*nz+.80*nz)
 plaque.rotation.y=Math.atan2(nx,nz)
 group.add(plaque)

 // 2. "临川一中红色快乐驿站" vibrant crimson feature wall mural on 1F atrium back wall (Photo 6).
 const mural=new T.Mesh(new T.PlaneGeometry(6.4,3.9),new T.MeshLambertMaterial({map:makeRedWallTex(),emissive:0x360808,emissiveIntensity:.35}))
 mural.position.set(172.0,5.42,241.18)
 group.add(mural)

 // 3. Sculpted classical white plaster bust (LatheGeometry) on velvet draped pedestal.
 const bustGroup=new T.Group()
 bustGroup.position.set(156.4,3.40,255.2)
 const velvetMat=new T.MeshStandardMaterial({color:0xa8131b,roughness:.84,metalness:.04,emissive:0x220406,emissiveIntensity:.22})
 const plasterMat=new T.MeshStandardMaterial({color:0xf4f1ea,roughness:.60,metalness:.02})
 const pedParts=[
  boxGeo(.98,.12,.98,0,.06,0),boxGeo(.90,.08,.90,0,.16,0),
  boxGeo(.82,.82,.82,0,.61,0),boxGeo(.88,.08,.88,0,1.02,0),
 ]
 // Sculpted velvet drape folds along all 4 sides of the pedestal
 for(let k=-2;k<=2;k++){
  pedParts.push(new T.CylinderGeometry(.042,.058,.86,7).translate(k*.16,.56,.42))
  pedParts.push(new T.CylinderGeometry(.042,.058,.86,7).translate(k*.16,.56,-.42))
  pedParts.push(new T.CylinderGeometry(.042,.058,.86,7).translate(.42,.56,k*.16))
  pedParts.push(new T.CylinderGeometry(.042,.058,.86,7).translate(-.42,.56,k*.16))
 }
 const pedestal=new T.Mesh(mergeSafe(pedParts),velvetMat)
 const bustPts=[
  [0,1.06],[.17,1.06],[.18,1.11],[.13,1.15],[.14,1.20],[.27,1.28],[.30,1.38],
  [.26,1.46],[.12,1.50],[.095,1.58],[.105,1.65],[.145,1.72],[.175,1.80],
  [.17,1.89],[.135,1.96],[.07,2.00],[0,2.01],
 ].map(([r,y])=>new T.Vector2(r,y))
 const latheBust=new T.LatheGeometry(bustPts,20)
 latheBust.scale(1.06,1,.86)
 const bustGeo=mergeSafe([
  latheBust,
  new T.SphereGeometry(.042,8,6).translate(0,1.79,.152), // sculpted nose bridge
  new T.TorusGeometry(.145,.028,7,14).rotateX(Math.PI*.42).translate(0,1.91,-.02), // classical hair crown
  new T.BoxGeometry(.46,.22,.16).translate(0,1.34,.02), // draped chest shoulders
 ])
 const bust=new T.Mesh(bustGeo,plasterMat)
 bustGroup.add(pedestal,bust)
 group.add(bustGroup)

 // 4. Projection screen (4 dynamic themes) + 3D slatted acoustic wood ribs (1 merged mesh) + wood-grain lectern.
 const screenRes=makeScreenTex(3)
 const screenMat=new T.MeshStandardMaterial({map:screenRes.tex,roughness:.24,emissive:0x10203a,emissiveIntensity:.45})
 const screen=new T.Mesh(new T.PlaneGeometry(8.8,3.9),screenMat)
 screen.position.set(171.8,6.75,240.82);screen.rotation.y=Math.PI
 group.add(screen)
 const walnutTex=makeWoodTex('#8d5a32','#5e371a','#ad7546')
 const oakTex=makeWoodTex('#d7bc90','#b49363','#e6cfa8')
 const slatMat=new T.MeshStandardMaterial({map:walnutTex,roughness:.58,metalness:.05})
 const ribGeos=[]
 for(const sx of [165.4,178.2]){
  ribGeos.push(boxGeo(2.6,4.2,.05,sx,6.55,240.86))
  for(let r=0;r<14;r++)ribGeos.push(boxGeo(.095,4.12,.11,sx-1.17+r*.18,6.55,240.78))
 }
 group.add(new T.Mesh(mergeSafe(ribGeos),slatMat))
 const lectern=new T.Mesh(mergeSafe([boxGeo(.72,1.05,1.10,0,.525,0),boxGeo(.86,.07,1.24,0,1.08,0)]),slatMat)
 lectern.position.set(171.8,4.02,237.8);group.add(lectern)

 // 5. Instanced tiered lecture-hall desks + folding burgundy seats + steel legs (160 seats, only 3 draw calls!).
 const deskG=mergeSafe([boxGeo(.92,.04,.46,0,.74,0),boxGeo(.92,.36,.04,0,.56,.21)])
 const seatG=mergeSafe([boxGeo(.52,.06,.44,0,.44,-.38),boxGeo(.52,.42,.06,0,.67,-.57)])
 const legG=mergeSafe([boxGeo(.045,.72,.045,-.42,.36,0),boxGeo(.045,.72,.045,.42,.36,0)])
 const deskMat=new T.MeshStandardMaterial({map:oakTex,roughness:.62,metalness:.03})
 const seatMat=new T.MeshStandardMaterial({color:0x8c2329,roughness:.82,metalness:.02})
 const legMat=new T.MeshStandardMaterial({color:0x363b42,roughness:.36,metalness:.62})
 const seats=[],colliders=[
  new T.Box3(new T.Vector3(155.9,3.4,254.7),new T.Vector3(156.9,5.4,255.7)), // bust pedestal
  new T.Box3(new T.Vector3(171.2,4.0,237.2),new T.Vector3(172.4,5.2,238.4)), // stage lectern
 ]
 const blocks=[[156.4,5],[165.4,10],[179.4,5]]
 for(let tr=0;tr<8;tr++){
  const tz=234.6-tr*1.20
  const ty=3.48+.25*(tr+1)
  for(const [bx,cnt] of blocks){
   colliders.push(new T.Box3(new T.Vector3(bx-.1,ty,tz-.65),new T.Vector3(bx+cnt*1.0+.1,ty+.82,tz+.25)))
   for(let j=0;j<cnt;j++)seats.push([bx+(j+.5)*1.0,ty,tz])
  }
 }
 const dummy=new T.Object3D()
 const makeInst=(geo,mat)=>{
  const im=new T.InstancedMesh(geo,mat,seats.length)
  seats.forEach(([x,y,z],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix)})
  im.instanceMatrix.needsUpdate=true;return im
 }
 group.add(makeInst(deskG,deskMat),makeInst(seatG,seatMat),makeInst(legG,legMat))

 // 6. Lecture-hall ceiling recessed warm-white LED panels.
 const ledG=new T.BoxGeometry(1.1,.06,1.1)
 const ledMat=new T.MeshBasicMaterial({color:0xfff7e2})
 const ledPts=[]
 for(const lx of [156,162.5,169,175.5,182,188.5])for(const lz of [227,232,237])ledPts.push([lx,15.30,lz])
 const ledIm=new T.InstancedMesh(ledG,ledMat,ledPts.length)
 ledPts.forEach(([x,y,z],i)=>{dummy.position.set(x,y,z);dummy.updateMatrix();ledIm.setMatrixAt(i,dummy.matrix)})
 ledIm.instanceMatrix.needsUpdate=true
 group.add(ledIm)

 // Keep the light count stable so hiding the hall does not recompile scene shaders.
 const atriumLight=new T.PointLight(0xfff4dc,0,34,1.2)
 atriumLight.position.set(172,10.5,254)
 const lectureLight=new T.PointLight(0xfff3d8,0,30,1.2)
 lectureLight.position.set(171.8,11.0,232)
 scene.add(group,atriumLight,lectureLight)

 const probe=new T.Box3()
 let theme=0,screenTheme=3,dimMode=false
 function syncHallVisuals(){
  ledMat.color.set(dimMode?0x5c6d8a:(theme===2?0xffeed0:0xfff7e2))
  screenMat.emissiveIntensity=dimMode?.88:.45
 }
 function setScreenTheme(idx){
  screenTheme=((idx%SCREEN_THEMES.length)+SCREEN_THEMES.length)%SCREEN_THEMES.length
  drawScreen(screenRes.canvas,screenTheme)
  screenRes.tex.needsUpdate=true
  const th=SCREEN_THEMES[screenTheme]
  return {ok:true,themeIndex:screenTheme,themeName:th.name,msg:`已切换幕布：${th.name}`}
 }
 function cycleScreenTheme(){return setScreenTheme(screenTheme+1)}
 function setHallLightMode(dim){
  dimMode=!!dim;syncHallVisuals()
  return {ok:true,dim:dimMode,msg:dimMode?'已切换：放映微暗模式':'已切换：报告厅明亮照明'}
 }
 function toggleHallLight(){return setHallLightMode(!dimMode)}
 function getPodiumSpot(){
  return {pos:{x:171.8,y:4.02,z:238.95},yaw:0,tilt:-.08,label:'若士楼讲台发言'}
 }
 function getNearestSeat(pos){
  const px=pos?.x??171.8,pz=pos?.z??234.0
  let best=seats[0],bestD=Infinity
  for(const s of seats){
   const d=(s[0]-px)**2+(s[2]-pz)**2
   if(d<bestD){bestD=d;best=s}
  }
  return {
   pos:{x:best[0],y:best[1]+.06,z:best[2]-.38},
   standPos:{x:best[0],y:best[1],z:best[2]-.74},
   yaw:Math.PI,label:'阶梯教室听讲席',
  }
 }
 function inZone(pos){
  const x=pos?.x??0,y=pos?.y??0,z=pos?.z??0
  return x>=146&&x<=198&&z>=222&&z<=266&&y>=2.4&&y<=15.6
 }
 function registerInteractions(interact,{onPodium,sitApi,toast,audio}={}){
  if(!interact)return
  const sit=sitApi||interact.sitState
  interact.registerZone({
   id:'hall',title:'若士楼 · 阶梯教室互动',priority:6,
   contains:(x,y,z)=>inZone({x,y,z}),
   actions:[
    {id:'hallScreen',name:'换幕布',icon:'screen',label:()=>`切换主题幕布（当前：${SCREEN_THEMES[screenTheme].name}）`,getState:()=>screenTheme!==3,onTrigger:()=>cycleScreenTheme()},
    {id:'hallLight',name:()=>dimMode?'微暗':'明亮',icon:'light',label:()=>dimMode?'切换明亮照明':'切换放映微暗',getState:()=>!dimMode,onTrigger:()=>toggleHallLight()},
    {id:'hallPodium',name:'上台发言',icon:'mic',label:'登上讲台发言视角',onTrigger:()=>{
     const sp=getPodiumSpot()
     sit?.standUp?.({silent:true})
     onPodium?.(sp)
     audio?.playChime?.()
     return {ok:true,msg:'已登上若士楼讲台 · 面向全场'}
    }},
    {id:'hallSeat',name:'入座听讲',icon:'sit',label:'入座最近阶梯席位',getState:()=>!!sit?.isSitting?.()&&sit?.getSeat?.()?.seatId==='hall-seat',onTrigger:ctx=>{
     if(sit?.isSitting?.()&&sit?.getSeat?.()?.seatId==='hall-seat'){sit.standUp({msg:'已离开听讲席'});return {ok:true,silent:true}}
     const seat=getNearestSeat(ctx)
     sit?.sitAt?.({...seat,seatId:'hall-seat',msg:'已在阶梯教室入座听讲'})
     return {ok:true,silent:true}
    }},
   ],
  })
  interact.registerHotspot({
   id:'hall-lectern',zone:'hall',pos:[171.8,4.02,238.4],radius:2.6,yRange:2.0,priority:5,
   label:()=>`切换幕布（${SCREEN_THEMES[screenTheme].name}）`,
   onTrigger:()=>cycleScreenTheme(),
  })
 }
 return {
  screenThemes:SCREEN_THEMES.map(t=>t.name),
  setScreenTheme,cycleScreenTheme,getScreenTheme:()=>SCREEN_THEMES[screenTheme],
  setHallLightMode,toggleHallLight,isDimMode:()=>dimMode,
  getPodiumSpot,getNearestSeat,inZone,registerInteractions,
  setTheme(i){theme=i;syncHallVisuals()},
  hitsFurniture(x,y,z){
   if(x<146||x>196||z<222||z>260||y<3||y>15.6)return false
   if(Math.abs(z-255.96)<.44&&(x<150.44||x>193.26))return true
   if(Math.abs(z-256.2)<.65&&Math.abs(x-158)<.65)return true
   // Project onto the same inclined segments that form the rendered handrails.
   for(const [ax,az,ay,bx,bz,by] of rails){
    const dx=bx-ax,dz=bz-az
    const t=T.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1)
    const h=ay+t*(by-ay)
    if(y<h+1&&y+1.5>h&&(x-ax-t*dx)**2+(z-az-t*dz)**2<.34**2)return true
   }
   // Continuous gallery wall above the two ground-floor doorways.
   if(x>146.56&&x<194.14&&Math.abs(z-241)<.48&&y+1.55>3.4&&y<15.6){
    if(y+1.55>6.4||Math.min(Math.abs(x-159.6),Math.abs(x-184.4))>1.12)return true
   }
   if(y>6.8)return false
   probe.min.set(x-.24,y+.25,z-.24);probe.max.set(x+.24,y+1.05,z+.24)
   return colliders.some(b=>b.intersectsBox(probe))
  },
  update(t,camera){
   const d=camera.position.distanceTo(center)
   group.visible=d<180
   const near=d<56
   const baseI=theme===2?3.6:theme===1?2.8:2.2
   atriumLight.intensity=near?baseI:0
   lectureLight.intensity=near?(dimMode?baseI*.26:baseI):0
  }
 }
}
