// Campus Minigames & 12 Memory Shards Scavenger Hunt (Zero External Physics)
// Persists all scores & collectibles in localStorage ('linchuan-games-v1').
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {createExtraMinigames} from './minigames-extra.js'

const SAVE_KEY='linchuan-games-v1'
const SHARDS_DONE_KEY='linchuan-shards-complete'
const GOLDEN_FRAME_KEY='campus.goldenFrame'
const TRACK_BOOST_PADS=[[-146.1,.09,108],[-100,.09,54.5],[-53.5,.09,125]]
const RUSH_BOOST_PADS=[[103.75,.09,254],[103.75,.09,176],[45,.09,156]]

export const MEMORY_SHARDS=[
 {id:'gate',title:'校门晨光',spot:'南门广场',pos:[103.75,1.4,299.0],text:'清晨七点的临川一中南门，书包与单车铃声汇成青春的序曲。'},
 {id:'statue',title:'半山风骨',spot:'王安石雕塑前',pos:[105.0,1.5,250.5],text:'“不畏浮云遮望眼”，每次路过王安石雕像都会默默给自己打气。'},
 {id:'track',title:'塑胶晚风',spot:'田径场起点拱门',pos:[-146.1,1.5,161.5],text:'晚自习前的800米慢跑，夕阳把红色跑道拉得很长很长。'},
 {id:'bnorth',title:'北场三分',spot:'北篮球场中线',pos:[-187.75,1.5,-60.25],text:'放学铃刚响，抱着篮球冲向北球场抢半场，是盛夏最痛快的约定。'},
 {id:'bsouth',title:'南场夕照',spot:'南篮球场记分牌旁',pos:[-85.0,1.5,234.0],text:'球场围网外的晚霞与喝彩声，定格了无数次压哨绝杀的瞬间。'},
 {id:'lake',title:'北湖垂柳',spot:'北湖凉亭畔',pos:[-61.5,1.6,-34.0],text:'微风拂过北湖柳梢，抱着英语单词本在凉亭背书的午后格外宁静。'},
 {id:'pond',title:'折桥倒影',spot:'南湖折桥',pos:[-16.5,1.6,278.0],text:'走过九曲折桥看水面云影，考后的小小烦恼仿佛随波散开。'},
 {id:'gym',title:'羽球清响',spot:'风雨操场',pos:[-89.0,1.4,12.2],text:'雨天体育课的欢呼与羽毛球清脆击球声，在风雨操场里久久回荡。'},
 {id:'canteen',title:'瓦罐余香',spot:'食堂一楼美食窗',pos:[4.5,1.7,8.6],text:'冲进一楼食堂端起一碗热腾腾的临川牛杂粉与瓦罐汤，治愈一切疲惫。'},
 {id:'hall',title:'百日誓言',spot:'若士楼阶梯教室',pos:[171.8,5.3,238.5],text:'若士楼里响彻全场的青春誓词，至今想起依然热血沸腾。'},
 {id:'room302',title:'九班黑板',spot:'三教302教室',pos:[14.2,8.4,151.2],text:'三教302的风扇转过三个春夏，粉笔灰里写满我们的梦想与名字。'},
 {id:'roof_w2',title:'云端临川',spot:'子固楼天台',pos:[24.9,19.3,151.5],text:'乘风飞上子固楼天台俯瞰整座上顿渡校区，青春一览无余！'},
]

function loadSave(){
 const def={bballBest:0,trackBest:null,rushBest:null,badmintonBest:0,penaltyBest:0,parkourBest:null,quizBest:0,shards:[]}
 try{
  const raw=JSON.parse(localStorage.getItem(SAVE_KEY)||'null')
  if(raw&&typeof raw==='object')return {...def,...raw,shards:Array.isArray(raw.shards)?raw.shards:[]}
 }catch{}
 return def
}
function writeSave(data){
 try{
  localStorage.setItem(SAVE_KEY,JSON.stringify(data))
  if(data.shards.length>=MEMORY_SHARDS.length){
   localStorage.setItem(SHARDS_DONE_KEY,'1')
   localStorage.setItem(GOLDEN_FRAME_KEY,'1')
  }
 }catch{}
}

