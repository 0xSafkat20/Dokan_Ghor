import test from "node:test"
import assert from "node:assert/strict"
import {payment,addUnit} from "../apps/web/src/cart.ts"
const bag={token:"A",price:85000,status:"AVAILABLE"}
test("two distinct bags, exact change in poisha",()=>{
  const cart=addUnit([bag],{...bag,token:"B"})
  assert.deepEqual(payment(cart,200000),{total:170000,change:30000,valid:true})
  assert.equal(payment(cart,169999).valid,false)
})
test("block duplicate scans and sold items",()=>{
  assert.throws(()=>addUnit([bag],bag))
  assert.throws(()=>addUnit([],{...bag,status:"SOLD"}))
  assert.equal(payment([],0).valid,false)
})

test("delivery is collected once and cannot make an empty sale valid",()=>{
 assert.deepEqual(payment([bag],100000,8000),{total:93000,change:7000,valid:true})
 assert.equal(payment([bag],85000,8000).valid,false)
 assert.equal(payment([],8000,8000).valid,false)
})
