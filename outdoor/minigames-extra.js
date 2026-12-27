// Campus Extra Minigames: Penalty Shootout, 3D Parkour, Bee King Scholar Quiz
// Reuses zero-overlap split HUD (#lcGameHud + #lcGameDock) & sandbox-safe storage.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const SAVE_KEY='linchuan-games-v1'
const TITLE_KEY='linchuan-scholar-title'
const PENALTY_LANES=[
 {id:0,name:'左死角',x:-102.95,y:1.95,curl:-.55},
 {id:1,name:'左中',x:-101.35,y:1.25,curl:-.22},
 {id:2,name:'中路',x:-99.75,y:1.45,curl:0},
 {id:3,name:'右中',x:-98.15,y:1.25,curl:.22},
 {id:4,name:'右死角',x:-96.55,y:1.95,curl:.55},
]
const GOAL_CFG={cx:-99.75,gz:86.0,dir:-1,gw:7.32,gh:2.44,gd:2.1,spot:[ -99.75,0.08,97.0 ]}

export const PARKOUR_COURSE=[
 {type:'pad',pos:[-126.0,0.65,166.0],size:[4.0,0.60,4.0]},
 {type:'pad',pos:[-119.5,1.30,166.0],size:[4.0,0.26,4.0]},
 {type:'pad',pos:[-113.0,1.95,164.0],size:[4.0,0.26,4.0]},
 {type:'pad',pos:[-106.5,2.60,161.0],size:[4.0,0.26,4.0]},
 {type:'pad',pos:[-99.5,2.00,158.0],size:[4.2,0.26,4.2]},
 {type:'hurdle',pos:[-92.0,0.05,154.0],size:[4.4,0.78,0.38],ry:-.55},
 {type:'pad',pos:[-84.5,0.72,148.5],size:[4.2,0.67,4.2]},
 {type:'pad',pos:[-78.5,1.40,142.5],size:[4.0,0.26,4.0]},
 {type:'pad',pos:[-78.5,2.08,135.5],size:[4.0,0.26,4.0]},
 {type:'pad',pos:[-84.5,2.75,129.5],size:[4.2,0.26,4.2]},
 {type:'hurdle',pos:[-95.0,0.05,125.0],size:[4.4,0.82,0.38],ry:Math.PI/2},
 {type:'pad',pos:[-105.5,0.80,125.0],size:[4.6,0.75,4.6]},
]

function normGeo(g){
 const n=g.index?g.toNonIndexed():g.clone()
 if(!n.attributes.normal)n.computeVertexNormals()
 return n
}
function ensureExtraStyles(){
 if(typeof document==='undefined'||document.getElementById('lc-extra-game-style'))return
 const s=document.createElement('style')
 s.id='lc-extra-game-style'
 s.textContent=`
#lcLaneRow[hidden],#lcQuizModal[hidden],#lcQuizModal [hidden]{display:none!important}
#lcLaneRow{display:flex;gap:5px;justify-content:center;flex-wrap:nowrap}
#lcLaneRow button.gh-lane{flex:1;min-width:0;height:28px;padding:0 4px;border-radius:8px;border:1px solid rgba(255,232,162,.32);background:rgba(255,255,255,.1);color:#eefaf6;font:600 11.5px/1 "Microsoft YaHei",sans-serif;cursor:pointer;white-space:nowrap}
#lcLaneRow button.gh-lane.active{background:linear-gradient(135deg,#e2a93b,#f6d268);color:#18322b;border-color:#fff2bd;font-weight:700}
#lcQuizModal{position:fixed;inset:0;z-index:42;pointer-events:auto;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(8,22,19,.62);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
#lcQuizModal .qz-card{width:min(540px,94vw);max-height:90vh;overflow:auto;background:linear-gradient(160deg,rgba(15,44,40,.96),rgba(24,62,54,.95));border:1.5px solid rgba(246,210,104,.58);border-radius:18px;padding:16px 18px;color:#fffef6;box-shadow:0 18px 46px rgba(0,0,0,.48);font-family:"Microsoft YaHei",sans-serif}
#lcQuizModal .qz-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}
#lcQuizModal .qz-title{font-size:16px;font-weight:700;color:#ffe28a}
#lcQuizModal .qz-meta{font-size:12px;color:#cbe9df;font-variant-numeric:tabular-nums}
#lcQuizModal .qz-q{font-size:15px;line-height:1.5;font-weight:600;margin:6px 0 12px;color:#fffdf4}
#lcQuizModal .qz-opts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#lcQuizModal button.qz-opt{text-align:left;padding:10px 12px;border-radius:11px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.08);color:#fffef6;font:600 13px/1.35 "Microsoft YaHei",sans-serif;cursor:pointer;transition:transform .1s,background .15s}
#lcQuizModal button.qz-opt:hover:not(:disabled){background:rgba(255,232,162,.18);border-color:rgba(255,232,162,.55)}
#lcQuizModal button.qz-opt.ok{background:rgba(36,158,108,.85);border-color:#9ff7cf}
#lcQuizModal button.qz-opt.bad{background:rgba(186,56,48,.82);border-color:#ffc4be}
#lcQuizModal .qz-exp{margin-top:10px;padding:8px 11px;border-radius:10px;background:rgba(255,244,200,.1);border-left:3px solid #f6d268;font-size:12.5px;line-height:1.45;color:#eefaf6}
#lcQuizModal .qz-foot{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:12px}
#lcQuizModal button.qz-btn{height:32px;padding:0 14px;border-radius:10px;border:1px solid #98ecd4;background:linear-gradient(135deg,#188269,#29a888);color:#fffef6;font:700 12.5px/1 "Microsoft YaHei",sans-serif;cursor:pointer}
#lcQuizModal button.qz-close{height:32px;padding:0 12px;border-radius:10px;border:1px solid rgba(255,190,180,.4);background:rgba(170,52,44,.75);color:#fffef6;font:700 12px/1 "Microsoft YaHei",sans-serif;cursor:pointer}
@media(max-width:520px){#lcQuizModal .qz-opts{grid-template-columns:1fr}#lcQuizModal .qz-card{padding:12px 14px}#lcQuizModal .qz-q{font-size:14px}}
@media(max-height:460px) and (orientation:landscape){#lcQuizModal{padding:8px}#lcQuizModal .qz-card{padding:10px 14px;max-height:94vh}#lcQuizModal .qz-q{margin:4px 0 8px;font-size:13.5px}#lcQuizModal button.qz-opt{padding:7px 10px;font-size:12px}}
body.sim-landscape #lcQuizModal{position:absolute;inset:0;padding:8px 14px;pointer-events:auto}
body.sim-landscape #lcQuizModal .qz-card{width:min(540px,calc(var(--sim-w,100vh) - 28px));padding:10px 14px;max-height:calc(var(--sim-h,100vw) - 18px)}
body.sim-landscape #lcQuizModal .qz-opts{grid-template-columns:1fr 1fr}
body.sim-landscape #lcQuizModal .qz-q{margin:4px 0 8px;font-size:13.5px}
body.sim-landscape #lcQuizModal button.qz-opt{padding:7px 10px;font-size:12px}
`
 document.head.appendChild(s)
}

