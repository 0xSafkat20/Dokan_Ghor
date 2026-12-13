// Build only a static, read-only demo. No application credentials or real APIs.
import {readFileSync,writeFileSync,mkdirSync,cpSync} from "node:fs"
import {join,resolve} from "node:path"
import {fileURLToPath} from "node:url"
const root=fileURLToPath(new URL(".",import.meta.url))
const dest=resolve(process.argv[2]||"review-dist")
if(dest===resolve(root,"dist"))throw Error("Choose a separate preview directory.")
mkdirSync(dest,{recursive:true})
cpSync(join(root,"dist"),dest,{recursive:true})
const preview=readFileSync(join(root,"preview.mjs"),"utf8")
const fixture=preview.slice(preview.indexOf("const date="),preview.indexOf("const banner="))
const js=`(()=>{
${fixture}
window.fetch=async (path,options={})=>{
 const url=new URL(path,location.href)
 if(!url.pathname.startsWith("/api/v1/")||options.method&&options.method!=="GET")return new Response(null,{status:405})
 const key=url.pathname.slice(8)
 if(key==="units"){
   const units=stock.map((p,i)=>({...p,code:1001+i,token:"demo-"+i,status:"AVAILABLE",received:day(1),last_print_revision:null}))
   return Response.json(units.filter(u=>["sku","code"].every(k=>!url.searchParams.has(k)||String(u[k])===url.searchParams.get(k))))
 }
 return Response.json(Object.hasOwn(data,key)?data[key]:[])
}
})()`
writeFileSync(join(dest,"preview.js"),js)
for(const file of ["index.html","store.html"]){
 const path=join(dest,file)
 const html=readFileSync(path,"utf8").replace("<head>",'<head><script src="/preview.js"></script>').replace("<body>",file==="store.html"?'<body><div style="text-align:center;padding:8px;font:13px system-ui;background:#eeeafe">Sample catalogue · Orders disabled · <a href="/">Back to dashboard</a></div>':'<body>')
 writeFileSync(path,html)
}
const login=readFileSync(join(root,"../api/src/main/java/bd/dokan_ghor/LoginPage.java"),"utf8").split('"""')[1]
writeFileSync(join(dest,"login.html"),login.replace("ERROR_NOTICE",'<p>Read-only demo · <a href="/">Open dashboard</a></p>').replace(/<input /g,"<input disabled ").replace("<button>","<button disabled>"))

