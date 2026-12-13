import {pages} from "./pages.mjs"
// Isolated UI review server. No proxy or database access.
import {createServer} from "vite"
import {mainJs} from "./vite.config.mjs"
import {readFileSync} from "node:fs"
import {fileURLToPath} from "node:url"
const root=fileURLToPath(new URL(".",import.meta.url))
const date=new Date(Date.now()+21600000)
const day=n=>new Date(date.getTime()-86400000*n).toISOString().slice(0,10)
const stock=[["Canvas tote","Bags",850,16],["Linen shirt","Apparel",1490,3],["Leather wallet","Accessories",1100,8],["Travel backpack","Bags",2350,11],["Cotton polo","Apparel",990,2],["Woven belt","Accessories",650,12],["Linen shirt","Apparel",1490,4],["Linen shirt","Apparel",1590,2]].map(([name,category,price,qty],i)=>({name,category,size:["","M","","","XL","32","S","L"][i],colour:name==="Linen shirt"?"Olive":"",sku:"DG-10"+i,price:price*100,qty,held:i===1?1:0,owned:qty+(i===1?1:0),reorder:4,revision:0,published:true,valuation:price*(qty+(i===1?1:0))*60,threshold:4}))
const week=[6250,8300,5100,12300,9400,14850,10650].map((n,i)=>({day:day(6-i),net:n*100}))
const month=week.filter(r=>r.day.startsWith(day(0).slice(0,7)))
const recent=month.slice().reverse().map(({day,net},i)=>({number:1087-i,sold_at:day+"T06:15:00Z",cashier:"sami",total:net,tendered:net,delivery:0,source:"Shop",change_due:0}))
const net=month.reduce((s,r)=>s+r.net,0)
const totals={net,gross:net,refunds:0,orders:month.length}
const employee={...totals,login:"sami",employee_id:1,full_name:"Sami Rahman",designation:"Sales associate",target:10000000,commission_bp:200,commission:net*.02,salary:2200000,active:true,revision:0}
const customer={...totals,name:"Demo buyer",id:"1",address:"Dhaka",segment:"Returning"}
const data={
 workforce:{pay:[{...employee,bonus:0,deduction:0,advance:0,memo:"",revision:1}],days:[],leave:[],open:[]},
 session:{shop:"Dokan_Ghor",user:"owner",admin:true,sell:true,orders:true,print:true,csrf:"preview"},
 dashboard:{day:day(0),day_net:week[6].net,month_net:net,receipts:month.length,refunds:0,drawer:true,pending:1,employees:1,customers:1,recent:recent.slice(0,6),week},
 store:{products:stock,csrf:"preview"},stock,sales:recent,
 team:[{login:"sami",active:true,can_sell:true,can_print:true,can_orders:true,version:0}],
 "team/reports/employees":[employee],"team/reports/customers":[customer],
 "team/reports/sales":recent.map(s=>({...s,channel:s.source,occurred:s.sold_at,gross:s.total,net:s.total,refunds:0,customer_name:customer.name})),
 "team/sami/photo":{data:""},
 orders:[{buyer:customer.name,id:"DG-201",phone:"Demo",address:"Dhaka",state:"NEW",items:"Canvas tote × 1",total:85000}],
 "returns/today":{days:[{day:day(0),opening:50000,opened_by:"owner"}],day_start:day(0),gross:week[6].net,refunds:0,net:week[6].net,gross_profit:426000,damaged:0,counts:[]},
 analytics:{activity:week.map((r,i)=>({...stock[i%6],...r,qty:1,cost:r.net*.6,refunds:0})),expenses:[],stock}
}
const banner='<div style="background:#ffefc9;color:#593a04;text-align:center;padding:7px;font:14px system-ui">UI preview · Sample data only · Saving is disabled · <a href="/">Dashboard</a> · <a href="/login">Login</a> · <a href="/store">Store</a></div>'
const server=await createServer({root,configFile:false,server:{host:"127.0.0.1",port:5192,strictPort:true},plugins:[mainJs,pages(true),{
 name:"review",
 configureServer(server){server.middlewares.use((req,res,next)=>{
   const url=new URL(req.url,"http://localhost")
   if(url.pathname==="/login.html"||url.pathname==="/login"||url.pathname==="/logout"){
     const html=readFileSync(new URL("../api/src/main/java/bd/dokan_ghor/LoginPage.java",import.meta.url),"utf8").split('"""')[1]
     res.setHeader("Content-Type","text/html; charset=utf-8")
     return res.end(html.replace("ERROR_NOTICE",banner).replace("<form ","<form onsubmit=\"return false\" ").replace("<button>Log in","<button disabled>Log in"))
   }
   if(!url.pathname.startsWith("/api/v1/"))return next()
   if(req.method!=="GET"){res.statusCode=405;return res.end()}
   const key=url.pathname.slice(8)
   res.setHeader("Content-Type","application/json")
   if(key==="units"){
      const units=stock.map((p,i)=>({...p,code:1001+i,token:"demo-"+i,status:"AVAILABLE",received:day(1),last_print_revision:null}))
      return res.end(JSON.stringify(units.filter(u=>["sku","code"].every(k=>!url.searchParams.has(k)||String(u[k])===url.searchParams.get(k)))))
   }
   res.end(JSON.stringify(Object.hasOwn(data,key)?data[key]:[]))
 })}
}]})
await server.listen()
server.printUrls()