const QUIZ_BANK=[
 {q:'临川一中的校训是以下哪一项？',opts:['厚德博学·体健创新','自强不息·厚德载物','勤奋严谨·求实创新','博学笃志·切问近思'],a:0,e:'临川一中校训为“厚德博学·体健创新”，刻在南门广场校训石上。'},
 {q:'临川一中创建于哪一年？',opts:['1949年','1955年','1962年','1978年'],a:1,e:'临川一中创办于1955年，是江西省首批重点中学与著名高中。'},
 {q:'临川一中现主校区位于抚州市临川区哪个镇？',opts:['温泉镇','上顿渡镇','展坪镇','湖南乡'],a:1,e:'临川一中主校区坐落于上顿渡镇才都大道，占地约520亩。'},
 {q:'“临川四贤”中，提出“天变不足畏，祖宗不足法”的北宋政治家是？',opts:['曾巩','晏殊','王安石','汤显祖'],a:2,e:'王安石（字介甫，号半山），临川人，主持熙宁变法。'},
 {q:'王安石《登飞来峰》中“不畏浮云遮望眼”的下一句是？',opts:['自缘身在最高层','只缘身在此山中','山重水复疑无路','绝知此事要躬行'],a:0,e:'原句为“不畏浮云遮望眼，自缘身在最高层”，苏轼《题西林壁》才是“只缘”。'},
 {q:'“临川一中”第一教学楼“子正楼”的命名，对应古代哪位临川籍名人？',opts:['王安石（字介甫）','乐史（字子正）','晏殊（字同叔）','曾巩（字子固）'],a:1,e:'乐史，字子正，北宋抚州宜黄人，著有地理总志《太平寰宇记》。'},
 {q:'明代戏剧大师汤显祖的代表作“临川四梦”不包括以下哪部？',opts:['牡丹亭','紫钗记','南柯记','西厢记'],a:3,e:'临川四梦为《牡丹亭》《紫钗记》《南柯记》《邯郸记》；《西厢记》作者为王实甫。'},
 {q:'“唐宋八大家”中来自抚州文化圈的散文大家是？',opts:['欧阳修','曾巩','苏辙','柳宗元'],a:1,e:'曾巩（字子固），江西南丰人，临川一中第三教学楼即为“子固楼”。'},
 {q:'北宋词人晏殊的字是？临川一中哪栋教学楼以他命名？',opts:['子正·第一教学楼','同叔·第二教学楼','子固·第三教学楼','子静·第四教学楼'],a:1,e:'晏殊字同叔，临川一中第二教学楼命名为“同叔楼”！'},
 {q:'《小山词》作者晏几道是晏殊的什么亲属？',opts:['兄长','父亲','幼子','弟子'],a:2,e:'晏几道（字叔原，号小山）是晏殊第七子，父子并称“二晏”。'},
 {q:'临川一中礼堂大楼“若士楼”得名于哪位先贤的号？',opts:['王安石','汤显祖','陆九渊','曾巩'],a:1,e:'汤显祖字义仍，号海若、若士，明代著名戏曲家！'},
 {q:'“第四教学楼·子静楼”纪念的是哪位心学大家？',opts:['朱熹','陆九渊','王阳明','周敦颐'],a:1,e:'陆九渊字子静，号象山，抚州金溪人，南宋心学开创者。'},
 {q:'“无可奈何花落去，似曾相识燕归来”出自谁的名作？',opts:['王安石','晏殊','晏几道','汤显祖'],a:1,e:'出自晏殊《浣溪沙》，与“一曲新词酒一杯”同为千古绝唱。'},
 {q:'以下哪句豪迈名言是陆九渊的代表语录？',opts:['宇宙便是吾心，吾心即是宇宙','先天下之忧而忧','落霞与孤鹜齐飞','采菊东篱下'],a:0,e:'陆九渊主张“心即理”，名言“宇宙便是吾心，吾心即是宇宙”。'},
 {q:'来食堂一楼必点的抚州特色爽脆咸菜是？',opts:['临川菜梗','涪陵榨菜','酸豆角','梅干菜'],a:0,e:'临川菜梗用新鲜芥菜梗腌制，酸辣脆嫩，堪称下饭神器！'},
 {q:'被誉为“抚州早晨灵魂”的传统特色早餐通常是？',opts:['热干面','抚州泡粉配牛杂','肠粉','糊辣汤'],a:1,e:'抚州泡粉口感爽滑筋道，搭配现烫牛杂或肉饼汤鲜香无比！'},
]

