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

import {drawerDifference} from "../apps/web/src/money.ts"
test("closing preview compares the physical count in integer poisha",()=>{
  assert.equal(drawerDifference("1450.24",145025),-1)
  assert.equal(drawerDifference("1450.25",145025),0)
  assert.equal(drawerDifference("1450.26",145025),1)
  assert.equal(drawerDifference("0",0),0)
  assert.equal(drawerDifference("500",undefined),undefined)
  for(const value of ["","12.","-1","10.123"])assert.equal(drawerDifference(value,0),undefined)
})
