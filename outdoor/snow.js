import * as T from 'three'

// One overhead depth pass records the highest covered surface at each location.
// Use the campus plan's X/Z bounds, with north at the top of the texture.
export function createShelterMap(renderer,buildings){
 const width=1120,height=1100
 const target=new T.WebGLRenderTarget(width,height,{
  depthTexture:new T.DepthTexture(width,height,T.UnsignedIntType)
 })
 const roofs=new T.Scene(),material=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
 const overhead=new T.OrthographicCamera(-280,280,275,-275,.1,100.1)
 overhead.position.set(0,100.1,105)
 overhead.rotation.x=-Math.PI/2
 for(const mesh of buildings){
  if(mesh.geometry.boundingBox.max.y>1.5)roofs.add(new T.Mesh(mesh.geometry,material))
 }
 const previous=renderer.getRenderTarget()
 renderer.setRenderTarget(target)
 renderer.render(roofs,overhead)
 renderer.setRenderTarget(previous)
 material.dispose()
 return target
}

export function makeSnow(renderer,buildings,time,evening,sharedRoofs=null){
 const roofs=sharedRoofs||createShelterMap(renderer,buildings)
 // Allocate once and change the draw range without repositioning existing flakes.
 const normalCount=matchMedia('(pointer:coarse)').matches?8800:13500
 const count=normalCount*2.5
 const seeds=new Float32Array(count*3)
 for(let i=0;i<seeds.length;i++)seeds[i]=Math.random()
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.BufferAttribute(seeds,3))
 const material=new T.ShaderMaterial({
  uniforms:{time,evening,roofs:{value:roofs.depthTexture},pixels:{value:1},flakeScale:{value:1}},
  transparent:true,depthWrite:false,
  vertexShader:`
   uniform float time,pixels,flakeScale;
   uniform sampler2D roofs;
   varying float alpha,spin;
   void main(){
    // Recycle a world-aligned volume around the viewer, fading before its edges.
    float phase=position.x*63.0;
    float size=fract(position.y*37.0);
    float flutter=time*(0.75+size*0.6)+phase;
    vec3 p=position*52.0;
    p.x+=time*0.48+0.55*sin(flutter)+0.8*sin(time*0.37);
    p.z+=time*0.16+0.32*cos(flutter*0.81);
    p.y-=time*(0.85+0.85*size)+0.08*sin(flutter*1.8);
    vec3 delta=mod(p-cameraPosition+26.0,52.0)-26.0;
    vec3 world=cameraPosition+delta;
    vec2 uv=vec2(world.x+280.0,380.0-world.z)/vec2(560.0,550.0);
    float floorY=0.0;
    if(all(greaterThanEqual(uv,vec2(0.0)))&&all(lessThanEqual(uv,vec2(1.0)))){
     floorY=100.0*(1.0-texture2D(roofs,uv).x);
    }
    float d=length(delta);
    alpha=smoothstep(0.5,1.8,d)*(1.0-smoothstep(16.0,25.8,d));
    alpha*=smoothstep(0.0,0.45,world.y-floorY)*(0.58+0.42*size);
    spin=phase+time*(size-0.5)*2.4;
    vec4 eye=viewMatrix*vec4(world,1.0);
    gl_Position=projectionMatrix*eye;
    // The aerial camera uses a long near plane. Keep nearby flakes in view.
    if(cameraPosition.y>60.0)gl_Position.z=max(gl_Position.z,-gl_Position.w);
    gl_PointSize=flakeScale*clamp((0.035+0.055*size)*pixels/max(1.0,-eye.z),2.5,15.0);
   }`,
  fragmentShader:`
   uniform float evening;
   varying float alpha,spin;
   void main(){
    vec2 p=gl_PointCoord*2.0-1.0;
    float r=length(p);
    float arms=pow(abs(cos(3.0*atan(p.y,p.x+0.0001)+spin)),6.0);
    float coverage=1.0-smoothstep(0.24,0.74+0.26*arms,r);
    gl_FragColor=vec4(mix(vec3(1.0),vec3(0.82,0.9,1.0),evening),coverage*alpha);
   }`
 })
 const snow=new T.Points(geometry,material)
 snow.name='Winter snowfall'
 snow.frustumCulled=false
 snow.renderOrder=10
 snow.onBeforeRender=()=>{material.uniforms.pixels.value=renderer.domElement.height}
 return {points:snow,roofs,setIntensity(amount){
  // At 50% keep the original density and size. Above that, increase density faster.
  snow.visible=amount>0
  geometry.setDrawRange(0,Math.round(normalCount*(amount*1.5+amount*amount)))
  material.uniforms.flakeScale.value=0.65+0.7*amount
 }}
}

