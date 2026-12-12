import test from "node:test"
import assert from "node:assert/strict"
import {mobile} from "../apps/web/src/phone.ts"
test("Bangladesh mobile formats map to one lookup key",()=>{
  for(const n of ["01700 000000","+8801700000000","8801700000000","০১৭০০-০০০০০০"])assert.equal(mobile(n),"+8801700000000")
})
test("invalid phone numbers are rejected",()=>{
  for(const n of ["","01200000000","0170000000","017000000000","a01700000000"])assert.throws(()=>mobile(n))
})
