import test from "node:test"
import assert from "node:assert/strict"
import {validateLogin,validatePassword} from "../apps/web/src/accounts.ts"
test("personal staff logins only",()=>{
  assert.equal(validateLogin("rafi_01"),"rafi_01")
  for(const value of ["admin","staff","Asha","1rafi","a/b","ab","a".repeat(33)])assert.throws(()=>validateLogin(value))
})
test("password length checks UTF-8 byte limits",()=>{
  assert.equal(validatePassword("অ".repeat(24)).length,24)
  for(const value of ["a".repeat(11)," ".repeat(12),"অ".repeat(25)])assert.throws(()=>validatePassword(value))
})
