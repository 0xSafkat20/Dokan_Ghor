import React,{useState,useEffect,useRef} from "react"
import {createRoot} from "react-dom/client"
import {displaySize,SizeFilter,SizePicker,sizeGroups,previewSizes} from "./Sizes"
import {mobile} from "./phone"
import {money} from "./money"
import {ProductImage} from "./ProductImage"
import {Mark,useStudio} from "./Studio"
import "./store.css"

type Product={size:string,colour:string,photographed:boolean,sku:string,name:string,category:string,price:number,qty:number}
function Store(){
  const {theme}=useStudio()
  const [catalog,set]=useState<{csrf:string,products:Product[]}>()
  const [cart,change]=useState<Map<string,number>>(new Map())
  const [search,find]=useState(""),[busy,wait]=useState(false),[error,say]=useState(""),[receipt,done]=useState("")
  const request=useRef("")
  useEffect(()=>{fetch("/api/v1/store",{cache:"no-store"}).then(async r=>{
    if(!r.ok||r.redirected)throw Error()
    const data=await r.json()
    if(data.csrf==="preview")data.products=previewSizes(data.products)
    set(data)
  }).catch(()=>say("Shop unavailable. Please reload later."))},[])
  const stock=catalog?.products||[]
  const [category,filter]=useState(""),[order,sort]=useState("")
  const [size,setSize]=useState("")
  const [picks,pick]=useState<Record<string,string>>({})
  const products=stock.filter(p=>(!size||p.size===size)&&(!category||p.category===category)&&[p.name,p.category,p.sku,p.size,p.colour].join(" ").toLowerCase().includes(search.trim().toLowerCase()))
  const cards=sizeGroups(products).map(({key,options})=>({key,options,p:options.find(p=>p.sku===picks[key])||options[0]}))
  if(order)cards.sort((a,b)=>order==="asc"?a.p.price-b.p.price:b.p.price-a.p.price)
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
  const drawer=useRef<HTMLDialogElement>(null)
  const preview=catalog?.csrf==="preview"
  const categories=[...new Set(stock.map(p=>p.category))].filter(Boolean).sort()
  const [featured,show]=useState(0)
  const showcase=sizeGroups(stock).map(g=>g.options.find(p=>p.photographed)||g.options[0])
    .filter(p=>p.photographed||preview).sort((a,b)=>Number(b.photographed)-Number(a.photographed))
  const feature=showcase[featured%showcase.length]
  function clear(){find("");filter("");sort("");setSize("");pick({})}
  function openBag(){drawer.current?.showModal()}
  return <main className="market">
    <header>
      <strong><Mark/>{theme.brand||"Dokan Ghor"}</strong>
      <label className="lookup">
        <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
        <input type="search" value={search} placeholder="Search products, colours or SKU" aria-label="Search products" onChange={e=>find(e.target.value)}/>
      </label>
      <button className="bagButton" onClick={openBag} aria-haspopup="dialog">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 7h16l1 14H3ZM8 10V6a4 4 0 0 1 8 0v4"/></svg>
        Bag <b aria-live="polite">{pieces}</b>
      </button>
    </header>
    {error&&!catalog&&<p role="alert">{error}</p>}
    {!search.trim()&&!category&&!size&&<section className="hero">
      <div>
        <small>THE EVERYDAY EDIT</small>
        <h1>{theme.headline||"Shop the collection"}</h1>
        <p>Cash on delivery · We’ll call to confirm your order.</p>
        <a href="#collection">Shop now <span>↓</span></a>
      </div>
      {feature&&<div className="feature">
        <ProductImage item={feature} preview={preview} eager/>
        <div>{showcase.length>1&&<button aria-label="Previous product" onClick={()=>show((featured+showcase.length-1)%showcase.length)}>←</button>}
        <span>{feature.name} · {money(feature.price)}</span>
        {showcase.length>1&&<button aria-label="Next product" onClick={()=>show((featured+1)%showcase.length)}>→</button>}</div>
      </div>}
    </section>}
    <section id="collection">
      <div className="toolbar">
        <nav aria-label="Product categories">{["",...categories].map(c=><button key={c} aria-pressed={category===c} onClick={()=>filter(c)}>{c||"All products"}</button>)}</nav>
        <div className="sorting">
          <SizeFilter items={stock} value={size} onChange={setSize}/>
          <select aria-label="Sort by price" value={order} onChange={e=>sort(e.target.value)}><option value="">Sort by price</option><option value="asc">Low to high</option><option value="desc">High to low</option></select>
        </div>
      </div>
      <div className="results"><strong role="status">{catalog?cards.length+" "+(cards.length===1?"product":"products"):error?"":"Loading collection…"}</strong>
        {(search||category||order||size)&&<button onClick={clear}>Clear filters ×</button>}
      </div>
      {catalog&&!stock.length&&<p>New arrivals will appear here soon.</p>}
      {!!stock.length&&!cards.length&&<p>No matches. Try a different name or clear your filters.</p>}
      <div className="catalog">{cards.map(({key,options,p})=>
        <article key={key}>
          <div className="picture"><ProductImage item={p} preview={preview}/>
            {!!cart.get(p.sku)&&<span>{cart.get(p.sku)} in bag</span>}
          </div>
          <small>{p.category} · {p.sku}</small>
          <h2>{p.name}</h2>
          <div className="variant"><span>{p.colour}</span><SizePicker item={p} options={options} choose={v=>pick(prev=>({...prev,[key]:v.sku}))} disabled={busy||!!receipt}/></div>
          <strong>{money(p.price)}</strong>
          <button disabled={busy||!!receipt||pieces>=100||p.qty<=(cart.get(p.sku)||0)} onClick={()=>adjust(p,1)}>{!p.qty?"Sold out":cart.get(p.sku)===p.qty?"All in bag":"＋ Add to bag"}</button>
        </article>)}</div>
    </section>
    {pieces>0&&<button className="quickBag" onClick={openBag}>View bag ({pieces}) · {money(total)} →</button>}
    <dialog ref={drawer} id="bag" aria-labelledby="bagTitle" onClick={e=>{if(e.target===drawer.current)drawer.current.close()}}>
      <aside>
      <div className="bagTop"><h2 id="bagTitle">Your bag ({pieces})</h2><button aria-label="Close bag" onClick={()=>drawer.current?.close()}>×</button></div>
      {receipt?<><p role="status">Request received. Keep this reference for confirmation.</p><strong>{receipt}</strong><p><a href="/store">Shop again</a></p></>:<>
      {!total&&<p>Select items to start your order.</p>}
      {stock.filter(p=>cart.get(p.sku)).map(p=><p key={p.sku}><strong>{[p.name,p.colour,displaySize(p.size)].filter(Boolean).join(" · ")}</strong> · {money(p.price*cart.get(p.sku)!)}<span className="quantity"><button aria-label={"Remove one "+p.name+" "+displaySize(p.size)} disabled={busy} onClick={()=>adjust(p,-1)}>−</button>{cart.get(p.sku)}<button aria-label={"Add one "+p.name+" "+displaySize(p.size)} disabled={busy||pieces>=100||cart.get(p.sku)===p.qty} onClick={()=>adjust(p,1)}>+</button></span></p>)}
      <h3 aria-live="polite">Subtotal {money(total)}</h3>
      <form hidden={!pieces} onSubmit={submit}><label>Full name<input name="buyer" required maxLength={100} autoComplete="name"/></label>
      <label>Mobile number<input name="phone" required type="tel" maxLength={32} autoComplete="tel"/></label>
      <label>Delivery address<textarea name="address" required maxLength={300} autoComplete="street-address"/></label>
      <p>Cash on delivery. Staff will contact you to confirm availability and delivery charges. Sending a request does not reserve stock.</p>
      <button disabled={preview||busy||!total||total>99999999999}>{preview?"Preview only":busy?"Sending…":"Request order"}</button></form></>}
      {error&&<p role="alert">{error}</p>}
      </aside>
    </dialog>
  </main>
}
createRoot(document.getElementById("root")!).render(<Store/>)
