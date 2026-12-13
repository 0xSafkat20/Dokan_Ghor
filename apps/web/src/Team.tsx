import {useEffect,useState,type FormEvent} from "react"
import {validateLogin,validatePassword} from "./accounts"

type Member={can_sell:boolean,can_orders:boolean,login:string,active:boolean,can_print:boolean,version:number}
type EventRow={id:number,actor:string,subject:string,action:string,occurred_at:string}
export function Team({csrf,manage}:{csrf:string,manage:boolean}){
  const [members,setMembers]=useState<Member[]>([])
  const [events,setEvents]=useState<EventRow[]>([])
  const [message,setMessage]=useState("")
  const [busy,setBusy]=useState(false)

  async function call(path:string,method="GET",data?:unknown){
    const res=await fetch("/api/v1/"+path,{method,headers:{"X-CSRF-TOKEN":csrf,"Content-Type":"application/json"},body:JSON.stringify(data)})
    if(res.redirected||res.status===401){location.replace("/login");throw Error("Please sign in.")}
    if(res.status===409)throw Error("Login already taken or account changed. Reopen Team to refresh.")
    if(!res.ok)throw Error("Request failed. Check your permissions and entries. For password changes, verify the old password and choose a different one.")
    return res.json()
  }
  async function load(){
    const [people,log]=await Promise.all([call("team"),call("team/events")])
    setMembers(people);setEvents(log)
  }
  useEffect(()=>{if(manage)load().catch(e=>setMessage(String(e)))},[manage])

  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    const form=e.currentTarget,f=new FormData(form)
    setBusy(true);setMessage("")
    try{
      const password=validatePassword(String(f.get("password")))
      if(manage){
        const login=validateLogin(String(f.get("login")))
        await call("team","POST",{login,password,print:f.has("print"),sell:f.has("sell"),orders:f.has("sell")&&f.has("orders")})
        form.reset();setMessage("Created "+login+". Add phone, address and job details under Reports → Employees.");await load()
      }else{
        if(password!==f.get("confirm"))throw Error("Passwords do not match.")
        await call("password","POST",{current:f.get("current"),replacement:password})
        location.replace("/login")
      }
    }catch(e){setMessage(String(e))}finally{setBusy(false)}
  }
  async function update(m:Member,active:boolean,print:boolean,sell=m.can_sell,orders=m.can_orders){
    if(!confirm("Update "+m.login+" and sign them out on all devices?"))return
    setBusy(true);setMessage("")
    try{
      await call("team/"+m.login,"PATCH",{active,print,sell,orders:sell&&orders,version:m.version})
      await load();setMessage("Access updated for "+m.login+".")
    }catch(e){setMessage(String(e))}finally{setBusy(false)}
  }
  return <>
    <h1>{manage?"Staff accounts":"Change password"}</h1>
    <p>{manage?"Create a separate login for each employee. Staff can look up items. Label printing is optional.":"Changing your password signs you out on all devices."}</p>
    {message&&<p role="status">{message}</p>}
    <form className="entry" onSubmit={submit}>
      {manage?<label>Login<input name="login" required autoComplete="off" maxLength={32} placeholder="e.g. rafi_01"/></label>:
        <label>Current password<input name="current" type="password" required autoComplete="current-password"/></label>}
      <label>New password · 12+ characters<input name="password" type="password" autoComplete="new-password" required minLength={12}/></label>
      {manage&&<>
        <label><input type="checkbox" name="sell" defaultChecked style={{width:"auto",display:"inline"}}/> Checkout and customer records</label>
        <label><input type="checkbox" name="orders" defaultChecked style={{width:"auto",display:"inline"}}/> Online orders (requires checkout)</label>
      </>}
      {manage?<label><input name="print" type="checkbox" style={{display:"inline",width:"auto"}}/> Allow label printing</label>:
        <label>Confirm password<input name="confirm" type="password" required autoComplete="new-password"/></label>}
      <button disabled={busy} className="active">{manage?"Create staff account":"Save & sign out"}</button>
    </form>
    {manage&&<>
      <h2>Team · {members.length}</h2>
      {members.map(m=><div className="row" key={m.login}>
        <div><strong>{m.login}</strong><small>{m.active?"Active":"Disabled"} · Printing {m.can_print?"allowed":"blocked"}</small></div>
        <button disabled={busy||!m.active} onClick={()=>update(m,true,m.can_print,!m.can_sell,false)}>{m.can_sell?"Block checkout & orders":"Allow checkout"}</button>
        <button disabled={busy||!m.active||!m.can_sell} onClick={()=>update(m,true,m.can_print,true,!m.can_orders)}>{m.can_orders?"Block orders":"Allow orders"}</button>
        <button disabled={busy} onClick={()=>update(m,!m.active,m.can_print)}>{m.active?"Disable":"Enable"}</button>
        <button disabled={busy||!m.active} onClick={()=>update(m,true,!m.can_print)}>{m.can_print?"Block printing":"Allow printing"}</button>
        <button disabled={busy||!m.active} onClick={()=>update(m,true,m.can_print)}>Sign out everywhere</button>
      </div>)}
      <h2>Recent account changes</h2>
      {events.map(e=><div className="row" key={e.id}><div>{e.actor} → {e.subject} · {e.action}
        <small>{new Date(e.occurred_at).toLocaleString("en-GB",{timeZone:"Asia/Dhaka"})} Dhaka</small></div></div>)}
    </>}
  </>
}
