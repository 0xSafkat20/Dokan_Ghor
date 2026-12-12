import {createServer} from 'node:http'
import {bundle} from './build-preview.mjs'

const port = Number(process.env.PORT || 5180)
export async function serve(req,res){
  if (!['GET','HEAD'].includes(req.method) || req.url.split('?')[0] !== '/') {
    res.writeHead(404).end()
    return
  }
  try {
    const html = await bundle()
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
    res.end(html)
  } catch {
    res.writeHead(500).end('Missing preview sources. Extract the entire project before starting.')
  }
}
if(process.argv[1] && (await import('node:url')).pathToFileURL(process.argv[1]).href===import.meta.url){
  function listen(candidate){
    const server=createServer(serve)
    server.once('error',err=>{
      if(err.code==='EADDRINUSE' && candidate<Math.min(port+10,65535)){
        console.log('Port '+candidate+' is busy. Trying '+(candidate+1)+'…')
        listen(candidate+1)
        return
      }
      console.error(err.message)
      process.exitCode=1
    })
    server.listen(candidate,'127.0.0.1',()=>console.log('Dokan_Ghor cash demo: http://127.0.0.1:'+server.address().port+'/  |  Ctrl+C to stop'))
  }
  listen(port)
}