QUIZ_BANK.push(
 {q:'被称为“橘中之王”、产自抚州的国家地理标志水果是？',opts:['赣南脐橙','南丰蜜桔','奉节脐橙','涌泉蜜橘'],a:1,e:'南丰蜜桔皮薄无核、汁多化渣，距今已有1700多年栽培史。'},
 {q:'穿行抚州临川古城并汇入鄱阳湖的母亲河是？',opts:['赣江','抚河','信江','修河'],a:1,e:'抚河（古称汝水）流经抚州与临川，孕育了“才子之乡”的文脉。'},
 {q:'抚州最经典的“文昌里”历史文化街区主要纪念哪位文学巨匠？',opts:['陶渊明','汤显祖','王勃','黄庭坚'],a:1,e:'文昌里保留明清古巷，是汤显祖故里及《牡丹亭》文化地标。'},
 {q:'在南昌与抚州街头清晨常见的慢煨热汤小吃是？',opts:['瓦罐汤','胡辣汤','羊肉泡馍','卤煮'],a:0,e:'瓦罐汤以土陶小罐炭火慢煨数小时，鲜美醇厚暖胃！'},
 {q:'抚州临川牛杂粉通常最灵魂的搭配味道是？',opts:['清甜椰香','鲜辣卤香配米粉','奶油芝士','甜醋拌面'],a:1,e:'Q弹泡粉/切粉浇上鲜香麻辣牛杂卤汁与脆花生，让人回味无穷！'},
 {q:'高三（15）班蜜蜂王黑板上写着：“在黎明到来之前，总有一段时间特别黑”，下一句是？',opts:['你要偷偷努力，然后惊艳所有人','熬过黑夜就是星辰大海','不负韶华只争朝夕','乘风破浪会有时'],a:0,e:'“你要偷偷努力，然后惊艳所有人 —— 蜜蜂王”！'},
 {q:'物理趣题：在地面把一个篮球竖直向上抛起，到达最高点瞬间它的加速度大小是？',opts:['0 m/s²','约 9.8 m/s²（向下）','约 4.9 m/s²','随质量变化'],a:1,e:'最高点瞬时速度为0，但重力仍在作用，加速度依然约为 g≈9.8 m/s² 向下！'},
 {q:'数学快算：若等差数列首项 a₁=2，公差 d=3，则第 10 项 a₁₀ 等于多少？',opts:['26','29','30','32'],a:1,e:'a₁₀ = a₁ + 9d = 2 + 27 = 29，高考热身送分题！'},
 {q:'化学常识：为什么校园里的铜像或铜质校徽久置后容易呈现青绿色？',opts:['生成了氧化铜','生成了碱式碳酸铜（铜绿）','沾满了苔藓','被酸雨漂白'],a:1,e:'铜与空气中的 O₂、H₂O、CO₂ 反应生成碱式碳酸铜 Cu₂(OH)₂CO₃。'},
 {q:'生物常识：光合作用中负责吸收光能并呈绿色的主要色素是？',opts:['花青素','叶绿素','血红素','胡萝卜素'],a:1,e:'叶绿素主要吸收蓝紫光与红光，反射绿光，所以校园香樟树叶呈翠绿。'},
 {q:'英语地道习语 “burn the midnight oil” 最贴近哪种高三日常？',opts:['熄灯早睡','挑灯夜读/熬夜学习','校运会接力','食堂加餐'],a:1,e:'字面“烧午夜的灯油”，引申为熬夜刻苦攻读！注意也要劳逸结合哦。'},
 {q:'地理常识：江西省抚州市属于哪种典型的气候类型？',opts:['温带季风气候','亚热带季风气候','高原山地气候','热带雨林气候'],a:1,e:'抚州四季分明、雨热同期，属于湿润的亚热带季风气候。'},
 {q:'数学趣题：已知 ln(e³) + log₂(8) 的值是多少？',opts:['5','6','7','9'],a:1,e:'ln(e³)=3，log₂(8)=3，相加等于 6！'},
 {q:'脑筋急转弯：什么东西你越是努力把它擦掉，反而越容易留在手里？',opts:['粉笔字','黑板擦上的粉笔灰','橡皮屑','试卷红叉'],a:1,e:'擦完黑板后满手白白的粉笔灰——三教302/315同学都懂！'},
 {q:'脑筋急转弯：校运会 400 米比赛，你刚超过了跑在第二名的同学，现在你是第几名？',opts:['第一名','第二名','第三名','并列第一'],a:1,e:'超过第二名只是取代了他的位置，所以你是第二名哦！'},
 {q:'临川一中校园漫游彩蛋：集齐全部 12 枚青春碎片会解锁什么奖励？',opts:['无限单车加速','鎏金明信片相框','食堂免单券','雨天免疫'],a:1,e:'集齐 12 枚青春碎片即可在拍照模式解锁限定「鎏金明信片相框」！'},
)

function makeSoccerTex(){
 const c=document.createElement('canvas');c.width=256;c.height=128
 const x=c.getContext('2d')
 x.fillStyle='#f8f9fa';x.fillRect(0,0,256,128)
 x.fillStyle='#1d242b'
 const pts=[[32,32],[96,32],[160,32],[224,32],[64,96],[128,96],[192,96]]
 for(const [px,py] of pts){
  x.beginPath()
  for(let i=0;i<5;i++){
   const a=i*Math.PI*2/5-Math.PI/2
   const rx=px+Math.cos(a)*15,ry=py+Math.sin(a)*15
   if(i===0)x.moveTo(rx,ry);else x.lineTo(rx,ry)
  }
  x.closePath();x.fill()
 }
 x.strokeStyle='rgba(30,36,44,.4)';x.lineWidth=2
 for(const [px,py] of pts){x.beginPath();x.moveTo(px,py);x.lineTo(px+32,py+64);x.stroke()}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 return tex
}

