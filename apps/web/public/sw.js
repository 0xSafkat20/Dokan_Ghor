// Never cache shop records or credentials.
self.addEventListener("fetch", event=>{
  if(event.request.mode==="navigate")event.respondWith(fetch(event.request).catch(()=>
    new Response("Offline. Reconnect and reload before using the shop.",{status:503,headers:{"Content-Type":"text/plain"}})))
})
