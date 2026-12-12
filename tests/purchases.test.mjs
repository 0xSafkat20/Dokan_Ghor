import test from "node:test"
import assert from "node:assert/strict"
import {invoicePage,invoiceMoney} from "../apps/web/src/purchases.ts"
const row={supplier:"A",invoice:"1",sku:"S",name:"Bag",received:"2026-01-01",qty:2,cost:1005}
test("combine invoice lines without mixing suppliers or losing poisha",()=>{
  const {items}=invoicePage([row,{...row,sku:"M",qty:1},{...row,supplier:"B"}])
  assert.equal(items.length,2)
  assert.equal(items[0].qty,3)
  assert.equal(invoiceMoney(items[0].total),"BDT 30.15")
  assert.equal(items[1].total,2010n)
})
test("page boundary preserves the complete 25th invoice",()=>{
  const rows=Array.from({length:25},(_,i)=>({...row,invoice:String(i)}))
  rows.push({...rows[24],sku:"M"})
  assert.equal(invoicePage(rows).more,false)
  const page=invoicePage([...rows,{...row,invoice:"next"}])
  assert.equal(page.more,true)
  assert.equal(page.items.length,25)
  assert.equal(page.items[24].total,4020n)
})

import {balance} from "../apps/web/src/purchases.ts"
test("subtract both payments and returns and retain supplier credit",()=>{
 assert.equal(balance({purchased:"5000000",paid:"3000000",returned:"500000"}),1500000n)
 assert.equal(invoiceMoney(balance({purchased:"100",paid:"100",returned:"1"})),"-BDT 0.01")
})