function ensureGameStyles(){
 if(typeof document==='undefined'||document.getElementById('lc-game-style'))return
 const s=document.createElement('style')
 s.id='lc-game-style'
 s.textContent=`
#lcGameHud[hidden],#lcGameHud [hidden],#lcGameDock[hidden],#lcGameDock [hidden],#lcShardCard[hidden]{display:none!important}
#lcGameHud{position:fixed;top:78px;left:50%;transform:translateX(-50%);z-index:16;pointer-events:auto;display:flex;align-items:center;gap:10px;height:34px;padding:0 6px 0 14px;background:rgba(15,44,40,.86);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(255,232,162,.42);border-radius:99px;color:#fffef6;font:600 12.5px/1 "Microsoft YaHei",sans-serif;max-width:min(620px,calc(100vw - 24px));box-shadow:0 6px 20px rgba(6,22,19,.34);white-space:nowrap}
#lcGameHud .gh-title{color:#ffe494;font-size:13px;font-weight:700;flex-shrink:0}
#lcGameHud .gh-stats{font-variant-numeric:tabular-nums;font-size:12.5px;color:#eefaf6;overflow:hidden;text-overflow:ellipsis;min-width:0}
#lcGameHud button.gh-exit{height:24px;padding:0 10px;border-radius:99px;border:1px solid rgba(255,190,180,.42);background:rgba(180,52,44,.78);color:#fffef6;font:700 11.5px/1 "Microsoft YaHei",sans-serif;cursor:pointer;flex-shrink:0}
#lcGameHud button.gh-exit:hover{background:rgba(204,62,52,.92)}
#lcGameDock{position:fixed;bottom:54px;left:50%;transform:translateX(-50%);z-index:16;pointer-events:auto;display:flex;flex-direction:column;gap:7px;min-width:min(320px,90vw);max-width:92vw;padding:8px 12px;background:rgba(15,44,40,.84);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(255,232,162,.38);border-radius:16px;color:#fffef6;box-shadow:0 8px 24px rgba(6,22,19,.36)}
#lcGameDock .gh-meter{position:relative;height:14px;border-radius:8px;background:rgba(255,255,255,.15);overflow:hidden;border:1px solid rgba(255,255,255,.24)}
#lcGameDock .gh-sweet{position:absolute;top:0;bottom:0;background:linear-gradient(90deg,#3ad996,#ffe175,#3ad996);opacity:.82}
#lcGameDock .gh-cursor{position:absolute;top:-2px;bottom:-2px;width:6px;border-radius:3px;background:#fff;box-shadow:0 0 8px #fff;transform:translateX(-50%)}
#lcGameDock button.gh-primary{height:34px;padding:0 16px;border-radius:11px;border:1px solid #98ecd4;background:linear-gradient(135deg,#188269,#29a888);color:#fffef6;font:700 13px/1 "Microsoft YaHei",sans-serif;cursor:pointer;width:100%}
#lcGameDock button.gh-primary:active{transform:scale(.98)}
#lcShardCard{position:fixed;left:var(--edge,16px);top:calc(var(--gap,24px) + 122px);bottom:auto;transform:none;z-index:17;pointer-events:none;background:linear-gradient(135deg,rgba(20,54,48,.94),rgba(34,78,66,.92));border:1.5px solid #f4cf72;border-radius:14px;padding:10px 13px;color:#fffdf2;max-width:280px;box-shadow:0 8px 24px rgba(0,0,0,.32);font:12.5px/1.4 "Microsoft YaHei",sans-serif;text-align:left}
#lcShardCard b{display:block;color:#ffe28a;font-size:13.5px;margin-bottom:2px}
@media(max-width:640px){
 #lcGameHud{top:142px;height:32px;gap:7px;padding:0 5px 0 10px;font-size:11.5px;max-width:calc(100vw - 20px)}
 #lcGameHud .gh-title{font-size:12px}
 #lcGameHud .gh-stats{font-size:11.5px}
 #lcGameHud button.gh-exit{height:22px;padding:0 8px;font-size:11px}
 #lcGameDock{bottom:max(16px,env(safe-area-inset-bottom));padding:8px 11px}
 #lcShardCard{left:10px;right:92px;top:calc(var(--gap,12px) + 86px);bottom:auto;transform:none;max-width:none;padding:6px 10px;font-size:11.5px;line-height:1.32;border-radius:12px}
 #lcShardCard b{font-size:12px;margin-bottom:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 #lcShardCard div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 #ui.has-shard #tip{display:none!important}
}
@media(max-height:500px) and (orientation:landscape){
 #lcGameHud{top:52px;height:30px;gap:7px;padding:0 5px 0 10px;font-size:11.5px;max-width:min(380px,calc(100vw - 440px))}
 #lcGameHud .gh-title{font-size:12px}
 #lcGameHud button.gh-exit{height:22px;padding:0 8px;font-size:11px}
 #lcGameDock{bottom:10px;padding:6px 10px;gap:5px;min-width:min(300px,64vw)}
 #lcGameDock .gh-meter{height:12px}
 #lcGameDock button.gh-primary{height:30px;font-size:12px}
 #lcShardCard{left:var(--edge,12px);right:auto;top:96px;bottom:auto;transform:none;max-width:218px;padding:7px 10px;font-size:11.5px;line-height:1.35}
 #lcShardCard b{font-size:12px}
 #ui.in-game #tip{display:none!important}
}
body.sim-landscape #lcGameHud{top:52px;left:50%;transform:translateX(-50%);height:30px;gap:7px;padding:0 5px 0 10px;font-size:11.5px;max-width:min(420px,calc(var(--sim-w,100vh) - 24px))}
body.sim-landscape #lcGameDock{bottom:10px;left:50%;transform:translateX(-50%);padding:6px 10px;gap:5px;min-width:min(300px,60%);max-width:min(460px,calc(var(--sim-w,100vh) - 28px))}
body.sim-landscape #lcGameDock .gh-meter{height:12px}
body.sim-landscape #lcGameDock button.gh-primary{height:30px;font-size:12px}
body.sim-landscape #lcShardCard{left:var(--edge-l,12px);right:auto;top:92px;bottom:auto;transform:none;max-width:236px;padding:7px 10px;font-size:11.5px;line-height:1.35}
body.sim-landscape #lcShardCard b{font-size:12px;white-space:normal}
body.sim-landscape #lcShardCard div{white-space:normal}
body.sim-landscape #ui.in-game #tip{display:none!important}
`
 document.head.appendChild(s)
}

function makeBasketballTex(){
 const c=document.createElement('canvas');c.width=256;c.height=128
 const x=c.getContext('2d')
 x.fillStyle='#dc621e';x.fillRect(0,0,256,128)
 x.strokeStyle='#231c18';x.lineWidth=4
 x.beginPath();x.moveTo(0,64);x.lineTo(256,64);x.stroke()
 for(const px of [64,128,192]){x.beginPath();x.moveTo(px,0);x.lineTo(px,128);x.stroke()}
 x.beginPath();x.arc(64,64,46,0,Math.PI*2);x.stroke()
 x.beginPath();x.arc(192,64,46,0,Math.PI*2);x.stroke()
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 return tex
}

