import {defineConfig} from "vite"
function serve(entry){
  return (req,res,next)=>{
    if(req.url.split("?")[0]!=="/")return next()
    res.setHeader("Content-Type","text/html; charset=utf-8")
    res.end(`<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Dokan Ghor · Point of sale</title></head><body><div id="root"></div><script type="module" src="${entry}"></script></body></html>`)
  }
}
export default defineConfig({
  plugins:[{
    name:"pos-page",
    configureServer(server){server.middlewares.use(serve("/src/boot.js"))},
    configurePreviewServer(server){server.middlewares.use(serve("/assets/boot.js"))}
  }],
  build:{rollupOptions:{input:"src/boot.js",output:{entryFileNames:"assets/boot.js"}}}
})