function createGoalkeeper(){
 const g=new T.Group()
 const jerseyMat=new T.MeshStandardMaterial({color:0xf2b705,roughness:.52,metalness:.06})
 const darkMat=new T.MeshStandardMaterial({color:0x1b2b34,roughness:.6})
 const skinMat=new T.MeshStandardMaterial({color:0xf3cba8,roughness:.65})
 const gloveMat=new T.MeshStandardMaterial({color:0x4ff5b4,roughness:.45,emissive:0x124232,emissiveIntensity:.35})
 const torso=new T.Mesh(mergeGeometries([
  normGeo(new T.BoxGeometry(.54,.62,.28).translate(0,1.22,0)),
  normGeo(new T.BoxGeometry(.18,.48,.18).translate(-.16,.38,0)),
  normGeo(new T.BoxGeometry(.18,.48,.18).translate(.16,.38,0)),
 ],false),jerseyMat)
 const shorts=new T.Mesh(new T.BoxGeometry(.50,.28,.29).translate(0,.78,0),darkMat)
 const head=new T.Mesh(new T.SphereGeometry(.22,12,10).translate(0,1.76,0),skinMat)
 const hair=new T.Mesh(new T.SphereGeometry(.23,10,6,0,Math.PI*2,0,Math.PI*.55).translate(0,1.79,0),darkMat)
 const lArm=new T.Group();lArm.position.set(-.34,1.44,0)
 const rArm=new T.Group();rArm.position.set(.34,1.44,0)
 const armGeo=new T.BoxGeometry(.14,.56,.14).translate(0,-.26,0)
 const glvGeo=new T.SphereGeometry(.105,8,6).translate(0,-.58,0)
 lArm.add(new T.Mesh(armGeo,jerseyMat),new T.Mesh(glvGeo,gloveMat))
 rArm.add(new T.Mesh(armGeo,jerseyMat),new T.Mesh(glvGeo,gloveMat))
 g.add(torso,shorts,head,hair,lArm,rArm)
 g.userData={lArm,rArm}
 g.visible=false
 return g
}

function createExtraMeshes(scene){
 const soccerBall=new T.Mesh(
  new T.SphereGeometry(.118,14,12),
  new T.MeshStandardMaterial({map:makeSoccerTex(),roughness:.45,metalness:.05})
 )
 soccerBall.visible=false
 const keeper=createGoalkeeper()
 const aimRingMat=new T.MeshBasicMaterial({color:0xffe46b,transparent:true,opacity:.9,side:T.DoubleSide})
 const aimRing=new T.Mesh(new T.RingGeometry(.28,.40,24),aimRingMat)
 aimRing.visible=false
 const goalFlashMat=new T.MeshBasicMaterial({color:0x52ffb8,transparent:true,opacity:0,side:T.DoubleSide})
 const goalFlash=new T.Mesh(new T.RingGeometry(.3,1.2,28).rotateX(-Math.PI/2),goalFlashMat)
 goalFlash.visible=false
 const pads=PARKOUR_COURSE.filter(c=>c.type==='pad')
 const hurdles=PARKOUR_COURSE.filter(c=>c.type==='hurdle')
 const padIm=new T.InstancedMesh(new T.BoxGeometry(1,1,1),
  new T.MeshStandardMaterial({color:0x1b7a6c,emissive:0x155d52,emissiveIntensity:.65,roughness:.35,metalness:.25}),pads.length)
 const trimIm=new T.InstancedMesh(new T.BoxGeometry(1,1,1),
  new T.MeshBasicMaterial({color:0x66ffdc,transparent:true,opacity:.88}),pads.length)
 const hurdleIm=new T.InstancedMesh(new T.BoxGeometry(1,1,1),
  new T.MeshStandardMaterial({color:0xff7b42,emissive:0xa62f12,emissiveIntensity:.65,roughness:.38}),hurdles.length)
 const pkBeacon=new T.Group()
 const pkRing=new T.Mesh(new T.TorusGeometry(1.55,.10,8,24).rotateX(Math.PI/2),
  new T.MeshBasicMaterial({color:0xffe066,transparent:true,opacity:.92}))
 const pkCone=new T.Mesh(new T.ConeGeometry(.42,.95,4).rotateX(Math.PI),
  new T.MeshBasicMaterial({color:0x52ffb8,transparent:true,opacity:.92}))
 pkCone.position.y=2.6;pkBeacon.add(pkRing,pkCone)
 padIm.visible=trimIm.visible=hurdleIm.visible=pkBeacon.visible=false
 padIm.frustumCulled=trimIm.frustumCulled=hurdleIm.frustumCulled=false
 scene.add(soccerBall,keeper,aimRing,goalFlash,padIm,trimIm,hurdleIm,pkBeacon)
 return {soccerBall,keeper,aimRing,aimRingMat,goalFlash,goalFlashMat,padIm,trimIm,hurdleIm,pkBeacon,pkCone,pads,hurdles}
}

function loadFallbackSave(){
 const def={bballBest:0,trackBest:null,rushBest:null,badmintonBest:0,penaltyBest:0,parkourBest:null,quizBest:0,shards:[]}
 try{
  const raw=JSON.parse(localStorage.getItem(SAVE_KEY)||'null')
  if(raw&&typeof raw==='object')return {...def,...raw,shards:Array.isArray(raw.shards)?raw.shards:[]}
 }catch{}
 return def
}
function writeFallbackSave(data){
 try{localStorage.setItem(SAVE_KEY,JSON.stringify(data))}catch{}
}
function ensureLaneRow(onLane){
 if(typeof document==='undefined')return null
 const dock=document.getElementById('lcGameDock')
 if(!dock)return null
 let row=document.getElementById('lcLaneRow')
 if(!row){
  row=document.createElement('div');row.id='lcLaneRow';row.hidden=true
  row.innerHTML=PENALTY_LANES.map((l,i)=>`<button type="button" class="gh-lane" data-lane="${i}">${l.name}</button>`).join('')
  dock.insertBefore(row,dock.firstChild)
  row.querySelectorAll('button.gh-lane').forEach(btn=>{
   btn.onclick=()=>onLane(Number(btn.dataset.lane))
  })
 }
 return {
  el:row,
  show(idx){row.hidden=false;this.setActive(idx)},
  setActive(idx){row.querySelectorAll('button.gh-lane').forEach((b,i)=>b.classList.toggle('active',i===idx))},
  hide(){row.hidden=true},
 }
}

