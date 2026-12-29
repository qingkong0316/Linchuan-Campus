import {Reflector} from 'three/addons/objects/Reflector.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {decodeLCP3,isLCP3} from './model-codec.js'
import {campusStudents} from './avatar.js'
import {buildClassrooms} from './classrooms.js'
import {buildRestrooms} from './restrooms.js'
import {buildHall} from './hall.js'
import {buildSurroundings} from './surroundings.js'
import {applyFinishDepth} from './finish-depth.js'
import {winterBranches} from './winter-branches.js'
import {createShelterMap,makeSnow,makeSeasonalParticles} from './snow.js'
import {buildCampusRealism} from './campus-realism.js'
import {createNaturalFx,CLOUD_SKY_UNIFORMS_GLSL} from './natural-fx.js'

const QUALITY_TIERS={
 low:{lodNear:38,lodFar:42,nearShadow:false,bloom:false,particles:0,envScale:0,waterRes:0,shadowSize:1024,detailLevel:0,maxDpr:1.0,maxPixels:1050000,waterInterval:0},
 medium:{lodNear:46,lodFar:54,nearShadow:true,bloom:false,particles:.55,envScale:.85,waterRes:384,shadowSize:2048,detailLevel:.6,maxDpr:1.25,maxPixels:1650000,waterInterval:180},
 high:{lodNear:56,lodFar:64,nearShadow:true,bloom:true,particles:1.0,envScale:1.0,waterRes:512,shadowSize:2048,detailLevel:1.0,maxDpr:1.45,maxPixels:2000000,waterInterval:110}
}
async function saveCachedModel(url,cacheName,chunks){
 if(!url||!chunks.length)return
 try{
  const blob=new Blob(chunks,{type:'application/octet-stream'})
  if(window.caches){
   const cache=await caches.open(cacheName)
   const abs=new URL(url,location.href).href
   const keys=await cache.keys()
   await Promise.all(keys.filter(k=>k.url.includes('campus.bin')&&k.url!==abs).map(k=>cache.delete(k)))
   await cache.put(url,new Response(blob,{headers:{'Content-Type':'application/octet-stream','Content-Length':String(blob.size)}}))
   return
  }
 }catch{}
 try{
  const buf=await new Blob(chunks).arrayBuffer()
  const r=indexedDB.open('linchuan-campus-idb',3)
  r.onupgradeneeded=ev=>{const db=r.result;if(!db.objectStoreNames.contains('models'))db.createObjectStore('models');else if(ev.oldVersion<3)ev.target.transaction.objectStore('models').clear()}
  r.onsuccess=()=>{
   const tx=r.result.transaction('models','readwrite'),store=tx.objectStore('models')
   store.clear();store.put(buf,url)
  }
 }catch{}
}
export async function unpack(s,onProgress){
 if(typeof s!=='string'&&!(s instanceof ArrayBuffer)&&!ArrayBuffer.isView(s)){
  const response=await s
  if(!response.ok)throw Error('Model download failed')
  const fromCache=!!window.__campusHit
  if(fromCache)return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const total=Number(response.headers.get('content-length'))||(typeof modelBytes==='number'?modelBytes:0)
  let stream=response.body
  if(typeof TransformStream!=='undefined'&&stream){
   let loaded=0,last=0
   const chunks=[]
   stream=stream.pipeThrough(new TransformStream({
    transform(chunk,controller){
     chunks.push(chunk.slice())
     loaded+=chunk.byteLength
     const now=performance.now()
     if(onProgress&&(now-last>50||loaded===total)){last=now;onProgress(loaded,total)}
     controller.enqueue(chunk)
    },
    flush(){
     if(window.__campusUrl)saveCachedModel(window.__campusUrl,window.__campusCache||'linchuan-campus-v1',chunks)
    }
   }))
  }
  return new Response(stream.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 }
 let bytes
 if(s instanceof ArrayBuffer)bytes=new Uint8Array(s)
 else if(ArrayBuffer.isView(s))bytes=new Uint8Array(s.buffer,s.byteOffset,s.byteLength)
 else if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(s)
 else{
  const binary=atob(s)
  bytes=new Uint8Array(binary.length)
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i)
 }
 return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
// Mirror the real skyline, trees, pavilion and bridge on the existing inland water footprint.
function lakeMirror(geometry,time,sunDir,evening,waterRes){
 const source=Reflector.ReflectorShader
 const shader={...source,
  vertexShader:'varying vec2 bank; varying vec3 wPos;\n'+source.vertexShader.replace('vUv =','bank=position.xy; wPos=(modelMatrix*vec4(position,1.)).xyz; vUv ='),
  fragmentShader:'varying vec2 bank; varying vec3 wPos; uniform float clockTime,evening; uniform vec3 sunDir;\n'+source.fragmentShader
   .replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
     vec2 p=bank;
     float t=clockTime;
     float ripple=sin(p.y*3.2+.6*t+sin(p.x*1.5+.5*t))+.45*sin(p.y*5.1-.5*t+cos(p.x*2.1+.4*t));
     float wave=sin(p.x*2.0+p.y*2.8-.4*t)+.45*sin(p.y*4.6+sin(p.x*2.4)+.5*t);
     vec2 distortion=vec2(wave*.00045,ripple*.00085)*smoothstep(2.,18.,vUv.w);
     vec2 uv=clamp(vUv.xy/vUv.w+distortion,vec2(.002),vec2(.998));
     vec4 base=texture2D(tDiffuse,uv);
     vec3 viewD=normalize(cameraPosition-wPos);
     vec3 wNorm=normalize(vec3(wave*.032,1.,ripple*.038));
     float fresnel=pow(1.-max(0.,dot(viewD,wNorm)),3.2);
     vec3 deep=mix(color,vec3(.07,.20,.26),evening*.42)*(.86+.06*sin(p.x*.42+p.y*.28)+.04*wave);
     vec3 lake=mix(deep,base.rgb*vec3(.88,.96,.98),.48+.40*fresnel);
     vec3 halfV=normalize(sunDir+viewD);
     float spec=pow(max(0.,dot(wNorm,halfV)),110.)*(1.-evening*.72);
     float lanShm=evening*(.04+.06*pow(max(0.,sin(p.x*.85+t*1.2)*cos(p.y*.9-t*.9)),4.));
     lake+=vec3(1.,.95,.82)*spec*.58+vec3(1.,.62,.28)*lanShm+.018*pow(max(0.,ripple*.62),8.);
   `).replace('blendOverlay( base.rgb, color )','lake')
 }
 const geo=geometry.clone().translate(0,-.06,0).rotateX(Math.PI/2)
 const mirror=new Reflector(geo,{shader,color:0x3d5136,textureWidth:waterRes,textureHeight:waterRes,multisample:0,clipBias:.0001})
 mirror.rotation.x=-Math.PI/2
 mirror.position.y=.06
 mirror.material.uniforms.clockTime=time
 mirror.material.uniforms.sunDir=sunDir
 mirror.material.uniforms.evening=evening
 return mirror
}
// Partition only the continuous perimeter railing, so that getting near one gate
// does not submit the bars on all four sides of the campus.
function railSections(g){
 const p=g.attributes.position,idx=g.index.array,sections=new Map()
 for(let i=0;i<idx.length;i+=3){
  const cell=32*Math.floor(p.getX(idx[i])/80)+Math.floor(p.getZ(idx[i])/80)
  if(!sections.has(cell))sections.set(cell,[])
  sections.get(cell).push(idx[i],idx[i+1],idx[i+2])
 }
 return Array.from(sections.values(),indices=>{
  const section=new T.BufferGeometry()
  section.setAttribute('position',p)
  section.setAttribute('normal',g.attributes.normal)
  section.setIndex(indices)
  const bounds=new T.Box3(),point=new T.Vector3()
  for(const i of indices)bounds.expandByPoint(point.fromBufferAttribute(p,i))
  section.boundingBox=bounds
  section.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
  return section
 })
}

// Keep the original meshes for picking and close views. Build a single vertex-coloured
// shell per distant building from its existing faces, without changing the GLB.
const roofFinish=/^(礼堂天蓝顶|屋顶石板|银灰金属顶|金属屋顶|食堂混凝土顶|深炭平顶|公寓湛蓝顶|泰柏棕红顶|西教蓝灰顶|国际部天蓝顶|看台顶棚灰)$/
// Distant shells merge roofs and walls into one mesh. Preserve the roof mask
// when batching so the snow does not disappear as the camera pulls back.
function snowOnRoofs(material,frostLevel,merged,evening=null){
 material.onBeforeCompile=shader=>{
  shader.uniforms.frostLevel=frostLevel
  if(evening)shader.uniforms.evening=evening
  const mask=merged?'roofMask':'1.0'
  const isRoofSlate=!merged&&/石板|棕红顶|蓝灰顶/.test(material.name)
  shader.vertexShader=(merged?'attribute float roofMask; attribute float windowMask; varying float vWin; varying vec3 vWp,vWn;\n':isRoofSlate?'varying vec3 rWp;\n':'')+'varying float snowUp;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n snowUp='+mask+'*smoothstep(.45,.95,normal.y);'+(merged?'\n vWin=windowMask; vWp=position; vWn=normal;':isRoofSlate?'\n rWp=position;':''))
  shader.fragmentShader=(merged?'varying float vWin; varying vec3 vWp,vWn; uniform float evening;\n':isRoofSlate?'varying vec3 rWp;\n':'')+'varying float snowUp; uniform float frostLevel;\n'+shader.fragmentShader.replace('#include <color_fragment>',
   '#include <color_fragment>\n'+(isRoofSlate?'float sCourse=step(.92,fract(rWp.z*2.6))+step(.95,fract((rWp.x+floor(rWp.z*2.6)*.5)*1.4)); float sTone=.90+.10*fract(sin(dot(floor(vec2(rWp.x*1.4,rWp.z*2.6)),vec2(12.7,31.9)))*437.5); diffuseColor.rgb*=sTone*(1.-.10*min(1.,sCourse));\n':'')+' diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.81,.87,.93),snowUp*frostLevel*frostLevel*.86);'+(merged?`
   float gAo=mix(.78,1.,smoothstep(0.,.45,vWp.y));
   float sAo=mix(1.,.78,smoothstep(-.5,-.85,vWn.y));
   diffuseColor.rgb*=mix(1.,gAo,step(abs(vWn.y),.5))*sAo;`:''))
  if(merged){
   shader.fragmentShader=shader.fragmentShader
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.11,vWin);')
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor=mix(metalnessFactor,.24,vWin);')
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     if(vWin>.5&&evening>.02){
      vec2 wCell=floor(vec2((vWp.x+vWp.z)*.28,vWp.y/3.6));
      float wh=fract(sin(dot(wCell,vec2(12.9898,78.233)))*43758.5453);
      float lit=smoothstep(.42,.48,wh)*(.55+.45*smoothstep(.0,.72,fract(vWp.y/3.6)));
      totalEmissiveRadiance+=evening*vec3(.96,.76,.44)*lit*.92;
     }`)
  }
 }
 material.customProgramCacheKey=()=>merged?'lod-std-shell':/石板|棕红顶|蓝灰顶/.test(material.name)?'roof-slate':'roof-snow'
}
function buildingLevels(scene,buildings,frostLevel,evening,getLod){
 const blocks=new Map()
 for(const mesh of buildings){
  const id=mesh.userData.id
  if(!/^(TEACH_|DORM_|CONN_|INFO|HALL|STAFF|ADMIN|CANTEEN|GYM|YOUTH|U01)/.test(id))continue
  const m=mesh.material
  if(mesh.userData.nearOnly||m.transparent||m.map||/窗灯|灯罩|礼堂檐灯|走廊内墙|礼堂绿玻|采光透玻/.test(m.name))continue
  if(!blocks.has(id))blocks.set(id,[])
  blocks.get(id).push(mesh)
 }
 const levels=[],material=new T.MeshStandardMaterial({vertexColors:true,roughness:.74,metalness:.04})
 snowOnRoofs(material,frostLevel,true,evening)
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 for(const parts of blocks.values()){
  const positions=[],normals=[],colors=[],indices=[],roofMask=[],windowMask=[]
  for(const {geometry:g,material:m} of parts){
   if(/楼梯不锈钢|不锈钢栏杆|楼梯踢面|楼梯防滑条|楼梯侧帮|梯间墙裙|楼梯间陶砖隔墙|教室内墙|教室门木|教室地砖|讲台台阶|深灰金属/.test(m.name))continue
   const {position:p,normal:n}=g.attributes,index=g.index.array
   const nArr=n.array,nScale=n.normalized?1/127:1
   const ids=new Int32Array(p.count).fill(-1)
   const roof=roofFinish.test(m.name)?1:0
   const win=/玻璃|浅窗|窗灯/.test(m.name)?1:0
   const rgb=m.color.toArray()
   if(win){rgb[0]+=.03;rgb[1]+=.045;rgb[2]+=.06}
   function vertex(i){
    if(ids[i]<0){
     ids[i]=positions.length/3
     positions.push(p.getX(i),p.getY(i),p.getZ(i))
     normals.push(nArr[i*3]*nScale,nArr[i*3+1]*nScale,nArr[i*3+2]*nScale)
     colors.push(...rgb)
     roofMask.push(roof)
     windowMask.push(win)
    }
    return ids[i]
   }
   // Drop sub-pixel trim on the repeated rectangular facade panels only.
   const panels=index.length%36===0&&p.count*3===index.length*2&&index.length>720
   for(let i=0;i<index.length;i+=3){
    const u=index[i],v=index[i+1],w=index[i+2]
    if(panels){
     a.fromBufferAttribute(p,u)
     b.fromBufferAttribute(p,v).sub(a)
     c.fromBufferAttribute(p,w).sub(a)
     if(b.cross(c).lengthSq()<.09)continue
    }
    indices.push(vertex(u),vertex(v),vertex(w))
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('roofMask',new T.Uint8BufferAttribute(roofMask,1))
  g.setAttribute('windowMask',new T.Uint8BufferAttribute(windowMask,1))
  g.setIndex(indices);g.computeBoundingBox()
  const shell=new T.Mesh(g,material)
  shell.castShadow=shell.receiveShadow=true
  scene.add(shell)
  levels.push({shell,parts,bounds:g.boundingBox})
 }
 return eye=>{
  const {lodNear,lodFar}=getLod()
  for(const {shell,parts,bounds} of levels){
   const distance=bounds.distanceToPoint(eye)
   const far=distance>(shell.visible?lodNear:lodFar)&&!parts[0].material.wireframe
   shell.visible=far
   for(const mesh of parts)mesh.visible=!far&&(mesh.material.name!=='楼梯不锈钢'||distance<28)
  }
 }
}

export async function makeScene(canvas,onStage){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.05
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,1,.15,2200)
 const fromCache=!!window.__campusHit
 if(!fromCache)onStage?.('download',0,typeof modelBytes==='number'?modelBytes:0)
 const raw=await unpack(dataGLB,(loaded,total)=>onStage?.('download',loaded,total))
 if(!isLCP3(raw))throw new Error('Unsupported campus model format')
 if(!window.__campusHit){
  onStage?.('build')
  await new Promise(r=>requestAnimationFrame(r))
 }
 const decoded=decodeLCP3(raw)
 let quality=(()=>{
  try{const saved=localStorage.getItem('campus.quality');if(saved&&QUALITY_TIERS[saved])return saved}catch{}
  return matchMedia('(pointer:coarse)').matches||!renderer.capabilities.isWebGL2||innerWidth<820?'low':'medium'
 })()
 let qualityCfg=QUALITY_TIERS[quality]
 const sun=new T.DirectionalLight(),hemi=new T.HemisphereLight()
 sun.target.position.set(0,0,105)
 scene.add(sun,sun.target,hemi)
 sun.castShadow=true
 sun.shadow.mapSize.set(qualityCfg.shadowSize,qualityCfg.shadowSize)
 Object.assign(sun.shadow.camera,{left:-388,right:388,top:370,bottom:-370,near:10,far:1500})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.11
 sun.shadow.bias=-.00012
 let lake,mirror,mirrorEnabled=true,lightPeriod=0
 const closeDetails=[],surfaces=[],buildings=[],pillars=[],lamps=new Set(),reflectiveMats=new Set()
 const time={value:0},evening={value:0},uDetailLevel={value:qualityCfg.detailLevel},sunDir={value:new T.Vector3(.52,.72,.46).normalize()}
 const naturalFx=createNaturalFx();naturalFx.setQuality(quality);window.__lcNaturalFx=naturalFx
 const skyZen={value:new T.Color(0x4b96df)},skyEdge={value:new T.Color(0xcce4f5)}
 const duskMix={value:0},nightMix={value:0},sssTint={value:new T.Color(1.15,1.05,.52)}
 for(const [x0,y0,z0,x1,y1,z1] of decoded.pillars)pillars.push(new T.Box3(new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1)))
 let netTex=null
 if(decoded.netBytes){
  const blobUrl=URL.createObjectURL(new Blob([decoded.netBytes],{type:decoded.netMime||'image/png'}))
  const img=new Image()
  netTex=new T.Texture(img)
  netTex.flipY=false;netTex.wrapS=netTex.wrapT=T.RepeatWrapping;netTex.colorSpace=T.SRGBColorSpace
  img.onload=()=>{netTex.needsUpdate=true;URL.revokeObjectURL(blobUrl)}
  img.src=blobUrl
 }
 const frostLevel={value:0}
 const mats=decoded.mats.map(info=>{
  const n=info.name,porch=!!info.porch
  const m=new T.MeshStandardMaterial({name:n,roughness:info.rough,metalness:info.metal})
  applyFinishDepth(m)
  m.color.setRGB(info.color[0],info.color[1],info.color[2])
  if(n==='菱形球网'){
   m.transparent=true;m.opacity=info.opacity
   if(netTex)m.map=netTex
  }
  m.side=n==='菱形球网'?T.DoubleSide:T.FrontSide
  // Semantic 180-material PBR table (preserves applyFinishDepth & transparent flags)
  if(/铜字|校训金字/.test(n)){m.roughness=.26;m.metalness=.88}
  else if(/不锈钢/.test(n)){m.roughness=.22;m.metalness=.86}
  else if(/银灰金属顶|金属屋顶|网架钢|伸缩门铝合金|铝合金/.test(n)){m.roughness=.34;m.metalness=.74}
  else if(/深灰金属|金属/.test(n)){m.roughness=.42;m.metalness=.62}
  else if(n==='太阳能深蓝'){m.roughness=.14;m.metalness=.32}
  else if(/蓝绿玻璃|翠绿玻璃|礼堂绿玻/.test(n)){m.roughness=.08;m.metalness=.22}
  else if(/玻璃|窗灯|浅窗/.test(n)){m.roughness=.12;m.metalness=.18}
  else if(n==='黑花岗岩'){m.roughness=.24;m.metalness=.06}
  else if(n==='汉白玉'){m.roughness=.42;m.metalness=.02}
  else if(/柱脚瓷砖|教室地砖|瓷砖/.test(n)){m.roughness=.46;m.metalness=.03}
  else if(/石材|屋顶石板|礼堂米黄石|花岗岩/.test(n)){m.roughness=.62;m.metalness=.02}
  else if(/跑道|塑胶|球场|篮球|网球|羽毛球/.test(n)){m.roughness=.68;m.metalness=.02}
  else if(/幕墙/.test(n)){m.roughness=.54;m.metalness=.08}
  else if(/木/.test(n)){m.roughness=.64;m.metalness=0}
  else if(/陶砖|砖红|铺装|道路/.test(n)){m.roughness=.82;m.metalness=0}
  else if(/草坪|场地|绿篱|灌木|香樟|芦苇/.test(n)){m.roughness=.90;m.metalness=0}
  else{m.roughness=.84;m.metalness=0}
  if(n==='菱形球网'){m.depthWrite=false;m.forceSinglePass=true}
  if(n==='采光透玻'||n==='场馆透玻'){m.transparent=true;m.opacity=.36;m.roughness=.10;m.metalness=.18;m.side=T.DoubleSide;m.depthWrite=false}
  if(n==='礼堂幕墙透玻'){m.transparent=true;m.opacity=.30;m.roughness=.10;m.metalness=.28;m.side=T.DoubleSide;m.depthWrite=false}
  if(n==='礼堂采光透玻'){m.transparent=true;m.opacity=.22;m.roughness=.08;m.metalness=.22;m.side=T.DoubleSide;m.depthWrite=false}
  if(n==='教室玻璃'){m.transparent=true;m.opacity=.28;m.roughness=.07;m.metalness=.28;m.side=T.DoubleSide;m.depthWrite=false}
  if(n==='教室内墙'||n==='教室地砖'||n==='若士楼白框'){m.emissive=new T.Color(0x282520);m.emissiveIntensity=.18;m.side=T.DoubleSide}
  if(n==='若士楼地砖'){m.emissive=new T.Color(0x2a261e);m.emissiveIntensity=.15;m.roughness=.30;m.metalness=.05;m.side=T.DoubleSide}
  if(/窗灯|灯罩|礼堂檐灯/.test(n))lamps.add(m)
  const isWater=n.includes('水面')
  if(m.metalness>.10||m.roughness<.62||isWater||/玻璃|窗灯|浅窗|金属|不锈钢|铜字|金字|太阳能|瓷砖|地砖|黑花岗岩|汉白玉|幕墙/.test(n))reflectiveMats.add(m)
  let cacheKey=''
  const smoothNoiseFn=`
   float h2(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
   float h3(vec3 p3){p3=fract(p3*.1031);p3+=dot(p3,p3.zyx+31.32);return fract((p3.x+p3.y)*p3.z);}
   float vn2(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);
   }
   float vn(vec3 p){
    vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1.,0.,0.)),f.x),mix(h3(i+vec3(0.,1.,0.)),h3(i+vec3(1.,1.,0.)),f.x),f.y),
               mix(mix(h3(i+vec3(0.,0.,1.)),h3(i+vec3(1.,0.,1.)),f.x),mix(h3(i+vec3(0.,1.,1.)),h3(i+vec3(1.,1.,1.)),f.x),f.y),f.z);
   }`
  const aoAndBump=`
   if(bumpStr>0.&&uDetailLevel>.05&&camDist<50.){
    float bFade=(1.-smoothstep(22.,50.,camDist))*min(1.,uDetailLevel*1.25);
    vec3 dpdx=dFdx(-vViewPosition),dpdy=dFdy(-vViewPosition);
    vec3 r1=cross(dpdy,normal),r2=cross(normal,dpdx);
    float det=dot(dpdx,r1);
    if(abs(det)>1e-6&&bFade>0.01){
     vec3 sGrad=sign(det)*(dFdx(bumpH)*r1+dFdy(bumpH)*r2);
     normal=normalize(abs(det)*normal-bumpStr*bFade*sGrad);
    }
   }`
  if(roofFinish.test(n)){
   snowOnRoofs(m,frostLevel,false)
  }else if(porch||isWater||/灰白幕墙|红叶绿篱|陶砖|砖红|铺装|场地|草坪|玻璃|浅窗|窗灯|礼堂绿玻|走廊内墙|教室地砖|若士楼地砖|礼堂米黄石|米白石材|跑道/.test(n)){
   const isStudy=/自习窗灯|窗灯/.test(n)
   cacheKey=isWater?'water':porch?'hall-stone':n.includes('幕墙')?'curtain':n.includes('绿篱')?'hedge':n==='礼堂绿玻'?'hall-glass':n==='走廊内墙'?'corridor':isStudy?'study-lamp':/玻璃|浅窗|翠绿玻璃/.test(n)?'glass':n==='教室地砖'?'tile60':n==='若士楼地砖'?'tile80':n==='礼堂米黄石'?'hall-seam':n==='米白石材'?'limestone':n==='跑道'?'track':n.includes('暖红砖')?'plaza-brick':n.includes('铺装')?'pave':/场地|草坪/.test(n)?'turf':'brick'
   const isFlat=isWater||n==='教室地砖'||n==='若士楼地砖'||n==='跑道'||n.includes('铺装')||n.includes('暖红砖')||/场地|草坪/.test(n)
   const noGrain=n==='礼堂绿玻'||n==='走廊内墙'||/玻璃|窗灯|浅窗|翠绿玻璃/.test(n)
   m.onBeforeCompile=shader=>{
    shader.uniforms.clockTime=time;shader.uniforms.evening=evening;shader.uniforms.uDetailLevel=uDetailLevel;shader.uniforms.sunDir=sunDir;shader.uniforms.skyZen=skyZen;shader.uniforms.skyEdge=skyEdge
    shader.vertexShader='varying vec3 wp,wn;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wp=position; wn=normal;')
    const noise=noGrain?'float camDist=length(vViewPosition); float bumpH=0.; float bumpStr=0.;'
     :isFlat?'float camDist=length(vViewPosition); float grain=vn2(wp.xz*2.2); if(uDetailLevel>.5&&camDist<42.)grain=grain*.65+vn2(wp.xz*7.4)*.35; float bumpH=0.; float bumpStr=0.;'
     :'float camDist=length(vViewPosition); float grain=vn(wp*2.2); if(uDetailLevel>.5&&camDist<42.)grain=grain*.65+vn(wp*7.4)*.35; float bumpH=0.; float bumpStr=0.;'
    const ao=isWater||/玻璃|窗灯|浅窗|翠绿玻璃/.test(n)?'':'float gAo=mix(.76,1.,smoothstep(0.,.45,wp.y)); float sAo=mix(1.,.78,smoothstep(-.5,-.85,wn.y)); diffuseColor.rgb*=mix(1.,gAo,step(abs(wn.y),.5))*sAo;'
    const style=isWater?`
      float rip=sin(wp.z*3.6+.7*clockTime+sin(wp.x*1.7+.5*clockTime))+.48*sin(wp.z*5.8-.55*clockTime+cos(wp.x*2.4));
      float wav=sin(wp.x*2.2+wp.z*2.9-.42*clockTime)+.45*sin(wp.z*4.8+sin(wp.x*2.5)+.55*clockTime);
      bumpH=(rip+wav)*.36; bumpStr=.062;
      vec3 vDir=normalize(cameraPosition-wp);
      vec3 wN=normalize(vec3(wav*.038,1.,rip*.045));
      float fres=pow(1.-max(0.,dot(vDir,wN)),3.4);
      float shore=smoothstep(.0,.58,abs(sin(wp.x*.09+wp.z*.05))*.58+grain*.52);
      vec3 jade=mix(mix(vec3(.07,.19,.17),vec3(.05,.15,.22),evening*.6),diffuseColor.rgb*(.76+.28*shore),.52);
      vec3 skyRef=mix(skyEdge,skyZen,clamp(.22+fres*.62,0.,1.));
      diffuseColor.rgb=mix(jade,skyRef*(1.-evening*.38),.30+.56*fres);
      vec3 hV=normalize(sunDir+vDir);
      float spk=pow(max(0.,dot(wN,hV)),110.)*(1.-evening*.76);
      float lShm=evening*(.06+.08*pow(max(0.,sin(wp.x*.9+clockTime*1.4)*cos(wp.z*.8-clockTime)),4.));
      totalEmissiveRadiance+=vec3(1.,.95,.82)*spk*.78+skyRef*fres*.09*(1.-evening*.48)+vec3(1.,.62,.28)*lShm;
     `
    :porch?`
      vec2 center=wp.xz-vec2(172.,255.);
      float radial=length(center/vec2(25.,20.));
      float edge=abs(radial-1.)*20.;
      float fascia=exp(-abs(wp.y-11.64)*5.-edge*.85);
      float cornice=exp(-abs(wp.y-14.85)*3.);
      float arch=exp(-edge*.42)*(.36+.64*pow(abs(cos(atan(center.y,center.x)*8.)),4.));
      totalEmissiveRadiance+=evening*vec3(1.,.64,.26)*(1.85*fascia+.42*cornice+.41*arch)*smoothstep(0.,5.,center.y);
      diffuseColor.rgb*=.93+.07*grain; bumpH=grain; bumpStr=.025;
     `
    :n.includes('幕墙')?'vec2 uv=vec2(wp.x+wp.z,wp.y)/1.18; vec2 panelId=floor(uv); float pTone=.94+.09*h2(panelId); vec2 seam=abs(fract(uv)-.5)/max(fwidth(uv),vec2(.001)); float sm=1.-smoothstep(.0,.95,min(seam.x,seam.y)); diffuseColor.rgb*=(pTone+.04*grain)-.24*sm; bumpH=-sm*.65+grain*.14; bumpStr=.052;'
    :n.includes('绿篱')?'diffuseColor.rgb*=.82+.32*grain; bumpH=grain; bumpStr=.05;'
    :n==='礼堂绿玻'?`
      vec3 view=normalize(cameraPosition-wp);
      vec3 outward=normalize(vec3((wp.x-172.)/484.,0.,(wp.z-255.)/289.));
      vec3 reflected=reflect(-view,outward);
      float fresnel=pow(1.-abs(dot(view,outward)),3.);
      float skyline=smoothstep(-.06,.12,reflected.y+.03*sin(reflected.x*32.));
      diffuseColor.rgb=mix(vec3(.016,.075,.068),vec3(.15,.32,.34),skyline*.7+fresnel*.3);
      float az=atan((wp.z-255.)/17.,(wp.x-172.)/22.);
      float bay=fract(az*10.186);
      float horizon=.13+.026*sin(27.*reflected.x)+.02*cos(81.*reflected.x);
      float trees=smoothstep(-.02,.02,horizon-abs(reflected.y));
      totalEmissiveRadiance+=(1.-evening)*vec3(.04,.075,.074)*(1.-trees)*(.6+fresnel);
      float band=abs(wp.y-11.66);
      float spill=exp(-band*1.6)+exp(-abs(wp.y-14.72)*1.2);
      float pane=fract(az*5.093+.06*reflected.x);
      float strips=(1.-smoothstep(.03,.09,abs(wp.y-6.8+.26*reflected.y)))*(1.-smoothstep(.18,.24,abs(pane-.5)));
      totalEmissiveRadiance+=evening*(vec3(.13,.079,.032)*spill+vec3(1.,.96,.72)*strips
        +vec3(.18,.22,.16)*(.3+.7*bay)*(.35+.65*smoothstep(9.,13.,17.-wp.y))+vec3(.065,.13,.18)*skyline);
     `
    :n==='走廊内墙'?`
      float h=fract(wp.y/3.6);
      float lamp=pow(.5+.5*cos(wp.x*.8),2.);
      totalEmissiveRadiance+=evening*vec3(.94,.68,.39)*(.08+.48*h*h)*(.44+.56*lamp);
     `
    :/自习窗灯|窗灯/.test(n)?`
      vec3 ray=reflect(normalize(wp-cameraPosition),normalize(cross(dFdx(wp),dFdy(wp))));
      float lightSky=smoothstep(-.12,.42,ray.y);
      vec2 rm=floor(vec2((wp.x+wp.z)*.26,wp.y/3.6));
      float rHash=h2(rm);
      float curt=.72+.28*step(.35,fract((wp.x+wp.z)*1.1));
      float on=mix(.28,1.,smoothstep(.16,.38,rHash))*curt;
      vec3 paneTint=mix(vec3(1.,.78,.48),vec3(1.,.96,.82),step(.58,rHash));
      diffuseColor.rgb+=mix(vec3(.04,.09,.07),vec3(.10,.16,.22),lightSky)*(1.-evening*.6);
      totalEmissiveRadiance=totalEmissiveRadiance*on*paneTint*(.78+.22*smoothstep(.0,.72,fract(wp.y/3.6)));
     `
    :/玻璃|浅窗|翠绿玻璃/.test(n)?`
      vec3 gNorm=normalize(cross(dFdx(wp),dFdy(wp)));
      vec3 gView=normalize(wp-cameraPosition);
      vec3 ray=reflect(gView,gNorm);
      float fres=pow(1.-abs(dot(gView,gNorm)),2.6);
      vec3 refCol=mix(vec3(.06,.13,.09),mix(skyEdge,skyZen,smoothstep(.0,.5,ray.y)),smoothstep(-.08,.16,ray.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,refCol*(1.-evening*.6),.22+.36*fres);
      totalEmissiveRadiance*=.83+.17*smoothstep(.0,.72,fract(wp.y/3.6));
     `
    :n==='教室地砖'?'vec2 uv=wp.xz/0.60; vec2 cell=abs(fract(uv)-.5)/max(fwidth(uv),vec2(.001)); float gr=1.-smoothstep(.15,.9,min(cell.x,cell.y)); float vein=vn2(wp.xz*3.8); diffuseColor.rgb*=(.95+.04*h2(floor(uv))+.03*vein)-.09*gr; bumpH=-gr*.5; bumpStr=.026;'
    :n==='若士楼地砖'?'vec2 cell=abs(fract(wp.xz/0.80)-.5)/max(fwidth(wp.xz/0.80),vec2(.001)); float gr=1.-smoothstep(.12,.85,min(cell.x,cell.y)); diffuseColor.rgb*=.98+.02*grain-.07*gr; bumpH=-gr*.45; bumpStr=.02;'
    :n==='礼堂米黄石'?'vec2 st=vec2((wp.x+wp.z)/1.10,wp.y/0.75); vec2 sg=abs(fract(st)-.5)/max(fwidth(st),vec2(.001)); float gr=1.-smoothstep(.08,.85,min(sg.x,sg.y)); diffuseColor.rgb*=.95+.04*grain-.12*gr; bumpH=-gr*.6+grain*.18; bumpStr=.042;'
    :n==='米白石材'?'vec2 st=vec2((wp.x+wp.z)/1.40,wp.y/0.85); vec2 sg=abs(fract(st)-.5)/max(fwidth(st),vec2(.001)); float gr=1.-smoothstep(.08,.85,min(sg.x,sg.y)); diffuseColor.rgb*=(.95+.05*h2(floor(st))+.03*grain)-.08*gr; bumpH=-gr*.35+grain*.16; bumpStr=.026;'
    :n==='跑道'?'float gDot=vn2(wp.xz*18.); diffuseColor.rgb*=.93+.10*grain+.05*gDot; bumpH=gDot*.6+grain*.4; bumpStr=.030;'
    :n.includes('暖红砖')?'vec2 st=vec2(wp.x*.95+floor(wp.z*1.9)*.5,wp.z*1.9); vec2 cell=abs(fract(st)-.5)/max(fwidth(st),vec2(.001)); float gr=1.-smoothstep(.14,.92,min(cell.x,cell.y)); float pVar=.90+.14*h2(floor(st)); diffuseColor.rgb*=pVar*(.96+.06*grain)-.13*gr; bumpH=-gr*.58+grain*.22; bumpStr=.040;'
    :n.includes('铺装')?'vec2 uv=wp.xz*.67; vec2 cell=abs(fract(uv)-.5)/max(fwidth(uv),vec2(.001)); float gr=1.-smoothstep(.2,1.,min(cell.x,cell.y)); diffuseColor.rgb*=(.94+.07*h2(floor(uv))+.04*grain)-.11*gr; bumpH=-gr*.5+grain*.2; bumpStr=.036;'
    :/场地|草坪/.test(n)?'diffuseColor.rgb*=.94+.10*grain+.048*sin(wp.x*.55)*cos(wp.z*.63); bumpH=grain; bumpStr=.025;'
    :'float bRow=wp.y*12.5; float bOff=mod(floor(bRow),2.)*.5; vec2 bUv=vec2((wp.x+wp.z)*2.8+bOff,bRow); vec2 bId=floor(bUv); vec2 bSeam=abs(fract(bUv)-.5)/max(fwidth(bUv),vec2(.001)); float bGr=1.-smoothstep(.10,.88,min(bSeam.x,bSeam.y)); float bVar=.89+.17*h2(bId); float wth=mix(.88,1.,smoothstep(.0,1.4,wp.y)); diffuseColor.rgb*=bVar*wth*(.96+.06*grain)-.14*bGr; bumpH=-bGr*.62+grain*.28; bumpStr=.046;'
    shader.fragmentShader='varying vec3 wp,wn; uniform float clockTime,evening,uDetailLevel; uniform vec3 sunDir,skyZen,skyEdge;\n'+smoothNoiseFn+'\n'+shader.fragmentShader
     .replace('#include <color_fragment>','#include <color_fragment>\n'+noise+style+ao)
     .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+aoAndBump)
   }
   m.customProgramCacheKey=()=>cacheKey
  }else if(!m.transparent&&!lamps.has(m)){
   m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 wp,wn;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wp=position; wn=normal;')
    shader.fragmentShader='varying vec3 wp,wn;\n'+shader.fragmentShader.replace('#include <color_fragment>',
     '#include <color_fragment>\n float gAo=mix(.78,1.,smoothstep(0.,.45,wp.y)); float sAo=mix(1.,.78,smoothstep(-.5,-.85,wn.y)); diffuseColor.rgb*=mix(1.,gAo,step(abs(wn.y),.5))*sAo;')
   }
   m.customProgramCacheKey=()=>'arch-ao'
  }
  return m
 })
 naturalFx.materials(mats)
 for(const b of decoded.batches){
  const m=mats[b.m],id=b.id,range=b.r
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(b.pos,3))
  g.setAttribute('normal',new T.Int8BufferAttribute(b.norm,3,true))
  if(b.uv)g.setAttribute('uv',new T.BufferAttribute(b.uv,2))
  g.setIndex(new T.BufferAttribute(b.idx,1))
  g.computeBoundingBox()
  g.computeBoundingSphere()
  const mesh=new T.Mesh(g,m)
  if(b.rail){
   mesh.receiveShadow=true
   closeDetails.push({mesh,range})
   scene.add(mesh)
   continue
  }
  if(range){
   mesh.userData.nearOnly=true
   closeDetails.push({mesh,range})
  }
  if(m.name==='湖水面'){
   lake=mesh
  }
  mesh.userData.id=id
  mesh.castShadow=!/场馆透玻|菱形球网|教室玻璃|礼堂幕墙透玻|礼堂采光透玻|场地|草坪|铺装|水面|道路/.test(m.name)
  mesh.receiveShadow=true
  if(id)buildings.push(mesh)
  if(/场地|草坪|铺装|水面|道路|球场|跑道/.test(m.name))surfaces.push(mesh)
  scene.add(mesh)
 }
 // The lake and narrow canal share a single mesh. Its bounding sphere covers
 // most of the campus, so test smaller pieces before paying for a second view.
 const waterTiles=new Map(),frustum=new T.Frustum(),vp=new T.Matrix4()
 if(lake){
  const g=lake.geometry,p=g.attributes.position,idx=g.index.array,point=new T.Vector3()
  for(let i=0;i<idx.length;i+=3){
   const tile=Math.floor(p.getZ(idx[i])/20)
   if(!waterTiles.has(tile))waterTiles.set(tile,new T.Box3())
   const bounds=waterTiles.get(tile)
   for(let j=0;j<3;j++)bounds.expandByPoint(point.fromBufferAttribute(p,idx[i+j]))
  }
 }
 const waterBounds=[...waterTiles.values()]
 let mirrorReady=false,preparingMirror=false
 function ensureMirror(){
  if(mirror||!lake||qualityCfg.waterRes<=0)return mirror
  mirror=lakeMirror(lake.geometry,time,sunDir,evening,qualityCfg.waterRes)
  mirror.visible=false
  mirror.material.uniforms.color.value.set([0x3c6e68,0x244854,0x0e2436][lightPeriod])
  const renderMirror=mirror.onBeforeRender,lastView=new T.Matrix4()
  const eye=new T.Vector3(),orientation=new T.Quaternion()
  let refreshed=-Infinity
  mirror.onBeforeRender=function(...args){
   if(qualityCfg.waterRes<=0||!mirrorEnabled)return
   const now=performance.now()
   const stable=lastView.equals(vp)
   const smallPan=camera.position.y>8&&eye.distanceToSquared(camera.position)<16&&orientation.angleTo(camera.quaternion)<.08
   const baseInt=qualityCfg.waterInterval||180
   if(!this.forceUpdate&&now-refreshed<(stable?Math.max(300,baseInt*2):smallPan?baseInt:Math.round(baseInt*.65)))return
   lastView.copy(vp);eye.copy(camera.position);orientation.copy(camera.quaternion);refreshed=now
   this.forceUpdate=false
   renderMirror.apply(this,args)
  }
  scene.add(mirror)
  return mirror
 }
 if(qualityCfg.waterRes>0)ensureMirror()
 function updateWater(){
  if(!lake)return
  if(!mirrorEnabled||qualityCfg.waterRes<=0){
   if(mirror)mirror.visible=false
   lake.visible=true
   return
  }
  const m=ensureMirror()
  if(!m){lake.visible=true;return}
  // Reflector draws the whole scene into a linear target with different shaders.
  // Keep normal water visible while those programs link in the background.
  const near=waterBounds.some(box=>box.distanceToPoint(camera.position)<(box.max.x-box.min.x>14?48:14)&&frustum.intersectsBox(box))
  if(near&&!preparingMirror){
   preparingMirror=true
   if(renderer.extensions.has('KHR_parallel_shader_compile')){
    const previous=renderer.getRenderTarget()
    renderer.setRenderTarget(m.getRenderTarget())
    renderer.compileAsync(scene,camera).then(()=>{mirrorReady=true})
    renderer.setRenderTarget(previous)
   }else mirrorReady=true
  }
  m.visible=near&&mirrorReady
  lake.visible=!m.visible
 }
 const updateLevels=buildingLevels(scene,buildings,frostLevel,evening,()=>qualityCfg)
 const skyUniforms={...naturalFx.atmosphere(scene,surfaces,time),zen:skyZen,edge:skyEdge,brightness:{value:1},clockTime:time,sunDir,duskMix,nightMix,groundBounce:{value:new T.Color(0x526152)}}
 const skyVert='varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
 const skyFragCore=`varying vec3 v;uniform vec3 zen,edge,sunDir,groundBounce;uniform float brightness,clockTime,duskMix,nightMix;
  float hash2(vec2 p){return fract(sin(dot(p,vec2(36.2,13.72)))*4382.31);}
  float hash3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
  float noise(vec2 p){vec2 i=floor(p),u=smoothstep(0.,1.,fract(p));return mix(mix(hash2(i),hash2(i+vec2(1,0)),u.x),mix(hash2(i+vec2(0,1)),hash2(i+1.),u.x),u.y);}
  ${CLOUD_SKY_UNIFORMS_GLSL}
  vec3 computeSky(vec3 d,float hdrScale){
   float yPos=max(d.y,0.);
   vec3 col=mix(edge,zen,pow(smoothstep(0.,.82,yPos),.72));
   // Horizon Mie scatter & real sun-synced glow
   float cosT=max(0.,dot(d,sunDir));
   float hor=exp(-abs(d.y)*7.5);
   float mie=pow(cosT,5.)*(.28+.62*duskMix)+pow(cosT,42.)*(.42+.55*duskMix);
   vec3 sunCol=mix(vec3(1.,.94,.80),vec3(1.,.56,.26),duskMix);
   col+=sunCol*mie*(1.-nightMix)*(.55+.65*hor);
   float sunDisc=smoothstep(.9991,.9997,dot(d,sunDir))*(1.-nightMix);
   col+=sunCol*sunDisc*(1.6*hdrScale);
   float lcSun=clamp(cosT,0.,1.);
   vec3 lcAxis=normalize(cross(sunDir,vec3(0.,1.,0.)));
   vec2 lcRay=vec2(dot(lcAxis,d),dot(cross(sunDir,lcAxis),d));
   float lcAngle=atan(lcRay.y,lcRay.x+.00001);
   float lcFlare=pow(abs(cos(lcAngle*5.)),14.);
   col+=sunCol*(1.-nightMix)*(pow(lcSun,98.)*.31+pow(lcSun,510.)*(.56+.24*lcFlare)+sunDisc*1.4)*hdrScale;
   // Layered clouds with sun-facing rim lighting
   vec2 uv=d.xz/(.12+yPos)*2.4+vec2(clockTime*.0026,clockTime*.0011);
   float c=noise(uv)*.58+noise(uv*2.65)*.29+noise(uv*6.8)*.13;
   float cSun=noise(uv+sunDir.xz*.16)*.65+noise(uv*2.65+sunDir.xz*.28)*.35;
   float rim=clamp((c-cSun)*2.2,0.,1.)*pow(cosT,2.2);
   float cloudMask=smoothstep(.53,.80,c)*smoothstep(.02,.24,d.y);
   vec3 cloudCol=mix(vec3(1.,.97,.93),vec3(1.,.80,.62),duskMix)+sunCol*rim*.55;
   if(lcVolume<.5)col=mix(col,cloudCol,brightness*.86*cloudMask*(1.-nightMix));
   if(nightMix>.05){
    float nCloud=smoothstep(.38,.82,c)*smoothstep(.01,.30,d.y);
    col=mix(col,vec3(.075,.115,.19),nCloud*.62*nightMix);
    // Twinkling stars (cube-projected for zero pole distortion)
    if(d.y>.05){
     vec3 sc=floor(d/max(abs(d.x),max(abs(d.y),abs(d.z)))*135.);
     float st=hash3(sc);
     if(st>.992){
      float tw=.6+.4*sin(clockTime*(1.6+fract(st*91.)*2.4)+st*628.);
      float mag=smoothstep(.992,.9996,st)*smoothstep(.05,.24,d.y)*(1.-nCloud*.85);
      vec3 sCol=mix(vec3(.82,.90,1.),vec3(1.,.94,.82),fract(st*47.));
      col+=sCol*mag*tw*nightMix*1.45;
     }
    }
    // Crescent moon near night sunDir + silver lunar halo
    vec3 mDir=normalize(sunDir);
    vec3 mUp=normalize(cross(mDir,vec3(0.,0.,1.)));
    float mCos=dot(d,mDir);
    float mDisc=smoothstep(.9988,.9992,mCos);
    float mCut=smoothstep(.9986,.9991,dot(d,normalize(mDir+mUp*.019+vec3(0.,.008,0.))));
    float crescent=clamp(mDisc-mCut,0.,1.)*(1.-nCloud*.7);
    col+=vec3(.92,.96,1.)*(crescent*1.75+pow(max(0.,mCos),64.)*.18)*nightMix;
   }
   col=lcBanks(col,d,sunCol,hdrScale);
   if(d.y<0.)col=mix(col,groundBounce,smoothstep(0.,-.35,d.y));
   return col;
  }`
 const sky=new T.Mesh(new T.SphereGeometry(1650,40,20),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:skyUniforms,vertexShader:skyVert,
   fragmentShader:skyFragCore+'\nvoid main(){\ngl_FragColor=vec4(computeSky(normalize(v),1.0),1.);\n#include <colorspace_fragment>\n}'}))
 scene.add(sky)
 // 128px Procedural Sky IBL via PMREMGenerator (rebaked on light/season change only)
 const pmrem=new T.PMREMGenerator(renderer)
 const envCubeRT=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType})
 const envCam=new T.CubeCamera(.1,40,envCubeRT)
 const envScene=new T.Scene()
 envScene.add(new T.Mesh(new T.SphereGeometry(20,24,14),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,toneMapped:false,uniforms:{...skyUniforms,lcVolume:{value:0}},vertexShader:skyVert,
  fragmentShader:skyFragCore+'\nvoid main(){\ngl_FragColor=vec4(computeSky(normalize(v),2.4),1.);\n}'})))
 let envRT=null,envDirty=true
 function syncReflectiveEnv(){
  const tex=qualityCfg.envScale>0&&envRT?envRT.texture:null
  const intensity=[.85,.78,.42][lightPeriod]*qualityCfg.envScale
  for(const m of reflectiveMats){
   const changed=(!!m.envMap)!==(!!tex)
   m.envMap=tex
   m.envMapIntensity=intensity
   if(changed)m.needsUpdate=true
  }
 }
 function bakeEnv(){
  if(qualityCfg.envScale<=0){
   syncReflectiveEnv()
   return
  }
  envCam.update(renderer,envScene)
  const next=pmrem.fromCubemap(envCubeRT.texture)
  if(envRT)envRT.dispose()
  envRT=next
  envDirty=false
  syncReflectiveEnv()
 }
 const ground=new T.Mesh(new T.PlaneGeometry(3200,3200),new T.MeshLambertMaterial({color:0x7d9978}))
 ground.rotation.x=-Math.PI/2;ground.position.y=-1.76;ground.receiveShadow=true;scene.add(ground)
 const box=new T.BoxGeometry()
 const surroundings=buildSurroundings(scene,plan),cityGround=new T.Color(0xd7dfda)
 const moves=[]
 const wardrobe=[]
 const students=campusStudents(scene,camera,frustum,wardrobe)
 // Helper for clean non-indexed vertex-colored part merging (prevents attribute mismatch)
 const paintPart=(g,hex,tag=0)=>{
  const ng=g.index?g.toNonIndexed():g.clone()
  if(ng.attributes.uv)ng.deleteAttribute('uv')
  const n=ng.attributes.position.count,c=new T.Color(hex)
  const col=new Float32Array(n*3),lt=new Float32Array(n)
  for(let i=0;i<n;i++){col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;lt[i]=tag}
  ng.setAttribute('color',new T.BufferAttribute(col,3))
  ng.setAttribute('lightTag',new T.BufferAttribute(lt,1))
  return ng
 }
 // 14 hero campus sedans (2 InstancedMeshes total: painted beveled body + trim/wheels/glass/lights)
 const carShape=new T.Shape()
 carShape.moveTo(-2.22,.28);carShape.lineTo(2.26,.28);carShape.lineTo(2.24,.72);carShape.lineTo(1.22,.88)
 carShape.lineTo(.62,1.42);carShape.lineTo(-.88,1.42);carShape.lineTo(-1.52,.92);carShape.lineTo(-2.20,.82);carShape.closePath()
 const carBodyGeo=new T.ExtrudeGeometry(carShape,{depth:1.68,bevelEnabled:true,bevelThickness:.09,bevelSize:.07,bevelSegments:2})
 carBodyGeo.translate(0,0,-.84);carBodyGeo.computeVertexNormals()
 const trimParts=[]
 const addTrim=(geo,hex,tag=0)=>trimParts.push(paintPart(geo,hex,tag))
 // Cabin glass greenhouse band + windshield/rear window
 addTrim(new T.BoxGeometry(2.05,.46,1.76).translate(-.12,1.14,0),0x1d2d38)
 addTrim(new T.BoxGeometry(.08,.56,1.64).rotateZ(-.78).translate(.91,1.15,0),0x213542)
 addTrim(new T.BoxGeometry(.08,.56,1.64).rotateZ(.76).translate(-1.20,1.16,0),0x213542)
 // 4 round wheels + alloy hubs + front grille
 for(const ux of [-1.42,1.40])for(const uz of [-.86,.86]){
  addTrim(new T.CylinderGeometry(.33,.33,.22,12).rotateX(Math.PI/2).translate(ux,.33,uz),0x1c2226)
  addTrim(new T.CylinderGeometry(.19,.19,.24,10).rotateX(Math.PI/2).translate(ux,.33,uz),0x9aa4ad)
 }
 addTrim(new T.BoxGeometry(.08,.24,1.02).translate(2.30,.50,0),0x1b2025)
 // Front headlights (tag=1) & rear taillights (tag=2) for HDR night glow
 for(const uz of [-.64,.64]){
  addTrim(new T.BoxGeometry(.08,.15,.34).translate(2.31,.62,uz),0xfff4d8,1)
  addTrim(new T.BoxGeometry(.08,.14,.38).translate(-2.28,.66,uz),0xd62820,2)
 }
 const carTrimGeo=mergeGeometries(trimParts)
 const carBodyMat=new T.MeshStandardMaterial({roughness:.24,metalness:.55})
 const carTrimMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.25})
 reflectiveMats.add(carBodyMat);reflectiveMats.add(carTrimMat)
 carTrimMat.onBeforeCompile=shader=>{
  shader.uniforms.evening=evening
  shader.vertexShader='attribute float lightTag; varying float vLt;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vLt=lightTag;')
  shader.fragmentShader='uniform float evening; varying float vLt;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   if(vLt>.5&&evening>.1){
    vec3 lc=vLt<1.5?vec3(2.2,2.0,1.5):vec3(2.1,.18,.08);
    totalEmissiveRadiance+=lc*smoothstep(.1,.35,evening);
   }`)
 }
 carTrimMat.customProgramCacheKey=()=>'car-trim-lights'
 const carBodies=new T.InstancedMesh(carBodyGeo,carBodyMat,14)
 const carTrims=new T.InstancedMesh(carTrimGeo,carTrimMat,14)
 const car=new T.Object3D(),paint=new T.Color()
 const eastColors=[0xfdf9ed,0x40617e,0xa8482d,0x2d3742,0x6f7f8a,0xc79434,0xd8dce0,0x3b6e5c]
 carBodies.frustumCulled=carTrims.frustumCulled=false
 for(let i=0;i<14;i++){
  const east=i>=6,j=east?i-6:i
  carBodies.setColorAt(i,paint.set(east?eastColors[j]:eastColors[j%3]))
 }
 carBodies.instanceColor.needsUpdate=true
 scene.add(carBodies,carTrims)
 moves.push(t=>{
  for(let i=0;i<14;i++){
   const east=i>=6,j=east?i-6:i,d=j%2?1:-1
   if(east){
    const p=(t*(10.5+(j%3)*1.4)+j*82)%630
    const x=d>0?(j%4<2?268.2:264.4):(j%4<2?280.8:284.6)
    car.position.set(x,0,d>0?-305+p:325-p)
    car.rotation.y=d>0?-Math.PI/2:Math.PI/2
   }else{
    car.position.set(((t*9+j*78)%355-177)*d+95,0,344+6*d)
    car.rotation.y=d>0?0:Math.PI
   }
   car.updateMatrix()
   carBodies.setMatrixAt(i,car.matrix)
   carTrims.setMatrixAt(i,car.matrix)
  }
  carBodies.instanceMatrix.needsUpdate=carTrims.instanceMatrix.needsUpdate=true
 })
 // Hero campus micro-props: multi-slat curved park benches (1 InstancedMesh) + hooded dual bins (1 InstancedMesh)
 {
  const dm=new T.Object3D()
  const benchCoords=[]
  for(const z of [110,150,190,230])benchCoords.push([93.2,z,Math.PI/2],[113.8,z,-Math.PI/2])
  for(const z of [-22,-55,-88])benchCoords.push([171.5,z,Math.PI/2])
  // Multi-slat bench with contoured seat, curved reclined backrest & iron armrests
  const bParts=[]
  const addB=(g,hex)=>bParts.push(paintPart(g,hex))
  const woodA=0x9c683d,woodB=0x8d5b34,iron=0x262f37
  // 4 contoured seat slats
  for(let s=0;s<4;s++){
   const sz=-.16+s*.11,sy=.45+(s===0||s===3?-.01:.008)
   addB(new T.BoxGeometry(1.74,.035,.085).rotateX(s===3?.14:0).translate(0,sy,sz),s%2?woodA:woodB)
  }
  // 3 curved reclined backrest slats
  for(let s=0;s<3;s++){
   const sy=.62+s*.13,sz=-.24-s*.038
   addB(new T.BoxGeometry(1.74,.085,.032).rotateX(-.22-s*.05).translate(0,sy,sz),s%2?woodB:woodA)
  }
  // Cast-iron side frames, rear supports, armrests & under-seat stretcher
  for(const lx of [-.72,.72]){
   addB(new T.BoxGeometry(.06,.45,.06).translate(lx,.225,.16),iron)
   addB(new T.BoxGeometry(.06,.88,.06).rotateX(-.14).translate(lx,.45,-.23),iron)
   addB(new T.BoxGeometry(.06,.05,.46).translate(lx,.43,-.03),iron)
   addB(new T.BoxGeometry(.055,.045,.42).translate(lx,.63,-.02),iron)
   addB(new T.BoxGeometry(.05,.20,.05).translate(lx,.53,.16),iron)
  }
  addB(new T.BoxGeometry(1.42,.04,.04).translate(0,.28,-.06),iron)
  const benchGeo=mergeGeometries(bParts)
  // Hooded dual recycling bins beside each bench (green + blue steel compartments with rain hood)
  const rParts=[]
  const addR=(g,hex)=>rParts.push(paintPart(g,hex))
  for(const [lx,hex] of [[1.24,0x2b7a50],[1.62,0x2a69a2]]){
   addR(new T.BoxGeometry(.33,.06,.31).translate(lx,.03,0),iron)
   addR(new T.BoxGeometry(.30,.64,.27).translate(lx,.38,0),hex)
   addR(new T.BoxGeometry(.22,.12,.04).translate(lx,.56,.13),0x161d22)
   addR(new T.BoxGeometry(.34,.05,.32).rotateX(.18).translate(lx,.82,.01),iron)
   addR(new T.BoxGeometry(.04,.14,.04).translate(lx-.13,.75,-.10),iron)
   addR(new T.BoxGeometry(.04,.14,.04).translate(lx+.13,.75,-.10),iron)
   addR(new T.BoxGeometry(.16,.05,.02).translate(lx,.36,.14),0xe8edf0)
  }
  const binGeo=mergeGeometries(rParts)
  const benchMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.64,metalness:.14})
  const binMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.36})
  reflectiveMats.add(benchMat);reflectiveMats.add(binMat)
  const benches=new T.InstancedMesh(benchGeo,benchMat,benchCoords.length)
  const bins=new T.InstancedMesh(binGeo,binMat,benchCoords.length)
  benchCoords.forEach(([x,z,ry],i)=>{
   dm.position.set(x,0,z);dm.rotation.set(0,ry,0);dm.scale.set(1,1,1);dm.updateMatrix()
   benches.setMatrixAt(i,dm.matrix);bins.setMatrixAt(i,dm.matrix)
  })
  benches.castShadow=benches.receiveShadow=bins.castShadow=bins.receiveShadow=true
  scene.add(benches,bins)
 }
 // Natural swjtu-3d-inspired instanced forest: branched trunks, 1024px 5-species atlas incl. weeping willows (sp=4)
 function buildForest(items){
  if(!items||!items.length)return {leafMat:null,topMat:null,cover:null,shadows:null}
  let s=4235;const rnd=()=>(s=(48271*s)%2147483647)/2147483647
  const atlas=document.createElement('canvas');atlas.width=atlas.height=1024
  const ac=atlas.getContext('2d')
  const cw=1024/3,ch=512
  const palettes=[
   ['#1a3920','#2a592f','#427a3d','#629a4f'],
   ['#255029','#3d7637','#619e47','#88be58'],
   ['#607639','#ac996f','#ecb9aa','#ffe5d9'],
   ['#183623','#265232','#3c723e','#5b924e'],
   ['#3a5b24','#557e2e','#7ba33b','#a5c653'], // weeping willow (垂柳)
  ]
  const summer=[
   ['#123c24','#225a2c','#347236','#548845'],
   ['#234925','#39632b','#51853a','#7da844'],
   ['#29572d','#397337','#64953f','#91b950'],
   palettes[3],['#24532a','#407b32','#72a33b','#90bc52']]
  const autumn=[
   ['#76361b','#ac5821','#d5842d','#f6b354'],
   ['#646328','#98852b','#d2ab33','#f1cc60'],
   ['#8d3518','#bc4822','#e57623','#ffad35'],
   palettes[3],['#605c22','#8b8628','#b5a842','#dfbc5d']]
  let greens=palettes
  const crownSeed=s
  function paintCrowns(season){
   greens=season==='summer'?summer:season==='autumn'?autumn:palettes
   ac.clearRect(0,0,1024,1024)
   s=crownSeed
   greens.forEach((pal,q)=>{
    if(season==='winter'&&q!==3)return
    const ox=(q%3)*cw,oy=Math.floor(q/3)*ch,cx=ox+cw/2
    if(q===4){
     // Natural rounded weeping willow dome with wispy short trailing fronds (trunk stays visible below).
     ac.strokeStyle='#4c3a2a';ac.lineCap='round'
     for(const [dx,dy,w] of [[0,-165,10],[-62,-130,7],[65,-128,7],[-104,-82,5],[106,-84,5]]){
      ac.lineWidth=w;ac.beginPath();ac.moveTo(cx,oy+472);ac.quadraticCurveTo(cx+dx*.4,oy+472+dy*.62,cx+dx,oy+318+dy*.45);ac.stroke()
     }
     // Rounded leafy upper crown dome (oy+55..oy+325)
     for(let j=0;j<280;j++){
      const a=rnd()*Math.PI*2,rad=Math.pow(rnd(),.58)
      const lx=cx+Math.cos(a)*rad*(cw*.42)+(rnd()-.5)*16
      const ly=oy+192+Math.sin(a)*rad*128+(rnd()-.5)*14
      if(ly>oy+332||ly<oy+48||lx<ox+18||lx>ox+cw-18)continue
      const tier=Math.min(3,Math.max(0,Math.floor((1-(ly-oy)/345)*3.4+rnd()*.9)))
      ac.fillStyle=pal[tier]
      ac.save();ac.translate(lx,ly);ac.rotate(rnd()*Math.PI)
      ac.beginPath();ac.ellipse(0,0,10+rnd()*14,5+rnd()*8,0,0,Math.PI*2);ac.fill();ac.restore()
     }
     // Delicate short draping willow shoots hanging just below the crown edge
     for(let j=0;j<42;j++){
      const sx=ox+34+rnd()*(cw-68)
      const dist=Math.abs(sx-cx)/(cw*.44)
      if(dist>1)continue
      const topY=oy+158+dist*dist*68+rnd()*36
      const len=65+rnd()*60
      const sway=(rnd()-.5)*14
      ac.strokeStyle=pal[Math.min(3,Math.floor(rnd()*3.2))]
      ac.lineWidth=1.8+rnd()*1.0
      ac.beginPath();ac.moveTo(sx,topY);ac.quadraticCurveTo(sx+sway,topY+len*.55,sx+sway*.5,Math.min(oy+362,topY+len));ac.stroke()
      for(let k=0;k<7;k++){
       const tt=k/6,lx=sx+sway*tt*(1-tt*.3),ly=topY+len*tt
       if(ly>oy+362)break
       ac.fillStyle=pal[Math.min(3,Math.max(0,Math.floor((1-tt)*2.2+rnd()*1.5)))]
       ac.beginPath();ac.ellipse(lx+(rnd()-.5)*4,ly,3.5+rnd()*3.0,5.0+rnd()*4.0,(rnd()-.5)*.5,0,Math.PI*2);ac.fill()
      }
     }
     return
    }
    ac.strokeStyle='#4a3728';ac.lineCap='round'
    for(const [dx,dy,w] of [[0,-165,11],[-68,-115,7],[72,-120,7],[-105,-58,5],[102,-65,5],[-34,-210,5],[38,-205,5]]){
     ac.lineWidth=w;ac.beginPath();ac.moveTo(cx,oy+472);ac.quadraticCurveTo(cx+dx*.4,oy+472+dy*.6,cx+dx,oy+300+dy*.6);ac.stroke()
    }
    for(let j=0;j<(season==='summer'?550:season==='autumn'?245:320);j++){
     const a=rnd()*Math.PI*2,rad=Math.pow(rnd(),.60)
     const lx=cx+Math.cos(a)*rad*(cw*.42)+(rnd()-.5)*22
     const ly=oy+212+Math.sin(a)*rad*175+(rnd()-.5)*20
     if(ly>oy+408||ly<oy+26||lx<ox+18||lx>ox+cw-18)continue
     const tier=Math.min(3,Math.max(0,Math.floor((1-(ly-oy)/430)*3.4+rnd()*.95)))
     ac.fillStyle=pal[tier]
     ac.save();ac.translate(lx,ly);ac.rotate(rnd()*Math.PI)
     ac.beginPath();ac.ellipse(0,0,11+rnd()*18,6+rnd()*11,0,0,Math.PI*2);ac.fill();ac.restore()
    }
   })
  }
  paintCrowns('spring')
  const treeTex=new T.CanvasTexture(atlas);treeTex.colorSpace=T.SRGBColorSpace;treeTex.anisotropy=4
  const leafMat=new T.MeshLambertMaterial({map:treeTex,alphaTest:.40,side:T.DoubleSide,vertexColors:true})
  leafMat.shadowSide=T.DoubleSide
  leafMat.onBeforeCompile=shader=>{
   shader.uniforms.clockTime=time
   shader.uniforms.lcWind=naturalFx.wind
   shader.uniforms.frostLevel=frostLevel
   shader.uniforms.sunDir=sunDir
   shader.uniforms.evening=evening
   shader.uniforms.sssTint=sssTint
   shader.vertexShader='attribute vec3 crownDir; uniform float lcWind,clockTime; varying float vAlign; varying vec3 vWp,vCrownDir;\n'+shader.vertexShader
    .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n vec3 rawNormal=objectNormal; objectNormal=normalize(mix(objectNormal,crownDir,.78)); vCrownDir=crownDir;')
    .replace('#include <project_vertex>',`
    float gust=sin(clockTime*1.45+transformed.x*.42+transformed.z*.31)*.65+sin(clockTime*2.35-transformed.x*.19)*.35;
    float lift=clamp((transformed.y-1.8)/7.0,0.0,1.0);
    float lcWave=dot(transformed.xz,vec2(.129,.078));
    float lcAir=sin(clockTime*1.19+lcWave)*.76+sin(clockTime*.67-lcWave*.76)*.24;
    float lcTip=sin(clockTime*3.74+lcWave*4.+transformed.y*.67);
    float lcBend=lcWind*lift*(.47*lcAir+.14*gust+.035*lcTip);
    transformed.x+=lcBend;
    transformed.y-=lcBend*lcBend*.14;
    transformed.z+=lcBend*.46+lcWind*lift*.075*sin(clockTime*1.65+lcWave);
    vWp=transformed;
    #include <project_vertex>
    vec3 fn=normalize(normalMatrix*rawNormal);
    vAlign=abs(dot(fn,normalize(mvPosition.xyz)));
   `)
   shader.fragmentShader='uniform float frostLevel,evening; uniform vec3 sunDir,sssTint; varying float vAlign; varying vec3 vWp,vCrownDir;\n'+shader.fragmentShader
    .replace('#include <map_fragment>',`#include <map_fragment>
     diffuseColor.a*=smoothstep(.05,.24,vAlign);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.81,.89,.94),frostLevel*smoothstep(.024,.17,diffuseColor.g)*.83);`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     vec3 vToCam=normalize(vWp-cameraPosition);
     float backSss=pow(clamp(dot(vToCam,sunDir),0.,1.),2.8);
     float rimUp=.42+.58*smoothstep(-.25,.85,vCrownDir.y);
     totalEmissiveRadiance+=diffuseColor.rgb*sssTint*backSss*rimUp*(1.-evening)*.93;`)
  }
  leafMat.customProgramCacheKey=()=>'volumetric-sss-foliage'
  const topCan=document.createElement('canvas');topCan.width=topCan.height=192
  const tc=topCan.getContext('2d')
  for(let j=0;j<420;j++){
   const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*76,x=96+Math.cos(a)*r,y=96+Math.sin(a)*r
   const lum=Math.min(252,Math.floor(210-r*.90+42*rnd()+.22*(x-y)))
   tc.fillStyle=`rgb(${lum},${lum},${lum})`;tc.beginPath();tc.arc(x,y,5+rnd()*13,0,Math.PI*2);tc.fill()
  }
  const topTex=new T.CanvasTexture(topCan);topTex.colorSpace=T.SRGBColorSpace
  const topMat=new T.MeshLambertMaterial({map:topTex,alphaTest:.06,transparent:true,depthWrite:false,opacity:0})
  const shCan=document.createElement('canvas');shCan.width=shCan.height=96
  const sc=shCan.getContext('2d'),sg=sc.createRadialGradient(48,48,0,48,48,47)
  sg.addColorStop(0,'#0e1b08c8');sg.addColorStop(.3,'#1220107a');sg.addColorStop(.74,'#1825102c');sg.addColorStop(1,'#18251000')
  sc.fillStyle=sg;sc.fillRect(0,0,96,96)
  const shMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(shCan),transparent:true,depthWrite:false,opacity:.68})
  const trunkMat=new T.MeshLambertMaterial({color:0x4a3728})
  const whiteMat=new T.MeshLambertMaterial({color:0xebe6d8})
  // Branched trunk geometry: tapered main trunk + 3 diverging upper boughs.
  const mainT=new T.CylinderGeometry(.11,.20,1,8)
  const boughs=[0,2.1,4.2].map(ba=>{
   const bg=new T.CylinderGeometry(.042,.085,.56,6)
   bg.translate(0,.28,0);bg.rotateZ(.48);bg.rotateY(ba);bg.translate(0,.34,0)
   return bg
  })
  const branchedTrunk=mergeGeometries([mainT,...boughs])
  const cards=6,n=items.length,pos=[],uv=[],col=[],cDir=[],idx=[]
  const trunks=new T.InstancedMesh(branchedTrunk,trunkMat,n)
  const distantTrunk=new T.CylinderGeometry(.11,.20,1,6,1,true)
  const sleeves=new T.InstancedMesh(new T.CylinderGeometry(.196,.214,1.02,8),whiteMat,n)
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),shMat,n)
  const cover=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),topMat,n)
  const dummy=new T.Object3D(),tint=new T.Color()
  items.forEach(([x,z,h,sp=0],k)=>{
   const spIdx=Math.min(4,Math.max(0,sp))
   const ang=rnd()*Math.PI,w=h*(spIdx===2?.70:spIdx===4?.92:.88)*(.86+rnd()*.26)
   const u0=(spIdx%3)/3,v0=spIdx<3?.5:0
   const shade0=.82+rnd()*.24
   const c=new T.Color(shade0*(.94+rnd()*.1),shade0,shade0*(.92+rnd()*.1))
   const cy=h*.60
   for(let j=0;j<cards;j++){
    const th=ang+j*Math.PI/cards,cs=Math.cos(th),sn=Math.sin(th),st=pos.length/3
    const pitch=spIdx===4?(j%2===0?.22:-.24):(j%2===0?.24:-.28)
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
     const tx=(a-.5)*w*(j>2?.93:1),tz=(b-.35)*w*pitch
     const y=spIdx===4?h*(.24+b*.76):h*(.20+b*.82*(j>2?.95:1))
     const vx=x+cs*tx+tz*sn,vz=z-sn*tx+tz*cs
     pos.push(vx,y,vz)
     const dx=vx-x,dy=y-cy,dz=vz-z,dl=Math.hypot(dx,dy,dz)||1
     cDir.push(dx/dl,dy/dl,dz/dl)
     uv.push(u0+.006+a*(1/3-.012),v0+.006+b*(.5-.012))
     const br=b?1.0:(spIdx===4?.62:.48)
     col.push(c.r*br,c.g*br,c.b*br)
    }
    idx.push(st,st+1,st+2,st,st+2,st+3)
   }
   dummy.position.set(x,h*.28,z);dummy.rotation.set(0,ang,0);dummy.scale.set(1,h*.56,1);dummy.updateMatrix()
   trunks.setMatrixAt(k,dummy.matrix)
   dummy.position.set(x,.51,z);dummy.scale.set(1,1,1);dummy.updateMatrix()
   sleeves.setMatrixAt(k,dummy.matrix)
   dummy.position.set(x,.055,z);dummy.rotation.set(0,0,0);dummy.scale.set(w*1.32,1,w*1.22);dummy.updateMatrix()
   shadows.setMatrixAt(k,dummy.matrix)
   dummy.position.set(x,h*.75,z);dummy.rotation.set(0,ang,0);dummy.scale.set(w*.86,1,w*.82);dummy.updateMatrix()
   cover.setMatrixAt(k,dummy.matrix)
   tint.set(greens[spIdx][2+k%2])
   cover.setColorAt(k,tint)
  })
  const fg=new T.BufferGeometry()
  fg.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  fg.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  fg.setAttribute('color',new T.Float32BufferAttribute(col,3))
  fg.setAttribute('crownDir',new T.Float32BufferAttribute(cDir,3))
  fg.setIndex(idx);fg.computeVertexNormals()
  const foliage=new T.Mesh(fg,leafMat)
  foliage.castShadow=trunks.castShadow=sleeves.castShadow=true
  foliage.receiveShadow=trunks.receiveShadow=sleeves.receiveShadow=true
  cover.visible=false
  scene.add(trunks,sleeves,foliage,shadows,cover)
  // Species 3 keeps its leaves. Hide both the side cards and the aerial
  // canopy over deciduous trees, so bare branches also show from above.
  const evergreen=items.map(t=>t[3]===3)
  const leafyIndex=fg.index
  const winterIndex=new T.BufferAttribute(leafyIndex.array.filter((_,i)=>evergreen[Math.floor(i/(cards*6))]),1)
  const allTops=cover.instanceMatrix.array.slice()
  let bare,current='spring'
  const snowTint=new T.Color('#dce8ed')
  function frost(amount){
   bare.frost(amount)
   for(let i=0;i<n;i++)if(evergreen[i]){
    cover.setColorAt(i,tint.set('#385943').lerp(snowTint,amount*.66))
   }
   cover.instanceColor.needsUpdate=true
  }
  function setSeason(season){
   if(current===season)return
   current=season
   const winter=season==='winter'
   if(winter&&!bare){
    bare=winterBranches(items.filter((_,i)=>!evergreen[i]))
    scene.add(bare.mesh)
   }
   if(bare)bare.mesh.visible=winter
   fg.setIndex(winter?winterIndex:leafyIndex)
   paintCrowns(season)
   treeTex.needsUpdate=true
   shMat.opacity=winter?.34:season==='summer'?.86:.68
   cover.instanceMatrix.array.set(allTops)
   for(let i=0;i<n;i++){
    if(winter&&!evergreen[i])cover.instanceMatrix.array.fill(0,i*16,i*16+16)
    const palette=greens[items[i][3]]||greens[0]
    cover.setColorAt(i,tint.set(palette[2+i%2]))
   }
   cover.instanceMatrix.needsUpdate=cover.instanceColor.needsUpdate=true
  }
  return {leafMat,topMat,cover,shadows,setSeason,frost,update(altitude){
   trunks.geometry=current==='winter'?mainT:altitude>18?distantTrunk:branchedTrunk
   sleeves.visible=altitude<65
  }}
 }
 const yieldFrame=()=>new Promise(r=>requestAnimationFrame(r))
 onStage?.('forest');await yieldFrame()
 const forest=buildForest(plan.tree_list)
 onStage?.('classrooms');await yieldFrame()
 const classrooms=buildClassrooms(scene,plan.classrooms,pillars)
 const restrooms=buildRestrooms(scene,plan)
 onStage?.('hall');await yieldFrame()
 const hall=buildHall(scene,plan.hallRails)
 onStage?.('realism');await yieldFrame()
 const realism=buildCampusRealism(scene,{plan,reflectiveMats})
 // Signs face south, towards the entrances.
 function venueSign(text,x,y,z,w,h,bg){
  const c=document.createElement('canvas')
  c.width=1024;c.height=Math.round(1024*h/w)
  const ctx=c.getContext('2d')
  ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height)
  ctx.fillStyle='#ffe5a3';ctx.fillRect(0,c.height-9,c.width,9)
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.floor(c.height*.47)+'px Microsoft YaHei'
  ctx.fillText(text,512,c.height/2,900)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
  panel.geometry.translate(x,y,z);panel.geometry.computeBoundingBox();scene.add(panel);closeDetails.push({mesh:panel,range:75})
 }
 venueSign('临川一中   ·   羽毛球混合团体赛',-87,2.45,-16.22,13,3.5,'#ba4930')
 const stalls=['面点','粉面','家常菜','小炒','套餐','蒸菜','汤品']
 for(let i=0;i<13;i++) venueSign(String(i+1).padStart(2,'0')+'   '+stalls[i%7],-21+i*4,3.31,-39.87,3.9,.7,'#83442c')
 const glow=new T.Group()
 const sprite=document.createElement('canvas');sprite.width=sprite.height=128
 const ctx=sprite.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64)
 for(let [p,c] of [[0,'#fff6bc'],[.12,'#ffcb7299'],[.46,'#ffad5333'],[1,'#ffa64e00']])gradient.addColorStop(p,c)
 ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
 const map=new T.CanvasTexture(sprite),pool=new T.MeshBasicMaterial({map,color:0xffd298,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.41})
 const halo=new T.SpriteMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 // A narrow highlight follows the eye on wet paving. Batch all lamp footprints together.
 const bulbs=[]
 for(const [x,z,kind=0,...offsets] of plan.lights){
   for(const dx of offsets.length?offsets:[0]){
     const star=new T.Sprite(halo);star.position.set(x+dx,kind===1?6.81:kind===2?3.85:5.05,z)
     star.scale.setScalar(kind===0?6:4.2);glow.add(star)
     bulbs.push([x+dx,z,.105,star.position.y])
   }
 }
 // The curved entrance is above grade, with a separate lower landing at the foot of the stairs.
 for(let j=-3;j<=3;j++){
   bulbs.push([172+5.8*j,255+20*Math.sqrt(1-(5.8*j/25)**2),3.43,11.6])
   if(j>=-2&&j<=0)bulbs.push([172+5.8*j,296,.09,11.6])
 }
 const patch=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
 const pools=new T.InstancedMesh(patch,pool,bulbs.length)
 const glints=new T.InstancedMesh(patch,pool.clone(),bulbs.length)
 glints.material.opacity=.86;glints.frustumCulled=false
 const blot=new T.Object3D()
 bulbs.forEach(([x,z,y],i)=>{
   blot.position.set(x,y,z);blot.scale.set(y>3?7:18,1,y>3?7:18);blot.updateMatrix();pools.setMatrixAt(i,blot.matrix)
 })
 glow.add(pools,glints)
 moves.push(()=>{
   if(!glow.visible)return
   const eye=camera.position
   glints.visible=eye.y<55
   if(!glints.visible)return
   bulbs.forEach(([x,z,y,h],i)=>{
     const a=eye.x-x,b=eye.z-z,d=Math.max(.1,Math.hypot(a,b))
     const length=Math.min(y>3?4:13,d*(h-y)/(h+Math.max(0,eye.y)-y))
     blot.position.set(x+.38*length*a/d,y+.006,z+.38*length*b/d)
     blot.rotation.y=Math.atan2(a,b);blot.scale.set(1.18,1,length*1.52)
     blot.updateMatrix();glints.setMatrixAt(i,blot.matrix)
   })
   glints.instanceMatrix.needsUpdate=true
 })
 scene.add(glow)
 let shadowMode='full'
 const lastShadowCenter=new T.Vector3(1e9,0,1e9),fullSunOffset=new T.Vector3(330,470,287)
 function applySunOffset(tx,tz){
  sun.target.position.set(tx,0,tz)
  sun.position.set(tx+fullSunOffset.x,fullSunOffset.y,tz+fullSunOffset.z)
  sun.target.updateMatrixWorld();sun.updateMatrixWorld()
  sunDir.value.copy(fullSunOffset).normalize()
 }
 function updateShadowFrustum(walking,player){
  const wantNear=(qualityCfg.nearShadow||naturalFx.hd())&&walking&&camera.position.y<=35
  if(wantNear){
   const ax=player?player.x:camera.position.x,az=player?player.z:camera.position.z
   if(shadowMode!=='near'||Math.hypot(ax-lastShadowCenter.x,az-lastShadowCenter.z)>20){
    const texel=108/sun.shadow.mapSize.x
    const sx=Math.round(ax/texel)*texel,sz=Math.round(az/texel)*texel
    applySunOffset(sx,sz)
    Object.assign(sun.shadow.camera,{left:-54,right:54,top:54,bottom:-54,near:10,far:1200})
    sun.shadow.normalBias=.027;sun.shadow.bias=-.000085
    sun.shadow.camera.updateProjectionMatrix()
    lastShadowCenter.set(sx,0,sz);shadowMode='near';renderer.shadowMap.needsUpdate=true
   }
  }else if(shadowMode!=='full'){
   applySunOffset(0,105)
   Object.assign(sun.shadow.camera,{left:-388,right:388,top:370,bottom:-370,near:10,far:1500})
   sun.shadow.normalBias=.11;sun.shadow.bias=-.00012
   sun.shadow.camera.updateProjectionMatrix()
   shadowMode='full';lastShadowCenter.set(1e9,0,1e9);renderer.shadowMap.needsUpdate=true
  }
 }
 function daylight(){
  const winter=seasonName==='winter',summer=seasonName==='summer',autumn=seasonName==='autumn'
  const u=sky.material.uniforms,i=lightPeriod
  const [c,p,,,,fog,zen,density,cloud]=themes[i]
  const daytime=i===0
  sun.color.set(daytime&&winter?0xfff8f0:daytime&&autumn?0xffdfa8:c)
  sun.intensity=daytime&&winter?2.04:p
  fullSunOffset.set(i===1?-510:330,i===1?195:i===2?470:winter?258:summer?473:autumn?309:352,287)
  applySunOffset(shadowMode==='near'?lastShadowCenter.x:0,shadowMode==='near'?lastShadowCenter.z:105)
  u.zen.value.set(daytime&&winter?0x92acc6:daytime&&summer?0x327fd0:zen)
  u.edge.value.set(fog)
  u.brightness.value=cloud
  duskMix.value=i===1?1:0
  nightMix.value=i===2?1:0
  sssTint.value.set(autumn?1.35:winter?.42:1.15,autumn?.88:winter?.52:1.05,autumn?.30:winter?.62:.52)
  u.groundBounce.value.set(i===2?0x18222c:i===1?0x664d3e:winter?0x7d8a94:autumn?0x7a6a4a:0x526452)
  scene.fog.base=density*(winter?1.12:1)
  naturalFx.lights(sun,hemi,renderer,scene,lightPeriod,themes[lightPeriod],uDetailLevel,()=>qualityCfg.detailLevel)
  envDirty=true
  bakeEnv()
 }
 const themes=[
   [0xfff0d4,2.48,0xdaf0ff,0xd8c9ae,1.24,0xcce4f5,0x4b96df,.00074,1],
   [0xffae63,2.45,0xffe2ca,0xe8b094,1.22,0xffd4ae,0x7781be,.00115,.68],
   [0xb6ceff,.40,0xa7cafa,0x9596b0,.46,0x35485d,0x071326,.00195,.026]]
 function light(i){
   renderer.toneMappingExposure=[1.05,1.02,.96][i]
   glow.visible=i===2
   surroundings.setTheme(i)
   classrooms.setTheme(i)
   hall.setTheme(i)
   if(forest.leafMat){
     forest.leafMat.color.set([0xffffff,0xffd9b0,0x8297ab][i])
     forest.leafMat.emissive.set(i===2?0x0c1a1c:0)
   }
   if(forest.topMat)forest.topMat.color.set([0xffffff,0xffd4aa,0x758c9d][i])
   if(forest.shadows)forest.shadows.visible=i!==2
   if(mirror)mirror.material.uniforms.color.value.set([0x3c6e68,0x244854,0x0e2436][i])
   const [,,up,down,b,fog,,density]=themes[i]
   hemi.color.set(up);hemi.groundColor.set(down);hemi.intensity=b
   scene.fog=new T.FogExp2(fog,density);scene.fog.base=density
   lightPeriod=i;daylight()
   evening.value=[0,.21,1][i]
   for(const m of lamps){
     const fixture=/灯罩|檐灯/.test(m.name)
     m.emissive.set(m.name==='自习窗灯'?0xfff2d4:m.name==='灯罩'?0xffecd2:m.name==='礼堂檐灯'?0xffae48:0xffc481)
     m.emissiveIntensity=evening.value*(fixture?3.2:1.12)
   }
   if(mirror)mirror.forceUpdate=true
   renderer.shadowMap.needsUpdate=true
 }
 // Start linking materials for close views after the first frame, before a camera flight.
 if(renderer.extensions.has('KHR_parallel_shader_compile')){
  requestAnimationFrame(()=>renderer.compileAsync(scene,camera))
 }
 // Tint planted surfaces only. Keep buildings and sports markings legible.
 const planting=[]
 for(const m of mats){
  const lawn=/^(场地|草坪|庭院草坪)$/.test(m.name)
  const tree=/^香樟/.test(m.name)
  if(lawn||tree||/花坛深绿|连廊灌木深|溪岸灌木|溪岸芦苇|金叶女贞|绿篱/.test(m.name)){
   planting.push({m,spring:m.color.clone(),summer:m.color.clone().multiplyScalar(.79),
    autumn:new T.Color(lawn?0xafa35e:tree?0x476638:0x897838),
    winter:new T.Color(lawn?0x969260:tree?0x304e39:0x626b43),coverage:lawn?.92:tree?.38:.65})
  }
 }
 let groundTint=0x7d9978,shelterRoofs=null,snow=null,seasonal=null,seasonName='spring'
 const snowColor=new T.Color(0xe3ecf2)
 const ensureShelter=()=>shelterRoofs||(shelterRoofs=createShelterMap(renderer,buildings))
 function updateSeasonal(alt=camera.position.y){
  const active=qualityCfg.particles>0&&(seasonName==='spring'||seasonName==='autumn')&&alt<=46
  if(active&&!seasonal){
   seasonal=makeSeasonalParticles(renderer,buildings,time,evening,ensureShelter())
   scene.add(seasonal.points)
  }
  if(seasonal)seasonal.setState(active?seasonName:'off',active?qualityCfg.particles:0)
 }
 function setSnow(amount){
  if(amount>0&&!snow){
   snow=makeSnow(renderer,buildings,time,evening,ensureShelter())
   scene.add(snow.points)
  }
  snow?.setIntensity(amount)
  frostLevel.value=amount
  if(seasonName==='winter'){
   forest.frost?.(amount)
   surroundings.setSnow(amount)
   groundTint=new T.Color(0x878663).lerp(snowColor,amount*.78).getHex()
   for(const item of planting)item.m.color.copy(item.winter).lerp(snowColor,amount*item.coverage)
  }
  if(mirror)mirror.forceUpdate=true
 }
 function setSeason(season){
  seasonName=season
  forest.setSeason?.(season)
  surroundings.setSeason(season)
  groundTint=season==='autumn'?0xad965e:season==='summer'?0x648358:0x7d9978
  for(const item of planting)item.m.color.copy(item[season])
  daylight()
  updateSeasonal()
  cullDirty=true
  renderer.shadowMap.needsUpdate=true
 }
 let composer=null,bloomPass=null,compW=0,compH=0
 const bufSize=new T.Vector2()
 function renderFrame(){
  if(qualityCfg.bloom&&evening.value>.15){
   renderer.getDrawingBufferSize(bufSize)
   const w=Math.max(1,bufSize.x),h=Math.max(1,bufSize.y)
   const bw=Math.max(1,w>>1),bh=Math.max(1,h>>1)
   if(!composer){
    const rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType})
    composer=new EffectComposer(renderer,rt)
    composer.addPass(new RenderPass(scene,camera))
    bloomPass=new UnrealBloomPass(new T.Vector2(bw,bh),.42,.45,1.05)
    composer.addPass(bloomPass)
    composer.addPass(new OutputPass())
    compW=w;compH=h
   }else if(compW!==w||compH!==h){
    composer.setPixelRatio(1);composer.setSize(w,h)
    bloomPass.setSize(bw,bh)
    compW=w;compH=h
   }
   bloomPass.strength=evening.value>.5?.42:.22
   composer.render()
  }else renderer.render(scene,camera)
 }
 const lastCullPos=new T.Vector3(1e9,1e9,1e9)
 let cullDirty=true
 function setQuality(tier){
  if(!QUALITY_TIERS[tier]||tier===quality)return quality
  quality=tier;qualityCfg=QUALITY_TIERS[tier]
  try{localStorage.setItem('campus.quality',tier)}catch{}
  uDetailLevel.value=qualityCfg.detailLevel
  naturalFx.setQuality(tier);naturalFx.detail()
  if(qualityCfg.envScale>0&&(envDirty||!envRT))bakeEnv()
  else syncReflectiveEnv()
  if(qualityCfg.waterRes<=0){
   if(mirror)mirror.visible=false
   if(lake)lake.visible=true
  }else if(mirror){
   mirror.getRenderTarget().setSize(qualityCfg.waterRes,qualityCfg.waterRes)
   mirror.forceUpdate=true
  }
  if(sun.shadow.mapSize.x!==qualityCfg.shadowSize){
   sun.shadow.mapSize.set(qualityCfg.shadowSize,qualityCfg.shadowSize)
   if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}
   sun.shadow.needsUpdate=true
   lastShadowCenter.set(1e9,0,1e9)
   renderer.shadowMap.needsUpdate=true
  }
  if(!qualityCfg.nearShadow&&shadowMode==='near')updateShadowFrustum(false,null)
  updateSeasonal()
  cullDirty=true
  return quality
 }
 const getQuality=()=>quality
 const getQualityConfig=()=>({...qualityCfg})
 function setMirrorEnabled(flag){
  const next=!!flag
  if(mirrorEnabled===next)return mirrorEnabled
  mirrorEnabled=next
  if(!mirrorEnabled){
   if(mirror)mirror.visible=false
   if(lake)lake.visible=true
  }else if(mirror){
   mirror.forceUpdate=true
  }
  return mirrorEnabled
 }
 const getPerfStats=()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles})
 const getLightState=()=>({sunDir:sunDir.value.clone(),theme:lightPeriod,season:seasonName,evening:evening.value})
 const dynamicHooks=new Set()
 const registerDynamicHook=fn=>{dynamicHooks.add(fn);return ()=>dynamicHooks.delete(fn)}
 light(0)
 return {wardrobe,students,setSeason,setSnow,setQuality,getQuality,getQualityConfig,setMirrorEnabled,getPerfStats,getLightState,registerDynamicHook,naturalFx,scene,camera,renderer,buildings,surfaces,pillars,classrooms,restrooms,hall,realism,light,draw(t,walking=false,dt=.016,player=null){
   ground.material.color.set(groundTint).lerp(cityGround,T.MathUtils.smoothstep(camera.position.y,70,345)*(1-evening.value))
   scene.fog.density=scene.fog.base*Math.min(1,700/Math.max(700,camera.position.y*1.32))
   const near=walking?.06:Math.max(.12,camera.position.y*.034)
   if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
   forest.update?.(camera.position.y)
   if(forest.cover&&forest.topMat){
    const op=T.MathUtils.smoothstep(camera.position.y,38,56)
    forest.cover.visible=op>.005;forest.topMat.opacity=op
   }
   if(cullDirty||camera.position.distanceToSquared(lastCullPos)>1.44){
    updateLevels(camera.position)
    for(const {mesh,range} of closeDetails)mesh.visible=mesh.geometry.boundingBox.distanceToPoint(camera.position)<range
    lastCullPos.copy(camera.position)
    cullDirty=false
   }
   updateShadowFrustum(walking,player)
   updateSeasonal(camera.position.y)
   camera.updateMatrixWorld()
   frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   updateWater()
   time.value=t;sky.position.copy(camera.position);naturalFx.land(camera,t,seasonName,lightPeriod);students(t,player);moves.forEach(f=>f(t));classrooms.update(t,camera,frustum,dt);restrooms.update(camera,frustum);hall.update(t,camera);realism.update(t,dt,camera.position,evening.value,seasonName)
   dynamicHooks.forEach(fn=>fn(t,dt,walking,player))
   renderFrame()
 }}
}
