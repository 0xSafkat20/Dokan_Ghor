import {useEffect,useState} from "react"
import {invoiceMoney,invoicePage,type PurchaseLine} from "./purchases"
import {money} from "./money"

export function Purchases({api}:{api:<T>(path:string)=>Promise<T>}){
  const [query,setQuery]=useState({q:"",page:0})
  const [data,setData]=useState<ReturnType<typeof invoicePage>>()
  const [error,setError]=useState("")
  useEffect(()=>{
    let active=true
    setData(undefined)
    setError("")
    api<PurchaseLine[]>("receipts/purchases?q="+encodeURIComponent(query.q)+"&page="+query.page)
      .then(rows=>{if(active)setData(invoicePage(rows))})
      .catch(e=>{if(active)setError(e.message)})
    return ()=>{active=false}
  },[api,query])
  return <section className="ledger">
    <h1>Supplier purchases</h1>
    <p>Amounts show the cost of goods received. Payments and outstanding balances are excluded.</p>
    <form className="row" onSubmit={e=>{
      e.preventDefault()
      setQuery({q:String(new FormData(e.currentTarget).get("q")??"").trim(),page:0})
    }}>
      <label>Supplier or invoice<input name="q" maxLength={120} type="search"/></label>
      <button>Search</button>
    </form>
    {error?<p role="alert">{error}</p>:!data?<p role="status">Loading purchases...</p>:<>
      {!data.items.length&&<p>No matching purchases.</p>}
      {data.items.map(item=><details key={item.key}>
        <summary><strong>{item.supplier}</strong> / Invoice {item.invoice} / {item.qty} pcs / {invoiceMoney(item.total)}</summary>
        {item.lines.map(line=><p key={line.sku}>{line.received} / {line.name} ({line.sku}) / {line.qty} x {money(line.cost)} = {money(line.qty*line.cost)}</p>)}
      </details>)}
    </>}
    <div className="row">
      <button disabled={!query.page} onClick={()=>setQuery({...query,page:query.page-1})}>Previous</button>
      <span>Page {query.page+1}</span>
      <button disabled={!data?.more} onClick={()=>setQuery({...query,page:query.page+1})}>Next</button>
    </div>
  </section>
}