function createQuizModal({onAnswer,onNext,onClose}){
 if(typeof document==='undefined')return null
 let el=document.getElementById('lcQuizModal')
 if(!el){
  el=document.createElement('div');el.id='lcQuizModal';el.hidden=true
  el.innerHTML=`<div class="qz-card" role="dialog" aria-label="蜜蜂王临川状元问答">
   <div class="qz-head"><span class="qz-title">🐝 蜜蜂王·临川状元问答</span><span class="qz-meta"></span></div>
   <div class="qz-q"></div>
   <div class="qz-opts">${[0,1,2,3].map(i=>`<button type="button" class="qz-opt" data-i="${i}"></button>`).join('')}</div>
   <div class="qz-exp" hidden></div>
   <div class="qz-foot"><span class="qz-meta qz-cheer"></span><div style="display:flex;gap:8px"><button type="button" class="qz-close">退出</button><button type="button" class="qz-btn" hidden>下一题</button></div></div>
  </div>`
  ;(document.getElementById('ui')||document.body).appendChild(el)
 }
 const metaEl=el.querySelector('.qz-head .qz-meta'),qEl=el.querySelector('.qz-q')
 const opts=Array.from(el.querySelectorAll('button.qz-opt'))
 const expEl=el.querySelector('.qz-exp'),cheerEl=el.querySelector('.qz-cheer')
 const nextBtn=el.querySelector('button.qz-btn'),closeBtn=el.querySelector('button.qz-close')
 opts.forEach((b,i)=>{b.onclick=()=>onAnswer(i)})
 nextBtn.onclick=()=>onNext()
 closeBtn.onclick=()=>onClose()
 return {
  el,
  render(q,idx,total,score,combo){
   el.hidden=false
   metaEl.textContent=`${idx+1}/${total} · ${score}分 · 连对${combo}`
   qEl.textContent=q.q
   opts.forEach((b,i)=>{
    b.disabled=false;b.classList.remove('ok','bad')
    b.textContent=`${String.fromCharCode(65+i)}. ${q.opts[i]}`
   })
   expEl.hidden=true;nextBtn.hidden=true
   cheerEl.textContent=combo>=6?'🔥 三倍连击中！状元气象！':combo>=3?'✨ 双倍连击！继续保持！':'答对提升连击倍率（最高×3）'
  },
  reveal(chosen,correct,exp,isLast,cheer){
   opts.forEach((b,i)=>{
    b.disabled=true
    if(i===correct)b.classList.add('ok')
    else if(i===chosen&&chosen!==correct)b.classList.add('bad')
   })
   expEl.hidden=false;expEl.textContent=exp
   cheerEl.textContent=cheer
   nextBtn.hidden=false;nextBtn.textContent=isLast?'查看成绩':'下一题 (Enter)'
  },
  hide(){el.hidden=true},
 }
}

