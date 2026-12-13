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

 const [bars,toggle]=useState(false)
 const y=(n:number)=>12+154*(max-n)/span
 const line=days.map((d,i)=>[i*90+10,y(d.value)])
 const path=line.reduce((p,[x,h],i)=>i?p+" C"+(x-45)+" "+line[i-1][1]+","+(x-45)+" "+h+","+x+" "+h:"M"+x+" "+h,"")
 return <article className="dgCard">
   <div className="dgFlex"><h2>Sales overview</h2><div className="dgSwitch">{["Line","Bars"].map((t,i)=><button key={t} aria-pressed={bars===!!i} onClick={()=>toggle(!!i)}>{t}</button>)}</div></div>
   <div className="dgFlex dgCaption"><span>Last 7 days · Net sales</span><b>{days[index].label} · {money(days[index].value)}</b></div>
   <div className="dgGraph">
    <div className="dgTicks">{[0,1,2,3,4].map(i=><span key={i}>{new Intl.NumberFormat("en",{notation:"compact",maximumFractionDigits:1}).format((max-i*span/4)/100)}</span>)}</div>
    <div className="dgPlot"><svg viewBox="0 0 560 178" preserveAspectRatio="none" width="100%" height="178" aria-hidden="true">
     <defs><linearGradient id="fillSales" x1="0" y1="0" x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".27"/><stop offset="1" stopColor="currentColor" stopOpacity=".015"/></linearGradient></defs>
     {[0,1,2,3,4].map(i=><path key={i} d={"M0 "+(12+i*38.5)+"h560"} stroke="var(--line)" strokeDasharray="4 4"/>)}
     {bars?line.map(([x,h],i)=><rect key={i} x={x*.9+12} width="32" rx="3" y={Math.min(y(0),h)} height={Math.abs(y(0)-h)} opacity={i===index?1:.48} fill="currentColor"/>):<>
      <path d={path+" L550 "+y(0)+" L10 "+y(0)+"Z"} fill="url(#fillSales)"/>
      <path d={path} fill="none" stroke="currentColor" strokeWidth="3" vectorEffect="non-scaling-stroke"/>
      <path d={"M"+line[index][0]+" 12V166"} stroke="currentColor" strokeDasharray="4 4" opacity=".5"/>
     </>}
    </svg>
    {days.map((d,i)=><button key={d.day} style={{left:(bars?(line[i][0]*.9+28):line[i][0])/5.6+"%"}} aria-label={d.day+" "+money(d.value)} aria-pressed={i===index} onFocus={()=>pick(i)} onMouseEnter={()=>pick(i)} onClick={()=>pick(i)}>{!bars&&<i style={{top:line[i][1]-5}}/>}<span>{d.label}</span></button>)}
    </div>
   </div>
 </article>
}
type Item={name:string,sku:string,category:string,qty:number,reorder:number,held?:number,owned?:number}
function Mix({stock,visit}:{stock:Item[],visit:Props["visit"]}){
 const held=stock.reduce((sum,p)=>sum+(p.held??0),0)
 const owned=stock.reduce((sum,p)=>sum+(p.owned??p.qty),0)
 const sums=new Map<string,number>()
 stock.forEach(p=>sums.set(p.category,(sums.get(p.category)||0)+p.qty))
 const list=Array.from(sums).sort((a,b)=>b[1]-a[1])
 if(list.length>5)list.push(["Other categories",list.splice(4).reduce((n,p)=>n+p[1],0)])
 const total=stock.reduce((n,p)=>n+p.qty,0)
 const colors=["var(--accent)","#19b8a2","#f6b34d","#679dfa","#ec799f"]
 let start=0
 const slices=list.map(([_,n],i)=>{const from=start;start+=n*100/(total||1);return colors[i]+" "+from+"% "+start+"%"}).join(",")
 return <article className="dgCard dgStock"><div className="dgFlex"><h2>Stock overview</h2><button className="dgLink" onClick={()=>visit("Inventory")}>View all ↗</button></div>
 <div className="dgCaption">Available pieces by category</div>
 <div className="dgMix"><div className="dgRing" style={{background:total?"conic-gradient("+slices+")":"var(--line)"}}><div><b>{total}</b>Available</div></div>
 <div>{list.map(([label,n],i)=><div key={i}><i style={{background:colors[i]}}/>{label}<b>{n}</b></div>)}{!list.length&&"No stock yet"}</div></div>
 <div className="dgAvailability">
   <button onClick={()=>visit("Inventory")}><span>Owned</span><b>{owned}</b></button>
   <button onClick={()=>visit("Free")}><span>Available</span><b>{total}</b></button>
   <button onClick={()=>visit("Held")}><span>Reserved</span><b>{held}</b></button>
 </div></article>
}
type Props={stock:Item[],theme:typeof import("./Studio").defaults,session:{admin:boolean,user:string,sell:boolean,orders:boolean},visit:(page:string)=>void}
export function Dashboard({session,visit,stock,theme}:Props){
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

 const low=stock.filter(p=>p.qty<=p.reorder).sort((a,b)=>a.qty-b.qty)
 return <div className="dgHome">
 {error&&<p role="alert">{error} <button onClick={()=>refresh(v=>v+1)}>Retry</button></p>}
 {!data&&!error&&<p role="status">Loading sales…</p>}
 {data&&<>
 <div className="dgFlex dgHeading"><div><h1>{admin?"Dashboard":"Welcome, "+(profile?.full_name||user)}</h1><div className="dgCaption">{new Date(data.day+"T12:00:00Z").toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:"Asia/Dhaka"})} · Dhaka</div></div>
 <div className="dgControls"><span className={data.drawer?"dgOpen":""}>● Drawer {data.drawer?"open":"closed"}</span>
 <button title="Refresh sales" aria-label="Refresh sales" onClick={()=>refresh(v=>v+1)}><Icon name="History"/></button>
 <button className="active" onClick={()=>visit(!data.drawer&&admin?"Returns":sell&&data.drawer?"Sell":"Scan")}>{!data.drawer&&admin?"Open drawer":sell&&data.drawer?"＋ New sale":"Look up price"}</button></div></div>
 <div className="dgMetrics">
 {[
 ["Sell","Today’s net sales",money(data.day_net),admin?"Analytics":"History"],
 ["Analytics","Monthly net sales",money(data.month_net),admin?"Analytics":"History"],
 ["History","Monthly receipts",data.receipts,admin?"Reports":"History"],
 ...(orders?[["Orders",admin?"Open orders":"My orders",data.pending??0,"Orders"]]:[["Returns","Monthly refunds",money(data.refunds),"History"]])
 ].map(([icon,label,value,page])=><button key={label} onClick={()=>visit(String(page))}><span><Icon name={String(icon)}/>{label}</span><b>{value}</b></button>)}
 </div>
 <div className="dgPanels">{theme.chart&&data.week&&<Trend data={data}/>}{theme.mix&&<Mix stock={stock} visit={visit}/>}</div>
 <div className="dgPanels">
 {theme.recent&&<article className="dgCard"><div className="dgFlex"><h2>Recent receipts</h2><button className="dgLink" onClick={()=>visit(admin?"Reports":"History")}>View all ↗</button></div>
 <div className="dgTable"><table><thead><tr><th>Receipt</th><th>Cashier</th><th>Date</th><th>Amount</th></tr></thead><tbody>
 {data.recent.map(r=><tr key={r.number}><td>#{r.number}</td><td>{r.cashier}</td><td>{new Date(r.sold_at).toLocaleDateString("en-GB",{timeZone:"Asia/Dhaka",day:"numeric",month:"short"})}</td><td>{money(r.total)}</td></tr>)}
 </tbody></table></div>{!data.recent.length&&<p>No receipts this month.</p>}</article>}
 {theme.alerts&&<article className="dgCard"><div className="dgFlex"><h2>Low stock · {low.length}</h2><button className="dgLink" onClick={()=>visit("Low")}>Review ↗</button></div>
 {low.slice(0,5).map(p=><div key={p.sku} className="dgItem"><Icon name="Inventory"/><div>{p.name}<small>{p.sku}</small></div><b>{p.qty} left</b></div>)}{!low.length&&<p>All items are above their reorder levels.</p>}</article>}
 </div>
 <div className="dgControls">
 {admin&&<><button onClick={()=>visit("Customers")}>Customers · {data.customers}</button><button onClick={()=>visit("Team")}>Active staff · {data.employees}</button></>}
 <button onClick={()=>visit("Workforce")}>Attendance & pay{data.leave_pending?" · "+data.leave_pending+" pending":""}</button>
 <button onClick={()=>visit(admin?"Returns":"History")}>Monthly refunds · {money(data.refunds)}</button>
 </div>
     {profile&&profile.commission_bp>0&&<p>Estimated commission this month · <strong>{money(Math.round(Math.max(0,data.month_net)*profile.commission_bp/10000))}</strong></p>}
     {profile&&profile.target>0&&<article><strong>Monthly goal · {money(profile.target)}</strong>
       <p>{(100*data.month_net/profile.target).toFixed(1)}% achieved</p>
       <progress aria-label="Monthly sales progress" max={profile.target} value={Math.max(0,data.month_net)} style={{width:"100%"}}/></article>}
     {profile&&<details><summary>My profile · #{profile.employee_id}</summary>
       <p>{profile.full_name} · {profile.designation||"Staff"}</p>
       <p>{profile.phone} {profile.email}</p><p>{profile.address}</p>
       {profile.joined&&<p>Joined {profile.joined}</p>}<small>Ask the owner to correct your details.</small></details>}
 </>}
 </div>
}
