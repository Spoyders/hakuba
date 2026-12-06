const CACHE="hakuba-5ee81cb7bd97", CORE=["app.js", "img/meat-beefMince.webp", "img/meat-beefSlices.webp", "img/meat-chickenBreast.webp", "img/meat-chickenMince.webp", "img/meat-chickenThigh.webp", "img/meat-porkLoin.webp", "img/produce-apple.webp", "img/produce-banana.webp", "img/produce-cabbage.webp", "img/produce-carrot.webp", "img/produce-cucumber.webp", "img/produce-edamame.webp", "img/produce-ginger.webp", "img/produce-kabocha.webp", "img/produce-lemon.webp", "img/produce-mandarin.webp", "img/produce-mushroom.webp", "img/produce-onion.webp", "img/produce-pepper.webp", "img/produce-potato.webp", "img/produce-spinach.webp", "img/produce-springOnion.webp", "img/produce-sweetPotato.webp", "img/produce-tomato.webp", "index.html", "ingredients.js", "meals.js", "meat.js", "produce.js", "recipes.js", "style.css"];
self.addEventListener("install",event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);await cache.addAll(CORE.map(path => new Request(new URL(path, self.registration.scope), {cache: "reload"})));await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith("hakuba-")&&name!==CACHE)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener("fetch",event=>{
  const req=event.request;
  if(req.method!=="GET")return;
  const url=new URL(req.url);
  if(url.origin===self.location.origin){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      const key=req.mode==="navigate"?new URL("index.html",self.registration.scope).href:req;
      return await cache.match(key)||await fetch(req);
    })());return;
  }
  if(req.destination==="image"){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE),stored=await cache.match(req);
      if(stored)return stored;
      const res=await fetch(req);
      if(res.ok||res.type==="opaque"){try{await cache.put(req,res.clone());}catch{}}
      return res;
    })());
  }
});
