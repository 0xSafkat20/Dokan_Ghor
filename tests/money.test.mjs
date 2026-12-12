import test from "node:test"
import assert from "node:assert/strict"
import {poisha,money,today} from "../apps/web/src/money.ts"
test("BDT is exact",()=>{
  assert.equal(poisha("850"),85000)
  assert.equal(poisha("1.2"),120)
  assert.equal(poisha("0.29"),29)
  assert.equal(money(85000),"৳850.00")
})
test("invalid money rejected",()=>{
  for(const s of ["-1","1.333","","1e5","1,000","NaN"]) assert.throws(()=>poisha(s))
})
test("Dhaka local date for HTML input",()=>assert.match(today(),/^\d{4}-\d\d-\d\d$/))
