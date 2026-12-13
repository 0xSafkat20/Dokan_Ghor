// Run only against a disposable local database on a dedicated integration port.
import assert from "node:assert/strict"
import {csv} from "../apps/web/src/reports.ts"
import {randomUUID} from "node:crypto"
const origin="http://127.0.0.1:5194"
const apiOnly=process.argv.includes("--api-only")
if(apiOnly) console.log("API-only check. React page availability is not tested.")
const password=process.env.DG_CHECK_PASSWORD
assert.ok(password,"Provide DG_CHECK_PASSWORD for a disposable integration database")
async function login(username,password){
 let cookie="",csrf=""
 async function send(path,method="GET",body,status=200){
  const headers={cookie}
  if(csrf)headers["X-CSRF-TOKEN"]=csrf
  if(body&&!(body instanceof URLSearchParams)){
   headers["Content-Type"]="application/json"
   body=JSON.stringify(body)
  }
  const r=await fetch(origin+path,{method,body,headers,redirect:"manual"})
  cookie=r.headers.getSetCookie().find(s=>s.startsWith("JSESSIONID="))?.split(";")[0]||cookie
  assert.equal(r.status,status,method+" "+path+" returned "+r.status)
  const text=await r.text()
  return text&&r.headers.get("content-type")?.includes("application/json")?JSON.parse(text):text
 }
 const page=await send("/login")
 const _csrf=page.match(/name="_csrf" value="([^"]+)"/)[1]
 await send("/login","POST",new URLSearchParams({username,password,_csrf}),302)
 if(!apiOnly) {
   const page=await send("/")
   assert.match(page,/id="root"/)
   assert.match(page,/assets\/boot\.js/)
 }
 const api=(path,...args)=>send("/api/v1/"+path,...args)
 const session=await api("session")
 assert.equal(session.user,username)
 csrf=session.csrf
 return api
}
if(!apiOnly){
 const storefront=await fetch(origin+"/store")
 assert.equal(storefront.status,200)
 assert.match(await storefront.text(),/assets\/boot\.js/)
 const legacy=await fetch(origin+"/store.html")
 assert.equal(legacy.url,origin+"/store")
 const entry=await fetch(origin+"/assets/boot.js")
 assert.equal(entry.status,200)
 assert.match(await entry.text(),/import\(/)
}
const owner=await login("admin",password)
const {day}=await owner("dashboard"),month=day.slice(0,7)
const report=k=>"team/reports/"+k+"?month="+month
if(process.argv.includes("--verify-recovery")){
 const stock=await owner("stock")
 const item=stock.find(p=>p.photographed)
 assert.ok(item)
 assert.deepEqual([item.owned,item.held,item.qty],[1,1,0])
 const held=(await owner("orders")).find(o=>o.state==="CONFIRMED"&&o.items.includes(item.sku))
 assert.ok(held?.held)
 assert.equal((await owner("units?code="+held.held))[0].status,"RESERVED")
 const photo=await fetch(origin+"/api/v1/store/photo/"+item.sku)
 assert.equal(photo.status,200)
 assert.ok((await photo.arrayBuffer()).byteLength>0)
 const totals=await owner("returns/today")
 assert.deepEqual([totals.days[0].counted,totals.days[0].variance],[145025,0])
 console.log("Restored owner login, photo, reservation and closed drawer verified")
 process.exit(0)
}
if(process.env.DG_VERIFY_RESTART||process.argv.includes("--verify-restart-only")){
 const existing=await owner(report("sales"))
 assert.ok(existing.some(s=>s.cashier.startsWith("seller_")&&s.notes==="Local test"&&s.net===85000))
 console.log("Previous checkout survived app restart")
 if(process.argv.includes("--verify-restart-only"))process.exit(0)
}
const tag=randomUUID().slice(0,8),seller="seller_"+tag,sku="BAG-"+tag.toUpperCase(),pass=randomUUID()
await owner("team","POST",{login:seller,password:pass,sell:true,orders:true,print:false})
const staff=await login(seller,pass)
for(const path of ["team",report("employees"),report("customers"),"receipts/suppliers","returns/today"])
 await staff(path,"GET",undefined,403)
await owner("team/"+seller+"/profile","PUT",{name:"Test Seller",address:"Dhaka",email:"",phone:"01700000000",designation:"Sales",emergency:"Test contact",shift_start:"00:00",revision:0})
await owner("team/"+seller+"/terms","PUT",{period:month+"-01",salary:1500000,target:500000,rate:500,revision:0})
await owner("team/"+seller+"/attendance","PUT",{day,status:"Present"})
await owner("receipts","POST",{id:randomUUID(),sku,name:"Test bag",category:"Bags",size:"M",colour:"Olive",profit:35000,cost:50000,price:85000,reorder:1,qty:2,supplier:"Test supplier",invoice:tag,received:day,notes:""},201)
const detail="team/products/"+sku
await staff(detail,"PUT",{size:"L",colour:"Blue"},403)
await owner(detail,"PUT",{size:"M",colour:"Olive"})
const garment=(await staff("stock")).find(p=>p.sku===sku)
assert.equal(garment.size,"M")
assert.equal(garment.colour,"Olive")
assert.equal(garment.profit,undefined)
assert.equal(garment.cost,undefined)
assert.equal(garment.valuation,undefined)
const buyer=await staff("customers","POST",{name:"Customer "+tag,phone:"01700000001",address:"Dhaka",email:""})
const [unit]=await staff("units?sku="+sku)
const closeDay=process.argv.includes("--close-day")
const opening=closeDay?50025:0
if(!(await owner("dashboard")).drawer)await owner("returns/open","POST",{day,cash:opening})
const order={id:randomUUID(),customerId:buyer.id,tendered:100000,source:"Facebook",delivery:5000,notes:"Local test",items:[{token:unit.token,revision:unit.revision}]}
const receipt=await staff("sales","POST",order)
assert.equal(receipt.change_due,10000)
assert.equal(receipt.cashier,seller)
assert.equal((await staff("sales","POST",order)).number,receipt.number)
assert.equal((await staff("stock")).find(p=>p.sku===sku).qty,1)
assert.equal((await staff("dashboard")).month_net,85000)
assert.equal((await owner("customers/"+buyer.id+"/sales"))[0].total,85000)
for(const [kind,field,match] of [["employees","login",seller],["customers","id",buyer.id],["sales","cashier",seller]]){
 const rows=(await owner(report(kind))).filter(r=>r[field]===match)
 assert.equal(rows.length,1)
 assert.equal(rows[0].net,85000)
 if(kind==="employees"){
  assert.equal(rows[0].commission,4250)
  assert.match(rows[0].attendance,/Present/)
 }
 const file=csv(kind,rows,month)
 assert.ok(file.includes(match)&&file.includes("850.00")&&!file.includes("NaN"))
}
for(const path of ["returns/today","analytics?start="+day+"&end="+day,"receipts/purchases","receipts/suppliers","prices/"+sku,"orders","team/events"])await owner(path)
const [remaining]=await staff("units?sku="+sku)
assert.equal((await staff("units?code="+remaining.code))[0].token,remaining.token)
await owner("prices/"+sku,"PATCH",{revision:0,price:90000,reason:"Test price"})
await owner("print-jobs/"+sku,"POST",{revision:1,tokens:[remaining.token],reason:"Test print"})
await owner("team/listing/"+sku+"?publish=true","POST")
const catalog=await fetch(origin+"/api/v1/store")
const {products,csrf}=await catalog.json()
const listing=products.find(p=>p.sku===sku)
assert.equal(listing.price,90000)
for(const field of ["cost","profit","valuation","token","held","owned"])assert.equal(field in listing,false)
async function checkStock(free,held,owned){
 const item=(await staff("stock")).find(p=>p.sku===sku)
 assert.deepEqual([item.qty,item.held,item.owned],[free,held,owned])
 const response=await fetch(origin+"/api/v1/store")
 assert.equal(response.status,200)
 const visible=(await response.json()).products.find(p=>p.sku===sku)
 if(free)assert.equal(visible.qty,free)
 else assert.equal(visible,undefined)
}
async function reserveOne(handler=staff){
 const id=randomUUID()
 const request=await fetch(origin+"/api/v1/store",{
  method:"POST",
  headers:{"Content-Type":"application/json","X-CSRF-TOKEN":csrf,cookie:catalog.headers.getSetCookie()[0].split(";")[0]},
  body:JSON.stringify({id,buyer:"Store buyer",phone:"01700000002",address:"Dhaka",lines:[{sku,qty:1,price:90000}]})
 })
 assert.equal(request.status,200)
 await checkStock(1,0,1)
 await handler("orders/"+id,"POST",{action:"CONFIRMED"})
 await checkStock(0,1,1)
 return id
}
const cancelled=await reserveOne()
await staff("orders/"+cancelled,"POST",{action:"CANCELLED"})
await checkStock(1,0,1)
assert.equal((await staff("dashboard")).month_net,85000)
const id=await reserveOne()
assert.equal((await staff("units?code="+remaining.code))[0].status,"RESERVED")
assert.equal((await staff("orders/"+id,"POST",{action:"PAID",codes:(await staff("orders")).find(o=>o.id===id).held.split(",").map(Number)})).cashier,seller)
assert.equal((await staff("dashboard")).month_net,175000)
await checkStock(0,0,0)
console.log("Verified public availability and free, reserved and owned counts through payment")
const workforce="workforce?period="+month+"-01"
const tomorrow=new Date(Date.parse(day)+86400000).toISOString().slice(0,10)
const following=new Date(Date.parse(day)+172800000).toISOString().slice(0,10)
const viewer=await staff(workforce)
assert.deepEqual(viewer.pay.map(p=>p.login),[seller])
assert.equal(viewer.pay[0].commission,8750)
assert.equal((await staff("dashboard")).profile[0].commission_bp,500)
assert.ok(viewer.pay[0].shift_start.startsWith("00:00"))
await staff("workforce/clock/in","POST",{})
await staff("workforce/clock/in","POST",{},409)
await staff("workforce/clock/out","POST",{})
assert.ok((await staff(workforce)).days[0].clock_out)
const leave={starts:tomorrow,ends:following,reason:"Test leave"}
await staff("workforce/leave","POST",leave)
await staff("workforce/leave","POST",leave,409)
assert.ok((await owner("dashboard")).leave_pending>0)
const ticket=(await staff(workforce)).leave[0]
const decision="team/leave/"+ticket.id+"?approve=true"
await staff(decision,"POST",{},403)
await owner(decision,"POST",{})
await owner(decision,"POST",{},409)
const approved=await staff("workforce?period="+tomorrow.slice(0,7)+"-01")
assert.equal(approved.days.find(d=>d.day===tomorrow).status,"Leave")
const last=new Date(Date.parse(month+"-01")-86400000).toISOString().slice(0,7)+"-01"
const terms={period:last,salary:100000,rate:0,target:0,revision:0}
await owner("team/"+seller+"/terms","PUT",terms)
const pay="team/payroll/"+seller
const entries={period:last,bonus:5000,deduction:1000,advance:12000,memo:"Test",revision:1,expected:92000,paid:false}
await staff(pay,"PUT",entries,403)
await owner(pay,"PUT",entries)
await owner(pay,"PUT",entries,409)
await owner(pay,"PUT",{...entries,paid:true,revision:2})
await owner(pay,"PUT",{...entries,revision:3},409)
await owner("team/"+seller+"/terms","PUT",{...terms,revision:3},409)
assert.ok((await staff("workforce?period="+last)).pay[0].paid_at)
const expenses=(await owner("analytics?start="+day+"&end="+day)).expenses.filter(e=>e.payroll&&e.description.endsWith("/ "+seller))
assert.equal(expenses.length,1)
assert.equal(expenses[0].amount,92000)
if(closeDay){
 await owner("analytics/expenses","POST",{id:randomUUID(),day,description:"External salary advance "+tag,amount:12000})
 const before=await owner("returns/today")
 assert.deepEqual([before.gross,before.refunds,before.net],[175000,0,180000])
 const refund={id:randomUUID(),receipt:receipt.number,code:unit.code,disposition:"AVAILABLE",reason:"Size return"}
 assert.equal((await owner("returns","POST",refund)).amount,85000)
 assert.equal((await owner("returns","POST",refund)).replay,true)
 const expected=opening+85000+5000+90000-85000
 const totals=await owner("returns/today")
 assert.deepEqual([totals.gross,totals.refunds,totals.net,totals.gross_profit],[175000,85000,95000,40000])
 await owner("returns/close","POST",{day,cash:expected,expected:opening+before.net},409)
 for(const delta of [-1,1,0]){
  const snapshot=await owner("returns/counts","POST",{id:randomUUID(),opening,counted:expected+delta})
  assert.equal(snapshot.variance,delta)
 }
 const close={day,cash:expected,expected}
 await staff("returns/close","POST",close,403)
 assert.deepEqual(await owner("returns/close","POST",close),{expected,variance:0})
 await owner("returns/close","POST",close,409)
 assert.equal((await owner("returns/today")).days[0].variance,0)
 console.log("Verified opening, delivery, refund retry, external payroll, stale close and one-poisha differences")
 if(process.argv.includes("--seed-recovery")){
  assert.ok(process.env.DG_FIXTURE_PHOTO)
  await owner(detail,"PUT",{size:"M",colour:"Olive",photo:process.env.DG_FIXTURE_PHOTO})
  await reserveOne(owner)
  await owner("receipts","POST",{id:randomUUID(),sku:"FREE-"+tag.toUpperCase(),name:"Test shirt",category:"Apparel",size:"L",colour:"Blue",cost:40000,price:75000,reorder:1,qty:1,supplier:"Test supplier",invoice:tag+"2",received:day,notes:""},201)
 }
}
await owner("analytics/expenses/"+expenses[0].id+"/void","POST",{reason:"Locked payroll"},409)
console.log("Verified personal payroll, check-in/out, leave decisions, payment and stale-write protection")
await owner("team/"+seller,"PATCH",{version:0,active:false,print:false,sell:false,orders:false})
await staff("session","GET",undefined,401)
console.log("Verified login, staff permissions, inventory, checkout, totals, three CSV exports and session revocation")