export function createExtraMinigames(opts={}){
 const {scene,collision,profile,audio,toast,bubbles,onLockControl,onUiSync,onCredits,hud:extHud,save:extSave,writeSave:extWrite}=opts
 ensureExtraStyles()
 const save=extSave||loadFallbackSave()
 const writeSave=extWrite||writeFallbackSave
 const meshes=createExtraMeshes(scene)
 const dummy=new T.Object3D()
 let active=null // null | 'penalty' | 'parkour' | 'quiz'
 const pen={round:0,maxRounds:5,goals:0,lane:2,phase:'aim',meter:.5,dir:1,shot:null,keeperLane:2,keeperX:GOAL_CFG.cx,keeperDive:0,flashT:0,lockPose:null}
 const pk={idx:0,time:0,medals:[22,32,45],obsIds:false}
 const qz={list:[],idx:0,score:0,combo:0,correct:0,answered:false}
 const laneRow=ensureLaneRow(i=>selectPenaltyLane(i))
 const quizModal=createQuizModal({onAnswer:i=>answerQuiz(i),onNext:()=>nextQuiz(),onClose:()=>stopGame(true)})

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
  if(opts.pop3D)opts.pop3D(pos,text,kind)
  else bubbles?.pop?.({pos,offsetY:1.1,text,kind,ttl:1.4,rise:46})
 }
 function syncUi(){
  if(onUiSync)onUiSync(active)
  else if(typeof document!=='undefined'){
   const ui=document.getElementById('ui');if(!ui)return
   ui.classList.toggle('in-game',!!active)
   ui.classList.toggle('in-lock-game',active==='penalty'||active==='quiz')
  }
 }
 function resetKeeper(){
  pen.keeperX=GOAL_CFG.cx;pen.keeperDive=0
  meshes.keeper.position.set(GOAL_CFG.cx,.08,GOAL_CFG.gz+.85)
  meshes.keeper.rotation.set(0,0,0)
  meshes.keeper.userData.lArm.rotation.set(0,0,.35)
  meshes.keeper.userData.rArm.rotation.set(0,0,-.35)
 }
 function resetPenaltyBall(){
  const [sx,sy,sz]=GOAL_CFG.spot
  meshes.soccerBall.position.set(sx,sy+.12,sz)
  meshes.soccerBall.rotation.set(0,0,0)
 }
 function updateAimRing(){
  const l=PENALTY_LANES[pen.lane]
  meshes.aimRing.position.set(l.x,l.y,GOAL_CFG.gz+.18)
  meshes.aimRing.visible=active==='penalty'&&pen.phase!=='flight'
 }
 function selectPenaltyLane(i){
  if(active!=='penalty'||pen.phase==='flight')return
  pen.lane=Math.max(0,Math.min(4,i))
  laneRow?.setActive(pen.lane)
  updateAimRing()
  if(pen.phase==='aim'){
   pen.phase='power';pen.meter=.12;pen.dir=1
   extHud?.show?.({title:'⚽ 田径场点球',stats:`第 ${pen.round+1}/5 球 · 进 ${pen.goals} · 最佳 ${save.penaltyBest||0}`,meter:true,sweet:[.38,.66],actionText:`射门 · ${PENALTY_LANES[pen.lane].name}！(空格)`})
  }
 }
 function startPenalty(){
  stopGame(false)
  active='penalty'
  pen.round=0;pen.goals=0;pen.lane=2;pen.phase='aim';pen.meter=.5;pen.dir=1;pen.shot=null;pen.flashT=0
  const [sx,sy,sz]=GOAL_CFG.spot
  pen.lockPose={pos:{x:sx,y:sy,z:sz+1.2},yaw:0,tilt:-.05,camOffsetX:.72}
  syncUi();onLockControl?.(true,{game:'penalty',pose:pen.lockPose})
  meshes.soccerBall.visible=true;meshes.keeper.visible=true;meshes.aimRing.visible=true
  resetPenaltyBall();resetKeeper();updateAimRing()
  laneRow?.show(pen.lane)
  extHud?.show?.({title:'⚽ 田径场点球',stats:`第 1/5 球 · 进 0 · 最佳 ${save.penaltyBest||0}`,meter:true,sweet:[.38,.66],actionText:'锁定角度并蓄力！(空格 / 选角落)'})
  audio?.playWhistle?.()
  toast?.('点球决战！先点选上方 5 个角度按钮或按空格锁定，再把握力度条起脚！')
 }

 function strikePenalty(){
  if(active!=='penalty'||pen.phase==='flight')return
  if(pen.phase==='aim'){selectPenaltyLane(pen.lane);return}
  const lane=PENALTY_LANES[pen.lane]
  const sweetErr=Math.abs(pen.meter-.52)
  const wild=sweetErr>.28
  const kPick=Math.random()<.28?pen.lane:Math.floor(Math.random()*5)
  pen.keeperLane=kPick
  const kDist=Math.abs(kPick-pen.lane)
  const outcome=wild?'miss':(kDist===0&&Math.random()<.68?'save':(kDist===1&&sweetErr>.16&&Math.random()<.42?'save':'goal'))
  const start=new T.Vector3(GOAL_CFG.spot[0],GOAL_CFG.spot[1]+.12,GOAL_CFG.spot[2])
  const tx=lane.x+(wild?(pen.meter<.52?-1.35:1.35):0)
  const ty=Math.min(GOAL_CFG.gh+.45,Math.max(.32,lane.y+(wild?.55:0)))
  const tz=outcome==='goal'?GOAL_CFG.gz-.85:GOAL_CFG.gz+.25
  pen.phase='flight'
  pen.shot={t:0,dur:.68,start,end:new T.Vector3(tx,ty,tz),curl:lane.curl*(1.2-sweetErr),outcome,resolved:false,bounce:new T.Vector3((pen.lane-2)*1.6,1.9,2.8)}
  meshes.aimRing.visible=false
  audio?.playClick?.()
 }
 function updatePenalty(dt){
  if(pen.flashT>0){
   pen.flashT=Math.max(0,pen.flashT-dt)
   meshes.goalFlashMat.opacity=pen.flashT*1.2
   meshes.goalFlash.scale.setScalar(1+(1-pen.flashT)*2.4)
   if(pen.flashT<=0)meshes.goalFlash.visible=false
  }
  if(pen.phase==='aim'){
   pen.meter+=pen.dir*1.15*dt
   if(pen.meter>=1){pen.meter=1;pen.dir=-1}
   if(pen.meter<=0){pen.meter=0;pen.dir=1}
   pen.lane=Math.min(4,Math.floor(pen.meter*5))
   laneRow?.setActive(pen.lane);updateAimRing();extHud?.setCursor?.(pen.meter)
   return
  }
  if(pen.phase==='power'){
   pen.meter+=pen.dir*1.45*dt
   if(pen.meter>=1){pen.meter=1;pen.dir=-1}
   if(pen.meter<=0){pen.meter=0;pen.dir=1}
   extHud?.setCursor?.(pen.meter)
   meshes.aimRingMat.color.setHex(pen.meter>=.38&&pen.meter<=.66?0x52ffb8:0xffe46b)
   return
  }
  const s=pen.shot;if(!s)return
  s.t+=dt
  const u=Math.min(1,s.t/s.dur)
  if(!s.resolved){
   const kTarget=PENALTY_LANES[pen.keeperLane].x
   const diveDir=pen.keeperLane<2?1:pen.keeperLane>2?-1:0
   meshes.keeper.position.x=T.MathUtils.lerp(GOAL_CFG.cx,kTarget*.82+GOAL_CFG.cx*.18,Math.min(1,u*1.25))
   meshes.keeper.position.y=.08+Math.sin(u*Math.PI)*(diveDir===0?.35:.52)
   meshes.keeper.rotation.z=diveDir*Math.min(1,u*1.3)*.92
   meshes.keeper.userData.lArm.rotation.z=diveDir===1?2.2:.5
   meshes.keeper.userData.rArm.rotation.z=diveDir===-1?-2.2:-.5
   const bx=T.MathUtils.lerp(s.start.x,s.end.x,u)+Math.sin(u*Math.PI)*s.curl
   const by=T.MathUtils.lerp(s.start.y,s.end.y,u)+Math.sin(u*Math.PI)*.78
   const bz=T.MathUtils.lerp(s.start.z,s.end.z,u)
   meshes.soccerBall.position.set(bx,by,bz)
   meshes.soccerBall.rotation.x-=dt*14;meshes.soccerBall.rotation.z+=s.curl*dt*8
   if(u>=1){
    s.resolved=true;s.t=0;pen.round++
    if(s.outcome==='goal'){
     pen.goals++;awardCredits(15,'点球破门')
     audio?.playWhistle?.();audio?.playChime?.()
     pop3D([s.end.x,2.2,GOAL_CFG.gz],`⚽ GOAL! +15学分 (${pen.goals}/${pen.round})`,'record')
     meshes.goalFlash.position.set(s.end.x,.12,GOAL_CFG.gz+.4)
     meshes.goalFlash.visible=true;pen.flashT=.75
    }else if(s.outcome==='save'){
     audio?.playRim?.();pop3D([meshes.keeper.position.x,2.0,GOAL_CFG.gz],'门将神扑!','info')
    }else{
     audio?.playRim?.();pop3D([s.end.x,2.0,GOAL_CFG.gz],'打飞偏出!','info')
    }
    extHud?.setStats?.(`第 ${Math.min(5,pen.round)}/5 球 · 进 ${pen.goals} · 最佳 ${save.penaltyBest||0}`)
   }
  }else{
   if(s.outcome==='goal'){
    meshes.soccerBall.position.y=Math.max(.14,meshes.soccerBall.position.y-dt*3.8)
   }else{
    s.bounce.y-=9.8*dt;meshes.soccerBall.position.addScaledVector(s.bounce,dt)
    if(meshes.soccerBall.position.y<.14){meshes.soccerBall.position.y=.14;s.bounce.y*=-.42}
   }
   if(s.t>.78){
    if(pen.round>=pen.maxRounds){
     const isBest=recordBest('penaltyBest',pen.goals,false)
     let bonus=0
     if(pen.goals>=5){bonus+=40;awardCredits(40,'点球5/5全中')}
     if(isBest&&pen.goals>0){bonus+=20;awardCredits(20,'点球新纪录')}
     audio?.playWhistle?.()
     toast?.(`点球大战结束！${pen.goals}/5 命中${pen.goals===5?'（大满贯！）':''}${isBest?'（新纪录！）':''}${bonus?` · 奖励+${bonus}学分`:''}`)
     stopGame(false)
    }else{
     pen.phase='aim';pen.shot=null;pen.meter=.15;pen.dir=1
     resetPenaltyBall();resetKeeper();updateAimRing()
     extHud?.show?.({title:'⚽ 田径场点球',stats:`第 ${pen.round+1}/5 球 · 进 ${pen.goals} · 最佳 ${save.penaltyBest||0}`,meter:true,sweet:[.38,.66],actionText:'锁定角度并蓄力！(空格 / 选角落)'})
    }
   }
  }
 }

 function placeParkourBeacon(i){
  const c=PARKOUR_COURSE[i];if(!c)return
  meshes.pkBeacon.position.set(c.pos[0],c.type==='pad'?c.pos[1]+.08:c.pos[1]+.95,c.pos[2])
  meshes.pkBeacon.visible=true
 }
 function populateParkourMeshes(){
  let pi=0,hi=0
  for(const c of PARKOUR_COURSE){
   const [x,y,z]=c.pos,[w,h,d]=c.size
   if(c.type==='pad'){
    dummy.position.set(x,y-h/2,z);dummy.rotation.set(0,0,0);dummy.scale.set(w,h,d);dummy.updateMatrix()
    meshes.padIm.setMatrixAt(pi,dummy.matrix)
    dummy.position.set(x,y+.015,z);dummy.scale.set(w+.14,.05,d+.14);dummy.updateMatrix()
    meshes.trimIm.setMatrixAt(pi,dummy.matrix);pi++
   }else{
    dummy.position.set(x,y+h/2,z);dummy.rotation.set(0,c.ry||0,0);dummy.scale.set(w,h,d);dummy.updateMatrix()
    meshes.hurdleIm.setMatrixAt(hi,dummy.matrix);hi++
   }
  }
  meshes.padIm.instanceMatrix.needsUpdate=true
  meshes.trimIm.instanceMatrix.needsUpdate=true
  meshes.hurdleIm.instanceMatrix.needsUpdate=true
  meshes.padIm.visible=meshes.trimIm.visible=meshes.hurdleIm.visible=true
 }
 function startParkour(){
  stopGame(false)
  active='parkour';pk.idx=0;pk.time=0
  syncUi();onLockControl?.(false,{game:'parkour'})
  populateParkourMeshes();placeParkourBeacon(0)
  const obs=PARKOUR_COURSE.map((c,i)=>{
   const [x,y,z]=c.pos,[w,h,d]=c.size
   const isPad=c.type==='pad'
   const hw=(c.ry&&Math.abs(c.ry)>1)?d/2:w/2,hd=(c.ry&&Math.abs(c.ry)>1)?w/2:d/2
   return {id:`parkour-${i}`,prefix:'parkour',minX:x-hw,maxX:x+hw,minY:isPad?y-h:y,maxY:isPad?y:y+h,minZ:z-hd,maxZ:z+hd,walkableTop:isPad,jumpable:true}
  })
  collision?.clearObstacles?.('parkour')
  collision?.addObstacles?.(obs);pk.obsIds=true
  audio?.playWhistle?.()
  const best=save.parkourBest
  extHud?.show?.({title:'🏃‍♂️ 3D跨栏跑酷',stats:`0.00s · 0/${PARKOUR_COURSE.length} · 最佳${best?best.toFixed(2)+'s':'--'}`,meter:false,actionText:null})
  toast?.('跑酷开启！用 空格 跳上发光高台并翻越跨栏，冲向第 12 号金台！')
 }
 function updateParkour(t,dt,playerPos){
  pk.time+=dt
  meshes.pkCone.position.y=2.45+Math.sin(t*5)*.32;meshes.pkCone.rotation.y=t*2.6
  const best=save.parkourBest
  extHud?.setStats?.(`${pk.time.toFixed(2)}s · ${pk.idx}/${PARKOUR_COURSE.length} · 最佳${best?best.toFixed(2)+'s':'--'}`)
  if(!playerPos)return
  const c=PARKOUR_COURSE[pk.idx]
  const dist=Math.hypot(playerPos.x-c.pos[0],playerPos.z-c.pos[2])
  const okY=c.type==='pad'?playerPos.y>=c.pos[1]-.55:playerPos.y>=0
  const hitR=c.type==='pad'?2.75:3.2
  if(dist<hitR&&okY){
   pk.idx++;audio?.playChime?.()
   pop3D(c.pos,pk.idx>=PARKOUR_COURSE.length?'登顶冲线!':`关卡 ${pk.idx}/${PARKOUR_COURSE.length}`,'score')
   if(pk.idx>=PARKOUR_COURSE.length){
    const isBest=recordBest('parkourBest',pk.time,true)
    const [g,s,b]=pk.medals
    const medal=pk.time<=g?'🥇 金牌':pk.time<=s?'🥈 银牌':pk.time<=b?'🥉 铜牌':'🎖 完赛'
    const cr=pk.time<=g?80:pk.time<=s?55:pk.time<=b?40:30
    awardCredits(cr+(isBest?25:0),'3D跑酷完赛')
    audio?.playWhistle?.()
    toast?.(`3D跨栏跑酷完赛！${pk.time.toFixed(2)}s · ${medal} · +${cr+(isBest?25:0)}学分${isBest?'（新纪录！）':''}`)
    stopGame(false)
   }else placeParkourBeacon(pk.idx)
  }
 }

 function shuffle(arr){
  const out=[...arr]
  for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}
  return out
 }
 function startQuiz(){
  stopGame(false)
  active='quiz'
  qz.list=shuffle(QUIZ_BANK).slice(0,10)
  qz.idx=0;qz.score=0;qz.combo=0;qz.correct=0;qz.answered=false
  syncUi();onLockControl?.(true,{game:'quiz',pose:null})
  extHud?.hide?.()
  audio?.playChime?.()
  quizModal?.render(qz.list[0],0,qz.list.length,0,0)
 }
 function answerQuiz(chosen){
  if(active!=='quiz'||qz.answered)return
  const item=qz.list[qz.idx];if(!item)return
  qz.answered=true
  const ok=chosen===item.a
  if(ok){
   qz.correct++;qz.combo++
   const mult=qz.combo>=6?3:qz.combo>=3?2:1
   qz.score+=10*mult
   audio?.playChime?.()
  }else{
   qz.combo=0;audio?.playRim?.()
  }
  const cheer=ok?(qz.combo>=6?'🐝 蜜蜂王惊呼：太强了，状元预备役！(×3)':qz.combo>=3?'🐝 蜜蜂王点赞：势如破竹，连对加倍！(×2)':'🐝 蜜蜂王鼓励：回答正确，继续加油！'):'🐝 蜜蜂王摸摸头：差一点点，记住解析下次必会！'
  quizModal?.reveal(chosen,item.a,item.e,qz.idx>=qz.list.length-1,cheer)
 }
 function nextQuiz(){
  if(active!=='quiz'||!qz.answered)return
  if(qz.idx>=qz.list.length-1){
   const isBest=recordBest('quizBest',qz.score,false)
   const perfect=qz.correct>=qz.list.length
   const bonus=perfect?50:0
   awardCredits(qz.score+bonus,'蜜蜂王问答挑战')
   if(perfect){try{localStorage.setItem(TITLE_KEY,'蜜蜂王认证·临川状元')}catch{}}
   audio?.playWhistle?.()
   toast?.(`蜜蜂王问答完成！答对 ${qz.correct}/10 · ${qz.score}分 · +${qz.score+bonus}学分${perfect?' · 解锁「蜜蜂王认证·临川状元」!':isBest?'（新纪录！）':''}`)
   stopGame(false)
   return
  }
  qz.idx++;qz.answered=false
  quizModal?.render(qz.list[qz.idx],qz.idx,qz.list.length,qz.score,qz.combo)
 }

 function stopGame(notify=false){
  if(!active)return
  const prev=active;active=null
  meshes.soccerBall.visible=meshes.keeper.visible=meshes.aimRing.visible=meshes.goalFlash.visible=false
  meshes.padIm.visible=meshes.trimIm.visible=meshes.hurdleIm.visible=meshes.pkBeacon.visible=false
  if(pk.obsIds){collision?.clearObstacles?.('parkour');pk.obsIds=false}
  laneRow?.hide();quizModal?.hide();extHud?.hide?.()
  syncUi();onLockControl?.(false,{game:prev})
  if(notify)toast?.('已退出校园小游戏')
 }

 function triggerAction(){
  if(active==='penalty')strikePenalty()
  else if(active==='quiz'&&qz.answered)nextQuiz()
 }
 function handleKeyDown(e){
  if(!active||!e||e.repeat)return false
  if(e.code==='Escape'){e.preventDefault();stopGame(true);return true}
  if(active==='penalty'){
   if(e.code==='Space'){e.preventDefault();strikePenalty();return true}
   if(e.code==='ArrowLeft'){e.preventDefault();selectPenaltyLane(pen.lane-1);return true}
   if(e.code==='ArrowRight'){e.preventDefault();selectPenaltyLane(pen.lane+1);return true}
   if(e.key>='1'&&e.key<='5'){e.preventDefault();selectPenaltyLane(Number(e.key)-1);return true}
  }
  if(active==='quiz'&&e.code==='Enter'&&qz.answered){e.preventDefault();nextQuiz();return true}
  return false
 }
 function registerInteractions(interact){
  if(!interact)return
  interact.registerHotspot({
   id:'minigame-penalty',zone:'track',pos:GOAL_CFG.spot,radius:6.5,yRange:2.5,priority:5,
   enabled:()=>!active,label:'开始 田径场「5球点球决战」',
   onTrigger:()=>{startPenalty();return {ok:true,silent:true}},
  })
  interact.registerHotspot({
   id:'minigame-parkour',zone:'track',pos:[-126.0,.05,166.0],radius:6.0,yRange:2.5,priority:5,
   enabled:()=>!active,label:'开始 田径场「3D跨栏跑酷」',
   onTrigger:()=>{startParkour();return {ok:true,silent:true}},
  })
  interact.registerHotspot({
   id:'minigame-quiz-plaza',zone:'statue',pos:[105.0,.05,252.0],radius:5.2,yRange:2.5,priority:4,
   enabled:()=>!active,label:'挑战 蜜蜂王「临川状元问答」',
   onTrigger:()=>{startQuiz();return {ok:true,silent:true}},
  })
 }
 function update(t,dt,camPos,playerPos){
  const step=Math.min(.05,Math.max(0,dt||.016))
  if(active==='penalty')updatePenalty(step)
  else if(active==='parkour')updateParkour(t,step,playerPos)
 }
 return {
  startPenalty,startParkour,startQuiz,stopGame,
  triggerAction,handleKeyDown,registerInteractions,update,
  getActive:()=>active,
  getLockPose:()=>active==='penalty'?pen.lockPose:null,
  getStats:()=>({penaltyBest:save.penaltyBest||0,parkourBest:save.parkourBest??null,quizBest:save.quizBest||0}),
  getParkourCourse:()=>PARKOUR_COURSE,
  quizCount:QUIZ_BANK.length,
 }
}
