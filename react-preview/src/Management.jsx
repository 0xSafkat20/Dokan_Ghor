import React,{useEffect,useRef,useState} from 'react'
import {net,money,amount,sum} from './shop'
import {mobile} from './phone'
import {mountReports,dhakaDay} from './analytics'

function Reports({stock,orders,expenses}){
 const host=useRef(null)
 useEffect(()=>{
   const activity=orders.flatMap(o=>o.lines.flatMap(p=>{
     const row={day:o.day,sku:p.sku,name:p.name,qty:1,net:p.price,cost:p.cost,refunds:0}
     return p.returned?[row,{...row,day:p.returnDay,qty:-1,net:-p.price,cost:-p.cost,refunds:p.price}]:[row]
   }))
   mountReports(host.current,async()=>({activity,expenses:expenses.current,stock:stock.map(p=>({...p,valuation:p.qty*p.cost,threshold:3}))}),async e=>{
     if(!expenses.current.some(x=>x.id===e.id))expenses.current.unshift(e)
   },async(id,reason)=>{expenses.current=expenses.current.map(e=>e.id===id?{...e,reason,actor:'Demo'}:e)})
 },[stock,orders,expenses])
 return <div ref={host}/>
}

export default function Management(props){
 const {page,stock,setStock,orders,setOrders,show,buyers,setBuyers,select,visit,vendors,setVendors,deliveries,setDeliveries,counts,setCounts}=props
 const [message,say]=useState(''),[search,find]=useState('')
 const choose=b=>{select(b);visit('Checkout')}
 function submit(e){
   e.preventDefault()
   const form=e.currentTarget,data=new FormData(form),field=k=>String(data.get(k)||'').trim()
   const p=stock[Number(field('product'))],vendor=field('vendor')
   if(page==='Customers'){
     try{
       const phone=mobile(field('phone')),name=field('name')
       if(!name)return say('Enter a name.')
       const existing=buyers.find(b=>b.name===name&&b.phone===phone)
       if(existing)return choose(existing)
       const b={phone,name};setBuyers([...buyers,b]);return choose(b)
     }catch(err){return say(err.message)}
   }
   if(page==='Suppliers'){
     if(!vendor||vendors.includes(vendor))return say('Enter a new supplier name.')
     setVendors([...vendors,vendor])
   }
   if(page==='Receive stock'){
     const qty=Number(field('qty'))
     setDeliveries([{sku:p.sku,vendor,qty,total:qty*p.cost},...deliveries])
     setStock(stock.map(row=>row===p?{...p,qty:p.qty+qty}:row))
   }
   if(page==='Edit prices'){
     const price=amount(field('price'))
     if(!price)return say('Enter a valid positive amount.')
     setStock(stock.map(row=>row===p?{...p,price}:row))
   }
   if(page==='Returns & drawer'){
     const expected=amount(field('opening'))+net(orders)
     setCounts([{expected,difference:amount(field('counted'))-expected},...counts])
   }
   form.reset();say('Saved for this demo session.')
 }
 function refund(order,index,disposition){
   const piece=order.lines[index]
   if(piece.returned||!confirm('Refund '+money(piece.price)+' for '+piece.name+'?'))return
   setOrders(orders.map(o=>o!==order?o:{...o,lines:o.lines.map((p,i)=>i===index?{...p,returned:disposition,returnDay:dhakaDay()}:p)}))
   if(disposition==='Restocked')setStock(stock.map(p=>p.i===piece.i?{...p,qty:p.qty+1}:p))
   show(null)
 }
 const product=<label>Product<select name="product">{stock.map(p=><option key={p.sku} value={p.i}>{p.name} · {money(p.price)}</option>)}</select></label>
 const numeric=(name,label)=><label>{label}<input required name={name} type="number" min="0" max="999999999" step="0.01"/></label>
 if(page==='Analytics')return <Reports {...props}/>
 return <section id="otherPage" className="panel">
 {message&&<p role="status">{message}</p>}
 {page==='Customers'&&<>
 <form onSubmit={submit}><label>Customer name<input name="name" required maxLength="100"/></label><label>Sample mobile<input type="tel" name="phone" placeholder="01700 000000" required/></label><button>Save and select</button></form>
 <button onClick={()=>choose(null)}>Use walk-in customer</button>
 <input aria-label="Find customer" placeholder="Search name or mobile" value={search} onChange={e=>find(e.target.value)}/>
 {buyers.filter(b=>(b.name+b.phone).toLowerCase().includes(search.toLowerCase())).map((b,i)=><div className="moduleLine" key={i}>{b.name} · {b.phone.slice(-4)} · Net purchases {money(net(orders.filter(o=>o.buyer===b)))}<button onClick={()=>choose(b)}>Select</button></div>)}</>}
 {page==='Suppliers'&&<><form onSubmit={submit}><label>Supplier name<input name="vendor" required maxLength="120"/></label><button>Add supplier</button></form>{vendors.map(v=><p className="moduleLine" key={v}>{v}<strong>{money(sum(deliveries.filter(d=>d.vendor===v),d=>d.total))} purchased</strong></p>)}</>}
 {page==='Receive stock'&&<form onSubmit={submit}>{product}<label>Supplier<select name="vendor">{vendors.map(v=><option key={v}>{v}</option>)}</select></label><label>Pieces<input required name="qty" type="number" min="1" max="500"/></label><button>Receive stock</button></form>}
 {page==='Purchases'&&(!deliveries.length?<p>Use Receive stock to add your first delivery.</p>:deliveries.map((d,i)=><p className="moduleLine" key={i}>{d.vendor} · {d.sku} · {d.qty} pcs<strong>{money(d.total)}</strong></p>))}
 {page==='Edit prices'&&<><p>Changes apply to the current cart.</p><form onSubmit={submit}>{product}{numeric('price','New price in BDT')}<button>Update price</button></form></>}
 {page==='Returns & drawer'&&<><h2>Net cash {money(net(orders))}</h2><form onSubmit={submit}>{numeric('opening','Opening cash')}{numeric('counted','Counted cash')}<button>Save count</button></form>
 {counts.map((c,i)=><p key={i}>Expected {money(c.expected)} · Difference {money(c.difference)}</p>)}</>}
 {['Sales history','Returns & drawer'].includes(page)&&(!orders.length?<p>Complete a sale to see it here.</p>:orders.map(o=><article key={o.number}><div className="moduleLine">#{o.number} · {o.day} · {o.buyer?.name||'Walk-in'}<strong>{money(net([o]))}</strong><button onClick={()=>{show(o);window.scrollTo(0,0)}}>Receipt</button></div>
 {page==='Returns & drawer'&&o.lines.map((p,i)=><div key={i} className="moduleLine">{p.name} · {money(p.price)}{p.returned||<><button onClick={()=>refund(o,i,'Restocked')}>Refund and restock</button><button onClick={()=>refund(o,i,'Damaged')}>Refund as damaged</button></>}</div>)}</article>))}
 {page==='QR labels'&&<><p>Individual QR printing requires the full shop server.</p>{stock.map(p=><div className="moduleLine" key={p.sku}>{p.name} / {p.sku}<strong>{money(p.price)} · {p.qty} pcs</strong></div>)}</>}
 {['Team','Password'].includes(page)&&<><h2>{page==='Team'?'Staff accounts':'Change password'}</h2><p>Account management requires the authenticated shop backend.</p><a href="http://localhost:8080/login">Open local staff login</a></>}
 </section>
}
