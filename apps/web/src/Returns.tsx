import {useEffect,useState,type FormEvent} from "react"
import {money,poisha,drawerDifference} from "./money"

type Item={replacement:number|null,code:number,name:string,price:number,disposition:string|null,reason:string,returned_by:string}
type Daily={days:{day:string,opening:number,net:number|null,closed_by:string|null,opened_by:string,variance:number|null,counted:number|null}[],day_start:string,gross:number,refunds:number,net:number,gross_profit:number,damaged:number,
 counts:{counted_at:string,counted_by:string,counted:number,variance:number}[]}

export function Returns({csrf,refresh}:{csrf:string,refresh:()=>Promise<void>}){
  const [summary,setSummary]=useState<Daily>()
  const [cash,setCash]=useState("")
  const [ticket,setTicket]=useState<{number:number,items:Item[]}>()
  const [message,notify]=useState("")
  const [busy,wait]=useState(false)
  async function api(path:string,body?:object){
    const res=await fetch("/api/v1/returns"+path,body?{method:"POST",headers:{"Content-Type":"application/json","X-CSRF-TOKEN":csrf},body:JSON.stringify(body)}:{})
    if(res.redirected||res.status===401){location.replace("/login");throw Error("Session expired")}
    if(res.status===423)throw Error("Open the drawer first.")
    if(res.status===409&&path==="/close"){
      setSummary(await api("/today"))
      throw Error("Drawer changed. Review the updated figures and recount before closing.")
    }
    if(res.status===409)throw Error("Already recorded or no longer available. Reload and check before paying cash.")
    if(!res.ok)throw Error("Check the receipt and cash records before retrying.")
    return res.json()
  }
  async function run(fn:()=>Promise<void>){
    wait(true);notify("")
    try{await fn()}catch(e){notify(String(e)+" Verify the record before handing out any cash.")}finally{wait(false)}
  }
  useEffect(()=>{void run(async()=>setSummary(await api("/today")))},[])
  async function find(number:number){
    const items=await api("/receipt/"+number)
    setTicket({number,items})
    if(!items.length)notify("Receipt not found.")
  }
  function refund(e:FormEvent<HTMLFormElement>,item:Item){
    e.preventDefault()
    if(!ticket)return
    const f=new FormData(e.currentTarget)
    const reason=String(f.get("reason")).trim()
    const disposition=String(f.get("condition"))
    if(!reason){notify("Enter a reason.");return}
    if(!confirm("Record a "+money(item.price)+" cash refund for "+item.name+" #"+item.code+"? "+(disposition==="DAMAGED"?"Keep out of stock.":"Return to stock.")))return
    void run(async()=>{
      const result=await api("",{id:crypto.randomUUID(),receipt:ticket.number,code:item.code,disposition,reason})
      notify((result.replay?"Already recorded. Do not pay twice. ":"Cash refund recorded. ")+money(result.amount))
      await find(ticket.number)
      setSummary(await api("/today"));await refresh()
    })
  }
  function count(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    const f=new FormData(e.currentTarget)
    void run(async()=>{
      const result=await api("/counts",{id:crypto.randomUUID(),opening:poisha(String(f.get("opening"))),counted:poisha(String(f.get("counted")))})
      notify("Count saved. Difference "+money(result.variance))
      setSummary(await api("/today"))
    })
  }
  const active=summary?.days.find(d=>!d.closed_by)
  const open=!!active&&active.day===summary?.day_start
  const expected=active&&summary?active.opening+(open?summary.net:active.net??0):undefined
  const difference=drawerDifference(cash,expected)
  const balance=difference===undefined?"":difference===0?"Balanced":(difference<0?"Short by ":"Over by ")+money(Math.abs(difference))
  return <>
    <h1>Returns &amp; cash</h1>
    {summary&&<>
      <p>{summary.day_start} · Dhaka · Shop totals</p>
      <section>
        <article>Sales<b>{money(summary.gross)}</b></article>
        <article>Refunds<b>{money(summary.refunds)}</b></article>
        <article>Net cash incl. delivery<b>{money(summary.net)}</b></article>
        <article>Gross profit<b>{money(summary.gross_profit)}</b></article>
      </section>
      <p>Damaged units held aside: {summary.damaged}. Gross profit excludes expenses and damage write-offs.</p>
    </>}
    {summary&&<>
      <div className="dgFlex"><h2>Daily drawer</h2><button disabled={busy} onClick={()=>void run(async()=>setSummary(await api("/today")))}>Refresh totals</button></div>
      {active&&expected!==undefined&&<article className="drawerReview">
        <h3>Cash reconciliation · {active.day}</h3>
        <dl>
          <div><dt>Opening cash</dt><dd>{money(active.opening)}</dd></div>
          {open?<><div><dt>Merchandise sales</dt><dd>{money(summary.gross)}</dd></div>
          <div><dt>Delivery collected</dt><dd>{money(summary.net-summary.gross+summary.refunds)}</dd></div>
          <div><dt>Refunds paid</dt><dd>{money(-summary.refunds)}</dd></div></>:<div><dt>Net cash for this day</dt><dd>{money(expected-active.opening)}</dd></div>}
          <div><dt>Expected cash</dt><dd>{money(expected)}</dd></div>
        </dl>
        <small>Payroll, advances and supplier payments are tracked outside this drawer.</small>
      </article>}
      {(active||summary.days[0]?.day!==summary.day_start)?<form key={active?.day??"open"} onSubmit={e=>{
        e.preventDefault()
        const value=String(new FormData(e.currentTarget).get("cash"))
        const day=active?.day??summary.day_start
        if(!confirm((active?"Finalize "+day+" permanently":"Open "+day)+" with BDT "+value+"? "+balance))return
        void run(async()=>{
          const result=await api(active?"/close":"/open",{day,cash:poisha(value),expected})
          setCash("")
          notify(active?"Closed. Difference "+money(result.variance):"Drawer opened.")
          setSummary(await api("/today"))
        })
      }}>
        <label>{active?"Final counted cash for "+active.day:"Opening cash"} (BDT)<input required name="cash" inputMode="decimal" pattern="[0-9]{1,9}([.][0-9]{1,2})?" value={cash} onChange={e=>setCash(e.target.value)}/></label>
        <output className="drawerBalance" data-balanced={difference===0}>{balance}</output>
        <button disabled={busy}>{active?"Close day":"Open drawer"}</button>
      </form>:<p>Closed for today.</p>}
      <details><summary>Recent drawer days</summary>{summary.days.map(d=><p key={d.day}>{d.day} / Opened by {d.opened_by} with {money(d.opening)} / {d.closed_by?"Closed by "+d.closed_by+" / Counted "+money(d.counted!)+" / Difference "+money(d.variance!):"Open"}</p>)}</details>
    </>}
    <h2>Return a piece</h2>
    <form onSubmit={e=>{e.preventDefault();const n=Number(new FormData(e.currentTarget).get("receipt"));setTicket(undefined);void run(()=>find(n))}}>
      <input name="receipt" type="number" min="1" required aria-label="Receipt number" placeholder="Receipt number" onChange={()=>setTicket(undefined)}/>
      <button disabled={busy}>Find receipt</button>
    </form>
    {message&&<p role="status">{message}</p>}
    {ticket&&ticket.items.map(i=><article key={i.code}>
      <strong>{i.name} #{i.code} · {money(i.price)}</strong>
      {i.disposition&&(i.replacement?<p>Replacement receipt #{i.replacement}</p>:<form onSubmit={e=>{
        e.preventDefault()
        const replacement=Number(new FormData(e.currentTarget).get("replacement"))
        if(confirm("Link this refund to replacement receipt #"+replacement+"?"))void run(async()=>{
          await api("/exchange",{original:ticket.number,code:i.code,replacement})
          await find(ticket.number)
        })
      }}><label>New sale receipt<input name="replacement" type="number" min="1" required/></label><button disabled={busy}>Link exchange</button></form>)}
      {i.disposition?<p>Refunded by {i.returned_by} · {i.disposition==="DAMAGED"?"Damaged":"Restocked"} · {i.reason}</p>:
      <form className="entry" onSubmit={e=>refund(e,i)}>
        <label>Condition<select name="condition" required defaultValue=""><option value="" disabled>Choose condition</option><option value="AVAILABLE">Restock</option><option value="DAMAGED">Damaged</option></select></label>
        <label>Reason<input name="reason" required maxLength={200}/></label>
        <button disabled={busy||!open}>Record cash refund</button>
      </form>}
    </article>)}
    {open&&active&&<>
    <h2>Drawer count</h2>
    <p>For a single drawer. Expected cash equals opening cash plus today's net cash sales. Record a snapshot without closing the day.</p>
    <form className="entry" onSubmit={count}>
      <label>Opening cash (৳)<input name="opening" readOnly value={(active.opening/100).toFixed(2)}/></label>
      <label>Counted cash (৳)<input name="counted" inputMode="decimal" required/></label>
      <button disabled={busy} className="active">Save count</button>
    </form>
    </>}
    {summary?.counts.map(c=><div className="row" key={c.counted_at}>
      {c.counted_by} · {new Date(c.counted_at).toLocaleTimeString("en-GB",{timeZone:"Asia/Dhaka"})}
      <strong>{money(c.counted)}</strong>Difference {money(c.variance)}
    </div>)}
  </>
}
