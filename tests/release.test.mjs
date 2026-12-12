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