// Reuses the overhead shelterMap depth texture for drifting spring sakura petals
// and autumn golden ginkgo leaves. Uses uniform uClock (not 'time') so snow tests stay isolated.
export function makeSeasonalParticles(renderer,buildings,clock,evening,sharedRoofs=null){
 const roofs=sharedRoofs||createShelterMap(renderer,buildings)
 const maxCount=3600
 const seeds=new Float32Array(maxCount*3)
 for(let i=0;i<seeds.length;i++)seeds[i]=Math.random()
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.BufferAttribute(seeds,3))
 const material=new T.ShaderMaterial({
  uniforms:{uClock:clock,evening,uMode:{value:0},roofs:{value:roofs.depthTexture},pixels:{value:1}},
  transparent:true,depthWrite:false,
  vertexShader:`
   uniform float uClock,pixels,uMode;
   uniform sampler2D roofs;
   varying float vAlpha,vSpin,vSeed,vTilt;
   void main(){
    float phase=position.x*63.0;
    float size=fract(position.y*41.0);
    vSeed=fract(position.z*53.0);
    float autumn=step(1.5,uMode);
    float fl=uClock*(0.55+size*0.55)+phase;
    vec3 p=position*48.0;
    p.x+=uClock*(0.62+0.35*autumn)+0.95*sin(fl)+0.7*sin(uClock*0.29+vSeed*6.28);
    p.z+=uClock*0.28+0.68*cos(fl*0.77);
    p.y-=uClock*(0.42+0.48*size+0.18*autumn)+0.18*sin(fl*1.6);
    vec3 delta=mod(p-cameraPosition+24.0,48.0)-24.0;
    vec3 world=cameraPosition+delta;
    vec2 uv=vec2(world.x+280.0,380.0-world.z)/vec2(560.0,550.0);
    float floorY=0.0;
    if(all(greaterThanEqual(uv,vec2(0.0)))&&all(lessThanEqual(uv,vec2(1.0)))){
     floorY=100.0*(1.0-texture2D(roofs,uv).x);
    }
    float d=length(delta);
    vAlpha=smoothstep(0.6,2.2,d)*(1.0-smoothstep(15.0,23.5,d));
    vAlpha*=smoothstep(0.0,0.4,world.y-floorY)*(0.65+0.35*size);
    vSpin=phase+uClock*(size-0.5)*3.4;
    vTilt=0.45+0.55*abs(sin(fl*1.3+vSeed*5.0));
    vec4 eye=viewMatrix*vec4(world,1.0);
    gl_Position=projectionMatrix*eye;
    float baseSz=mix(0.065+0.055*size,0.095+0.075*size,autumn);
    gl_PointSize=clamp(baseSz*pixels/max(1.0,-eye.z),3.0,19.0);
   }`,
  fragmentShader:`
   uniform float evening,uMode;
   varying float vAlpha,vSpin,vSeed,vTilt;
   void main(){
    vec2 p=gl_PointCoord*2.0-1.0;
    float c=cos(vSpin),s=sin(vSpin);
    p=mat2(c,-s,s,c)*p;
    p.y/=max(0.32,vTilt);
    float autumn=step(1.5,uMode);
    float mask;
    vec3 col;
    if(autumn<0.5){
     // Delicate notched sakura blossom petal
     float r=length(vec2(p.x*1.35,p.y*0.95));
     float notch=smoothstep(0.18,0.0,abs(p.x))*smoothstep(0.25,0.75,p.y)*0.22;
     mask=1.0-smoothstep(0.68-notch,0.88-notch,r);
     col=mix(vec3(1.0,0.74,0.84),vec3(1.0,0.93,0.96),vSeed);
    }else{
     // Fan-shaped golden ginkgo / warm maple leaf
     float fan=length(vec2(p.x*0.95,p.y+0.25));
     float cleft=smoothstep(0.14,0.0,abs(p.x))*smoothstep(0.15,0.6,p.y)*0.18;
     float stem=smoothstep(0.14,0.05,abs(p.x))*step(p.y,-0.15)*step(-0.75,p.y);
     float body=(1.0-smoothstep(0.62-cleft,0.84-cleft,fan))*smoothstep(-0.45,-0.1,p.y);
     mask=max(body,stem*0.85);
     col=mix(vec3(0.95,0.74,0.22),vec3(0.86,0.44,0.16),vSeed*0.75);
    }
    if(mask*vAlpha<0.02)discard;
    col=mix(col,col*vec3(0.62,0.68,0.82),evening*0.68);
    gl_FragColor=vec4(col,mask*vAlpha*0.92);
   }`
 })
 const points=new T.Points(geometry,material)
 points.name='Seasonal petals and leaves'
 points.frustumCulled=false
 points.visible=false
 points.renderOrder=10
 points.onBeforeRender=()=>{material.uniforms.pixels.value=renderer.domElement.height}
 return {points,roofs,setState(season,densityScale){
  const mode=season==='spring'?1:season==='autumn'?2:0
  const count=mode>0&&densityScale>0?Math.round(maxCount*Math.min(1,densityScale)):0
  material.uniforms.uMode.value=mode
  geometry.setDrawRange(0,count)
  points.visible=count>0
 }}
}
