import {readFileSync,writeFileSync,readdirSync} from "node:fs"
import {join} from "node:path"
import {page} from "./pages.mjs"
const dir=process.argv[2],out=process.argv[3]
if(!dir||!out?.endsWith(".js")) throw Error("Usage: node offline-review.mjs review-dist demo.js")
const assets={}
const types={js:"text/javascript",css:"text/css",svg:"image/svg+xml",webmanifest:"application/manifest+json"}
for(const file of ["preview.js","shop.svg","app.webmanifest",...readdirSync(join(dir,"assets")).map(f=>"assets/"+f)]){
  const type=types[file.split(".").pop()]
  if(type)assets["/"+file]=[type,readFileSync(join(dir,file),"base64")]
}
if(!assets["/assets/boot.js"])throw Error("Rebuild the web application first")
const login=readFileSync(new URL("../api/src/main/java/bd/dokan_ghor/LoginPage.java",import.meta.url),"utf8").split('"""')[1]
  .replace("ERROR_NOTICE",'<p>Read-only demo · <a href="/">Open dashboard</a></p>').replace(/<input /g,"<input disabled ").replace("<button>","<button disabled>")
function start(page,assets,login){
 const server=require("node:http").createServer((req,res)=>{
   const path=req.url.split("?")[0]
   if(!["GET","HEAD"].includes(req.method))return res.writeHead(405).end()
   if(Object.hasOwn(assets,path)){
     const [type,data]=assets[path]
     return res.writeHead(200,{"Content-Type":type}).end(Buffer.from(data,"base64"))
   }
   if(!["/","/store","/login"].includes(path))return res.writeHead(404).end()
   const body=path==="/login"?login:page(path,"/assets/boot.js",true).replace("</head>",'<script src="/preview.js"></script></head>')
   res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"}).end(body)
 })
 server.listen(Number(process.env.PORT||5197),"127.0.0.1",()=>console.log("http://127.0.0.1:"+server.address().port+"/"))
}
writeFileSync(out,"("+start.toString()+")("+page.toString()+","+JSON.stringify(assets)+","+JSON.stringify(login)+")")
