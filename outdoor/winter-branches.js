import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Build once on first winter. Existing trunks end at 56% of tree height.
// Richer 6-sided curved branches + per-instance vertex-shader archetypes in 1 InstancedMesh.
export function winterBranches(trees){
 const parts=[],up=new T.Vector3(0,1,0)
 function seg(a,b,r0,r1,sides=6){
  const g=new T.CylinderGeometry(r1,r0,a.distanceTo(b),sides,1,true)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,b.clone().sub(a).normalize()))
  g.translate(...a.clone().lerp(b,.5).toArray())
  parts.push(g)
 }
 function curved(a,ctrl,b,r0,r1,sides=6){
  const m=a.clone().multiplyScalar(.25).addScaledVector(ctrl,.5).addScaledVector(b,.25)
  const rm=(r0+r1)*.52
  seg(a,m,r0,rm,sides)
  seg(m,b,rm,r1,sides)
 }
 const fork=new T.Vector3(0,.48,0)
 for(let i=0;i<7;i++){
  const angle=i*2.39996
  const at=(r,y,tw=0)=>new T.Vector3(Math.cos(angle+tw)*r,y,Math.sin(angle+tw)*r)
  const mid=at(.11+i*.012,.59+i*.026,.08)
  const elbow=at(.20+i*.008,.68+i*.032,.14)
  const tip=at(.34-i*.024,.84+i*.028,.28)
  curved(fork,mid,elbow,.016,.0095,6)
  curved(elbow,at(.29-i*.016,.79+i*.028,.22),tip,.0095,.0034,6)
  for(const side of [-1,1]){
   const base=elbow.clone().lerp(tip,.35)
   const end=at(.37-i*.025,tip.y+.032*side,side*.48+.12)
   const bend=base.clone().lerp(end,.5).add(new T.Vector3(0,.025,0))
   curved(base,bend,end,.0056,.0026,5)
   seg(end,at(.40-i*.028,end.y+.062,side*.60),.0026,.0012,4)
   seg(end,at(.33-i*.024,end.y+.076,side*.40),.0022,.0010,4)
  }
 }
 const geometry=mergeGeometries(parts)
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:0})
 mat.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace(
   '#include <begin_vertex>',
   `#include <begin_vertex>
   #ifdef USE_INSTANCING
    vec2 wp=vec2(instanceMatrix[3][0],instanceMatrix[3][2]);
    float h1=fract(sin(dot(wp,vec2(12.9898,78.233)))*43758.5453);
    float h2=fract(sin(dot(wp,vec2(39.346,11.135)))*24634.6345);
    float lift=smoothstep(0.48,0.96,transformed.y);
    float arch=floor(h1*3.0);
    float spread=arch<0.5?1.18:(arch<1.5?0.84:1.03);
    float stretch=arch<0.5?0.94:(arch<1.5?1.14:1.0);
    transformed.xz*=mix(1.0,spread,lift);
    transformed.y=0.48+(transformed.y-0.48)*stretch;
    transformed.x+=(h2-0.5)*0.16*lift*lift;
    transformed.z+=(h1-0.5)*0.14*lift*lift;
   #endif`
  )
 }
 mat.customProgramCacheKey=()=>'winter-branches-arch'
 const mesh=new T.InstancedMesh(geometry,mat,trees.length)
 const pose=new T.Object3D()
 trees.forEach(([x,z,h],i)=>{
  pose.position.set(x,0,z)
  pose.rotation.y=x*3+z
  const span=h*(.82+.16*Math.sin(x+z))
  pose.scale.set(span,h,span)
  pose.updateMatrix()
  mesh.setMatrixAt(i,pose.matrix)
 })
 const normal=geometry.attributes.normal
 const color=new T.BufferAttribute(new Float32Array(normal.count*3),3)
 geometry.setAttribute('color',color)
 const bark=new T.Color(0x574339),ice=new T.Color(0xe3edf3),tone=new T.Color()
 mesh.castShadow=true
 mesh.receiveShadow=true
 function frost(amount){
  for(let i=0;i<color.count;i++){
   tone.copy(bark).lerp(ice,amount*T.MathUtils.smoothstep(normal.getY(i),-.1,.65))
   color.setXYZ(i,tone.r,tone.g,tone.b)
  }
  color.needsUpdate=true
 }
 return {mesh,frost}
}
