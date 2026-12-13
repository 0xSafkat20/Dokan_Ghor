import React,{useState,useEffect,useRef} from "react"
import {createRoot} from "react-dom/client"
import {mobile} from "./phone"
import {money} from "./money"
import "./store.css"
import {Mark,useStudio} from "./Studio"

type Product={size:string,colour:string,photographed:boolean,sku:string,name:string,category:string,price:number,qty:number}
function Store(){
  const {theme}=useStudio()
  const [catalog,set]=useState<{csrf:string,products:Product[]}>()
  const [cart,change]=useState<Map<string,number>>(new Map())
  const [search,find]=useState(""),[busy,wait]=useState(false),[error,say]=useState(""),[receipt,done]=useState("")
  const request=useRef("")
  useEffect(()=>{fetch("/api/v1/store",{cache:"no-store"}).then(async r=>{
    if(!r.ok||r.redirected)throw Error()
    set(await r.json())
  }).catch(()=>say("Shop unavailable. Please reload later."))},[])
  const stock=catalog?.products||[]
  const [category,filter]=useState(""),[order,sort]=useState("")
  const products=stock.filter(p=>(!category||p.category===category)&&[p.name,p.category,p.sku,p.size,p.colour].join(" ").toLowerCase().includes(search.trim().toLowerCase()))
  if(order)products.sort((a,b)=>order==="asc"?a.price-b.price:b.price-a.price)
  const lines=stock.filter(p=>cart.get(p.sku)).map(p=>({sku:p.sku,qty:cart.get(p.sku)!,price:p.price}))
  const total=lines.reduce((n,l)=>n+l.qty*l.price,0)
  const pieces=lines.reduce((n,l)=>n+l.qty,0)
  function adjust(p:Product,n:number){
    const next=new Map(cart)
    next.set(p.sku,(next.get(p.sku)||0)+n)
    change(next)
  }
  async function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(!catalog||busy||!total)return
    const data=new FormData(e.currentTarget)
    let phone
    try{phone=mobile(String(data.get("phone")))}catch(err){say(String(err));return}
    wait(true);say("")
    try{
      request.current ||=crypto.randomUUID()
      const response=await fetch("/api/v1/store",{method:"POST",headers:{"Content-Type":"application/json","X-CSRF-TOKEN":catalog.csrf},
        body:JSON.stringify({id:request.current,buyer:data.get("buyer"),phone,address:data.get("address"),lines})})
      if(!response.ok||response.redirected)throw Error()
      done((await response.json()).id);change(new Map())
    }catch{say("Order not confirmed. Check availability or contact the shop before resubmitting. Reference "+request.current)}
    finally{wait(false)}
  }
  return <main><header><strong><Mark/>{theme.brand||"Dokan Ghor"}</strong><a href="#bag">Bag ({pieces}) · {money(total)}</a></header>
    <div className="shop"><section><div className="cover"><small>ONLINE STORE</small><h1>{theme.headline||"Shop the collection"}</h1><span>Cash on delivery · We’ll call to confirm your order.</span></div><div className="filters">
      <input type="search" value={search} placeholder="Search products or categories" aria-label="Search products" onChange={e=>find(e.target.value)}/>
      <select aria-label="Category" value={category} onChange={e=>filter(e.target.value)}><option value="">All categories</option>{[...new Set(stock.map(p=>p.category))].sort().map(c=><option key={c}>{c}</option>)}</select>
      <select aria-label="Sort by price" value={order} onChange={e=>sort(e.target.value)}><option value="">Sort by price</option><option value="asc">Low to high</option><option value="desc">High to low</option></select></div>
      {stock.length>0&&<p>{products.length} {products.length===1?"product":"products"} · <button className="reset" onClick={()=>{find("");filter("");sort("")}}>Clear filters</button></p>}
      {!catalog&&!error&&<p>Loading collection…</p>}
      {catalog&&!stock.length&&<p>New arrivals will appear here soon.</p>}
      <div className="products">{products.map(p=>
        <article key={p.sku}>{p.photographed?<img loading="lazy" style={{width:"100%",aspectRatio:"4/5",objectFit:"contain"}} src={"/api/v1/store/photo/"+p.sku} alt={p.name}/>:<span className="monogram" aria-hidden="true">{p.name.slice(0,2).toUpperCase()}</span>}<small>{p.category} · {p.sku}</small><h2>{p.name}</h2><p>{[p.colour,p.size].filter(Boolean).join(" · ")}</p><strong>{money(p.price)}</strong>
        <button disabled={busy||!!receipt||pieces>=100||p.qty===(cart.get(p.sku)||0)} onClick={()=>adjust(p,1)}>{!p.qty?"Sold out":cart.get(p.sku)===p.qty?"All in bag":"Add to bag"}</button></article>)}</div>
    </section>
    <aside id="bag"><h2>Your bag</h2>
      {receipt?<><p role="status">Request received. Keep this reference for confirmation.</p><strong>{receipt}</strong><p><a href="/store.html">Shop again</a></p></>:<>
      {!total&&<p>Select items to start your order.</p>}
      {stock.filter(p=>cart.get(p.sku)).map(p=><p key={p.sku}><strong>{[p.name,p.colour,p.size].filter(Boolean).join(" · ")}</strong> · {money(p.price*cart.get(p.sku)!)}<span className="quantity"><button aria-label={"Remove one "+p.name} disabled={busy} onClick={()=>adjust(p,-1)}>−</button>{cart.get(p.sku)}<button aria-label={"Add one "+p.name} disabled={busy||pieces>=100||cart.get(p.sku)===p.qty} onClick={()=>adjust(p,1)}>+</button></span></p>)}
      <h3 aria-live="polite">Subtotal {money(total)}</h3>
      <form onSubmit={submit}><label>Full name<input name="buyer" required maxLength={100} autoComplete="name"/></label>
      <label>Mobile number<input name="phone" required type="tel" maxLength={32} autoComplete="tel"/></label>
      <label>Delivery address<textarea name="address" required maxLength={300} autoComplete="street-address"/></label>
      <p>Cash on delivery. Staff will contact you to confirm availability and delivery charges. Sending a request does not reserve stock.</p>
      <button disabled={busy||!total||total>99999999999}>{busy?"Sending…":"Request order"}</button></form></>}
      {error&&<p role="alert">{error}</p>}</aside></div></main>
}
createRoot(document.getElementById("root")!).render(<Store/>)
