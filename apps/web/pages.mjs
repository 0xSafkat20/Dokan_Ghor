// Vite dev and preview serve documents in memory. The production JAR
// supplies the same mount point from its Spring routes.
export function page(path, entry, demo=false) {
  const store=path==="/store"
  return `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="manifest" href="/app.webmanifest"><meta name="theme-color" content="#112f24">
<title>Dokan Ghor | ${store?"Shop":"Retail workspace"}</title></head>
<body>${demo&&store?'<p style="text-align:center">Demo · Orders disabled · <a href="/">Dashboard</a></p>':""}
<div id="root"></div><script type="module" src="${entry}"></script></body></html>`
}

function middleware(entry,demo) {
  return (req,res,next)=>{
    const path=req.url.split("?")[0]
    if(!["GET","HEAD"].includes(req.method))return next()
    if(path==="/store.html"||path==="/index.html"){
      res.writeHead(302,{Location:path==="/store.html"?"/store":"/"})
      return res.end()
    }
    if(path!=="/"&&path!=="/store")return next()
    res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"})
    res.end(page(path,entry,demo))
  }
}

export function pages(demo=false){
  return {
    name:"javascript-pages",
    configureServer(server){server.middlewares.use(middleware("/src/boot.js",demo))},
    configurePreviewServer(server){server.middlewares.use(middleware("/assets/boot.js",demo))}
  }
}
