import React,{useState,useRef,useEffect,lazy,Suspense} from 'react'
import {createRoot} from 'react-dom/client'
import {pages,products,money,sum,amount,adjust,sale,net} from './shop'
import {illustrations} from './art'
import './style.css'
const Management=lazy(()=>import('./Management'))
function Login(){
 const dialog=useRef(null)
 const [logged,set]=useState(false)
 const [error,warn]=useState('')
 return <><button id="accountBtn" onClick={()=>logged?set(false):dialog.current.showModal()}>{logged?'Log out':'Log in'}</button>
 <dialog id="account" ref={dialog}><form onSubmit={e=>{
   e.preventDefault()
   const data=new FormData(e.currentTarget)
   if(data.get('user')!=='demo'||data.get('pin')!=='1234')return warn('Check the demo credentials.')
   set(true);warn('');dialog.current.close();e.currentTarget.reset()
 }}>
 <h2>Log in to Dokan_Ghor</h2><p className="hint">Sample account only. Enter demo and PIN 1234.</p>
 <label>Username<input required name="user" autoComplete="off"/></label><label>Demo PIN<input required type="password" name="pin" maxLength="4" autoComplete="off"/></label>
 {error&&<p role="alert">{error}</p>}<button className="active">Log in</button><button type="button" onClick={()=>dialog.current.close()}>Cancel</button>
 <a href="http://localhost:8080/login">Staff login (local backend required)</a></form></dialog></>
}
function Catalog({stock,change,mode}){
 const [query,search]=useState(''),[category,filter]=useState(''),[low,toggle]=useState(false)
 const list=stock.filter(p=>(!low||p.qty<=3)&&(!category||p.cat===category)&&[p.name,p.sku,p.price/100].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 return <section id="catalog" className="panel">
 <div className="between"><h2>Products</h2><small>{list.length} of {stock.length}</small></div>
 <div className="filters"><input className="search" type="search" placeholder="Search by product, SKU or price" aria-label="Search products" value={query} onChange={e=>search(e.target.value)}/>
 <select aria-label="Category" value={category} onChange={e=>filter(e.target.value)}><option value="">All categories</option>{[...new Set(stock.map(p=>p.cat))].map(c=><option key={c}>{c}</option>)}</select></div>
 <div className="tabs"><button className={!low?'active':''} onClick={()=>toggle(false)}>All products</button><button className={low?'active':''} onClick={()=>toggle(true)}>Low stock ({stock.filter(p=>p.qty<=3).length})</button></div>
 <div className="product legend"><span>Product</span><span>Stock</span><span>Price</span><span>{mode==='Checkout'?'Add':'Category'}</span></div>
 {list.map(p=><div className="product" key={p.sku}><div className="line"><span className="pic" style={{background:illustrations[p.i][0]}}><svg width="80%" height="80%" viewBox="0 0 56 56" dangerouslySetInnerHTML={{__html:illustrations[p.i][1]}}/></span><div><strong>{p.name}</strong><small>{p.sku}</small></div></div>
 <span className={'pill '+(p.qty<=3?'warn':'')}>{p.qty} pcs</span><strong>{money(p.price)}</strong>
 {mode==='Checkout'?<button className="add" aria-label={'Add '+p.name} disabled={p.qty<=p.n} onClick={()=>change(p.i,1)}>+ Add</button>:<small>{p.cat}</small>}</div>)}
 {!list.length&&<p className="empty">No matching products.</p>}</section>
}
function Receipt({order,close}){
 return <article id="done"><h2>Receipt #{order.number}</h2>{order.day} · {order.buyer?.name||'Walk-in customer'}
 {order.lines.map((p,i)=><div key={i}>{p.name} · {money(p.price)} {p.returned&&' / Returned'}</div>)}
 <strong>Original total {money(order.total)} · Change {money(order.change)}</strong><br/>
 <button onClick={()=>window.print()}>Print receipt</button><button onClick={close}>Close</button></article>
}
function App(){
 const [page,go]=useState('Checkout'),[stock,setStock]=useState(products),[cash,tender]=useState('')
 const [orders,setOrders]=useState([]),[receipt,show]=useState(null),[buyers,setBuyers]=useState([]),[buyer,select]=useState(null)
 const [vendors,setVendors]=useState(['Demo supplier']),[deliveries,setDeliveries]=useState([]),[counts,setCounts]=useState([])
 const expenses=useRef([])
 const cart=stock.filter(p=>p.n),total=sum(cart,p=>p.price*p.n),paid=amount(cash)
 const visit=p=>{go(p);show(null);window.scrollTo(0,0)}
 const change=(i,d)=>{show(null);setStock(s=>adjust(s,i,d))}
 function pay(){
   const result=sale(stock,cash)
   if(!result)return
   const day=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Dhaka'})
   const order={...result,day,buyer,number:orders.length+1}
   setOrders([order,...orders]);show(order);setStock(stock.map(p=>({...p,qty:p.qty-p.n,n:0})))
   tender('');select(null);window.scrollTo(0,0)
 }
 return <><header><div className="top"><div className="brand">Dokan_Ghor</div><div className="tools"><Login/><span className="demo">Sample data</span><button onClick={()=>{if(confirm('Reset all sample data?'))location.reload()}}>Reset</button></div>
 <nav id="pageNav" aria-label="Workspace">{pages.map(p=><button key={p} className={page===p?'active':''} aria-current={page===p?'page':undefined} onClick={()=>visit(p)}>{p}</button>)}</nav></div></header>
 <main><div className="heading"><h1>{page==='Checkout'?'Point of sale':page}</h1><span className="date">Dhaka · BDT</span></div>
 {pages.slice(0,3).includes(page)&&<section id="stats">{[['Available pieces',sum(stock,p=>p.qty)],['Low stock',stock.filter(p=>p.qty<=3).length],['Sales',orders.length],['Net cash',money(net(orders))]].map(([label,value])=><div className="panel metric" key={label}><div>{label}<b>{value}</b></div></div>)}</section>}
 {receipt&&<Receipt order={receipt} close={()=>show(null)}/>}
 {pages.slice(0,3).includes(page)?<div className={page==='Checkout'?'layout':''}>
 <Catalog stock={stock} change={change} mode={page}/>
 {page==='Checkout'&&<article id="cart"><div className="cartBody"><div className="between"><h2>Current order · {sum(cart,p=>p.n)}</h2><button className="link" onClick={()=>visit('Customers')}>{buyer?.name||'Walk-in customer'}</button></div>
 {!cart.length&&<p className="empty">Choose a product to start a sale.</p>}
 {cart.map(p=><div className="item" key={p.sku}><div>{p.name}<div className="stepper"><button onClick={()=>change(p.i,-1)}>−</button>{p.n}<button disabled={p.n>=p.qty} onClick={()=>change(p.i,1)}>+</button></div></div><strong>{money(p.price*p.n)}</strong></div>)}</div>
 <div className="payment"><div className="amount">Total <b>{money(total)}</b></div><div className="between"><label htmlFor="cash">Cash received</label><button className="link" disabled={!total} onClick={()=>tender((total/100).toFixed(2))}>Exact amount</button></div>
 <div className="cash"><span>৳</span><input id="cash" inputMode="decimal" placeholder="0.00" value={cash} onChange={e=>tender(e.target.value)}/></div>
 <p>{paid<total?'Remaining':'Change'} {money(Math.abs(paid-total))}</p><button id="pay" className="active" disabled={!total||paid<total} onClick={pay}>Complete sale</button></div></article>}</div>:
 <Suspense fallback={<p>Loading…</p>}><Management key={page} {...{page,stock,setStock,orders,setOrders,show,buyers,setBuyers,select,visit,vendors,setVendors,deliveries,setDeliveries,counts,setCounts,expenses}}/></Suspense>}
 {page==='Checkout'&&total>0&&<button id="dock" className="active" onClick={()=>document.getElementById('cart').scrollIntoView()}>View order · {money(total)}</button>}
 <footer>Demo workspace · Refreshing clears sample data</footer></main></>
}
createRoot(document.getElementById('root')).render(<App/>)
