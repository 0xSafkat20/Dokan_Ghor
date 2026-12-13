import {useState,useEffect} from "react"
import {money,poisha} from "./money"
type Order={id:string,state:string,assigned:string,buyer:string,phone:string,address:string,items:string,total:number,held:string|null}
export function OnlineOrders({csrf,user,admin,refresh}:{csrf:string,user:string,admin:boolean,refresh:()=>Promise<void>}){
  const [rows,set]=useState<Order[]>([]),[message,say]=useState(""),[busy,wait]=useState(false)
  async function load(){
    const r=await fetch("/api/v1/orders",{cache:"no-store"})
    if(!r.ok||r.redirected)throw Error("Sign in again.")
    set(await r.json())
  }
  useEffect(()=>{void load().catch(e=>say(String(e)))},[])
  async function act(o:Order,action:string,codes?:number[],delivery=0){
    if(action==="PAID"&&!confirm("Confirm delivery and receipt of "+money(o.total+delivery)+" in cash, including "+money(delivery)+" delivery?"))return
    if(action==="RELEASE"&&!confirm("Return this order to the unassigned queue? Confirm handover with the original employee first."))return
    if(action==="CANCELLED"&&!confirm("Cancel this order?"))return
    wait(true);say("")
    try{
      const r=await fetch("/api/v1/orders/"+o.id,{method:"POST",headers:{"Content-Type":"application/json","X-CSRF-TOKEN":csrf},body:JSON.stringify({action,codes,delivery})})
      if(!r.ok||r.redirected)throw Error(r.status===423?"Open the drawer first.":"Refresh orders and check stock and reserved unit numbers.")
      const result=await r.json()
      say(result.number?"Paid. Receipt #"+result.number:"Order updated.")
      await load();await refresh()
    }catch(e){say(String(e)+" Verify sales history before retrying.")}finally{wait(false)}
  }
  return <div><h1>Online orders</h1><aside><button disabled={busy} onClick={()=>load().catch(e=>say(String(e)))}>Refresh</button><a href="/store" target="_blank" rel="noopener">Open storefront</a></aside>
    <p>Claiming reserves specific units at the requested price. Releasing or cancelling frees them.</p>
    {message&&<p role="status">{message}</p>}
    {!rows.length&&<p>No open orders.</p>}
    {rows.map(o=><article key={o.id}><strong>{o.buyer} · {money(o.total)}</strong><small>{o.id} · {o.assigned||"Unassigned"}</small>
      <p>{o.items}</p><p>{o.phone} {o.address}</p>
      {o.state==="NEW"&&<button data-tone="success" disabled={busy} onClick={()=>act(o,"CONFIRMED")}>Claim and reserve</button>}
      {o.held&&<p>Reserved units <strong>{o.held}</strong></p>}
      {o.state==="CONFIRMED"&&!o.held&&<p role="alert">Stock unavailable at upgrade. Ask the owner to release this order before claiming again.</p>}
      {o.assigned===user&&o.held&&<form onSubmit={e=>{e.preventDefault();
        const data=new FormData(e.currentTarget)
        try{
          const delivery=poisha(String(data.get("delivery")).trim())
          if(delivery+o.total>99999999999)throw Error("Total exceeds the cash payment limit.")
          void act(o,"PAID",String(data.get("codes")).trim().split(/[,\s]+/).map(Number),delivery)
        }catch(error){say(String(error))}
      }}>
        <label>Delivery fee (BDT) <input name="delivery" inputMode="decimal" required defaultValue="0"/></label>
        <label>Unit numbers <input name="codes" required placeholder="101, 102"/></label><button className="active" disabled={busy}>Delivered and cash received</button></form>}
      {admin&&o.state==="CONFIRMED"&&<button data-tone="warning" disabled={busy} onClick={()=>act(o,"RELEASE")}>Release assignment</button>}
      {(admin||o.assigned===user)&&<button data-tone="danger" disabled={busy} onClick={()=>act(o,"CANCELLED")}>Cancel order</button>}
    </article>)}</div>
}
