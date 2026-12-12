import test from 'node:test'
import assert from 'node:assert/strict'
import {serve} from '../scripts/preview.mjs'
async function request(url){
  const result={writeHead(status){this.status=status;return this},end(body){this.body=body?.toString()}}
  await serve({method:'GET',url},result)
  return result
}
test('preview serves the sample inventory',async()=>{
  const response=await request('/')
  assert.equal(response.status,200)
  assert.match(response.body,/Stock overview/)
  assert.match(response.body,/Sample data/)
})
test('preview does not serve project files',async()=>{
  assert.equal((await request('/.env')).status,404)
})

import vm from 'node:vm'
test('sample cash sale updates stock once and returns change',async()=>{
  const page=await request('/')
  const fields={}
  const document={getElementById(id){return fields[id]??={value:'',innerHTML:'',scrollIntoView(){}}}}
  const context=vm.createContext({document})
  vm.runInContext(page.body.split('<script>')[1].split('</script>')[0],context)
  vm.runInContext('adjust(0,1);adjust(0,1)',context)
  fields.cash.value='1699';fields.cash.oninput()
  assert.equal(fields.pay.disabled,true)
  fields.cash.value='2000';fields.pay.onclick();fields.pay.onclick()
  assert.match(fields.done.innerHTML,/Change ৳300.00/)
  assert.match(fields.rows.innerHTML,/8 pcs/)
  assert.match(fields.stats.innerHTML,/Sales<b>1</)
  assert.equal(fields.pay.disabled,true)
})

