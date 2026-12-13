import {useState,type FormEvent} from "react"
import {mobile} from "./phone"
import {money} from "./money"

export type Buyer={id:string,name:string,ending:string}
type Purchase={refunded:number,number:number,products:string,total:number,sold_at:string}
type Props={csrf:string,admin:boolean,choose:(buyer:Buyer)=>void}
export function Customers({csrf,admin,choose}:Props){
  const [phone,setPhone]=useState("")
  const [matches,setMatches]=useState<Buyer[]>()
  const [history,setHistory]=useState<{name:string,rows:Purchase[]}>()
  const [error,setError]=useState("")
  const [loading,setLoading]=useState(false)
  async function request(path:string,data?:object){
    const r=await fetch("/api/v1/customers"+path,data?
      {method:"POST",headers:{"Content-Type":"application/json","X-CSRF-TOKEN":csrf},body:JSON.stringify(data)}:{})
    if(r.redirected||r.status===401){location.assign("/login");throw Error("Sign in again.")}
    if(r.status===409)throw Error("This name and number already exist. Search again to select the customer.")
    if(!r.ok)throw Error("Could not complete the request. Check the details and retry.")
    return r.json()
  }
  async function run(action:()=>Promise<void>){
    setLoading(true);setError("");setHistory(undefined)
    try{await action()}catch(e){setError(String(e))}finally{setLoading(false)}
  }
  function create(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    const form=e.currentTarget
    const name=String(new FormData(form).get("name")).trim()
    void run(async()=>{
      if(!name)throw Error("Enter a customer name.")
      const buyer=await request("",{name,phone:mobile(phone),address:new FormData(form).get("address"),email:new FormData(form).get("email")})
      setMatches([buyer,...(matches??[])]);form.reset()
    })
  }
  return <>
    <h1>Customers</h1>
    <p>Find a customer by mobile number. For a walk-in sale, go straight to Checkout.</p>
    <form className="entry" onSubmit={e=>{e.preventDefault();void run(async()=>setMatches(await request("/lookup",{phone:mobile(phone)})))}}>
      <label>Mobile number<input type="tel" autoComplete="off" maxLength={32} required disabled={loading} value={phone} onChange={e=>{setPhone(e.target.value);setMatches(undefined);setHistory(undefined);setError("")}}/></label>
      <button className="active" disabled={loading}>Find customer</button>
    </form>
    {error&&<p role="alert">{error}</p>}
    {matches&&<>
      {matches.length===0&&<p>No match. Add a customer below.</p>}
      {matches.map(b=><div className="row" key={b.id}>
        <div><strong>{b.name}</strong><small>Mobile ending {b.ending}</small></div>
        {admin&&<button disabled={loading} onClick={()=>run(async()=>setHistory({name:b.name,rows:await request("/"+b.id+"/sales")}))}>Purchases</button>}
        <button className="active" disabled={loading} onClick={()=>choose(b)}>Use at checkout</button>
      </div>)}
      {history&&<article><h2>{history.name} · Last 30 purchases</h2>
        {!history.rows.length&&<p>No linked purchases yet.</p>}
        {history.rows.map(p=><div className="row" key={p.number}><div>#{p.number} · {p.products}<small>{new Date(p.sold_at).toLocaleString("en-GB",{timeZone:"Asia/Dhaka"})} Dhaka</small></div><strong>{money(p.total-p.refunded)}{p.refunded>0&&<small>Refunded {money(p.refunded)}</small>}</strong></div>)}
      </article>}
      <h2>{matches.length?"Add another person sharing this number":"New customer"}</h2>
      <form className="entry" onSubmit={create}>
        <label>Customer name<input name="name" required maxLength={100} autoComplete="off"/></label>
        <label>Address<input name="address" maxLength={300}/></label>
        <label>Email<input name="email" type="email" maxLength={160}/></label>
        <button disabled={loading}>Save customer</button>
      </form>
    </>}
  </>
}
