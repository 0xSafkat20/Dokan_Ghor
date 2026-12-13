import {useEffect,useState} from "react"
import {money,poisha,today} from "./money"
import {quote} from "./reports"
import "./workforce.css"

type Pay={login:string,full_name:string,employee_id:number,shift_start:string|null,active:boolean,net:number,target:number,
 salary:number|null,bonus:number,deduction:number,advance:number,commission:number,revision:number,memo:string,paid_at:string|null,paid_by:string|null}
type Day={day:string,login:string,status:string,late:boolean,clock_in:string|null,clock_out:string|null}
type Leave={id:number,login:string,starts:string,ends:string,reason:string,state:string,decided_by:string}
type Data={pay:Pay[],days:Day[],leave:Leave[],open:{day:string}[]}
type Save=(path:string,body:object,method?:string)=>Promise<void>
const time=(value:string|null)=>value?new Date(value).toLocaleString("en-GB",{timeZone:"Asia/Dhaka",dateStyle:"short",timeStyle:"short"}):""
const amount=(p:Pay)=>(p.salary??0)+p.commission+p.bonus-p.deduction-p.advance
function download(name:string,body:string,type:string){
 const a=document.createElement("a")
 a.href=URL.createObjectURL(new Blob([body],{type}))
 a.download=name
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function Payroll({p,period,admin,save}:{p:Pay,period:string,admin:boolean,save:Save}){
 const [bonus,add]=useState((p.bonus/100).toFixed(2)),[advance,prepay]=useState((p.advance/100).toFixed(2))
 const [deduction,subtract]=useState((p.deduction/100).toFixed(2)),[memo,note]=useState(p.memo)
 let due:number|undefined
 try{due=(p.salary??0)+p.commission+poisha(bonus)-poisha(advance)-poisha(deduction)}catch{}
 const valid=due!==undefined&&due>=0
 const fixed=!!p.paid_at||!admin
 const rows=[["Base",p.salary??0],["Commission",p.commission],["Bonus",p.bonus],["Advance",-p.advance],["Deductions",-p.deduction],["Net pay",amount(p)]] as const
 function slip(){
   const text=["Dokan_Ghor · Salary statement",period.slice(0,7)+" · "+p.full_name+" (#"+p.employee_id+")",
    p.paid_at?"Paid "+time(p.paid_at)+" Dhaka by "+p.paid_by:"Unpaid · estimate",...rows.map(([k,v])=>k+"   "+money(v)),p.memo].join("\r\n")
   download("Salary-"+p.login+"-"+period.slice(0,7)+".txt",text,"text/plain;charset=utf-8")
 }
 function submit(paid:boolean){
  if(!valid||paid&&!confirm("Record "+money(due!)+" as already paid to "+p.full_name+"? This locks the month and records any positive balance as a payroll expense today. No money will be transferred."))return
  void save("team/payroll/"+p.login,{period,revision:p.revision,bonus:poisha(bonus),advance:poisha(advance),deduction:poisha(deduction),memo,paid,expected:due},"PUT")
 }
 return <article>
  <div className="listTitle"><h2>{p.full_name} · {period.slice(0,7)}</h2><span className={p.paid_at?"available":"warning"}>{p.paid_at?"Paid":"Unpaid"}</span></div>
  {rows.map(([k,v])=><div className="row" key={k}>{k}<strong>{money(v)}</strong></div>)}
  {p.paid_at&&<p>Recorded by {p.paid_by} · {time(p.paid_at)} Dhaka</p>}
  {fixed?<p>{p.memo}</p>:<form className="entry" onSubmit={e=>{e.preventDefault();submit(false)}}>
   <label>Bonus (BDT)<input value={bonus} onChange={e=>add(e.target.value)} inputMode="decimal"/></label>
   <label>Advance paid (BDT)<input value={advance} onChange={e=>prepay(e.target.value)} inputMode="decimal"/></label>
   <label>Deduction (BDT)<input value={deduction} onChange={e=>subtract(e.target.value)} inputMode="decimal"/></label>
   <label>Note visible to employee<input maxLength={300} value={memo} onChange={e=>note(e.target.value)}/></label>
   <strong>{valid?"Updated net pay "+money(due!):"Check amounts. Net pay cannot be negative."}</strong>
   <button disabled={!valid}>Save adjustments</button>
   {period.slice(0,7)<today().slice(0,7)?<button type="button" disabled={!valid} onClick={()=>submit(true)}>Record as paid</button>:<small>Payments can be recorded after month end.</small>}
  </form>}
  <button onClick={slip}>Download saved statement</button>
 </article>
}
export function Workforce({admin,csrf,visit}:{admin:boolean,csrf:string,visit:(page:string)=>void}){
 const [month,pick]=useState(today().slice(0,7)),[who,choose]=useState(""),[data,set]=useState<Data>()
 const [busy,wait]=useState(false),[message,say]=useState(""),[version,reload]=useState(0)
 const period=month+"-01"
 useEffect(()=>{
  const controller=new AbortController()
  set(undefined)
  if(month)fetch("/api/v1/workforce?period="+period,{cache:"no-store",signal:controller.signal}).then(async r=>{
   if(r.redirected||r.status===401){location.assign("/login");return}
   if(!r.ok)throw Error()
   const records=await r.json()
   if(!controller.signal.aborted)set(records)
  }).catch(()=>{if(!controller.signal.aborted)say("Unable to load this month. Refresh to retry.")})
  return ()=>controller.abort()
 },[period,version])
 const save:Save=async(path,body,method="POST")=>{
   wait(true);say("")
   try{
    const r=await fetch("/api/v1/"+path,{method,headers:{"Content-Type":"application/json","X-CSRF-TOKEN":csrf},body:JSON.stringify(body)})
    if(r.redirected||r.status===401){location.assign("/login");return}
    if(!r.ok)throw Error()
    say("Saved.");reload(n=>n+1)
   }catch{say("Could not save. Check dates, existing attendance and overlapping leave, then refresh before retrying.")}
   finally{wait(false)}
 }
 const people=data?.pay??[],person=people.find(p=>p.login===who)??people[0]
 const days=data?.days.filter(d=>d.login===person?.login)??[]
 const records=new Map(days.map(d=>[d.day,d]))
 const current=records.get(today())
 const slips=people.filter(p=>p.salary!=null)
 const pending=data?.leave.filter(l=>l.state==="Pending").length??0
 function exportDays(){
   const lines=data!.days.map(d=>[d.login,d.day,d.status,time(d.clock_in),time(d.clock_out),d.late?"Yes":"No"].map(quote).join(","))
   download("Attendance-"+month+".csv","\uFEFFLogin,Day,Status,In (Dhaka),Out (Dhaka),Late\r\n"+lines.join("\r\n"),"text/csv;charset=utf-8")
 }
 return <div className="workforce">
  <div className="listTitle"><h1>Attendance & pay</h1><button disabled={busy} onClick={()=>{say("");reload(n=>n+1)}}>Refresh</button></div>
  {message&&<p role="status">{message}</p>}
  <fieldset disabled={busy}>
   <aside><label>Month <input type="month" value={month} onChange={e=>{say("");pick(e.target.value)}}/></label>
    {admin&&person&&<label>Employee <select value={person.login} onChange={e=>choose(e.target.value)}>{people.map(p=><option key={p.login} value={p.login}>{p.full_name} · {p.login}</option>)}</select></label>}
    {admin&&<button onClick={()=>visit("Reports")}>Edit staff & salary</button>}
    <button disabled={!data?.days.length} onClick={exportDays}>Attendance CSV</button>
   </aside>
   {!month?<p>Select a month.</p>:!data?<p>{!message&&"Loading records…"}</p>:!person?<p>No employees yet. {admin&&<button onClick={()=>visit("Team")}>Create staff account</button>}</p>:<>
    <div className="amounts"><div>{admin?"Total payroll":person.paid_at?"My pay":"My estimated pay"}<strong>{slips.length?money(slips.reduce((v,p)=>v+amount(p),0)):"Not configured"}</strong></div>
     <div>Paid <strong>{money(slips.filter(p=>p.paid_at).reduce((v,p)=>v+amount(p),0))}</strong></div>
     <div>Pending leave · all dates<strong>{pending}</strong></div></div>
    {admin&&<details open><summary>Sales ranking · {slips.length} of {people.length} salaries configured</summary>
     {people.map((p,i)=><button className="ranking" key={p.login} onClick={()=>choose(p.login)}>
      <span>{i+1}. {p.full_name} {p.active?"":"(inactive)"}</span><progress value={Math.max(0,p.net)} max={p.target||Math.max(1,people[0].net)}/>
      <span>{money(p.net)} · {p.target?Math.round(p.net*100/p.target)+"%":"No target"}</span></button>)}</details>}
    <h2>{person.full_name} · #{person.employee_id}</h2>
    <p>Net sales {money(person.net)} · Target {person.target?money(person.target):"not set"} · Commission {money(person.commission)}</p>
    <article><div className="listTitle"><h2>Attendance · Dhaka</h2>
     {!admin&&<button className="active" disabled={!data.open.length&&(month!==today().slice(0,7)||!!current?.clock_in||!!current&&current.status!=="Present")} onClick={()=>save("workforce/clock/"+(data.open.length?"out":"in"),{})}>{data.open.length?"Check out":"Check in"}</button>}</div>
     <p>Shift start {person.shift_start?.slice(0,5)??"not set"} · {days.filter(d=>d.status==="Present").length} present · {days.filter(d=>d.late).length} late · {days.filter(d=>d.status==="Leave").length} leave</p>
     <div className="calendar">{["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=><small key={d}>{d}</small>)}
      {Array.from({length:new Date(Date.UTC(+month.slice(0,4),+month.slice(5),0)).getUTCDate()},(_,i)=>{
       const date=month+"-"+String(i+1).padStart(2,"0"),d=records.get(date)
       return <div key={date} className={d?.late?"Late":d?.status} style={i?{}:{gridColumnStart:new Date(period).getUTCDay()+1}}>{i+1}<small>{d?.late?"Late":d?.status??"—"}</small></div>
      })}</div>
     {days.filter(d=>d.clock_in).map(d=><p key={d.day}>{time(d.clock_in)} → {time(d.clock_out)||"On shift"}</p>)}
    </article>
    <h2>Leave requests</h2>
    {!admin&&<form className="entry" onSubmit={e=>{e.preventDefault();void save("workforce/leave",Object.fromEntries(new FormData(e.currentTarget)))}}>
     <label>From<input name="starts" type="date" required min={today()}/></label><label>Through<input name="ends" type="date" required min={today()}/></label>
     <label>Reason<input name="reason" maxLength={300} required/></label><button>Request leave</button></form>}
    {!data.leave.length&&<p>No requests this month.</p>}
    {data.leave.map(l=><div className="row" key={l.id}><div><strong>{l.login} · {l.state}</strong><small>{l.starts} – {l.ends}</small>{l.reason}</div>
      {admin&&l.state==="Pending"&&[true,false].map(approve=><button key={String(approve)} onClick={()=>save("team/leave/"+l.id+"?approve="+approve,{})}>{approve?"Approve":"Decline"}</button>)}</div>)}
    <h2>Monthly payroll</h2>
    {person.salary==null?<p>Monthly terms have not been entered.</p>:<Payroll key={person.login+period+version} p={person} period={period} admin={admin} save={save}/>}
   </>}
  </fieldset>
 </div>
}
