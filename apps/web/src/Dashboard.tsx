import {useEffect,useState} from "react"
import {money} from "./money"
import "./dashboard.css"
import {Icon} from "./Navigation"

type Summary={
 day:string,day_net:number,month_net:number,receipts:number,refunds:number,drawer:boolean,
 leave_pending?:number,pending?:number,employees?:number,customers?:number,
 profile?:{commission_bp:number,target:number,full_name:string,employee_id:number,designation:string,phone:string,address:string,email:string,joined:string}[],
 week?:{day:string,net:number}[],
 recent:{number:number,sold_at:string,cashier:string,total:number}[]
}
function Trend({data}:{data:Summary}){
 const [index,pick]=useState(6)
 const days=Array.from({length:7},(_,i)=>{
   const date=new Date(data.day+"T00:00:00Z")
   date.setUTCDate(date.getUTCDate()+i-6)
   const day=date.toISOString().slice(0,10)
   return {day,value:data.week?.find(v=>v.day===day)?.net??0,label:date.toLocaleDateString("en-GB",{weekday:"short",timeZone:"UTC"})}
 })
 const max=Math.max(0,...days.map(d=>d.value)),min=Math.min(0,...days.map(d=>d.value)),span=max-min||1
 return <article className="trend"><h2>Net sales · Last 7 days</h2>
  <output aria-live="polite">{days[index].day} · <strong>{money(days[index].value)}</strong></output>
  <div className="bars">{days.map(({day,value,label},i)=>
   <button key={day} aria-label={day+" "+money(value)} aria-pressed={index===i} onClick={()=>pick(i)} onFocus={()=>pick(i)}>
    <span><i style={{bottom:100*(Math.min(0,value)-min)/span+"%",height:Math.abs(value)*100/span+"%",background:value<0?"#c45b42":undefined}}/></span>{label}
   </button>)}</div></article>
}
type Props={session:{admin:boolean,user:string,sell:boolean,orders:boolean},visit:(page:string)=>void}
export function Dashboard({session,visit}:Props){
 const [data,set]=useState<Summary>(),[error,say]=useState(""),[version,refresh]=useState(0)
 const {admin,user,sell,orders}=session
 useEffect(()=>{
   const controller=new AbortController()
   async function load(){
     try{
       const r=await fetch("/api/v1/dashboard",{signal:controller.signal,cache:"no-store"})
       if(r.status===401||r.redirected){location.assign("/login");return}
       if(!r.ok)throw Error()
       const result=await r.json()
       if(!controller.signal.aborted){set(result);say("")}
     }catch{if(!controller.signal.aborted)say("Unable to refresh the dashboard. Check the connection before using these figures.")}
   }
   void load()
   const timer=setInterval(load,60000)
   return ()=>{controller.abort();clearInterval(timer)}
 },[version])
 const profile=data?.profile?.[0]
 return <div className="home">
   <div className="homeTitle"><div><small>{admin?"OWNER WORKSPACE":"EMPLOYEE WORKSPACE"}</small>
     <h1>{admin?"Shop overview":"Welcome, "+(profile?.full_name||user)}</h1></div>
     <button onClick={()=>refresh(v=>v+1)}><Icon name="History"/>Refresh</button>
   </div>
   {error&&<p role="alert">{error}</p>}
   {!data&&!error&&<p role="status">Loading sales…</p>}
   {data&&<>
     <div className="homeBanner">
       <div><small>{data.day} · Dhaka</small><h2>{admin?"Today's net sales":"My net sales today"}</h2>
         <strong>{money(data.day_net)}</strong></div>
       <div><span>{data.drawer?"Drawer open":"Drawer closed"}</span>
         {admin&&!data.drawer?<button onClick={()=>visit("Returns")}>Manage drawer</button>:
          sell?<button disabled={!data.drawer} onClick={()=>visit("Sell")}>New sale</button>:<button onClick={()=>visit("Scan")}>Look up price</button>}
       </div>
     </div>
     <h2>{admin?"This month":"My performance this month"}</h2>
     <div className="homeNumbers">
       <article><Icon name="Analytics"/>Net sales<b>{money(data.month_net)}</b></article>
       <article><Icon name="Purchases"/>Receipts<b>{data.receipts}</b></article>
       <article><Icon name="Returns"/>Refunds<b>{money(data.refunds)}</b></article>
     </div>
     <small>Refunds count on the return date against the original seller.</small>
     {profile&&profile.commission_bp>0&&<p>Estimated commission this month · <strong>{money(Math.round(Math.max(0,data.month_net)*profile.commission_bp/10000))}</strong></p>}
     {profile&&profile.target>0&&<article><strong>Monthly goal · {money(profile.target)}</strong>
       <p>{(100*data.month_net/profile.target).toFixed(1)}% achieved</p>
       <progress aria-label="Monthly sales progress" max={profile.target} value={Math.max(0,data.month_net)} style={{width:"100%"}}/></article>}
     <div className="insights">{data.week&&<Trend data={data}/>}<article><h2>{admin?"Manage your shop":"My tools"}</h2>
     <div className="homeActions">
       <button onClick={()=>visit("Workforce")}>Attendance & pay{admin&&data.leave_pending?" · "+data.leave_pending+" leave pending":""}</button>
       {admin&&<><button onClick={()=>visit("Team")}>Active staff · {data.employees}</button>
       <button onClick={()=>visit("Reports")}>Reports & CSV</button>
       <button onClick={()=>visit("Customers")}>Customers · {data.customers}</button></>}
       {!admin&&sell&&<button onClick={()=>visit("Customers")}>Find or add customer</button>}
       {orders&&<button onClick={()=>visit("Orders")}>{admin?"Open orders":"My claimed orders"} · {data.pending}</button>}
       <button onClick={()=>visit(admin?"Analytics":"History")}>{admin?"Analytics":"My sales history"}</button>
       <a href="/store.html" target="_blank" rel="noopener">Visit store ↗</a>
     </div>
     </article></div>
     {profile&&<details><summary>My profile · #{profile.employee_id}</summary>
       <p>{profile.full_name} · {profile.designation||"Staff"}</p>
       <p>{profile.phone} {profile.email}</p><p>{profile.address}</p>
       {profile.joined&&<p>Joined {profile.joined}</p>}<small>Ask the owner to correct your details.</small></details>}
     <h2>{admin?"Recent receipts":"My recent receipts"}</h2>
     {!data.recent.length&&<p>No receipts this month.</p>}
     {data.recent.map(r=><div className="row" key={r.number}><div>#{r.number} · {r.cashier}
       <small>{new Date(r.sold_at).toLocaleString("en-GB",{timeZone:"Asia/Dhaka"})}</small></div>
       <strong>{money(r.total)}</strong></div>)}
   </>}
 </div>
}
