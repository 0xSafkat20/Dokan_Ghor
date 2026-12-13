// CRM workspace and page navigation. Vite compiles React JSX in this file.
import {displaySize,SizeFilter,previewSizes} from "./Sizes"
import {Fields,ReceivingPrices,DetailsEditor} from "./Clothing"
import {Workforce} from "./Workforce"
import {Dashboard} from "./Dashboard"
import {Reports} from "./OwnerReports"
import {OnlineOrders} from "./OnlineOrders"
import {Navigation,Icon,labels as pageLabels} from "./Navigation"
import {Suppliers} from "./Suppliers"
import {Purchases} from "./PurchaseHistory"
import {Analytics} from "./AnalyticsPanel"
import {Returns} from "./Returns"
import {Customers} from "./Customers"
import {addUnit,payment} from "./cart"
import {Team} from "./Team"
import {useEffect,useState,useRef} from "react"
import {createRoot} from "react-dom/client"
import {QRCodeSVG} from "qrcode.react"
import jsQR from "jsqr"
import {money,poisha,today} from "./money"
import {changePayload,tagState} from "./pricing"
import "./style.css"
import "./workspace.css"
import "./theme.css"
import {useStudio,Studio} from "./Studio"

async function api(path,options){
  const response=await fetch("/api/v1/"+path,options)
  if(response.status===401 || response.redirected){location.assign("/login");throw Error("Please sign in.")}
  if(response.status===409 && path!=="receipts")throw Error("Price or availability changed. Reopen the product to refresh.")
  if(response.status===409)throw Error("Duplicate receipt or conflicting SKU details. Check the inventory before retrying.")
  if(!response.ok)throw Error("Request failed ("+response.status+"). Check the fields and your permissions.")
  return response.json()
}

function Camera({read}){
  const video=useRef(null)
  const [error,setError]=useState("")
  useEffect(()=>{
    let active=true, stream, timer=0
    async function start(){
      if(!navigator.mediaDevices)throw Error()
      stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}})
      const el=video.current
      if(!active||!el){stream.getTracks().forEach(t=>t.stop());return}
      el.srcObject=stream
      await el.play()
      const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d")
      function scan(){
        if(!active||!el)return
        if(el.videoWidth){
          canvas.width=640
          canvas.height=Math.round(640*el.videoHeight/el.videoWidth)
          ctx.drawImage(el,0,0,canvas.width,canvas.height)
          const img=ctx.getImageData(0,0,canvas.width,canvas.height)
          const qr=jsQR(img.data,img.width,img.height)
          if(qr){read(qr.data);return}
        }
        timer=window.setTimeout(scan,200)
      }
      scan()
    }
    start().catch(()=>{if(active)setError("Camera unavailable. Use HTTPS, allow camera access or type the unit code.")})
    return ()=>{active=false;clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop())}
  },[])
  return error?<p>{error}</p>:<video muted playsInline ref={video}/>
}