function createGameMeshes(scene){
 // 1. Basketball + 10 aiming arc dots (hidden when idle -> 0 draw calls)
 const ballMat=new T.MeshStandardMaterial({map:makeBasketballTex(),roughness:.58,metalness:.04,emissive:0xff6a00,emissiveIntensity:0})
 const ballMesh=new T.Mesh(new T.SphereGeometry(.125,14,12),ballMat)
 ballMesh.visible=false
 const fireHaloMat=new T.MeshBasicMaterial({color:0xffb830,transparent:true,opacity:.85,side:T.DoubleSide})
 const fireHalo=new T.Mesh(new T.TorusGeometry(.21,.028,6,18),fireHaloMat)
 fireHalo.visible=false
 const arcIm=new T.InstancedMesh(
  new T.SphereGeometry(.055,6,6),
  new T.MeshBasicMaterial({color:0xffe482,transparent:true,opacity:.78}),
  10
 )
 arcIm.visible=false
 // 2. Race checkpoint glowing gate ring + floating directional arrow (hidden when idle)
 const gateGroup=new T.Group()
 const gateMat=new T.MeshBasicMaterial({color:0x42f5b3,transparent:true,opacity:.78,side:T.DoubleSide})
 const gateRing=new T.Mesh(new T.TorusGeometry(2.4,.13,8,24),gateMat)
 gateRing.position.y=2.45
 const beaconMat=new T.MeshBasicMaterial({color:0xffe066,transparent:true,opacity:.92})
 const beacon=new T.Mesh(new T.ConeGeometry(.55,1.2,4).rotateX(Math.PI),beaconMat)
 beacon.position.y=5.6
 gateGroup.add(gateRing,beacon)
 gateGroup.visible=false
 // 3. Badminton shuttlecock (merged cork + feather cone) + floor timing ring (hidden when idle)
 const cork=new T.SphereGeometry(.045,8,6)
 const skirt=new T.CylinderGeometry(.095,.035,.13,10,1,true).translate(0,.07,0)
 const norm=g=>{const n=g.index?g.toNonIndexed():g.clone();if(!n.attributes.normal)n.computeVertexNormals();return n}
 const shuttleMesh=new T.Mesh(
  mergeGeometries([norm(cork),norm(skirt)],false),
  new T.MeshStandardMaterial({color:0xffffff,roughness:.45,side:T.DoubleSide,emissive:0x222630,emissiveIntensity:.35})
 )
 shuttleMesh.visible=false
 const hitRingMat=new T.MeshBasicMaterial({color:0x52ffb8,transparent:true,opacity:.82,side:T.DoubleSide})
 const hitRing=new T.Mesh(new T.RingGeometry(.45,.66,24).rotateX(-Math.PI/2),hitRingMat)
 hitRing.visible=false
 const shockRingMat=new T.MeshBasicMaterial({color:0xffe46b,transparent:true,opacity:0,side:T.DoubleSide})
 const shockRing=new T.Mesh(new T.RingGeometry(.38,.60,28).rotateX(-Math.PI/2),shockRingMat)
 shockRing.visible=false
 // 3b. Cute low-poly 3D Badminton AI opponent avatar (hidden when idle -> 0 draw calls)
 const badmAi=new T.Group()
 const aiBody=new T.Mesh(mergeGeometries([
  norm(new T.CylinderGeometry(.17,.22,.56,10).translate(0,1.08,0)),
  norm(new T.BoxGeometry(.14,.48,.14).translate(-.10,.40,0)),
  norm(new T.BoxGeometry(.14,.48,.14).translate(.10,.40,0)),
 ],false),new T.MeshStandardMaterial({color:0x1b7fb8,roughness:.5}))
 const aiHead=new T.Mesh(new T.SphereGeometry(.20,12,10).translate(0,1.58,0),new T.MeshStandardMaterial({color:0xf3cba8,roughness:.62}))
 const aiBand=new T.Mesh(new T.TorusGeometry(.19,.032,6,14).rotateX(Math.PI/2).translate(0,1.65,0),new T.MeshBasicMaterial({color:0xffe066}))
 const aiArm=new T.Group();aiArm.position.set(.24,1.28,0)
 aiArm.add(
  new T.Mesh(new T.BoxGeometry(.09,.44,.09).translate(0,-.18,0),new T.MeshStandardMaterial({color:0xf3cba8,roughness:.62})),
  new T.Mesh(new T.CylinderGeometry(.016,.016,.44,6).rotateX(Math.PI/2).translate(0,-.40,.22),new T.MeshBasicMaterial({color:0x222933})),
  new T.Mesh(new T.TorusGeometry(.14,.016,6,14).translate(0,-.40,.54),new T.MeshBasicMaterial({color:0xffd25a}))
 )
 badmAi.add(aiBody,aiHead,aiBand,aiArm);badmAi.userData={arm:aiArm};badmAi.visible=false
 // 3c. Race turbo boost pads + translucent cyan PB Ghost beacon
 const boostIm=new T.InstancedMesh(
  new T.BoxGeometry(2.6,.08,2.6),
  new T.MeshBasicMaterial({color:0x2ef5ff,transparent:true,opacity:.80}),
  3
 )
 boostIm.frustumCulled=false;boostIm.visible=false
 const ghostGroup=new T.Group()
 const ghostBody=new T.Mesh(new T.CapsuleGeometry(.36,1.0,6,10).translate(0,.9,0),
  new T.MeshBasicMaterial({color:0x4ff6ff,transparent:true,opacity:.45,depthWrite:false}))
 const ghostRing=new T.Mesh(new T.TorusGeometry(.65,.06,6,18).rotateX(Math.PI/2).translate(0,.12,0),
  new T.MeshBasicMaterial({color:0x88fbff,transparent:true,opacity:.65}))
 ghostGroup.add(ghostBody,ghostRing);ghostGroup.visible=false
 // 4. 12 Memory Shards: 2 InstancedMeshes total (crystal + halo), distance/altitude culled!
 const shardOrbIm=new T.InstancedMesh(
  new T.OctahedronGeometry(.36,0),
  new T.MeshStandardMaterial({color:0xffd966,emissive:0xffa928,emissiveIntensity:.85,roughness:.18,metalness:.55}),
  MEMORY_SHARDS.length
 )
 const shardRingIm=new T.InstancedMesh(
  new T.TorusGeometry(.56,.042,8,20),
  new T.MeshBasicMaterial({color:0xfff1a8,transparent:true,opacity:.85}),
  MEMORY_SHARDS.length
 )
 shardOrbIm.frustumCulled=shardRingIm.frustumCulled=false
 shardOrbIm.visible=shardRingIm.visible=false
 scene.add(ballMesh,fireHalo,arcIm,gateGroup,shuttleMesh,hitRing,shockRing,badmAi,boostIm,ghostGroup,shardOrbIm,shardRingIm)
 return {ballMesh,ballMat,fireHalo,fireHaloMat,arcIm,gateGroup,gateMat,beacon,shuttleMesh,hitRing,hitRingMat,shockRing,shockRingMat,badmAi,boostIm,ghostGroup,shardOrbIm,shardRingIm}
}
function createHud(onAction,onExit){
 ensureGameStyles()
 if(typeof document==='undefined')return null
 const host=document.getElementById('ui')||document.body
 let el=document.getElementById('lcGameHud')
 if(!el){
  el=document.createElement('div');el.id='lcGameHud';el.hidden=true
  el.innerHTML=`<span class="gh-title"></span><span class="gh-stats"></span><button type="button" class="gh-exit">退出</button>`
  host.appendChild(el)
 }
 let dock=document.getElementById('lcGameDock')
 if(!dock){
  dock=document.createElement('div');dock.id='lcGameDock';dock.hidden=true
  dock.innerHTML=`<div class="gh-meter"><div class="gh-sweet"></div><div class="gh-cursor"></div></div><button type="button" class="gh-primary">投篮 / 击球 (空格)</button>`
  host.appendChild(dock)
 }
 let card=document.getElementById('lcShardCard')
 if(!card){
  card=document.createElement('div');card.id='lcShardCard';card.hidden=true
  host.appendChild(card)
 }
 const titleEl=el.querySelector('.gh-title'),statsEl=el.querySelector('.gh-stats')
 const meterEl=dock.querySelector('.gh-meter'),sweetEl=dock.querySelector('.gh-sweet'),curEl=dock.querySelector('.gh-cursor')
 const actBtn=dock.querySelector('.gh-primary'),exitBtn=el.querySelector('.gh-exit')
 actBtn.onclick=()=>onAction()
 exitBtn.onclick=()=>onExit()
 let cardTimer=null
 return {
  el,dock,
  show({title,stats,meter,sweet,actionText}){
   el.hidden=false;titleEl.textContent=title;statsEl.textContent=stats
   const showDock=!!(meter||actionText)
   dock.hidden=!showDock
   meterEl.hidden=!meter
   if(meter&&sweet){sweetEl.style.left=(sweet[0]*100)+'%';sweetEl.style.width=((sweet[1]-sweet[0])*100)+'%'}
   actBtn.hidden=!actionText;if(actionText)actBtn.textContent=actionText
  },
  setStats:s=>{statsEl.textContent=s},
  setCursor:v=>{curEl.style.left=Math.max(0,Math.min(100,v*100)).toFixed(1)+'%'},
  hide:()=>{el.hidden=true;dock.hidden=true},
  showShard(shard,count){
   clearTimeout(cardTimer);card.hidden=false
   document.getElementById('ui')?.classList.add('has-shard')
   const done=count>=MEMORY_SHARDS.length
   card.innerHTML=`<b>青春碎片 ${count}/${MEMORY_SHARDS.length} · 「${shard.title}」</b><div>${shard.text}</div>${done?'<div style="color:#ffe478;margin-top:4px">★ 全部集齐！已解锁拍照模式「鎏金明信片相框」！</div>':''}`
   cardTimer=setTimeout(()=>{card.hidden=true;document.getElementById('ui')?.classList.remove('has-shard')},done?5600:4000)
  },
 }
}

