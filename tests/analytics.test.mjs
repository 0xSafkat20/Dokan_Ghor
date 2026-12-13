import test from "node:test"
import assert from "node:assert/strict"
import {dhakaDay,summarize,reportMarkup} from "../apps/web/src/analytics.mjs"
const data={
 activity:[
  {day:"2026-12-06",sku:"B",name:"Bag",qty:2,net:170000,cost:120000,refunds:0},
  {day:"2026-12-08",sku:"B",name:"Bag",qty:-1,net:-85000,cost:-60000,refunds:85000}
 ],
 stock:[{sku:"B",name:"Bag",valuation:120000,qty:2,threshold:2}],
 expenses:[{day:"2026-12-06",amount:5000,description:"<delivery>"}]
}
test("Dhaka reporting midnight",()=>{
 assert.equal(dhakaDay(new Date("2026-12-06T17:59:59Z")),"2026-12-06")
 assert.equal(dhakaDay(new Date("2026-12-06T18:00:00Z")),"2026-12-07")
})
test("expense, partial refund, empty day and inventory threshold",()=>{
 const r=summarize(data,"2026-12-06","2026-12-08","day")
 assert.deepEqual(r.points.map(p=>p[1]),[170000,0,-85000])
 assert.deepEqual([r.net,r.gross,r.spent,r.after,r.value,r.best[0].qty,r.low.length],[85000,25000,5000,20000,120000,1,1])
 assert.match(reportMarkup(r,"day"),/&lt;delivery&gt;/)
})
test("separate refund period leaves current stock unchanged",()=>{
 const r=summarize(data,"2026-12-08","2026-12-08","day")
 assert.deepEqual([r.net,r.refunds,r.gross,r.spent,r.value],[-85000,85000,-25000,0,120000])
 assert.equal(r.best.length,0)
})
test("weekly and monthly totals agree",()=>{
 const r=summarize(data,"2026-12-06","2026-12-08","week")
 assert.deepEqual(r.points,[["2026-11-30",170000],["2026-12-07",-85000]])
 assert.deepEqual(summarize(data,"2026-12-06","2026-12-08","month").points,[["2026-12",85000]])
})
test("reject inverted or overly long periods",()=>{
 assert.throws(()=>summarize(data,"2026-01-02","2026-01-01","day"))
 assert.throws(()=>summarize(data,"2025-01-01","2026-01-02","day"))
})

import {workbook} from "../apps/web/src/analytics.mjs"
test("voided expenses remain visible but no longer reduce profit",()=>{
 const r=summarize({...data,expenses:[{...data.expenses[0],reason:"wrong",actor:"admin"}]},"2026-12-06","2026-12-08","day")
 assert.equal(r.after,r.gross)
 assert.equal(r.spent,0)
 assert.match(reportMarkup(r,"day"),/Voided by admin/)
})
test("Excel XML escapes text and preserves numeric sales",()=>{
 const r=summarize(data,"2026-12-06","2026-12-08","day")
 assert.match(workbook(r),/&lt;delivery&gt;/)
 assert.match(workbook(r),/ss:Type="Number">850</)
})

test("held stock retains cost and triggers a free-stock alert",()=>{
 const r=summarize({...data,stock:[{sku:"A",name:"Shirt",qty:1,held:1,owned:2,threshold:1,valuation:600}]},"2026-12-06","2026-12-08","day")
 assert.deepEqual([r.free,r.held,r.owned,r.value,r.low.length],[1,1,2,600,1])
 assert.match(reportMarkup(r,"day"),/1 free · 1 held · 2 owned/)
})