test('category and low-stock filters intersect and clear',async()=>{
  const fields={}
  const document={getElementById(id){return fields[id]??={value:'',innerHTML:'',scrollIntoView(){}}}}
  const ctx=vm.createContext({document})
  vm.runInContext((await request('/')).body.split('<script>')[1].split('</script>')[0],ctx)
  fields.cat.value='Bags';fields.low.onclick()
  assert.match(fields.rows.innerHTML,/Canvas tote/)
  assert.doesNotMatch(fields.rows.innerHTML,/Blue backpack/)
  vm.runInContext('clearFilters()',ctx)
  assert.equal(fields.results.textContent,"5 of 5")
})
test('exact cash, receipt history and cart clearing',async()=>{
  const fields={}
  const document={getElementById(id){return fields[id]??={value:'',innerHTML:'',scrollIntoView(){}}}}
  const ctx=vm.createContext({document})
  vm.runInContext((await request('/')).body.split('<script>')[1].split('</script>')[0],ctx)
  vm.runInContext('adjust(0,1)',ctx)
  fields.exact.onclick()
  assert.equal(fields.cash.value,'850.00')
  fields.pay.onclick()
  vm.runInContext('page(true);receipt(0)',ctx)
  assert.match(fields.history.innerHTML,/Sale #1/)
  assert.match(fields.done.innerHTML,/Blue backpack/)
  vm.runInContext('page(false);adjust(1,1)',ctx)
  fields.clear.onclick()
  assert.equal(fields.pay.disabled,true)
  assert.equal(fields.dock.hidden,true)
})
test('customer checkout, shared mobile, history and walk-in reset',async()=>{
  const fields={}
  const document={getElementById(id){return fields[id]??={value:'',innerHTML:'',scrollIntoView(){}}}}
  const ctx=vm.createContext({document})
  vm.runInContext((await request('/')).body.split('<script>')[1].split('</script>')[0],ctx)
  fields.phone.value="০১৭০০০০০০০০"
  vm.runInContext("searchBuyer()",ctx)
  fields.buyerName.value="<Rafi>"
  vm.runInContext("saveBuyer();adjust(0,1)",ctx)
  fields.exact.onclick();fields.pay.onclick()
  assert.match(fields.done.innerHTML,/&lt;Rafi&gt;/)
  assert.equal(fields.buyerLabel.textContent,'Walk-in customer')
  fields.phone.value="+8801700000000"
  vm.runInContext("searchBuyer()",ctx)
  assert.match(fields.buyerResults.innerHTML,/Rafi/)
  vm.runInContext("purchases(0)",ctx)
  assert.match(fields.purchases.innerHTML,/Blue backpack/)
  fields.buyerName.value="Other"
  vm.runInContext("saveBuyer();purchases(1)",ctx)
  assert.match(fields.purchases.innerHTML,/No purchases/)
})
test('partial refunds use sale prices, reject retries and separate damaged units',async()=>{
  const fields={}
  const document={getElementById(id){return fields[id]??={value:'',innerHTML:'',scrollIntoView(){}}}}
  const ctx=vm.createContext({document})
  const run=code=>vm.runInContext(code,ctx)
  run((await request('/')).body.split('<script>')[1].split('</script>')[0])
  run('adjust(0,1);adjust(0,1)')
  fields.exact.onclick();fields.pay.onclick()
  run('page(true);returnsFor(0);stock[0].price=90000')
  assert.equal(run("returnUnit(0,0,'restock','')"),false)
  assert.equal(run("returnUnit(0,0,'restock','Size')"),true)
  assert.equal(run("returnUnit(0,0,'restock','Retry')"),false)
  assert.equal(run("revenue"),85000)
  assert.equal(run("stock[0].qty"),9)
  assert.equal(run("recordCount('100','945')"),true)
  assert.equal(run("counts[0].variance"),-500)
  assert.equal(run("returnUnit(0,1,'damaged','Tear')"),true)
  assert.equal(run("revenue"),0)
  assert.equal(run("stock[0].qty"),9)
  assert.match(fields.history.innerHTML,/Damaged pieces 1/)
  run("adjust(0,1)");fields.exact.onclick();fields.pay.onclick()
  assert.equal(run("revenue"),90000)
})
test("demo reports count sales, returns and independent expenses",async()=>{
 const fields={}
 const document={getElementById(id){return fields[id]??={value:'',innerHTML:'',scrollIntoView(){}}}}
 const ctx=vm.createContext({document})
 const run=code=>vm.runInContext(code,ctx)
 run((await request('/')).body.split('<script>')[1].split('</script>')[0])
 run('adjust(0,1);adjust(0,1)')
 fields.exact.onclick();fields.pay.onclick()
 run("returnUnit(0,0,'restock','Size');demoExpenses.push({day:dhakaDay(),amount:5000,description:'Transport'})")
 assert.equal(run("summarize(demoReport(),dhakaDay(),dhakaDay(),'day').after"),20000)
 assert.equal(run("revenue"),85000)
})
test('Dokan_Ghor demo rejects wrong PIN and supports login and logout',async()=>{
  const {body}=await request('/')
  assert.match(body,/<title>Dokan_Ghor/)
  assert.match(body,/localhost:8080\/login/)
  const fields={}
  const field=id=>fields[id]??={value:'',scrollIntoView(){},showModal(){this.open=true},close(){this.open=false}}
  const context=vm.createContext({document:{getElementById:field,querySelector:field}})
  vm.runInContext(body.split('<script>')[1].split('</script>')[0],context)
  context.openAccount()
  fields.demoName.value='demo'
  fields.demoPin.value='9999'
  context.demoLogin()
  assert.equal(fields.account.open,true)
  assert.equal(fields.accountError.hidden,false)
  fields.demoPin.value='1234'
  context.demoLogin()
  assert.equal(fields.account.open,false)
  assert.equal(fields.accountBtn.textContent,'Log out')
  context.openAccount()
  assert.equal(fields.accountBtn.textContent,'Log in')
})

test('all shop pages appear as individual demo navigation buttons',async()=>{
  const {body}=await request('/')
  const fields={}
  const field=id=>fields[id]??={value:'',innerHTML:'',scrollIntoView(){}}
  const context=vm.createContext({document:{getElementById:field}})
  vm.runInContext(body.split('<script>')[1].split('</script>')[0],context)
  const nav=fields.pageNav.innerHTML
  for(const label of ['Checkout','Inventory','Price lookup','Customers','Sales history','Returns & drawer','Receive stock','Suppliers','Purchases','Edit prices','QR labels','Analytics','Team','Password']){
    assert.ok(nav.includes('>'+label+'</button>'),label)
  }
  context.visitPage('inventory')
  assert.match(fields.otherPage.innerHTML,/Blue backpack/)
  context.visitPage('sell')
  assert.equal(fields.otherPage.hidden,true)
})
