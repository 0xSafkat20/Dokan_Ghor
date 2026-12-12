import test from 'node:test'
import assert from 'node:assert/strict'
import {products,pages,adjust,sale,net} from './src/shop.js'
import {mobile} from './src/phone.js'
test('14 distinct pages',()=>assert.equal(new Set(pages).size,14))
test('cart respects stock',()=>assert.equal(adjust(products,1,5)[1].n,2))
test('cash checkout and refund',()=>{
 const cart=adjust(products,0,2)
 assert.equal(sale(cart,'1699'),null)
 const order=sale(cart,'2000')
 assert.equal(order.change,30000)
 assert.equal(net([order]),170000)
 order.lines[0].returned='Restocked'
 assert.equal(net([order]),85000)
})
test('customer phone',()=>assert.equal(mobile('01700 000000'),'+8801700000000'))