function App(){
  const {theme,set}=useStudio(),[editing,edit]=useState(false)

  const [session,setSession]=useState()
  const [stockStale,setStockStale]=useState(false)
  const [rawStock,setStock]=useState([])
  const stock=session?.csrf==="preview"?previewSizes(rawStock):rawStock
  const [mode,setMode]=useState("Dashboard")
  const [message,msg]=useState("")
  const [search,find]=useState("")
  const [category,filter]=useState("")
  const [size,setSize]=useState("")
  const [availability,setAvailability]=useState("All")
  const low=availability==="Low"
  const [units,setUnits]=useState([])
  const [batches,history]=useState([])
  const [selected,select]=useState([])
  const [labelSku,setLabelSku]=useState("")
  const [existing,choose]=useState()
  const [busy,wait]=useState(false)
  const [camera,showCamera]=useState(false)
  const request=useRef("")
  const [changes,setChanges]=useState([])
  const [reason,setReason]=useState("Initial labels")
  const [ready,setReady]=useState(false)
  const [cart,setCart]=useState([])
  const [cash,tender]=useState("")
  const [sale,setSale]=useState()
  const [recent,setRecent]=useState([])
  const [buyer,setBuyer]=useState()
  const [pending,setPending]=useState()
  const paid=/^\d{1,9}(\.\d{1,2})?$/.test(cash)?poisha(cash):0
  const [source,channel]=useState("Shop"),[fee,setFee]=useState(""),[notes,note]=useState("")
  const delivery=fee===""?0:/^\d{1,9}(\.\d{1,2})?$/.test(fee)?poisha(fee):-1
  const bill=payment(cart,paid,Math.max(delivery,0))
  async function loadSales(){
    try{setRecent(await api("sales"))}catch{msg("Unable to refresh sales history.")}
  }
  async function add(code){
    showCamera(false);wait(true);msg("")
    try{
      const [unit]=await api("units?code="+encodeURIComponent(code.trim()))
      if(!unit)throw Error("Unknown unit code.")
      addUnit(cart,unit)
      setCart([...cart,unit]);setSale(undefined)
      if(unit.last_print_revision!==unit.revision)msg("Verify the label against the current price.")
    }catch(e){msg(String(e))}finally{wait(false)}
  }
  async function checkout(){
    if(!bill.valid||busy||delivery<0)return
    const body=pending||JSON.stringify({id:crypto.randomUUID(),tendered:paid,source,delivery,notes,customerId:buyer?.id??null,items:cart.map(({token,revision})=>({token,revision}))})
    wait(true);msg("");setPending(body)
    try{
      const res=await fetch("/api/v1/sales",{method:"POST",headers:{"Content-Type":"application/json","X-CSRF-TOKEN":session.csrf},body})
      if(res.status===423){setPending(undefined);msg("Drawer closed. Ask an admin to open today’s drawer under Returns.");return}
      if(res.status===409||res.status===400){
        setPending(undefined);msg("Review price and stock. Remove and scan changed items again.");return
      }
      if(res.status===401||res.status===403||res.redirected){location.assign("/login");return}
      if(!res.ok)throw Error()
      const receipt=await res.json()
      setSale(receipt);setBuyer(undefined);setPending(undefined);setCart([]);tender("");channel("Shop");setFee("");note("")
      await loadSales();await refresh().catch(()=>msg("Sale saved. Refresh inventory."))
    }catch{msg("Payment status uncertain. Retry the same sale without taking cash again.")}
    finally{wait(false)}
  }
  const [supplierNames,setSupplierNames]=useState([])
  useEffect(()=>{
    if(mode!=="Receive"||!session?.admin)return
    api("receipts/suppliers").then(rows=>setSupplierNames(rows.map(r=>r.name)))
      .catch(()=>msg("Supplier list unavailable. Verify spelling before receiving stock."))
  },[mode,session])
  const admin=session?.admin
  function go(page){
    if(page!==mode)setSize("")
    window.scrollTo(0,0)
    if(page==="Sell"||page==="History")void loadSales()
    setReady(false);setChanges([]);setMode(page);setLabelSku("");msg("");showCamera(false);setUnits([]);history([]);select([]);choose(undefined)
  }
  async function refresh(){
    const products=await api("stock")
    setStock(products)
    setStockStale(false)
  }
  function refreshInBackground(){
    return refresh().catch(()=>setStockStale(true))
  }
  useEffect(()=>{
    api("session").then(setSession).then(refreshInBackground).catch(e=>msg(e.message))
    const timer=setInterval(refreshInBackground,15000)
    return ()=>clearInterval(timer)
  },[])
  async function labels(sku,id){
    go("Labels");setLabelSku(sku);setReason(id?"Initial labels":"Replacement tags");wait(true)
    try{
      const query="?sku="+encodeURIComponent(sku)
      const rows=await api("units"+query)
      setUnits(rows);select(rows.filter(u=>u.receipt===id).map(u=>u.token))
      if(admin)history(await api("receipts"+query))
    }catch(e){msg(String(e))}finally{wait(false)}
  }
  async function editPrice(p){
    go("Pricing");choose(p);wait(true)
    try{setChanges(await api("prices/"+p.sku))}
    catch(e){msg(String(e))}finally{wait(false)}
  }
  async function savePrice(e){
    e.preventDefault()
    if(!existing)return
    const f=new FormData(e.currentTarget)
    wait(true)
    try{
      const body=changePayload(String(f.get("price")),existing.price,existing.revision,String(f.get("reason")))
      await api("prices/"+existing.sku,{method:"PATCH",headers:{"Content-Type":"application/json","X-CSRF-TOKEN":session.csrf},body:JSON.stringify(body)})
      await labels(existing.sku)
      await refresh()
    }catch(e){msg(String(e))}finally{wait(false)}
  }
  async function printLabels(){
    wait(true);msg("")
    try{
      const p=units[0]
      await api("print-jobs/"+p.sku,{method:"POST",headers:{"Content-Type":"application/json","X-CSRF-TOKEN":session.csrf},
        body:JSON.stringify({revision:p.revision,tokens:selected,reason})})
      setUnits(units.map(u=>selected.includes(u.token)?{...u,last_print_revision:u.revision}:u))
      setReady(true)
      requestAnimationFrame(()=>requestAnimationFrame(()=>{window.print();setReady(false);wait(false)}))
    }catch(e){msg(String(e));wait(false)}
  }
  async function receive(event){
    event.preventDefault()
    const f=Object.fromEntries(new FormData(event.currentTarget))
    wait(true)
    try{
      request.current ||= crypto.randomUUID()
      const sku=f.sku.trim().toUpperCase()
      const profit=f.profit?poisha(f.profit):null
      if(existing&&profit!==null&&existing.price!==poisha(f.price)&&!confirm("Change all "+sku+" retail labels to "+money(poisha(f.price))+"?"))return
      const body={...f,profit,revision:existing?.revision,id:request.current,sku,price:poisha(f.price),cost:poisha(f.cost),qty:Number(f.qty),reorder:Number(f.reorder)}
      const result=await api("receipts",{method:"POST",headers:{"Content-Type":"application/json","X-CSRF-TOKEN":session.csrf},body:JSON.stringify(body)})
      request.current=""
      await labels(sku,result.id)
      await refresh()
    }catch(e){msg(String(e))}finally{wait(false)}
  }
  async function lookup(code){
    showCamera(false);setUnits([]);msg("");wait(true)
    try{
      const rows=await api("units?code="+encodeURIComponent(code.trim()))
      if(!rows.length)msg("No matching unit found.")
      if(size&&rows.length&&(rows[0].size??stock.find(p=>p.sku===rows[0].sku)?.size)!==size){msg("Tag does not match size "+size+".");return}
      setUnits(rows)
    }catch{msg("Check the code and connection, then try again.")}finally{wait(false)}
  }
  useEffect(()=>{document.title=(pageLabels[mode]||mode)+" | Dokan_Ghor"},[mode])
  if(!session)return <main className="loading"><article><h1>Dokan_Ghor</h1><p role="status">{message||"Opening your workspace…"}</p>{message&&<button onClick={()=>location.reload()}>Retry</button>}</article></main>
  const sized=stock.filter(p=>!size||p.size===size)
  const visible=sized.filter(p=>(!low||p.qty<=p.reorder)&&(availability!=="Held"||p.held>0)&&(availability!=="Free"||p.qty>0)&&(!category||p.category===category)&&
    [p.name,p.sku,p.category,p.size,p.colour,money(p.price),String(p.price/100)].join(" ").toLowerCase().includes(search.toLowerCase()))
  const brand=theme.brand||session.shop.replaceAll("_"," ")
  return <>{editing&&<Studio theme={theme} set={set} close={()=>edit(false)}/>}<main data-view={mode}>
    <header><div className="crumb"><Icon name={mode}/><span>{session.csrf==="preview"?"Demo · Read only":brand}</span><i>/</i><strong>{pageLabels[mode]||mode}</strong></div><form action="/logout" method="post"><input type="hidden" name="_csrf" value={session.csrf}/><button type="button" aria-label="Customize appearance" title="Customize appearance" onClick={()=>edit(true)}><Icon name="Appearance"/></button><span className="avatar" aria-hidden="true">{session.user.slice(0,2).toUpperCase()}</span><span className="identity">{session.user}<small>{admin?"Administrator":"Staff"}</small></span>{session.csrf==="preview"?<a href="/login">Login preview</a>:<button>Sign out</button>}</form></header>
    <Navigation brand={brand} customize={()=>edit(true)} sell={session.sell} orders={session.orders} print={session.print} admin={session.admin} mode={mode} count={cart.length} disabled={busy||!!pending} visit={page=>{request.current="";go(page)}}/>
    {stockStale&&<p role="alert">Unable to refresh. Stock may be stale. <button type="button" onClick={refreshInBackground}>Retry stock</button></p>}
    {message&&<p role="alert">{message}</p>}
    {mode==="Dashboard"&&<Dashboard session={session} theme={theme} stock={stock} visit={p=>{if(["Free","Held","Low","Inventory"].includes(p)){setAvailability(p==="Inventory"?"All":p);find("");filter("");go("Inventory")}else go(p)}}/> }
    {mode==="Reports"&&admin&&<Reports csrf={session.csrf}/>}
    {mode==="Orders"&&session.orders&&<OnlineOrders csrf={session.csrf} user={session.user} admin={session.admin} refresh={refresh}/>}
    {mode==="Suppliers"&&admin&&<Suppliers csrf={session.csrf} refresh={refresh}/>}
    {mode==="Purchases"&&admin&&<Purchases api={api}/>}
    {mode==="Analytics"&&admin&&<Analytics csrf={session.csrf}/>}
    {mode==="Returns"&&admin&&<Returns csrf={session.csrf} refresh={refresh}/>}
    {mode==="Customers"&&session.sell&&<Customers admin={session.admin} csrf={session.csrf} choose={b=>{setBuyer(b);setSale(undefined);go("Sell")}}/>}
    {mode==="Sell"&&session.sell&&<>
      <h1>Cash checkout</h1>
      <div className="row"><div><strong>{buyer?.name??"Walk-in customer"}</strong>{buyer&&<small>Mobile ending {buyer.ending}</small>}</div>
        <button disabled={busy||!!pending} onClick={()=>go("Customers")}>{buyer?"Change customer":"Add customer"}</button>
        {buyer&&<button disabled={busy||!!pending} onClick={()=>setBuyer(undefined)}>Remove</button>}</div>
      <div className="saleGrid"><article><h2>Current order · {cart.length}</h2>
      <form onSubmit={e=>{e.preventDefault();const form=e.currentTarget;void add(String(new FormData(form).get("code")));form.reset()}}>
      <input aria-label="Unit number or QR value" name="code" placeholder="Unit number or QR value" required/>
      <button disabled={busy||!!pending||camera}>Add item</button>
      <button type="button" disabled={busy||!!pending} onClick={()=>showCamera(!camera)}>{camera?"Stop":"Scan QR"}</button></form>
      {camera&&<Camera read={add}/>}
      {cart.map(u=><div className="row" key={u.token}>{u.name} {displaySize(u.size||stock.find(p=>p.sku===u.sku)?.size)} #{u.code}<strong>{money(u.price)}</strong><button disabled={busy||!!pending||camera} onClick={()=>setCart(cart.filter(v=>v.token!==u.token))}>Remove</button></div>)}
      {!cart.length&&<p className="placeholder">Scan a QR tag or enter a unit number to start a sale.</p>}</article>
      <article className="payment">
        <label>Sales channel <select disabled={busy||!!pending} value={source} onChange={e=>channel(e.target.value)}>{["Shop","Facebook","Instagram","WhatsApp","Phone","Other"].map(s=><option key={s}>{s}</option>)}</select></label>
        <label>Delivery collected (BDT)<input disabled={busy||!!pending} inputMode="decimal" placeholder="0.00" value={fee} onChange={e=>setFee(e.target.value)}/></label>
        {delivery<0&&<p role="alert">Enter a valid non-negative fee.</p>}
        <label>Sale notes<input disabled={busy||!!pending} maxLength={300} value={notes} onChange={e=>note(e.target.value)}/></label>
        <p>Goods {money(bill.total-Math.max(delivery,0))}</p>Total <b>{money(bill.total)}</b>
        <label>Cash received (৳) <input inputMode="decimal" disabled={busy||!!pending} value={cash} onChange={e=>tender(e.target.value)}/></label>
        <button className="exact" disabled={busy||!!pending||!cart.length} onClick={()=>tender((bill.total/100).toFixed(2))}>Exact amount</button>
        <p aria-live="polite">{bill.change<0?"Remaining":"Change"} {money(Math.abs(bill.change))}</p>
        <button className="active" disabled={busy||camera||delivery<0||!bill.valid} onClick={checkout}>{pending?"Retry same sale":"Confirm cash sale"}</button></article></div>
      {sale&&<article id="receipt"><strong>{session.shop} · Receipt #{sale.number}</strong>
        {sale.customer_name&&<p>{sale.customer_name}</p>}
        <p>{sale.cashier} · {new Date(sale.sold_at).toLocaleString("en-GB",{timeZone:"Asia/Dhaka"})} Dhaka</p>
        {sale.items.map(i=><div key={i.code}>{i.name} #{i.code} · {money(i.price)}</div>)}
        <p>{sale.source} · Delivery {money(sale.delivery)}</p><b>{money(sale.total+sale.delivery)}</b>Cash {money(sale.tendered)} · Change {money(sale.change_due)}
        <p><button onClick={()=>window.print()}>Print receipt</button></p></article>}
    </>}
    {(mode==="History"||mode==="Sell")&&<>
      {mode==="History"?<h1>Sales history</h1>:<h2>My recent sales</h2>}{!recent.length&&<p>No recent sales to show.</p>}
      {recent.map(r=><div className="row" key={r.number}>#{r.number} · {new Date(r.sold_at).toLocaleString("en-GB",{timeZone:"Asia/Dhaka"})}{r.source} <strong>{money(r.total+r.delivery)}</strong></div>)}
    </>}
    {mode==="Workforce"&&<Workforce admin={session.admin} csrf={session.csrf} visit={go}/>}
    {mode==="Team"&&admin&&<Team key="team" csrf={session.csrf} manage={true}/>}
    {mode==="Password"&&<Team key="password" csrf={session.csrf} manage={false}/>}

    {busy&&<p>Working…</p>}
    {mode==="Inventory"&&<>
      <div className="overview"><div><small>INVENTORY</small><h1>Stock overview</h1></div>
        {admin&&<button data-tone="success" onClick={()=>go("Receive")}><Icon name="Receive"/>Receive stock</button>}
        {session.sell&&<button className="active" onClick={()=>go("Sell")}><Icon name="Sell"/>Checkout{cart.length?" ("+cart.length+")":""}</button>}
      </div>
      <section className="metrics">{[["Free pieces",stock.reduce((a,p)=>a+p.qty,0)],["Held for orders",stock.reduce((a,p)=>a+(p.held??0),0)],["Owned pieces",stock.reduce((a,p)=>a+(p.owned??p.qty),0)]].map(([k,v],i)=><article key={k}><span><Icon name={["Inventory","Receive","Analytics"][i]}/></span>{k}<b>{v}</b></article>)}</section>
      <aside><input aria-label="Search" placeholder="Name, SKU or price" value={search} onChange={e=>find(e.target.value)}/>
      <select aria-label="Category" value={category} onChange={e=>filter(e.target.value)}><option value="">All categories</option>{Array.from(new Set(stock.map(p=>p.category))).map(c=><option key={c}>{c}</option>)}</select>
      <SizeFilter items={stock} value={size} onChange={setSize}/><select aria-label="Stock status" value={availability} onChange={e=>setAvailability(e.target.value)}>
        <option value="All">All products</option>
        <option value="Free">Available to sell</option>
        <option value="Held">Reserved for orders</option>
        <option value="Low">Low stock ({stock.filter(p=>p.qty<=p.reorder).length})</option>
      </select></aside>
      <div className="listTitle"><h2>Products <small>{visible.length} of {stock.length}</small></h2>
        {(search||category||size||availability!=="All")&&<button onClick={()=>{find("");filter("");setSize("");setAvailability("All")}}>Clear filters</button>}</div>
      {!visible.length&&<p>{stock.length?"No matching products.":"No products yet. An admin can add the first receipt under Receive."}</p>}
      {visible.map(p=><div className="row stockRow" key={p.sku}><div className="productName">{p.photographed?<img loading="lazy" width="42" height="48" style={{objectFit:"cover"}} src={"/api/v1/stock/photo/"+p.sku} alt=""/>:<span aria-hidden="true">{p.name.slice(0,1)}</span>}<div><strong>{p.name}</strong><small>{p.sku} · {p.category} {[p.colour,displaySize(p.size)].filter(Boolean).join(" · ")}</small></div></div><strong>{money(p.price)}</strong>
      <span className={p.qty<=p.reorder?"warning":"available"}>{p.qty} free {p.qty<=p.reorder?"· Low":""}<small style={{display:"block"}}>{p.held??0} held · {p.owned??p.qty} owned</small></span>
      <div className="actions">{admin&&<button data-tone={p.published?"danger":"success"} disabled={busy} onClick={async()=>{
        if(!confirm((p.published?"Remove from":"Publish to")+" online store: "+p.name+"?"))return
        wait(true)
        try{await api("team/listing/"+encodeURIComponent(p.sku)+"?publish="+!p.published,{method:"POST",headers:{"X-CSRF-TOKEN":session.csrf}});await refresh()}
        catch(e){msg(String(e))}finally{wait(false)}
      }}>{p.published?"Unpublish":"Publish"}</button>}{admin&&<button data-tone="info" onClick={()=>editPrice(p)}>Edit price</button>}{session.print&&<button data-tone="brand" onClick={()=>labels(p.sku)}>View labels</button>}</div></div>)}
    </>}
    {((mode==="Pricing"&&admin)||(mode==="Labels"&&session.print))&&<>
      <h1>{mode==="Pricing"?"Edit prices":"QR labels"}</h1>
      <label className="sizeCheck">Filter existing products by size <SizeFilter items={stock} value={size} disabled={busy} onChange={s=>{setSize(s);choose(undefined);setLabelSku("");setUnits([]);setReady(false);select([])}}/></label><label className="productChooser">Product <select disabled={busy} value={mode==="Labels"?labelSku:existing?.sku??""} onChange={e=>{
        const item=stock.find(p=>p.sku===e.target.value)
        if(item)void (mode==="Labels"?labels(item.sku):editPrice(item))
      }}><option value="" disabled>{stock.length?"Choose a product":"No products available"}</option>
        {sized.map(p=><option key={p.sku} value={p.sku}>{[p.name,p.colour,displaySize(p.size),p.sku].filter(Boolean).join(" / ")}</option>)}
      </select></label>
    </>}
    {mode==="Pricing"&&admin&&existing&&<>
      <h2>{existing.name} · {existing.sku}</h2>
      <p>Current price <strong>{money(existing.price)}</strong>. A change applies to every available piece. Replace old labels after saving.</p>
      <DetailsEditor key={existing.sku} product={existing} save={async data=>{
        await api("team/products/"+existing.sku,{method:"PUT",headers:{"Content-Type":"application/json","X-CSRF-TOKEN":session.csrf},body:JSON.stringify(data)})
        await refresh()
      }}/>
      <form key={existing.sku} className="entry" onSubmit={savePrice}>
        <label>New retail price (৳)<input name="price" inputMode="decimal" required/></label>
        <label>Reason<input name="reason" required maxLength={200}/></label>
        <button className="active" disabled={busy}>Save price &amp; review labels</button>
      </form>
      <h2>Price history</h2>
      {!busy&&!changes.length&&<p>No changes recorded.</p>}
      {changes.map(c=><article key={c.revision}><strong>{money(c.old_price)} → {money(c.new_price)}</strong> · {c.reason}
        <small>{c.actor} · {new Date(c.changed_at).toLocaleString("en-GB",{timeZone:"Asia/Dhaka"})} Dhaka</small></article>)}
    </>}
    {mode==="Receive"&&admin&&<><h1>Receive stock</h1>
      <label className="sizeCheck">Filter existing products by size <SizeFilter items={stock} value={size} disabled={busy} onChange={s=>{setSize(s);choose(undefined);setLabelSku("");setUnits([]);setReady(false);select([])}}/></label><select aria-label="Product" value={existing?.sku||""} onChange={e=>choose(stock.find(p=>p.sku===e.target.value))}><option value="">New product</option>{sized.map(p=><option key={p.sku} value={p.sku}>{[p.name,p.colour,displaySize(p.size),p.sku].filter(Boolean).join(" / ")}</option>)}</select>
      <form className="entry" key={existing?.sku} onSubmit={receive}>
      <label>Product code<input required name="sku" pattern="[A-Za-z0-9_\-]{1,40}" readOnly={!!existing} defaultValue={existing?.sku}/></label>
      <label>Product name<input required name="name" maxLength={120} readOnly={!!existing} defaultValue={existing?.name}/></label>
      <label>Category<input required name="category" maxLength={60} readOnly={!!existing} defaultValue={existing?.category}/></label>
      {existing?(displaySize(existing.size)&&<p>Size {existing.size}</p>):<Fields/>}
      <ReceivingPrices product={existing}/>
      <label>Low stock at<input required name="reorder" type="number" min="0" readOnly={!!existing} defaultValue={existing?.reorder??3}/></label>
      <label>Pieces<input name="qty" type="number" required min="1" max="500" defaultValue="1"/></label>
      <label>Received on<input name="received" type="date" required defaultValue={today()} max={today()}/></label>
      <label>Supplier<input required name="supplier" list="supplier-list" maxLength={120}/><datalist id="supplier-list">{supplierNames.map(name=><option key={name} value={name}/>)}</datalist></label>
      <label>Invoice reference<input required name="invoice" maxLength={80}/></label>
      <label>Notes<input name="notes" maxLength={500}/></label>
      <button className="active" disabled={busy}>Save &amp; prepare tags</button></form></>}
    {mode==="Scan"&&<><h1>Price lookup</h1><label className="sizeCheck">Check tag size <SizeFilter items={stock} value={size} disabled={busy||camera||!!pending} onChange={s=>{setSize(s);setUnits([])}}/></label><form onSubmit={e=>{e.preventDefault();lookup(String(new FormData(e.currentTarget).get("code")))}}>
      <input required name="code" placeholder="Unit number or QR value"/> <button disabled={busy}>Find</button></form>
      <button disabled={busy} className="active" onClick={()=>showCamera(!camera)}>{camera?"Stop camera":"Scan QR"}</button>
      {camera&&<Camera read={lookup}/>}
      {units.map(u=><article key={u.token}>{[u.name,displaySize(u.size),u.colour,u.sku].filter(Boolean).join(" · ")}<b>{money(u.price)}</b>#{u.code} · {u.status} · {tagState(u)}<small>Check the physical label against this live price.</small></article>)}</>}
    {mode==="Labels"&&labelSku&&<><h2>{units[0]?.name??labelSku} · Tags</h2>
      {batches.map(b=><details key={b.id}><summary>{b.received} · {b.supplier} · {b.qty} pcs</summary>Invoice {b.invoice} · Unit cost {money(b.cost)} · {b.notes}</details>)}
      <p>Print requests are logged when you open the dialog. Check the paper tags before attaching them. Maximum 500 per batch.</p>
      <label>Print reason <input value={reason} maxLength={200} onChange={e=>setReason(e.target.value)}/></label>
      <aside><button onClick={()=>select(units.slice(0,500).map(u=>u.token))}>Select first {Math.min(500,units.length)}</button>
      <button onClick={()=>select(units.filter(u=>u.last_print_revision!==u.revision).slice(0,500).map(u=>u.token))}>Select missing or outdated</button><button onClick={()=>select([])}>Clear</button>
      <button className="active" disabled={busy||!selected.length||selected.length>500||!reason.trim()} onClick={printLabels}>Print {selected.length} tags</button></aside>
      {units.map(u=><label key={u.token} className="row"><input type="checkbox" checked={selected.includes(u.token)} onChange={e=>select(e.target.checked?[...selected,u.token]:selected.filter(t=>t!==u.token))}/>#{u.code} · {u.sku} · {money(u.price)} · {u.received} · {tagState(u)}</label>)}</>}
  </main>
  {mode==="Labels"&&<div id="sheet" className={ready?"approved":""}>{units.filter(u=>selected.includes(u.token)).map(u=><div className="tag" key={u.token}><QRCodeSVG value={u.token} size={96} marginSize={4}/><div>{session.shop}<br/>{u.name} {displaySize(u.size)}<br/>{u.sku} #{u.code}<br/><strong>{money(u.price)}</strong></div></div>)}</div>}</>
}
createRoot(document.getElementById("root")).render(<App/>)


if("serviceWorker" in navigator && window.isSecureContext && !import.meta.env.DEV) navigator.serviceWorker.register("/sw.js").catch(console.warn)
