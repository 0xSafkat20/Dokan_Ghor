import {useEffect,useState,type FormEvent} from "react"
import {balance,invoiceMoney} from "./purchases"
import {money,poisha} from "./money"

type Supplier={name:string,phone:string,address:string,revision:number,purchased:string,paid:string,returned:string}
type Row={id:string,actor:string,posted:string,amount:number,reference:string,code:number|null}
export function Suppliers({csrf,refresh}:{csrf:string,refresh:()=>Promise<void>}){
  const [list,show]=useState<Supplier[]>([])
  const [name,select]=useState("")
  const [rows,history]=useState<Row[]>([])
  const [message,say]=useState("")
  const [busy,wait]=useState(false)
  const [returns,toggle]=useState(false)
  const current=list.find(s=>s.name===name)
  async function api(path:string,body?:object){
    const res=await fetch("/api/v1/receipts/suppliers"+path,body?{method:"POST",headers:{"Content-Type":"application/json","X-CSRF-TOKEN":csrf},body:JSON.stringify(body)}:{})
    if(res.redirected||res.status===401){location.replace("/login");throw Error("Session expired")}
    if(!res.ok)throw Error("Check for a duplicate name or reference, stale profile or unavailable unit.")
    return res.json()
  }
  async function load(value:string){
    const suppliers=await api("")
    const entries=value?await api("/entries?supplier="+encodeURIComponent(value)):[]
    show(suppliers);select(value);history(entries)
  }
  async function run(task:()=>Promise<void>){
    wait(true);say("")
    try{await task()}catch(e){say(String(e)+" Refresh and check history before retrying.")}finally{wait(false)}
  }
  useEffect(()=>{void run(()=>load(""))},[])
  function submit(e:FormEvent<HTMLFormElement>,entry=false){
    e.preventDefault()
    const form=e.currentTarget
    const data=new FormData(form)
    const field=(key:string)=>String(data.get(key)??"").trim()
    void run(async()=>{
      const supplier=entry?name:field("supplier")
      if(entry){
        const reference=field("reference")
        const value=returns?{code:Number(field("code"))}:{amount:poisha(field("amount"))}
        if(!confirm(supplier+" / "+reference+" / "+(returns?"Return unit "+field("code")+" at original cost?":"Record payment of BDT "+field("amount")+"?")))return
        await api("/entries",{id:crypto.randomUUID(),supplier,reference,...value})
        form.reset()
      }else await api("",{name:supplier,phone:field("phone"),address:field("address"),revision:current?.revision})
      await load(supplier)
      if(entry&&returns)await refresh()
      say("Saved.")
    })
  }
  return <section className="ledger"><h1>Suppliers</h1>
    <p>Balances include all stock receipts. Reconcile earlier payments before relying on amounts due. Payments here are outside the cash drawer.</p>
    {message&&<p role="status">{message}</p>}
    <fieldset disabled={busy}>
      <label>Supplier<select value={name} onChange={e=>{const value=e.target.value;void run(()=>load(value))}}>
        <option value="">New supplier</option>
        {list.map(s=><option key={s.name} value={s.name}>{s.name} / {invoiceMoney(balance(s))}</option>)}
      </select></label>
      <form key={JSON.stringify([name,current?.revision])} onSubmit={e=>submit(e)} className="row">
        <label>Name<input required readOnly={!!current} name="supplier" defaultValue={name} maxLength={120}/></label>
        <label>Phone<input type="tel" name="phone" defaultValue={current?.phone} maxLength={32}/></label>
        <label>Address<input name="address" defaultValue={current?.address} maxLength={240}/></label>
        <button>Save profile</button>
      </form>
      {current&&<div key={name}>
        <h2 className="due">{balance(current)<0n?"Supplier credit":"Outstanding"} {invoiceMoney(balance(current)<0n?-balance(current):balance(current))}</h2>
        <div className="amounts">{(["purchased","paid","returned"] as const).map(k=><div key={k}>{k}<strong>{invoiceMoney(BigInt(current[k]))}</strong></div>)}</div>
        <label>Record<select value={returns?"return":"pay"} onChange={e=>toggle(e.target.value==="return")}>
          <option value="pay">Payment</option><option value="return">Return available unit</option></select></label>
        <form key={String(returns)} className="row" onSubmit={e=>submit(e,true)}>
          <label>Unique reference<input name="reference" maxLength={120} required/></label>
          {returns?<label>Unit code<input name="code" pattern="[0-9]{1,15}" required/></label>:<label>Amount (BDT)<input name="amount" inputMode="decimal" required/></label>}
          <button>Record {returns?"return":"payment"}</button>
        </form>
        <h2>History</h2>
        {rows.map(r=><p key={r.id}>{new Date(r.posted).toLocaleString("en-GB",{timeZone:"Asia/Dhaka"})} / {r.reference} / {r.code?"Returned #"+r.code:"Paid"} / {money(r.amount)} / {r.actor}</p>)}
      </div>}
    </fieldset></section>
}