export function createMinigames({scene,venues,collision,profile,audio,toast,bubbles,onLockControl,onCredits}={}){
 const save=loadSave()
 const meshes=createGameMeshes(scene)
 const dummy=new T.Object3D()
 const courts=venues?.courtsInfo||null
 let active=null // null | 'basketball' | 'race' | 'badminton'
 const bball={hoop:null,time:60,score:0,streak:0,makes:0,spotIdx:0,curPos:[0,0,0],meter:.5,dir:1,shot:null,lockPose:null}
 const race={mode:'track400',title:'',cps:[],pads:[],padHit:[],idx:0,time:0,medals:[45,62,80],boostT:0}
 const badm={rally:0,t:0,dir:1,speed:.9,arc:'clear',hitDone:false,sweet:[.76,.97],shockT:0,aiSwing:0,lockPose:null}
 let shardSet=new Set(save.shards)
 const hud=createHud(()=>triggerGameAction(),()=>stopGame(true))

 function awardCredits(n,reason){
  const amt=Math.round(n||0);if(amt<=0)return
  profile?.addCredits?.(amt,reason)
  onCredits?.(amt,reason)
 }
 function recordBest(key,val,lowerIsBetter=false){
  const prev=save[key]
  const isBest=prev===null||prev===undefined||(lowerIsBetter?val<prev:val>prev)
  if(isBest){save[key]=val;writeSave(save)}
  profile?.recordScore?.(key,val,lowerIsBetter)
  return isBest
 }
 function pop3D(pos,text,kind='score'){
  bubbles?.pop?.({pos,offsetY:1.1,text,kind,ttl:1.4,rise:46})
 }
 function syncUiClasses(forceActive){
  const ui=typeof document!=='undefined'?document.getElementById('ui'):null
  if(!ui)return
  const cur=forceActive!==undefined?forceActive:(active||extra?.getActive?.()||null)
  ui.classList.toggle('in-game',!!cur)
  ui.classList.toggle('in-lock-game',cur==='basketball'||cur==='badminton'||cur==='penalty'||cur==='quiz')
 }
 const extra=createExtraMinigames({
  scene,venues,collision,profile,audio,toast,bubbles,onLockControl,onCredits,hud,save,writeSave,pop3D,
  onUiSync:a=>syncUiClasses(a),
 })
 function stopGame(notify=false){
  if(extra.getActive()){extra.stopGame(notify);return}
  if(!active)return
  const prev=active;active=null;race.boostT=0
  meshes.ballMesh.visible=meshes.fireHalo.visible=meshes.arcIm.visible=false
  meshes.gateGroup.visible=meshes.boostIm.visible=meshes.ghostGroup.visible=false
  meshes.shuttleMesh.visible=meshes.hitRing.visible=meshes.shockRing.visible=meshes.badmAi.visible=false
  meshes.ballMat.emissiveIntensity=0
  hud?.hide()
  syncUiClasses(null)
  onLockControl?.(false,{game:prev})
  if(notify)toast?.('已退出校园小游戏')
 }
 function computeBballSpot(h,spotIdx){
  const [rx,,rz]=h.rim,sy=h.shootPos[1],nZ=h.normalZ
  const off=spotIdx===1?[-nZ*2.65,nZ*4.35]:spotIdx===2?[nZ*2.65,nZ*4.35]:[0,nZ*5.0]
  const sx=rx+off[0],sz=rz+off[1]
  const yaw=Math.atan2(sx-rx,sz-rz)
  return {pos:[sx,sy,sz],yaw}
 }
 function applyBballSpot(h,spotIdx){
  bball.spotIdx=spotIdx
  const sp=computeBballSpot(h,spotIdx)
  bball.curPos=sp.pos
  bball.lockPose={pos:{x:sp.pos[0],y:sp.pos[1],z:sp.pos[2]},yaw:sp.yaw,tilt:-.08,camOffsetX:.78}
  onLockControl?.(true,{game:'basketball',pose:bball.lockPose})
 }

 function startBasketball(hoop){
  const target=hoop||courts?.hoops?.[0]
  if(!target)return
  stopGame(false)
  active='basketball'
  syncUiClasses('basketball')
  bball.hoop=target;bball.time=60;bball.score=0;bball.streak=0;bball.makes=0;bball.meter=.15;bball.dir=1;bball.shot=null
  applyBballSpot(target,0)
  const [sx,sy,sz]=bball.curPos
  meshes.ballMesh.visible=true;meshes.arcIm.visible=true;meshes.fireHalo.visible=false;meshes.ballMat.emissiveIntensity=0
  meshes.ballMesh.position.set(sx,sy+1.45,sz-target.normalZ*.35)
  audio?.playWhistle?.()
  courts?.setScoreboard?.(target.court,0,save.bballBest,'60秒投篮挑战进行中！')
  hud?.show({title:`🏀 ${target.courtName}·投篮`,stats:`60.0s · 0分 · 连0 · 最高${save.bballBest}`,meter:true,sweet:[.40,.60],actionText:'投篮！(空格 / 点击)'})
  toast?.('按 空格 或点击按钮，连中 3 球点燃🔥火球模式(+3分)！每进 2 球换位！')
 }
 function shootBasketball(){
  if(active!=='basketball'||bball.shot||bball.time<=0)return
  const h=bball.hoop,err=Math.abs(bball.meter-.5)
  const outcome=err<.105?'swish':err<.215?'bank':'miss'
  const [sx,sy,sz]=bball.curPos
  const dx=h.rim[0]-sx,dz=h.rim[2]-sz,dl=Math.hypot(dx,dz)||1
  const start=new T.Vector3(sx+dx/dl*.35,sy+1.5,sz+dz/dl*.35)
  const rim=new T.Vector3(h.rim[0],h.rim[1],h.rim[2])
  const side=(bball.meter-.5)*1.4
  const end=outcome==='miss'?new T.Vector3(rim.x+side*1.2,rim.y+.1,rim.z+h.normalZ*.35):rim.clone()
  bball.shot={t:0,dur:.78,phase:'arc',start,end,peakY:4.65+(err<.1?0:.25),outcome,bounceVel:new T.Vector3(side*2.2,2.1,h.normalZ*2.4)}
  audio?.playClick?.()
 }
 function updateBasketball(t,dt){
  bball.time=Math.max(0,bball.time-dt)
  const h=bball.hoop,onFire=bball.streak>=3
  meshes.ballMat.emissiveIntensity=onFire?(.9+.35*Math.sin(t*12)):0
  meshes.fireHalo.visible=onFire
  if(!bball.shot){
   const spd=1.28+Math.min(.65,bball.streak*.08)
   bball.meter+=bball.dir*spd*dt
   if(bball.meter>=1){bball.meter=1;bball.dir=-1}
   if(bball.meter<=0){bball.meter=0;bball.dir=1}
   hud?.setCursor(bball.meter)
   const [px,py,pz]=bball.curPos
   const dx=h.rim[0]-px,dz=h.rim[2]-pz,dl=Math.hypot(dx,dz)||1
   const sx=px+dx/dl*.35,sy=py+1.45,sz=pz+dz/dl*.35
   meshes.ballMesh.position.set(sx,sy,sz)
   for(let i=0;i<10;i++){
    const f=(i+1)/11,ax=sx+(h.rim[0]-sx)*f,az=sz+(h.rim[2]-sz)*f
    const ay=sy+(h.rim[1]-sy)*f+Math.sin(f*Math.PI)*2.4
    dummy.position.set(ax,ay,az);dummy.rotation.set(0,0,0);dummy.scale.setScalar(1-f*.35);dummy.updateMatrix()
    meshes.arcIm.setMatrixAt(i,dummy.matrix)
   }
   meshes.arcIm.instanceMatrix.needsUpdate=true;meshes.arcIm.visible=true
  }else{
   meshes.arcIm.visible=false
   const s=bball.shot;s.t+=dt
   if(s.phase==='arc'){
    const u=Math.min(1,s.t/s.dur)
    const x=T.MathUtils.lerp(s.start.x,s.end.x,u),z=T.MathUtils.lerp(s.start.z,s.end.z,u)
    const y=T.MathUtils.lerp(s.start.y,s.end.y,u)+Math.sin(u*Math.PI)*(s.peakY-Math.max(s.start.y,s.end.y))
    meshes.ballMesh.position.set(x,y,z);meshes.ballMesh.rotation.x-=dt*10
    if(u>=1){
     s.phase=s.outcome==='miss'?'bounce':'drop';s.t=0
     if(s.outcome==='miss'){
      bball.streak=0;audio?.playRim?.();pop3D(h.rim,'打铁偏出!','info')
     }else{
      bball.streak++;bball.makes++;const pts=bball.streak>=3?3:2;bball.score+=pts
      if(s.outcome==='bank')audio?.playRim?.()
      audio?.playSwish?.()
      const msg=s.outcome==='swish'?(pts===3?`🔥+${pts} 火球刷网!`:`+${pts} 空心刷网!`):`+${pts} 打板命中!`
      pop3D(h.rim,msg,pts===3?'record':'score')
      if(bball.makes%2===0){const ns=(bball.spotIdx+1)%3;applyBballSpot(h,ns)}
      courts?.setScoreboard?.(h.court,bball.score,Math.max(save.bballBest,bball.score),`连中 ${bball.streak} · 剩余 ${Math.ceil(bball.time)}s`)
     }
    }
   }else if(s.phase==='drop'){
    meshes.ballMesh.position.y=Math.max(.18,h.rim[1]-s.t*4.6);if(s.t>.42)bball.shot=null
   }else{
    s.bounceVel.y-=9.8*dt;meshes.ballMesh.position.addScaledVector(s.bounceVel,dt)
    if(meshes.ballMesh.position.y<.18){meshes.ballMesh.position.y=.18;s.bounceVel.y*=-.48}
    if(s.t>.58)bball.shot=null
   }
  }
  if(onFire){
   meshes.fireHalo.position.copy(meshes.ballMesh.position)
   meshes.fireHalo.rotation.set(t*5,t*7,0)
  }
  const fireTag=onFire?' 🔥火球':''
  hud?.setStats(`${bball.time.toFixed(1)}s · ${bball.score}分 · 连${bball.streak}${fireTag} · 最高${Math.max(save.bballBest,bball.score)}`)
  if(bball.time<=0&&!bball.shot){
   const isBest=recordBest('bballBest',bball.score,false)
   const cr=bball.score*2+(isBest&&bball.score>0?30:0)
   awardCredits(cr,'投篮挑战奖励')
   if(isBest)pop3D(h.rim,`新纪录 ${bball.score}分!`,'record')
   courts?.setScoreboard?.(h.court,bball.score,save.bballBest,isBest?'★ 刷新球场最高纪录！':'按 F 再来一局')
   audio?.playWhistle?.()
   toast?.(`投篮挑战结束！得分 ${bball.score}${isBest?'（新纪录！）':''} · +${cr}学分`)
   stopGame(false)
  }
 }
 function placeRaceGate(i){
  const cp=race.cps[i];if(!cp)return
  meshes.gateGroup.position.set(cp[0],cp[1],cp[2])
  const next=race.cps[i+1]||race.cps[0]
  meshes.gateGroup.rotation.y=Math.atan2(next[0]-cp[0],next[2]-cp[2])
  meshes.gateGroup.visible=true
 }

 function startRace(mode='track400'){
  const isTrack=mode==='track400'
  const cps=isTrack?courts?.track?.checkpoints:courts?.gateRush?.checkpoints
  if(!cps?.length)return
  stopGame(false)
  active='race';syncUiClasses('race')
  race.mode=mode;race.cps=cps;race.idx=0;race.time=0;race.boostT=0
  race.pads=isTrack?TRACK_BOOST_PADS:RUSH_BOOST_PADS
  race.padHit=race.pads.map(()=>false)
  race.title=isTrack?'🏃 400m冲刺':'🚲 迟到冲刺'
  race.medals=isTrack?[36,52,72]:[26,38,54]
  placeRaceGate(0)
  race.pads.forEach(([x,y,z],i)=>{
   dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix()
   meshes.boostIm.setMatrixAt(i,dummy.matrix)
  })
  meshes.boostIm.instanceMatrix.needsUpdate=true;meshes.boostIm.visible=true
  const best=isTrack?save.trackBest:save.rushBest
  meshes.ghostGroup.visible=!!best
  audio?.playWhistle?.()
  hud?.show({title:race.title,stats:`0.00s · 0/${cps.length} · 最佳${best?best.toFixed(2)+'s':'--'}`,meter:false,actionText:null})
  toast?.(isTrack?'冲刺开始！踩中青色加速带获⚡38%疾风加速！':'快迟到了！踩加速带冲向第三教学楼！')
 }

 function updateRace(t,dt,playerPos){
  race.time+=dt
  if(race.boostT>0)race.boostT=Math.max(0,race.boostT-dt)
  meshes.beacon.position.y=5.4+Math.sin(t*5)*.38
  meshes.beacon.rotation.y=t*2.4
  if(race.mode==='track400')courts?.setTrackClock?.(race.time.toFixed(2)+'s')
  const best=race.mode==='track400'?save.trackBest:save.rushBest
  let deltaTag=''
  if(best&&race.cps.length>0){
   const prog=Math.min(1,race.time/best)
   const f=prog*(race.cps.length-1),i0=Math.floor(f),i1=Math.min(race.cps.length-1,i0+1),u=f-i0
   const a=race.cps[i0],b=race.cps[i1]
   meshes.ghostGroup.position.set(T.MathUtils.lerp(a[0],b[0],u),a[1],T.MathUtils.lerp(a[2],b[2],u))
   meshes.ghostGroup.visible=true
   const expTime=best*(race.idx/race.cps.length)
   const diff=race.time-expTime
   deltaTag=race.idx>0?(diff<=0?` · 领先${Math.abs(diff).toFixed(1)}s`:` · 落后${diff.toFixed(1)}s`):''
  }
  const boostTag=race.boostT>0?' ⚡加速':''
  hud?.setStats(`${race.time.toFixed(2)}s · ${race.idx}/${race.cps.length}${deltaTag}${boostTag} · 最佳${best?best.toFixed(2)+'s':'--'}`)
  if(!playerPos)return
  for(let i=0;i<race.pads.length;i++){
   if(race.padHit[i])continue
   const p=race.pads[i]
   if(Math.hypot(playerPos.x-p[0],playerPos.z-p[2])<3.2){
    race.padHit[i]=true;race.boostT=2.0
    audio?.playChime?.();pop3D(p,'⚡ 疾风加速!','record')
   }
  }
  const cp=race.cps[race.idx]
  if(Math.hypot(playerPos.x-cp[0],playerPos.z-cp[2])<5.2){
   race.idx++;audio?.playChime?.()
   pop3D(cp,race.idx>=race.cps.length?'冲线!':`通过 ${race.idx}/${race.cps.length}`,'score')
   if(race.idx>=race.cps.length){
    const key=race.mode==='track400'?'trackBest':'rushBest'
    const isBest=recordBest(key,race.time,true)
    const [g,s,b]=race.medals
    const medal=race.time<=g?'🥇 金牌':race.time<=s?'🥈 银牌':race.time<=b?'🥉 铜牌':'🎖 完赛'
    const cr=(race.time<=g?60:race.time<=s?40:race.time<=b?25:15)+(isBest?30:0)
    awardCredits(cr,'竞速挑战完赛')
    if(race.mode==='track400')courts?.setTrackClock?.(race.time.toFixed(2)+'s')
    audio?.playWhistle?.()
    toast?.(`${race.title} 完赛！${race.time.toFixed(2)}s · ${medal} · +${cr}学分${isBest?'（新纪录！）':''}`)
    stopGame(false)
   }else placeRaceGate(race.idx)
  }
 }

 function startBadminton(){
  const b=courts?.badminton
  if(!b)return
  stopGame(false)
  active='badminton';syncUiClasses('badminton')
  badm.rally=0;badm.t=.12;badm.dir=1;badm.speed=.88;badm.arc='clear';badm.sweet=[.75,.97];badm.hitDone=false;badm.shockT=0;badm.aiSwing=.5
  const [px,py,pz]=b.playerPos
  badm.lockPose={pos:{x:px,y:py,z:pz},yaw:0,tilt:.04,camOffsetX:.55}
  onLockControl?.(true,{game:'badminton',pose:badm.lockPose})
  meshes.shuttleMesh.visible=true;meshes.hitRing.visible=true;meshes.badmAi.visible=true;meshes.shockRing.visible=false
  meshes.hitRing.position.set(px,py+.05,pz-.45)
  meshes.badmAi.position.set(b.aiPos[0],b.aiPos[1],b.aiPos[2])
  audio?.playRacket?.()
  courts?.setGymScore?.(0,save.badmintonBest)
  hud?.show({title:'🏸 羽毛球对打',stats:`连击 0 · 高远球 · 最高 ${save.badmintonBest}`,meter:true,sweet:badm.sweet,actionText:'挥拍回击！(空格 / 点击)'})
  toast?.('对面同学会交替发「吊球/高远球」！绿金区按 空格 扣杀触发金色冲击波！')
 }
 function hitBadminton(){
  if(active!=='badminton'||badm.dir!==1||badm.hitDone)return
  const b=courts.badminton
  if(badm.t>=badm.sweet[0]&&badm.t<=badm.sweet[1]+.06){
   const mid=(badm.sweet[0]+badm.sweet[1])*.5
   const perfect=Math.abs(badm.t-mid)<.06
   badm.rally++;badm.dir=-1;badm.t=0;badm.hitDone=false
   badm.speed=Math.min(1.85,.88+badm.rally*.055)
   audio?.playRacket?.()
   if(perfect){
    badm.shockT=.55
    meshes.shockRing.position.set(b.playerPos[0],b.playerPos[1]+.08,b.playerPos[2]-.45)
    meshes.shockRing.visible=true
   }
   pop3D(b.playerPos,perfect?`⚡ PERFECT 扣杀! ×${badm.rally}`:`GOOD 回球! ×${badm.rally}`,perfect?'record':'score')
   courts?.setGymScore?.(badm.rally,Math.max(save.badmintonBest,badm.rally))
   hud?.setStats(`连击 ${badm.rally} · ${badm.arc==='drop'?'快吊球':'高远球'} · 最高 ${Math.max(save.badmintonBest,badm.rally)}`)
  }else{
   audio?.playClick?.();pop3D(b.playerPos,'挥空啦!','info');finishBadminton()
  }
 }
 function finishBadminton(){
  const isBest=recordBest('badmintonBest',badm.rally,false)
  const cr=badm.rally*6+(isBest&&badm.rally>0?25:0)
  awardCredits(cr,'羽毛球对打奖励')
  if(isBest)pop3D(courts.badminton.center,`羽球新纪录 ${badm.rally}拍!`,'record')
  courts?.setGymScore?.(badm.rally,save.badmintonBest)
  toast?.(`羽毛球对打结束 · 连续回合 ${badm.rally} 拍${isBest?'（新纪录！）':''} · +${cr}学分`)
  stopGame(false)
 }
 function updateBadminton(t,dt){
  const b=courts.badminton
  const mult=badm.arc==='drop'?1.18:.90
  badm.t+=dt*badm.speed*mult
  if(badm.shockT>0){
   badm.shockT=Math.max(0,badm.shockT-dt)
   const p=1-badm.shockT/.55
   meshes.shockRing.scale.setScalar(1+p*3.8)
   meshes.shockRingMat.opacity=(1-p)*.92
   if(badm.shockT<=0)meshes.shockRing.visible=false
  }
  meshes.badmAi.position.x=b.aiPos[0]+Math.sin(t*2.1)*.55
  if(badm.aiSwing>0){badm.aiSwing=Math.max(0,badm.aiSwing-dt);meshes.badmAi.userData.arm.rotation.x=-Math.sin(badm.aiSwing*Math.PI*2)*1.6}
  else meshes.badmAi.userData.arm.rotation.x=-.25
  const p0=badm.dir===1?b.aiPos:b.playerPos
  const p1=badm.dir===1?b.playerPos:b.aiPos
  const u=Math.min(1,badm.t)
  const sx=T.MathUtils.lerp(p0[0],p1[0],u)+Math.sin(u*Math.PI)*(badm.rally%2===0?.35:-.35)
  const sz=T.MathUtils.lerp(p0[2],p1[2],u)
  const peak=badm.arc==='drop'?1.62:3.35
  const sy=1.15+Math.sin(u*Math.PI)*(peak-.85)
  meshes.shuttleMesh.position.set(sx,sy,sz)
  meshes.shuttleMesh.rotation.x=badm.dir===1?(u-.5)*1.4:-(u-.5)*1.4
  hud?.setCursor(badm.dir===1?u:1-u)
  const inSweet=badm.dir===1&&u>=badm.sweet[0]&&u<=badm.sweet[1]
  meshes.hitRingMat.color.setHex(inSweet?0xffe46b:0x4ce6a8)
  meshes.hitRing.scale.setScalar(badm.dir===1?Math.max(.55,1.65-u*.9):1.1)
  if(badm.dir===-1&&badm.t>=1){
   badm.dir=1;badm.t=0;badm.hitDone=false;badm.aiSwing=.45
   badm.arc=Math.random()<.45?'drop':'clear'
   badm.sweet=badm.arc==='drop'?[.80,.96]:[.75,.97]
   audio?.playRacket?.()
   hud?.show({title:'🏸 羽毛球对打',stats:`连击 ${badm.rally} · ${badm.arc==='drop'?'⚡快吊球':'☁高远球'} · 最高 ${Math.max(save.badmintonBest,badm.rally)}`,meter:true,sweet:badm.sweet,actionText:'挥拍回击！(空格 / 点击)'})
  }else if(badm.dir===1&&badm.t>1.04){pop3D(b.playerPos,'漏球了!','info');finishBadminton()}
 }
 function collectShard(shard){
  if(!shard||shardSet.has(shard.id))return false
  shardSet.add(shard.id)
  save.shards=Array.from(shardSet)
  writeSave(save)
  audio?.playChime?.()
  pop3D(shard.pos,`✦ ${shard.title} (${shardSet.size}/${MEMORY_SHARDS.length})`,'record')
  hud?.showShard(shard,shardSet.size)
  toast?.(`收集青春碎片 ${shardSet.size}/${MEMORY_SHARDS.length} · ${shard.title}`)
  return true
 }

 function updateShards(t,camPos,playerPos){
  const cy=camPos?.y??0
  if(!camPos||cy>44||shardSet.size>=MEMORY_SHARDS.length){
   meshes.shardOrbIm.visible=meshes.shardRingIm.visible=false
   return
  }
  let anyNear=false
  for(let i=0;i<MEMORY_SHARDS.length;i++){
   const sh=MEMORY_SHARDS[i]
   if(shardSet.has(sh.id)){
    dummy.position.set(0,-999,0);dummy.scale.set(0,0,0);dummy.updateMatrix()
    meshes.shardOrbIm.setMatrixAt(i,dummy.matrix);meshes.shardRingIm.setMatrixAt(i,dummy.matrix)
    continue
   }
   const [sx,sy,sz]=sh.pos
   if(playerPos&&Math.hypot(playerPos.x-sx,playerPos.z-sz)<2.6&&Math.abs(playerPos.y-(sy-1.1))<2.4){
    collectShard(sh);continue
   }
   const cd=Math.hypot(camPos.x-sx,cy-sy,camPos.z-sz)
   const hallHidden=sh.id==='hall'&&(cy>22||cd>38)
   const show=!hallHidden&&cd<92
   if(show)anyNear=true
   if(!show){
    dummy.position.set(0,-999,0);dummy.scale.set(0,0,0);dummy.updateMatrix()
    meshes.shardOrbIm.setMatrixAt(i,dummy.matrix);meshes.shardRingIm.setMatrixAt(i,dummy.matrix)
    continue
   }
   const bob=Math.sin(t*2.4+i)*.16
   dummy.position.set(sx,sy+bob,sz);dummy.rotation.set(t*.9,t*1.6+i,0);dummy.scale.set(1,1,1);dummy.updateMatrix()
   meshes.shardOrbIm.setMatrixAt(i,dummy.matrix)
   dummy.position.set(sx,sy+bob,sz);dummy.rotation.set(Math.PI*.35+Math.sin(t+i)*.2,t*1.2,0);dummy.scale.set(1,1,1);dummy.updateMatrix()
   meshes.shardRingIm.setMatrixAt(i,dummy.matrix)
  }
  meshes.shardOrbIm.visible=meshes.shardRingIm.visible=anyNear
  if(anyNear){
   meshes.shardOrbIm.instanceMatrix.needsUpdate=true
   meshes.shardRingIm.instanceMatrix.needsUpdate=true
  }
 }

 function triggerGameAction(){
  if(extra.getActive()){extra.triggerAction();return}
  if(active==='basketball')shootBasketball()
  else if(active==='badminton')hitBadminton()
 }

 function handleKeyDown(e){
  if(extra.getActive())return extra.handleKeyDown(e)
  if(!active||!e||e.repeat)return false
  if(e.code==='Escape'){e.preventDefault();stopGame(true);return true}
  if(e.code==='Space'&&(active==='basketball'||active==='badminton')){
   e.preventDefault();triggerGameAction();return true
  }
  return false
 }

 function registerInteractions(interact,info=courts){
  if(!interact||!info)return
  const isBusy=()=>!!(active||extra.getActive())
  // 1. Nearest Basketball Hoop hotspot (B_N & B_S)
  let nearHoop=null
  interact.registerHotspot({
   id:'minigame-bball',radius:6.8,yRange:2.5,priority:5,
   enabled:()=>!isBusy(),
   near(x,y,z){
    if(y>2.6)return false
    let best=null,bd=6.8
    for(const h of info.hoops){
     const d=Math.hypot(x-h.shootPos[0],z-h.shootPos[2])
     if(d<bd){bd=d;best=h}
    }
    nearHoop=best
    return best?bd:false
   },
   label:()=>`开始 ${nearHoop?.courtName||'篮球场'} 60秒投篮挑战`,
   onTrigger:()=>{if(nearHoop)startBasketball(nearHoop);return {ok:true,silent:true}},
  })
  // 2. Track 400m Sprint hotspot at Timing Arch
  interact.registerHotspot({
   id:'minigame-track400',zone:'track',pos:info.track.archPos,radius:6.5,yRange:2.5,priority:5,
   enabled:()=>!isBusy(),label:'开始 400m 田径冲刺计时赛',
   onTrigger:()=>{startRace('track400');return {ok:true,silent:true}},
  })
  // 3. Gate -> Teach W2 "迟到冲刺" hotspot at South Gate
  interact.registerHotspot({
   id:'minigame-gaterush',zone:'gate',pos:info.gateRush.startPos,radius:6.5,yRange:2.5,priority:5,
   enabled:()=>!isBusy(),label:'开始「迟到冲刺！」南门→三教计时赛',
   onTrigger:()=>{startRace('gateRush');return {ok:true,silent:true}},
  })
  // 4. Gym Badminton Rally hotspot
  interact.registerHotspot({
   id:'minigame-badminton',zone:'gym',pos:info.badminton.playerPos,radius:6.0,yRange:2.5,priority:5,
   enabled:()=>!isBusy(),label:'开始 风雨操场「羽毛球节奏对打」',
   onTrigger:()=>{startBadminton();return {ok:true,silent:true}},
  })
  // 5. Zone Context Bars for Track, Gym & Basketball quick access
  interact.registerZone({
   id:'track-zone',title:'田径场 · 运动挑战',priority:4,
   contains:(x,y,z)=>x>=-154&&x<=-46&&z>=44&&z<=226&&y<3,
   actions:[
    {id:'startTrack400',name:'400m冲刺',icon:'run',label:'开始400m田径冲刺计时赛',getState:()=>active==='race'&&race.mode==='track400',onTrigger:()=>{startRace('track400');return {ok:true,silent:true}}},
    {id:'startPenalty',name:'点球决战',icon:'ball',label:'开始田径场5球点球决战',getState:()=>extra.getActive()==='penalty',onTrigger:()=>{startPenalty();return {ok:true,silent:true}}},
    {id:'startParkour',name:'3D跑酷',icon:'run',label:'开始田径场3D跨栏跑酷',getState:()=>extra.getActive()==='parkour',onTrigger:()=>{startParkour();return {ok:true,silent:true}}},
    {id:'exitTrackGame',name:'结束挑战',icon:'exit',label:'退出当前小游戏',visible:()=>isBusy(),onTrigger:()=>{stopGame(true);return {ok:true,silent:true}}},
   ],
  })
  interact.registerZone({
   id:'gym-zone',title:'风雨操场 · 羽球馆',priority:4,
   contains:(x,y,z)=>x>=-126&&x<=-48&&z>=-18&&z<=32&&y<4,
   actions:[
    {id:'startBadm',name:'羽毛球赛',icon:'racket',label:'开始羽毛球节奏对打',getState:()=>active==='badminton',onTrigger:()=>{startBadminton();return {ok:true,silent:true}}},
    {id:'exitGymGame',name:'结束挑战',icon:'exit',label:'退出当前小游戏',visible:()=>!!active,onTrigger:()=>{stopGame(true);return {ok:true,silent:true}}},
   ],
  })
  interact.registerZone({
   id:'bball-zone',title:'篮球场 · 投篮挑战',priority:4,
   contains:(x,y,z)=>y<3&&((x>=-228&&x<=-148&&z>=-97&&z<=-24)||(x>=-125&&x<=-45&&z>=224&&z<=260)),
   actions:[
    {id:'startBball',name:'60秒投篮',icon:'ball',label:'在最近篮筐开始60秒投篮挑战',getState:()=>active==='basketball',onTrigger:ctx=>{
     let best=info.hoops[0],bd=Infinity
     for(const h of info.hoops){const d=Math.hypot((ctx?.x??0)-h.shootPos[0],(ctx?.z??0)-h.shootPos[2]);if(d<bd){bd=d;best=h}}
     startBasketball(best);return {ok:true,silent:true}
    }},
    {id:'exitBballGame',name:'结束挑战',icon:'exit',label:'退出投篮挑战',visible:()=>!!active,onTrigger:()=>{stopGame(true);return {ok:true,silent:true}}},
   ],
  })
  extra.registerInteractions(interact)
 }

 function update(t,dt,camPos,playerPos){
  const step=Math.min(.05,Math.max(0,dt||.016))
  updateShards(t,camPos,playerPos)
  if(active==='basketball')updateBasketball(t,step)
  else if(active==='race')updateRace(t,step,playerPos)
  else if(active==='badminton')updateBadminton(t,step)
  extra.update(t,step,camPos,playerPos)
 }

 const getActive=()=>active||extra.getActive()
 const startPenalty=()=>{stopGame(false);extra.startPenalty()}
 const startParkour=()=>{stopGame(false);extra.startParkour()}
 const startQuiz=()=>{stopGame(false);extra.startQuiz()}
 return {
  startBasketball,startRace,startBadminton,startPenalty,startParkour,startQuiz,stopGame,
  triggerGameAction,handleKeyDown,registerInteractions,update,
  getSpeedBoost:()=>active==='race'&&race.boostT>0?1.38:1.0,
  isActive:()=>getActive()!==null,
  getActive,
  getActiveGame:getActive,
  getLockPose:()=>active==='basketball'?bball.lockPose:active==='badminton'?badm.lockPose:extra.getLockPose(),
  getStats:()=>({...save,shardsFound:shardSet.size,shardsTotal:MEMORY_SHARDS.length,shardsComplete:shardSet.size>=MEMORY_SHARDS.length}),
  shards:MEMORY_SHARDS,
 }
}
