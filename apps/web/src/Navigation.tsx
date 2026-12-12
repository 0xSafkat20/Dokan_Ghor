import {useState} from "react"

const paths:Record<string,string>={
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
  Password:"M5 10h14v11H5zM8 10V7a4 4 0 018 0v3M12 14v3"
}
export function Icon({name}:{name:string}){
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path d={paths[name]}/></svg>
}
const labels:Record<string,string>={History:"Sales history",Labels:"QR labels",Pricing:"Edit prices",Sell:"Checkout",Scan:"Price lookup",Receive:"Receive stock",Returns:"Returns & drawer"}
export function Navigation({admin,print,mode,count,disabled,visit}:{admin:boolean,print:boolean,mode:string,count:number,disabled:boolean,visit:(p:string)=>void}){
  const [expanded,set]=useState(false)
  const groups:[string,string[]][]=[
    ["Shop",["Inventory","Sell","History","Scan","Customers",...(print?["Labels"]:[])]],
    ...(admin?[["Purchasing",["Receive","Suppliers","Purchases","Pricing"]],["Management",["Returns","Analytics","Team"]]] as [string,string[]][]:[]),
    ["Account",["Password"]]
  ]
  return <nav className="rail" aria-label="Shop tools">
    <div className="railTitle"><img src="/shop.svg" alt="" width="34" height="34"/>Dokan_Ghor</div>
    <button className="menuToggle" aria-expanded={expanded} aria-controls="shopLinks" onClick={()=>set(!expanded)}>{expanded?"Close menu":"All tools"} <span aria-hidden="true">{expanded?"−":"+"}</span></button>
    <div id="shopLinks" className={expanded?"expanded":""}>
    {groups.map(([title,links])=><div key={title}><small>{title}</small>{links.map(page=>{
      const active=page===mode
      return <button key={page} disabled={disabled} aria-current={active?"page":undefined} className={active?"active":""}
        onClick={()=>{set(false);visit(page);window.scrollTo(0,0)}}><Icon name={page}/>{labels[page]??page}{page==="Sell"&&count>0&&<em>{count}</em>}</button>
    })}</div>)}
    </div>
  </nav>
}
