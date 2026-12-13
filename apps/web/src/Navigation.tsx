import {Mark} from "./Studio"
import {useState} from "react"

const paths:Record<string,string>={
  Appearance:"M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z",
  Orders:"M3 5h18v15H3zM3 10h18M10 14h4",
  Reports:"M4 3h16v18H4zM8 8h8M8 12h8M8 16h5",
  Dashboard:"M3 11l9-8 9 8v10h-7v-6h-4v6H3z",
  History:"M3 12a9 9 0 109-9 9 9 0 00-8 5M3 3v6h6M12 7v6l4 2",
  Pricing:"M3 3h9l10 10-9 9L3 12zM8 8h1",
  Labels:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4v4h-7z",
  Inventory:"M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M8 5l9 5",
  Sell:"M2 4h3l3 12h11l3-9H6M9 20h1M18 20h1",
  Scan:"M3 8V3h5M16 3h5v5M3 16v5h5M16 21h5v-5M4 12h16",
  Customers:"M3 21v-2a6 6 0 0112 0v2M9 11a4 4 0 100-8 4 4 0 000 8M17 4a4 4 0 010 7M18 14q4 1 4 6",
  Receive:"M12 3v12M7 10l5 5 5-5M4 15v6h16v-6",
  Suppliers:"M2 17V5h12v12H8M14 9h5l3 4v4h-2M6 20a2 2 0 100-4 2 2 0 000 4M18 20a2 2 0 100-4 2 2 0 000 4",
  Purchases:"M5 3h14v18l-4-2-3 2-3-2-4 2zM9 8h6M9 12h6",
  Returns:"M4 10h11a6 6 0 010 12h-4M9 5l-5 5 5 5",
  Analytics:"M3 21h18M6 17V9M12 17V3M18 17v-5",
  Team:"M12 2l9 4v6q-1 7-9 10-8-3-9-10V6zM8 12l3 3 5-6",
  Workforce:"M3 5h18v16H3zM7 3v5M17 3v5M3 11h18M8 15h2M14 15h2",
  Password:"M5 10h14v11H5zM8 10V7a4 4 0 018 0v3M12 14v3"
}
export function Icon({name}:{name:string}){
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path d={paths[name]}/></svg>
}
export const labels:Record<string,string>={Workforce:"Attendance & pay",History:"Sales history",Labels:"QR labels",Pricing:"Edit prices",Sell:"Checkout",Scan:"Price lookup",Receive:"Receive stock",Returns:"Returns & drawer"}
export function Navigation({brand,customize,admin,sell,orders,print,mode,count,disabled,visit}:{brand:string,customize:()=>void,admin:boolean,sell:boolean,orders:boolean,print:boolean,mode:string,count:number,disabled:boolean,visit:(p:string)=>void}){
  const [expanded,set]=useState(false),[query,search]=useState("")

  const main=["Dashboard",...(sell?["Sell"]:[]),...(orders?["Orders"]:[]),"Inventory",...(sell?["Customers"]:[])]
  const groups:[string,string[]][]=[
    ["Sales tools",["History","Scan",...(admin?["Returns"]:[])]],
    ["Stock tools",[...(admin?["Receive","Pricing","Suppliers","Purchases"]:[]),...(print?["Labels"]:[])]],
    ["People",[...(admin?["Team"]:[]),"Workforce"]],["Account",["Password"]]
  ]
  const {workspace,insights,manage}=filterTools(query,main,admin,groups)
  function link(p:string){
    return <button key={p} disabled={disabled} aria-current={mode===p?"page":undefined} className={mode===p?"active":""} onClick={()=>{set(false);search("");visit(p)}}><Icon name={p}/>{labels[p]||p}{p==="Sell"&&count>0&&<em>{count}</em>}</button>
  }
  return <nav className="rail" aria-label="Shop tools">
    <div className="railTitle"><Mark/>{brand}</div>
    <button className="menuToggle" aria-controls="shopLinks" aria-expanded={expanded} onClick={()=>set(!expanded)}>{expanded?"Close":"Menu ☰"}</button>
    <div id="shopLinks" className={expanded?"expanded":""}>
      <input type="search" className="toolSearch" placeholder="Search tools…" aria-label="Search tools" value={query} onChange={e=>search(e.target.value)}/>
      {workspace.length>0&&<div><small>Workspace</small>{workspace.map(link)}</div>}
      {insights.length>0&&<div><small>Insights</small>{insights.map(link)}</div>}
      {manage.length>0&&<div><small>Manage</small>{manage.map(({title,items,icon,activePages})=>
        <details key={title} open={!!query.trim()||activePages.includes(mode)}><summary><Icon name={icon}/>{title}</summary>{items.map(link)}</details>
      )}</div>}
      {!workspace.length&&!insights.length&&!manage.length&&<p role="status">No matching tools. <button onClick={()=>search("")}>Clear search</button></p>}
      <div className="dgBottom"><button onClick={()=>{set(false);customize()}}><Icon name="Appearance"/>Appearance</button><a className="shopLink" href="/store" target="_blank" rel="noopener"><Icon name="Orders"/>View storefront ↗</a></div>
    </div>
  </nav>
}

export function filterTools(query:string,main:string[],admin:boolean,groups:[string,string[]][]){
  const term=query.trim().toLowerCase()
  const match=(page:string)=>((labels[page]||page)+" "+page).toLowerCase().includes(term)
  return {
    workspace:main.filter(match),
    insights:admin?["Analytics","Reports"].filter(match):[],
    manage:groups.map(([title,pages])=>({
      title,icon:pages[0],activePages:pages,
      items:title.toLowerCase().includes(term)?pages:pages.filter(match)
    })).filter(group=>group.items.length>0)
  }
}
