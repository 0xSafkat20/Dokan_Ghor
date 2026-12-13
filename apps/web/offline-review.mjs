import {build} from "esbuild"
import {readFileSync,writeFileSync} from "node:fs"
import {join} from "node:path"
import {fileURLToPath} from "node:url"
const root=fileURLToPath(new URL(".",import.meta.url))
const dir=process.argv[2],out=process.argv[3]
const html={}
for(const name of ["main","Store"]){
 const result=await build({absWorkingDir:root,entryPoints:[name==="main"?"src/main.js":"src/Store.tsx"],loader:{".js":"jsx"},jsx:"automatic",outdir:"offline",bundle:true,write:false,minify:true,format:"iife",define:{"import.meta.env.DEV":"true","process.env.NODE_ENV":'"production"'}})
 const get=ext=>result.outputFiles.find(x=>x.path.endsWith(ext)).text
 html[name]={css:get(".css"),script:get(".js").replaceAll('"/store.html"','"?screen=store"').replaceAll('"/login.html"','"?screen=login"')}
 new Function(html[name].script)
}
const login=readFileSync(join(dir,"login.html"),"utf8").replace('href="/"','href="?screen=main"').replace('href="/store.html"','href="?screen=store"')
const fixture=readFileSync(join(dir,"preview.js"),"utf8")
const safe=value=>JSON.stringify(value).replaceAll("<","\\u003c")
const script=`
${fixture}
const screenName=new URLSearchParams(location.search).get("screen")
if(screenName==="login"){
 document.open();document.write(${safe(login)});document.close()
}else{
 const pages=${safe(html)}
 const page=screenName==="store"?pages.Store:pages.main
 if(screenName==="store")document.getElementById("info").hidden=false
 const style=document.createElement("style")
 style.textContent=page.css
 document.head.append(style)
 const code=document.createElement("script")
 code.textContent=page.script
 document.body.append(code)
}
`
new Function(script)
writeFileSync(out,'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Dokan Ghor · CRM review</title></head><body><div id="info" hidden style="padding:8px;background:#eeebfc;text-align:center">Demo · Orders disabled · <a href="?screen=main">Dashboard</a></div><div id="root"></div><script>'+script+'</script></body></html>')
