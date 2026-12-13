import {PGlite} from '@electric-sql/pglite'
import {readFileSync,readdirSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'

const root=new URL('../../apps/api/src/main/',import.meta.url)
const migrations=new URL('resources/db/migration/',root)
const dashboard=readFileSync(new URL('java/bd/dokan_ghor/Dashboard.java',root),'utf8')
const queries=[...dashboard.matchAll(/"""([^"]+)"""/g)].map(match=>{
  let index=0
  return match[1].replaceAll('?',()=>'$'+(++index))
})
test('upgrade retail records and scope Dhaka summaries to the signed-in seller',async t=>{
 const db=new PGlite()
 t.after(()=>db.close())
 const versions=readdirSync(migrations).filter(n=>n.endsWith('.sql')).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))
 for(const file of versions){
   if(file.startsWith('V10_'))await db.exec(`
    INSERT INTO shop_users(login,password_hash,role) VALUES ('rafi','sample','STAFF'),('sami','sample','STAFF');
    INSERT INTO cash_sales(id,cashier,sold_at,total,tendered,payload) VALUES
      (gen_random_uuid(),'rafi','2026-11-30 17:59Z',999,999,'prior'),
      (gen_random_uuid(),'rafi','2026-11-30 18:00Z',500,500,'first'),
      (gen_random_uuid(),'sami','2026-12-12 18:00Z',400,400,'second');
    INSERT INTO variants(sku,name,category,price,reorder_level) VALUES('A','Bag','Bags',500,1);
    INSERT INTO suppliers(name) VALUES('Vendor');
    INSERT INTO receipts(id,sku,supplier,invoice,received,notes,cost,qty,entered_by)
      VALUES(gen_random_uuid(),'A','Vendor','I','2026-11-30','',300,1,'rafi');
    INSERT INTO units(token,receipt_id) SELECT gen_random_uuid(),id FROM receipts;
    INSERT INTO sale_items(sale_id,token,code,sku,name,price,cost,refund_id,returned_at,returned_by,disposition,reason)
      SELECT s.id,u.token,u.code,'A','Bag',500,300,gen_random_uuid(),'2026-12-13 02:00Z','sami','AVAILABLE','test'
      FROM cash_sales s CROSS JOIN units u WHERE s.payload='first';
   `)
   if(file.startsWith('V14_'))await db.exec(`
    UPDATE receipts SET qty=2 WHERE sku='A';
    INSERT INTO units(token,receipt_id) SELECT gen_random_uuid(),id FROM receipts WHERE sku='A';
    INSERT INTO staff_months(login,period,salary,target,commission_bp,paid_at,paid_by,paid_commission,paid_net)
      VALUES ('rafi','2026-11-01',8000,0,0,now(),'sami',0,8000);
    INSERT INTO web_orders(id,buyer,phone,address,state,placed_at) VALUES
      (gen_random_uuid(),'Later','+8801711111112','Dhaka','CONFIRMED','2026-12-02'),
      (gen_random_uuid(),'Earlier','+8801711111113','Dhaka','CONFIRMED','2026-12-01');
    INSERT INTO web_lines SELECT id,'A',CASE WHEN buyer='Earlier' THEN 1 ELSE 2 END,500 FROM web_orders;
   `)
   await db.exec(readFileSync(new URL(file,migrations),'utf8'))
 }
 assert.deepEqual((await db.query('SELECT buyer FROM units JOIN web_orders ON reserved_for=id')).rows,[{buyer:'Earlier'}])
 assert.deepEqual((await db.query("SELECT paid_net,expense_id FROM staff_months WHERE login='rafi'")).rows,[{paid_net:8000,expense_id:null}])
 assert.equal((await db.query('SELECT count(*) AS n FROM sale_items WHERE returned_at IS NOT NULL')).rows[0].n,1)
 for(const source of ['Analytics','Inventory']){
   const java=readFileSync(new URL('java/bd/dokan_ghor/'+source+'.java',root),'utf8')
   const sql=java.split('"""').find(part=>part.includes('AS owned'))
   const [item]=(await db.query(sql)).rows
   assert.deepEqual([item.qty,item.held,item.owned],[1,1,2],source)
   if(source==='Analytics')assert.equal(Number(item.valuation),600)
   else for(const field of ['valuation','cost','profit'])assert.equal(field in item,false,field)
 }
 await t.test('a competing order gets all pieces or none, and released pieces return to the shop',async()=>{
   const store=readFileSync(new URL('java/bd/dokan_ghor/Store.java',root),'utf8')
   const catalog=store.split('"""').find(sql=>sql.includes('WHERE v.published AND'))
   const visible=async()=> (await db.query(catalog)).rows
   const reserve=async()=> (await db.query("SELECT reserve_web_units(id) AS ok FROM web_orders WHERE buyer='Later'")).rows[0].ok
   await db.exec('BEGIN')
   try{
     await db.exec("UPDATE variants SET published=true WHERE sku='A'")
     assert.equal(await reserve(),false)
     const [item]=await visible()
     assert.equal(item.qty,1)
     for(const field of ['cost','profit','valuation','held','owned','token'])assert.equal(field in item,false,field)
     assert.deepEqual((await db.query('SELECT buyer FROM units JOIN web_orders ON reserved_for=id')).rows,[{buyer:'Earlier'}])
     await db.exec("UPDATE units SET reserved_for=NULL WHERE reserved_for=(SELECT id FROM web_orders WHERE buyer='Earlier')")
     assert.equal((await visible())[0].qty,2)
     assert.equal(await reserve(),true)
     assert.deepEqual(await visible(),[])
     await db.exec("UPDATE units SET reserved_for=NULL WHERE reserved_for=(SELECT id FROM web_orders WHERE buyer='Later')")
     assert.equal((await visible())[0].qty,2)
   }finally{await db.exec('ROLLBACK')}
 })
 assert.equal((await db.query('SELECT count(*) FROM employees')).rows[0].count,2)
 assert.equal((await db.query('SELECT bool_and(can_sell AND can_orders) AS kept FROM shop_users')).rows[0].kept,true)
 const start='2026-11-30 18:00Z',day='2026-12-12 18:00Z',end='2026-12-13 18:00Z'
 for(const [admin,user,expected] of [[false,'rafi',[-500,0,1,500]],[false,'sami',[400,400,1,0]],[true,'admin',[-100,400,2,500]]]){
   const args=[start,end,admin,user]
   const [row]=(await db.query(queries[0],[...args,...args,day])).rows
   assert.deepEqual([row.day_net,row.month_net,row.receipts,row.refunds].map(Number),expected)
   const weekly=(await db.query(queries.at(-1),[...args,...args])).rows
   assert.equal(Number(weekly.at(-1).net),expected[0])
   const recent=(await db.query(queries[1],args)).rows
   assert.equal(recent.length,expected[2])
   assert.ok(recent.every(r=>admin||r.cashier===user))
 }
 await db.exec(`
 INSERT INTO staff_months(login,period,salary,target,commission_bp) VALUES ('sami','2026-12-01',10000,1000,500);
 INSERT INTO attendance(login,day,status,recorded_by) VALUES ('sami','2026-12-03','Present','rafi');
 INSERT INTO customers(id,name,phone,created_by,created_at,address) VALUES(gen_random_uuid(),'Buyer','+8801711111111','rafi','2026-12-01','Dhaka');
 UPDATE cash_sales SET tendered=450, delivery=50,source='Facebook',customer_id=(SELECT id FROM customers),customer_name='Buyer' WHERE payload='second';
 `)
 const sql=[...readFileSync(new URL('java/bd/dokan_ghor/People.java',root),'utf8').matchAll(/"""([^"]+)"""/g)].map(m=>m[1])
 async function report(index,...extra){
   let n=0
   return (await db.query((sql[1]+sql[index]).replaceAll('?',()=>'$'+(++n)),[start,end,start,end,...extra])).rows
 }
 const [seller]=await report(2,'2026-12-01','2027-01-01','2026-12-01')
 assert.deepEqual([seller.login,Number(seller.net),Number(seller.target),Number(seller.commission),seller.attendance],['sami',400,1000,20,'03 Present'])
 const [buyer]=await report(3,start,end)
 assert.deepEqual([buyer.address,Number(buyer.net)],['Dhaka',400])
 const sales=await report(4)
 assert.equal(sales.reduce((sum,r)=>sum+Number(r.delivery),0),50)
 assert.equal(sales.find(r=>Number(r.delivery)>0).channel,'Facebook')
})
