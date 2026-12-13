import {useState,useEffect} from "react"
import {RecordEditor} from "./RecordEditor"
import {monetary,columns,csv,type Row,type Kind} from "./reports.ts"
import {money,today} from "./money"

export function Reports({csrf}:{csrf:string}){
  const [kind,tab]=useState<Kind>("employees"),[month,pick]=useState(today().slice(0,7))
  const [rows,show]=useState<Row[]>(),[error,say]=useState(""),[filter,focus]=useState("")
  const [from,start]=useState(""),[through,end]=useState(""),[search,find]=useState("")
  const range=kind!=="employees"&&(from||through)
  const period=range?from+"_"+through:month
  const [version,reload]=useState(0),[saving,wait]=useState(false)
  useEffect(()=>{
    let active=true
    show(undefined);say("")
    if(!month||(range&&(!from||!through||from>through))){say("Choose a valid start and end date.");return}
    fetch("/api/v1/team/reports/"+kind+"?month="+month+(range?"&from="+from+"&through="+through:""),{cache:"no-store"}).then(async r=>{
      if(!r.ok||r.redirected)throw Error("Unable to load reports. Check your admin login.")
      const data=await r.json()
      if(active)show(data)
    }).catch(e=>{if(active)say(e.message)})
    return ()=>{active=false}
  },[month,kind,version,from,through])
  const visible=(rows||[]).filter(r=>(!filter||r.cashier===filter)&&columns[kind].some(k=>String(r[k]??"").toLowerCase().includes(search.toLowerCase().trim())))
  const channels=new Map<string,number>()
  if(kind==="sales")for(const row of visible)channels.set(String(row.channel),(channels.get(String(row.channel))||0)+Number(row.net))
  function download(){
    const url=URL.createObjectURL(new Blob([csv(kind,visible,period)],{type:"text/csv;charset=utf-8"}))
    const a=document.createElement("a")
    a.href=url;a.download=["Dokan_Ghor",kind,filter,period].filter(Boolean).join("_")+".csv";a.click()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  async function update(row:Row,form:HTMLFormElement){
    const fields=Object.fromEntries(new FormData(form))
    wait(true);say("")
    try{
      const result=await fetch("/api/v1/team/"+row.login+"/profile",{method:"PUT",
        headers:{"Content-Type":"application/json","X-CSRF-TOKEN":csrf},
        body:JSON.stringify({...fields,shift_start:fields.shift_start||null,joined:fields.joined||null,revision:row.revision})})
      if(!result.ok||result.redirected)throw Error("Check the details or reload if another admin updated this record.")
      reload(v=>v+1)
    }catch(e){say(String(e))}finally{wait(false)}
  }
  function switchTo(k:Kind,who=""){show(undefined);focus(who);find("");start("");end("");tab(k);reload(v=>v+1)}
  return <div><h1>Owner reports</h1>
    <aside>{(Object.keys(columns) as Kind[]).map(k=><button key={k} className={k===kind?"active":""} onClick={()=>switchTo(k)}>{k[0].toUpperCase()+k.slice(1)}</button>)}
      <label>Dhaka month <input type="month" value={month} max={today().slice(0,7)} onChange={e=>{show(undefined);start("");end("");pick(e.target.value)}}/></label>
      {kind!=="employees"&&<>
        <label>From<input type="date" value={from} onChange={e=>{show(undefined);start(e.target.value)}}/></label>
        <label>Through<input type="date" value={through} onChange={e=>{show(undefined);end(e.target.value)}}/></label>
        {range&&<button onClick={()=>{show(undefined);start("");end("")}}>Use month</button>}
      </>}
      <input type="search" aria-label="Filter records" placeholder="Search records" value={search} onChange={e=>find(e.target.value)}/>
      <button disabled={!rows} onClick={download}>Download CSV ({visible.length})</button></aside>
    {filter&&<p>Cashier {filter} <button onClick={()=>focus("")}>Show everyone</button></p>}
    {error&&<p role="alert">{error}</p>}
    {!rows&&!error&&<p>{month?"Loading…":"Select a month."}</p>}
    {rows&&<><p>{kind==="employees"?"Current profiles, including disabled staff. Select an employee to edit their details.":kind==="customers"?"Registered or active in this period. Segments reflect current lifetime purchases.":"Sales and refund events. Refunds reduce the original cashier’s totals on the refund date."}</p>
      <h2>Net sales {money(visible.reduce((s,r)=>s+Number(r.net),0))}</h2>
      {kind==="sales"&&<section>{Array.from(channels,([key,value])=><article key={key}>{key}<b>{money(value)}</b></article>)}</section>}
      {!visible.length&&<p>No matching records.</p>}
      {visible.map((r,i)=><details key={kind==="sales"?i:String(r.login||r.id)}>
        <summary>{kind==="employees"?"#"+(i+1)+" · ":""}{String(r.full_name||r.name||("#"+r.number+" / "+r.cashier))} · {kind==="employees"?String(r.login)+" · ":""}{money(Number(r.net))}</summary>
        {columns[kind].map(k=><div key={k} className="row">{k==="commission_bp"?"Commission rate":k.replaceAll("_"," ")}<strong>{k==="commission_bp"?Number(r[k])/100+"%":monetary.has(k)?money(Number(r[k])):String(r[k]??"—")}</strong></div>)}
        {kind!=="sales"&&<RecordEditor row={r} month={month} csrf={csrf} refresh={()=>reload(v=>v+1)}/>}
        {kind==="employees"&&<>
          <button onClick={()=>switchTo("sales",String(r.login))}>View sales</button>
          <form className="entry" onSubmit={e=>{e.preventDefault();void update(r,e.currentTarget)}}>
            {["name","phone","address","email","designation","emergency","shift_start","joined"].map(k=><label key={k}>{k==="joined"?"Joining date":k==="shift_start"?"Shift start (Dhaka)":k==="emergency"?"Emergency contact":k}
              <input name={k} required={["name","phone","address"].includes(k)} type={k==="shift_start"?"time":k==="email"?"email":k==="joined"?"date":"text"} defaultValue={String(r[k==="name"?"full_name":k]??"")}/></label>)}
            <button disabled={saving}>Save employee details</button>
          </form></>}
      </details>)}</>}
  </div>
}
