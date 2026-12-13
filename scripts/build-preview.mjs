import {renderPage} from '../preview/index.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'

export async function bundle(){
  const html=renderPage()
  const [css,js]=await Promise.all(['style.css','app.js'].map(name=>
    readFile(new URL('../preview/'+name,import.meta.url),'utf8')))
  return html.replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+css+'</style>')
    .replace('<script src="./app.js"></script>',()=>'<script>'+js+'</script>')
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const page=await bundle()
  const source=`const {createServer}=require("node:http")
const page=${JSON.stringify(page)}
const server=createServer((req,res)=>{
  if(req.url.split("?")[0]!=="/")return res.writeHead(404).end()
  res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"})
  res.end(page)
})
server.listen(Number(process.env.PORT||5180),"127.0.0.1",()=>console.log("http://127.0.0.1:"+server.address().port+"/"))
`
  await writeFile(new URL('../Dokan_Ghor-Preview.js',import.meta.url),source)
  console.log('Built Dokan_Ghor standalone preview')
}
