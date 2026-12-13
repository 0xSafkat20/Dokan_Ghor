import test from 'node:test'
import assert from 'node:assert/strict'
import {csv} from '../apps/web/src/reports.ts'
test('monthly staff CSV quotes multiline addresses and keeps private fields out',()=>{
 const out=csv('employees',[{login:'rafi',full_name:'রাফি',phone:'+8801700000000',address:'House "A", Dhaka\nFloor 3',password_hash:'SECRET',revision:8,gross:101,refunds:200,net:-99}],'2026-12')
 assert.ok(out.startsWith('\uFEFFperiod,'))
 assert.ok(out.includes('রাফি'))
 assert.ok(out.includes('"House ""A"", Dhaka\nFloor 3"'))
 assert.ok(out.includes("'+8801700000000"))
 assert.ok(out.endsWith('1.01,2.00,-0.99\r\n'))
 assert.doesNotMatch(out,/SECRET|revision/)
})
test('customer CSV escapes formulas and keeps headers for an empty month',()=>{
 assert.ok(csv('customers',[{name:'  =1+1',gross:0,net:0,refunds:0}],'2026-12').includes("'  =1+1"))
 assert.equal(csv('customers',[],'2026-12').split('\r\n').length,2)
})
