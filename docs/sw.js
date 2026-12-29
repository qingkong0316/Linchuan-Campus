const MODEL_CACHE='linchuan-campus-v4'
const PAGE_CACHE='linchuan-page-v11'
const HASHED_RE=/\/(app|style|plan|walk)\.[a-f0-9]{8}\.(js|css|json|bin)$/i
const MEDIA_RE=/\/(boy|girl|baby)\.webp$/i
self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',e=>{
 e.waitUntil((async()=>{
  const keys=await caches.keys()
  await Promise.all(keys.filter(k=>k!==MODEL_CACHE&&k!==PAGE_CACHE).map(k=>caches.delete(k)))
  await self.clients.claim()
 })())
})
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET')return
 const url=new URL(req.url)
 if(url.origin!==self.location.origin)return
 if(url.pathname.endsWith('/campus.bin')){
  e.respondWith((async()=>{
   const cache=await caches.open(MODEL_CACHE)
   const hit=await cache.match(req.url)
   if(hit)return hit
   const res=await fetch(req)
   if(res.ok){
    const copy=res.clone()
    e.waitUntil((async()=>{
     const keys=await cache.keys()
     await Promise.all(keys.filter(k=>k.url.includes('campus.bin')&&k.url!==req.url).map(k=>cache.delete(k)))
     await cache.put(req.url,copy)
    })())
   }
   return res
  })())
  return
 }
 if(HASHED_RE.test(url.pathname)||MEDIA_RE.test(url.pathname)){
  e.respondWith((async()=>{
   const cache=await caches.open(PAGE_CACHE)
   const hit=await cache.match(req.url)
   if(hit)return hit
   const res=await fetch(req)
   if(res.ok)cache.put(req.url,res.clone()).catch(()=>{})
   return res
  })())
  return
 }
 if(req.mode==='navigate'||url.pathname.endsWith('/')||url.pathname.endsWith('/index.html')){
  const key=new URL('./',self.location).href
  e.respondWith((async()=>{
   const cache=await caches.open(PAGE_CACHE)
   try{
    const res=await fetch(req)
    if(res.ok){
     cache.put(key,res.clone()).catch(()=>{})
     return res
    }
    return (await cache.match(key))||res
   }catch(err){
    const hit=await cache.match(key)
    if(hit)return hit
    throw err
   }
  })())
 }
})
