import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8')
const pom = read('apps/api/pom.xml')

test('API and root package use the same release version',()=>{
  const version = pom.match(/<artifactId>dokan_ghor<\/artifactId>\s*<version>([^<]+)/)?.[1]
  assert.equal(version,JSON.parse(read('package.json')).version)
})

test('Docker copies the JAR produced by Maven',()=>{
  const name = pom.match(/<finalName>([^<]+)/)?.[1]
  assert.ok(name)
  assert.ok(read('Dockerfile').split(/\r?\n/).includes(
    'COPY --from=api /api/target/'+name+'.jar app.jar'))
})

test('production and preview use JavaScript entry points',async()=>{
  const {page}=await import('../apps/web/pages.mjs')
  for(const path of ['/','/store']){
    assert.match(page(path,'/assets/boot.js'),/src="\/assets\/boot\.js"/)
  }
  assert.match(read('apps/web/src/boot.js'),/import\("\.\/main\.js"\)/)
  const {readdirSync}=await import('node:fs')
  function check(dir){
    for(const entry of readdirSync(dir,{withFileTypes:true})){
      if(['.git','node_modules','target'].includes(entry.name))continue
      const item=dir+'/'+entry.name
      if(entry.isDirectory())check(item)
      else assert.doesNotMatch(item,/\.html?$/i)
    }
  }
  check('.')
})
