const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),esbuild=require('esbuild')
const {encodeGLB}=require('./pack-model.cjs')
const dir='../build/outdoor/',read=p=>fs.readFileSync(p,'utf8')
const pack=p=>z.gzipSync(fs.readFileSync(dir+p),{level:7}).toString('base64')
const pages=process.argv.includes('--pages')
const output=pages?'../docs/index.html':dir+'漫游临川一中.html'
function getPackedModel(){
 for(const glbPath of [dir+'Linchuan_outdoor.glb','../../build/outdoor/Linchuan_outdoor.glb']){
  if(fs.existsSync(glbPath)){
   const lcp=encodeGLB(fs.readFileSync(glbPath))
   return z.gzipSync(lcp,{level:9})
  }
 }
 const cached='../docs/campus.bin'
 if(fs.existsSync(cached)){
  const existing=fs.readFileSync(cached)
  const raw=z.gunzipSync(existing)
  const magic=raw.readUInt32LE(0)
  if(magic===0x3350434c)return existing
  if(magic===0x46546c67)return z.gzipSync(encodeGLB(raw),{level:9})
  throw new Error('Unknown campus.bin format')
 }
 throw new Error('Missing Linchuan_outdoor.glb and docs/campus.bin')
}
const packedModel=getPackedModel()
const rawModelUrl=(process.argv.find(a=>a.startsWith('--model-url='))?.slice(12)||process.env.MODEL_URL||'').trim()
function normalizeModelUrl(raw){
 if(!raw)return ''
 const u=new URL(raw)
 if(u.pathname.endsWith('/'))u.pathname+='campus.bin'
 else if(!/\.bin$/i.test(u.pathname))u.pathname+='/campus.bin'
 return u.toString()
}
const cleanOld=dir=>{if(!fs.existsSync(dir))return;for(const f of fs.readdirSync(dir))if(/^(app|style|plan|walk)\.[a-f0-9]{8}\.(js|css|json|bin)$/i.test(f))fs.unlinkSync(path.join(dir,f))}
const hash8=buf=>crypto.createHash('sha256').update(buf).digest('hex').slice(0,8)
const shrinkPlan=raw=>JSON.stringify(JSON.parse(raw,(_,v)=>typeof v==='number'&&!Number.isInteger(v)?Math.round(v*100)/100:v))
const CRITICAL_CSS='#load{position:fixed;inset:0;z-index:99;background:#123d38;color:#fff9e6;display:grid;align-content:center;justify-items:center;text-align:center;font:700 32px SimSun,serif;letter-spacing:6px}#load small{font:13px system-ui,"Microsoft YaHei",sans-serif;letter-spacing:1.2px;color:#c5e3cb;margin-top:14px}#loadHint{font-size:11px!important;opacity:.75;margin-top:10px!important}.loadOrigin{margin-top:18px!important;font-size:11px!important;color:#ffe49a!important;opacity:.92;letter-spacing:.6px!important}#loadBar{width:min(240px,64vw);height:5px;margin-top:12px;background:#ffffff26;border-radius:99px;overflow:hidden}#loadBar span{display:block;height:100%;width:0%;background:#c5e3cb;border-radius:99px;transition:width .15s linear}html.cached-open #loadBar,html.cached-open #loadText,html.cached-open #loadHint{display:none}html.boot-land #load{top:0;left:0;right:auto;bottom:auto;width:100vh;height:100vw;transform-origin:0 0;transform:translateX(100vw) rotate(90deg)}'
let preload='',model,modelBytes=0,builtUrl='',bellConfig=''
const useCdn=pages&&!process.argv.includes('--cdn=off')
const defaultCdnModel='https://cdn.jsdelivr.net/gh/qingkong0316/Linchuan-Campus@main/docs/campus.bin'
if(pages){
 fs.mkdirSync('../docs',{recursive:true})
 cleanOld('../docs')
 fs.writeFileSync('../docs/campus.bin',packedModel)
 fs.copyFileSync('./sw.js','../docs/sw.js')
 for(const w of ['boy.webp','girl.webp','baby.webp'])fs.copyFileSync(w,'../docs/'+w)
 const ver=hash8(packedModel)
 modelBytes=packedModel.length
 const fallbackUrl=`./campus.bin?v=${ver}`
 const baseModelUrl=normalizeModelUrl(rawModelUrl)||(useCdn?defaultCdnModel:'')
 const url=baseModelUrl?`${baseModelUrl}${baseModelUrl.includes('?')?'&':'?'}v=${ver}`:fallbackUrl
 builtUrl=url
 const bellFiles={start:['上课铃声.mp3','bell-start.mp3'],end:['下课铃声.mp3','bell-end.mp3']}
 const bellAssets={}
 for(const [k,[src,out]] of Object.entries(bellFiles)){
  const buf=fs.readFileSync(src)
  fs.writeFileSync('../docs/'+out,buf)
  const v=hash8(buf)
  const fb=`./${out}?v=${v}`
  const oss=baseModelUrl?new URL(`${out}?v=${v}`,baseModelUrl).toString():''
  bellAssets[k]=oss?[oss,fb]:[fb]
 }
 bellConfig=`const bellUrls=${JSON.stringify(bellAssets)};`
 const preconnect=baseModelUrl?`<link rel="preconnect" href="${new URL(baseModelUrl).origin}" crossorigin>`:''
 const cdnFetch=`function fastFetch(u,fb){if(!u||u===fb||/\\.(pages\\.dev|workers\\.dev)$/i.test(location.hostname))return fetch(fb);var ac=new AbortController(),t=setTimeout(function(){ac.abort()},3500);return fetch(u,{mode:'cors',signal:ac.signal}).then(function(r){clearTimeout(t);return r.ok?r:fetch(fb)}).catch(function(){clearTimeout(t);return fetch(fb)})}`
 preload=`${preconnect}<script>(function(){try{if(matchMedia('(pointer:coarse)').matches&&innerHeight>innerWidth&&localStorage.getItem('lc-orient')!=='portrait')document.documentElement.classList.add('boot-land')}catch(e){}var isCf=/\\.(pages\\.dev|workers\\.dev)$/i.test(location.hostname),u=${JSON.stringify(url)},fb=${JSON.stringify(fallbackUrl)},c='linchuan-campus-v4';window.__campusUrl=isCf?fb:u;window.__campusCache=c;window.__campusHit=false;${cdnFetch}function idbGet(){return new Promise(function(ok){try{var r=indexedDB.open('linchuan-campus-idb',3);r.onupgradeneeded=function(ev){var db=r.result;if(!db.objectStoreNames.contains('models'))db.createObjectStore('models');else if(ev.oldVersion<3)ev.target.transaction.objectStore('models').clear()};r.onsuccess=function(){var g=r.result.transaction('models','readonly').objectStore('models').get(window.__campusUrl);g.onsuccess=function(){ok(g.result||null)};g.onerror=function(){ok(null)}};r.onerror=function(){ok(null)}}catch(e){ok(null)}})}window.__campusReq=(async function(){try{if(window.caches){var cache=await caches.open(c);var hit=await cache.match(window.__campusUrl);if(hit){window.__campusHit=true;document.documentElement.classList.add('cached-open');return hit}}}catch(e){}var buf=await idbGet();if(buf){window.__campusHit=true;document.documentElement.classList.add('cached-open');return new Response(buf,{headers:{'Content-Type':'application/octet-stream','Content-Length':String(buf.byteLength)}})}return fastFetch(window.__campusUrl,fb)})()})()</script>`
 model=`(window.__campusReq||fetch(${JSON.stringify(url)},${baseModelUrl?"{mode:'cors'}":'undefined'}))`
}else{
 fs.mkdirSync(path.dirname(output),{recursive:true})
 model="'"+packedModel.toString('base64')+"'"
}
const config=pages?'const campusApi='+JSON.stringify(require('./public-api.json'))+';'+bellConfig:''
;(async()=>{
const htmlTpl=read('page.html')
if(pages){
 const rawCss=read('style.css')
 const cssH=hash8(rawCss),cssFile=`style.${cssH}.css`
 fs.writeFileSync('../docs/'+cssFile,rawCss)
 const rawPlan=shrinkPlan(read(dir+'plan.json'))
 const planH=hash8(rawPlan),planFile=`plan.${planH}.json`
 fs.writeFileSync('../docs/'+planFile,rawPlan)
 const walkGz=z.gzipSync(fs.readFileSync(dir+'walk.bin'),{level:9})
 const walkH=hash8(walkGz),walkFile=`walk.${walkH}.bin`
 fs.writeFileSync('../docs/'+walkFile,walkGz)
 fs.writeFileSync('../docs/_headers',[
  '/*',
  '  X-Content-Type-Options: nosniff',
  '/index.html',
  '  Cache-Control: public, max-age=0, must-revalidate',
  '/sw.js',
  '  Cache-Control: public, max-age=0, must-revalidate',
  '/campus.bin',
  '  Access-Control-Allow-Origin: *',
  '/*.js',
  '  Cache-Control: public, max-age=31536000, immutable',
  '/*.css',
  '  Cache-Control: public, max-age=31536000, immutable',
  '/*.json',
  '  Cache-Control: public, max-age=31536000, immutable',
  '/*.bin',
  '  Cache-Control: public, max-age=31536000, immutable',
  '/*.webp',
  '  Cache-Control: public, max-age=31536000, immutable',
  '/*.mp3',
  '  Cache-Control: public, max-age=31536000, immutable',
  '',
 ].join('\n'))
 const bundled=(await esbuild.build({entryPoints:['main.js'],plugins:[{name:'external-mp3',setup(b){b.onLoad({filter:/\.mp3$/},()=>({contents:'export default null',loader:'js'}))}}],bundle:true,minify:true,write:false,target:'es2022'})).outputFiles[0].text
 const appCode=`(async()=>{const _b=window.__lcBoot;const campusApi=_b.api,bellUrls=_b.bells,modelBytes=_b.modelBytes,dataGLB=(window.__campusReq||fetch(_b.modelUrl));const [plan,mask]=await Promise.all([window.__planReq||fetch(_b.planUrl).then(r=>r.json()),window.__walkReq||fetch(_b.walkUrl).then(r=>r.arrayBuffer())]);\n${bundled}\n})().catch(e=>{console.error(e);var el=document.getElementById('loadText');if(el)el.textContent='启动失败，请刷新重试';});`
 const appH=hash8(appCode),appFile=`app.${appH}.js`
 fs.writeFileSync('../docs/'+appFile,appCode)
 const bootObj={api:require('./public-api.json'),bells:JSON.parse(bellConfig.replace(/^const bellUrls=|;$/g,'')),modelUrl:builtUrl,modelBytes,planUrl:'./'+planFile,walkUrl:'./'+walkFile}
 const headExtra=`${preload}<link rel="preload" as="script" href="./${appFile}"><script>window.__lcBoot=${JSON.stringify(bootObj)};window.__planReq=fetch('./${planFile}').then(function(r){return r.json()});window.__walkReq=fetch('./${walkFile}').then(function(r){return r.arrayBuffer()});</script><link rel="stylesheet" href="./${cssFile}">`
 const outHtml=htmlTpl
  .replace('<!--HEAD_PRELOAD-->',()=>headExtra)
  .replace('<style>/*CSS*/</style>',()=>`<style>${CRITICAL_CSS}</style>`)
  .replace('<script>/*APP*/</script>',()=>`<script src="./${appFile}" defer></script>`)
  .replace('LICENSE_HERE',()=>'Three.js MIT License')
 fs.writeFileSync(output,outHtml)
 console.log(`Built ${output} (${(fs.statSync(output).size/1024).toFixed(1)} KB), app=${(fs.statSync('../docs/'+appFile).size/1024).toFixed(1)} KB, css=${(fs.statSync('../docs/'+cssFile).size/1024).toFixed(1)} KB, plan=${(fs.statSync('../docs/'+planFile).size/1024).toFixed(1)} KB, walk=${(walkGz.length/1024).toFixed(1)} KB, model=${(packedModel.length/1048576).toFixed(2)} MB, url=${builtUrl}`)
}else{
 const app=esbuild.buildSync({entryPoints:['main.js'],loader:{'.mp3':'binary'},bundle:true,minify:true,write:false,target:'es2022'}).outputFiles[0].text
 fs.writeFileSync(output,htmlTpl.replace('<!--HEAD_PRELOAD-->',()=>preload).replace(/(boy|girl|baby)\.webp/g,file=>'data:image/webp;base64,'+fs.readFileSync(file).toString('base64')).replace('/*CSS*/',()=>read('style.css')).replace('/*APP*/',()=>`${config}const plan=${read(dir+'plan.json')},dataGLB=${model},modelBytes=${modelBytes},mask='${pack('walk.bin')}';\n${app.replaceAll('</script','<\\/script')}`).replace('LICENSE_HERE',()=>read('node_modules/three/LICENSE')))
 console.log(`Built ${output} (${(fs.statSync(output).size/1024).toFixed(1)} KB), model=${(packedModel.length/1048576).toFixed(2)} MB`)
}
})().catch(e=>{console.error(e);process.exit(1)})

