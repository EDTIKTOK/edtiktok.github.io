"use strict";
const CACHE="ed-tiktok-pwa-shell-v4";
const SHELL=[
  "./app.html",
  "./upload-support.js",
  "./app-i18n.js",
  "./upload-status-i18n.js",
  "./privacy-i18n.js",
  "./favicon.ico",
  "./favicon.png",
  "./favicon-32x32.png",
  "./android-chrome-192x192.png",
  "./android-chrome-512x512.png",
  "./apple-touch-icon.png",
  "./site.webmanifest"
];
self.addEventListener("install",event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=="GET"||url.origin!==self.location.origin||url.pathname.includes("/browser-check")||url.pathname.includes("/support-message")||url.pathname.includes("/upload"))return;
  if(request.mode==="navigate"){
    event.respondWith(fetch(request,{cache:"no-store"}).then(response=>{
      if(response.ok){const clone=response.clone();caches.open(CACHE).then(cache=>cache.put("./app.html",clone))}
      return response;
    }).catch(()=>caches.match("./app.html")));
    return;
  }
  if(SHELL.some(path=>new URL(path,self.location).pathname===url.pathname)){
    event.respondWith(caches.match(request).then(cached=>cached||fetch(request).then(response=>{
      if(response.ok){const clone=response.clone();caches.open(CACHE).then(cache=>cache.put(request,clone))}
      return response;
    })));
  }
});
