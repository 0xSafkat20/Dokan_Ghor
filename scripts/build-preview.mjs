import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'

export async function bundle(){
  const [html,css,js]=await Promise.all(['index.html','style.css','app.js'].map(name=>
    readFile(new URL('../preview/'+name,import.meta.url),'utf8')))
  return html.replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+css+'</style>')
    .replace('<script src="./app.js"></script>',()=>'<script>'+js+'</script>')
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  await writeFile(new URL('../Dokan_Ghor-Preview.html',import.meta.url),await bundle())
  console.log('Built Dokan_Ghor standalone preview')
}
