import test from "node:test"
import assert from "node:assert/strict"
import {changePayload,tagState} from "../apps/web/src/pricing.ts"
test("price preserves exact poisha and original revision",()=>{
  assert.deepEqual(changePayload("849.99",85000,4,"  Sale  "),{price:84999,revision:4,reason:"Sale"})
})
test("reject unchanged, zero or missing reason",()=>{
  for(const s of ["850","0","-5","1.555"]) assert.throws(()=>changePayload(s,85000,0,"Test"))
  assert.throws(()=>changePayload("900",85000,0," "))
})
test("old revision stays stale even when the retail price later returns to its old amount",()=>{
  assert.match(tagState({revision:2,last_print_revision:0}),/replace/)
  assert.equal(tagState({revision:0,last_print_revision:0}),"Print requested")
  assert.equal(tagState({revision:1,last_print_revision:null}),"No print record")
})
