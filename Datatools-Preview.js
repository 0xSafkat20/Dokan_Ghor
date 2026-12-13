// Run with Node.js to serve this standalone demo on loopback.
const {createServer}=require("node:http")
const page=String.raw`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Datatools · Point of sale</title><style>*{box-sizing:border-box}
:root{--ink:#191e32;--muted:#626b80;--line:#e4e7ef;--accent:#5543d9;--tint:#f1efff;--green:#107455;--paper:#fff;--shadow:0 2px 4px #20274704,0 6px 20px #20274703}
body{margin:0;background:#f6f7fb;color:var(--ink);font:14px/1.5 Inter,"Segoe UI",system-ui,sans-serif;font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased}
[hidden]{display:none!important}button,input,select{font:inherit;color:inherit;background:white;border:1px solid #dce0ea;border-radius:10px;min-height:42px;padding:9px 14px;max-width:100%;min-width:0}
button{font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px;transition:background .15s,border-color .15s}
button:hover:enabled{background:var(--tint);border-color:#c9c3fc;color:#4533bd}
button:disabled{cursor:default;opacity:.57}
button.active{background:var(--accent);color:white;border-color:var(--accent)}
button.active:hover:enabled{background:#4030b8;color:white}
:focus-visible{outline:3px solid #9786ff;outline-offset:2px}
h1,h2,h3,p{margin:0}h1{font-size:clamp(24px,2.2vw,32px);letter-spacing:-.045em;line-height:1.22}h2{font-size:19px;letter-spacing:-.03em}
strong,b{font-weight:650}small{display:block;color:var(--muted);font-size:12px}
svg{display:block;flex:none}
.brand{display:flex;align-items:center;gap:10px;letter-spacing:-.8px;font-size:22px;font-weight:750}
.brand>svg{width:35px;height:35px;border-radius:11px;background:var(--accent);padding:6px;color:white}
nav{display:flex;gap:5px}
nav button{background:none;color:var(--muted);border:0;white-space:nowrap}
nav button.active,nav button.active:hover:enabled{background:var(--tint);color:var(--accent)}
.panel,article,details,.entry{border-radius:17px;border:1px solid var(--line);background:white;box-shadow:var(--shadow);min-width:0}
.warning{color:#97500b;background:#fff2db;border-radius:7px;padding:4px 8px}
@media(max-width:680px){input,select{font-size:16px}button{min-height:44px}nav{overflow:auto;scrollbar-width:thin}nav button{padding:9px 12px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
main,.top{max-width:1380px;margin:auto;padding:0 clamp(18px,4vw,64px)}
header{background:white;border-bottom:1px solid var(--line)}
.top,.between,.line,.amount,.item,.tools,.metric,.heading,.date{display:flex;align-items:center;gap:12px}
.top{min-height:76px;gap:clamp(24px,5vw,84px)}
.tools{margin-left:auto}.demo,.pill,.count{font-size:12px;font-weight:600;border-radius:7px;padding:4px 9px}
.demo{color:#655296;background:#f5f1ff}.reset{border:0;color:var(--muted);padding:8px}
.between,.amount,.item,.heading{justify-content:space-between}
.heading{margin:30px 0 22px}.date{color:var(--muted);gap:7px;font-size:13px}
#stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;margin-bottom:22px}
.metric{padding:18px 20px;gap:15px;font-size:13px;font-weight:500;color:var(--muted)}
.metric b{display:block;font-size:25px;line-height:1.25;letter-spacing:-.8px;color:var(--ink);margin-top:4px;overflow-wrap:anywhere}
.tile{display:grid;place-items:center;width:46px;height:46px;flex:none;border-radius:14px;color:var(--accent);background:var(--tint)}
.metric:nth-child(2) .tile{background:#fff3de;color:#b46513}.metric:nth-child(3) .tile{background:#eaf2ff;color:#286acc}.metric:nth-child(4) .tile{background:#e3f8f1;color:#11805e}
.layout{display:grid;grid-template-columns:minmax(0,1fr) clamp(342px,31vw,407px);gap:22px;align-items:start}
#catalog,.cartBody,#history{padding:22px}
#cart{position:sticky;top:16px}
.count{color:var(--accent);background:var(--tint)}
.filters{display:flex;gap:10px;margin:18px 0}
.search,.cash{display:flex;align-items:center;gap:9px;color:var(--muted);padding:0 12px;background:#fafbfe;border-radius:10px;border:1px solid #dce0ea;min-width:0;flex:1}
.search input,.cash input{border:0;padding:9px 0;background:none;width:100%;color:var(--ink);outline:none}
.search:focus-within,.cash:focus-within{box-shadow:0 0 0 3px #e2defc;border-color:var(--accent)}
.filters select{max-width:39%}
.tabs{display:flex;gap:6px;margin-bottom:18px;flex-wrap:wrap}
.tabs button{border-radius:20px;font-size:13px;min-height:34px;padding:5px 14px;border-color:transparent;background:#f4f5f9;color:#535c72}
.tabs button.active{background:#282b43;color:white}
.product{display:grid;grid-template-columns:minmax(0,1fr) 88px 100px 82px;gap:12px;align-items:center;padding:15px 0;border-bottom:1px solid #edf0f5}
.product:last-child{border:0;padding-bottom:0}
.legend{padding:9px 0;background:#f8f9fc;font-size:11px;text-transform:uppercase;font-weight:650;letter-spacing:1px;color:var(--muted);box-shadow:10px 0 #f8f9fc,-10px 0 #f8f9fc;border:none}
.legend span:last-child{text-align:center}
.product strong,.item strong{overflow-wrap:anywhere}.line>div{min-width:0}
.pic{display:grid;place-items:center;flex:none;width:52px;height:52px;border-radius:12px}
.add{color:var(--accent);background:#f4f2ff;border-color:#e6e2ff;min-height:38px;padding:7px}
.pill{color:var(--green);background:#e8f7f1;justify-self:start;white-space:nowrap}
.pill.warn{color:#99530e;background:#fff3dc}
.empty{text-align:center;padding:32px 8px;color:var(--muted);font-size:13px}
.empty strong{display:block;font-size:15px;color:var(--ink);margin:10px 0 3px}
.empty svg{margin:auto}
#items{margin-top:18px;max-height:38vh;overflow:auto;border-top:1px solid var(--line)}
.item{padding:14px 0;border-bottom:1px solid var(--line);align-items:flex-start}
.stepper{display:flex;align-items:center;gap:12px;margin-top:8px}
.stepper button{min-height:32px;width:32px;padding:0}
.payment{padding:20px 22px 22px;background:#fbfbfe;border-top:1px solid var(--line);border-radius:0 0 17px 17px}
.amount{font-size:16px;font-weight:600;margin-bottom:16px}
#total{font-size:26px;letter-spacing:-.8px}
.cash{background:white;font-size:18px;margin-top:6px}
.cash input{text-align:right;font-weight:600}
#change{margin:12px 0 18px;color:var(--muted)}
#pay{width:100%;font-size:15px;min-height:48px}
#pay:disabled{background:#e9e7fa;color:#61558e;opacity:1;border-color:transparent}
.link{border:none;background:none;color:var(--accent);padding:0;min-height:34px;font-size:13px}
#done{border-left:4px solid var(--green);padding:18px 22px;margin-bottom:18px;line-height:1.9}
#done button{margin:6px}
#history .between{border-bottom:1px solid var(--line);padding:14px 0}
footer{text-align:center;margin:24px 0;color:var(--muted);font-size:12px}
#dock{display:none}
@media(max-width:1100px){main,.top{padding-inline:22px}.layout{gap:15px;grid-template-columns:minmax(0,1fr) 315px}.product{grid-template-columns:minmax(0,1fr) 69px 80px 70px;gap:7px}.metric{gap:10px;padding:15px}.metric b{font-size:22px}.pic{width:42px;height:46px}.metric .tile{width:38px;height:38px}.top{gap:18px}}
@media(max-width:940px){.layout{display:block}#cart{position:static;margin-top:16px;scroll-margin:16px}#stats{gap:10px}.metric{padding:12px}.metric .tile{display:none}.metric b{font-size:20px}.top{flex-wrap:wrap;gap:8px;padding-block:12px}.top nav{order:3;width:100%}#dock{display:flex;position:fixed;bottom:12px;left:5%;width:90%;box-shadow:0 6px 20px #34259233;min-height:50px;justify-content:space-between}main{padding-bottom:78px}.product{grid-template-columns:minmax(0,1fr) 90px 110px 86px}#items{max-height:none}}
@media(max-width:620px){main,.top{padding-inline:14px}.brand{font-size:19px}.date,.reset span,.legend{display:none}.tools{gap:4px}.heading{margin:20px 0 14px}#stats{grid-template-columns:1fr 1fr;margin-bottom:14px}.metric .tile{display:grid;width:32px;height:34px;border-radius:9px}.metric{font-size:12px;gap:8px}.metric b{font-size:18px}.metric,.panel{border-radius:13px}#catalog,#history,.cartBody,.payment{padding:15px}.product:not(.legend){grid-template-columns:1fr auto;gap:6px 10px;padding:13px 0}.product .line{grid-column:1;grid-row:1;gap:9px}.product .pill{grid-row:2;grid-column:1;margin-left:51px}.product .add{grid-column:2;grid-row:2;min-width:76px;min-height:42px}.product>strong{text-align:right}.filters{flex-wrap:wrap}.filters .search{flex-basis:100%}.filters select{max-width:100%;width:100%}.tabs button{min-height:40px}.top nav button{flex:1}.stepper button{min-height:42px;width:42px}.tabs{margin-bottom:0}.demo{font-size:11px}}
@media(max-width:370px){.metric .tile{display:none}.tools .demo{display:none}}
@media print{body{background:white}header,main>*:not(#done),#done button,#dock{display:none!important}#done{border:0;box-shadow:none}}@media (max-width:940px){body:has(#cash:focus) #dock{display:none}#dock{bottom:calc(12px + env(safe-area-inset-bottom))}}
@media (max-width:620px){.product .line{grid-row:1}.product .pill{margin-left:0}.product .line>div{overflow-wrap:anywhere}.date{display:none}}
.metric>div{min-width:0}.cash input{min-width:0}.product>.line{min-width:0}.product .line>div{overflow-wrap:anywhere}
.buyer{background:#fafbfe;margin:12px 0 0;padding:11px 13px;border:1px solid var(--line);border-radius:11px;overflow-wrap:anywhere}
.buyer summary{cursor:pointer;font-weight:600;color:var(--accent)}
.buyer input{width:100%;margin:5px 0}.buyer form{margin:12px 0 4px}.buyer form button{width:100%}
.person{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.person strong{width:100%}.person button{flex:1;padding:6px}
#cart:has(details[open]){position:static}#purchases p{margin-top:8px}
.refund{display:flex;align-items:center;flex-wrap:wrap;gap:12px;padding:12px 0}.refund input{display:block;max-width:100%}#returnLines{margin:18px 0}#history .between{flex-wrap:wrap}#history p{margin:10px 0}#history button{color:var(--accent)}
.ar-tools,.ar-line{display:flex;align-items:end;gap:12px;flex-wrap:wrap;margin:16px 0}
.ar-tools label{flex:1;min-width:150px;font-size:13px;font-weight:600;color:var(--muted)}
.ar-tools input,.ar-tools select{display:block;width:100%;margin-top:5px}
.ar-card,.ar-metrics>div{background:white;border:1px solid var(--line);padding:20px;border-radius:16px;min-width:0;overflow-wrap:anywhere}
.ar-card,.ar-metrics{margin:16px 0}
.ar-card summary{cursor:pointer;font-weight:650}
.ar-card h2{margin:0 0 6px}
.ar-pair,.ar-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.ar-pair>.ar-card{margin:0}
.ar-metrics{grid-template-columns:repeat(4,minmax(0,1fr))}
.ar-metrics strong{display:block;font-size:clamp(18px,2vw,26px);color:var(--accent);margin-top:5px}
.ar-chart{display:flex;gap:8px;overflow-x:auto;margin-top:20px;padding-bottom:12px}
.ar-bar{flex:1;min-width:104px;text-align:center}
.ar-bar>div{height:96px;border-bottom:1px solid var(--line);display:flex;align-items:end;justify-content:center;margin:6px 0}
.ar-bar i{width:40px;background:var(--accent);border-radius:7px 7px 0 0}
.ar-bar .negative{background:#b44a1e}
.ar-line{border-top:1px solid var(--line);padding-top:12px;align-items:center;justify-content:space-between}
@media(max-width:760px){.ar-metrics{grid-template-columns:1fr 1fr}.ar-pair{grid-template-columns:1fr}.ar-card,.ar-metrics>div{padding:14px}.ar-tools button{width:100%}}

@media(max-width:620px){.top nav button{flex:none;padding-inline:10px}.top nav svg{display:none}}
</style></head><body>
<header><div class="top"><div class="brand"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5"/></svg>Datatools</div>
<nav aria-label="Workspace"><button id="sell" class="active" onclick="page(false)"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="M2 3h3l3 13h11l3-9H6M10 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0M20 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0"/></svg>Checkout</button><button id="sales" onclick="page(true)"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="M5 2l3 2 4-2 4 2 3-2v20l-3-2-4 2-4-2-3 2zM9 9h6M9 14h6"/></svg>Sales history</button><button id="reportsBtn" onclick="analyticsPage()">Analytics</button></nav>
<div class="tools"><span class="demo">Sample data</span><button class="reset" aria-label="Reset demo" onclick="if(confirm('Clear this demo cart and sales history?'))location.reload()"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="M3 10a9 9 0 1 1 1 7M3 4v6h6"/></svg><span>Reset demo</span></button></div></div></header>
<main><div class="heading"><h1 id="title">Point of sale</h1><div class="date"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="M3 5h18v16H3zM7 3v4m10-4v4M3 10h18"/></svg><span id="date"></span></div></div>
<section id="stats" aria-label="Stock overview"></section>
<article id="done" aria-live="polite" hidden></article>
<div id="reports" hidden></div><section id="history" class="panel" hidden></section>
<div class="layout" id="workspace">
<section class="panel" id="catalog"><div class="between"><h2>Products</h2><small id="results"></small></div>
<div class="filters"><label class="search"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6"/></svg><input type="search" aria-label="Search products" id="query" placeholder="Search by product, SKU or price"></label><select aria-label="Category" id="cat"><option value="">All categories</option><option>Bags</option><option>Clothing</option><option>Accessories</option></select></div>
<div class="tabs"><button id="all" class="active">All products</button><button id="low">Low stock</button></div>
<div class="product legend"><span>Product</span><span>Stock</span><span>Price</span><span>Add</span></div><div id="rows"></div></section>
<article id="cart"><div class="cartBody"><div class="between"><div class="line"><h2>Current order</h2><span class="count" id="qty">0</span></div><button id="clear" class="link" hidden>Clear</button></div><details class="buyer" id="customerBox"><summary>Customer · <span id="buyerLabel">Walk-in customer</span></summary>
<button class="link" id="removeBuyer" hidden onclick="setBuyer(-1)">Remove from sale</button>
<form onsubmit="searchBuyer();return false"><label>Demo mobile number<input required id="phone" type="tel" maxlength="32" placeholder="01700 000000" autocomplete="off"></label><small>Use fictional details only. Refresh clears profiles.</small><button>Find customer</button></form>
<div id="buyerResults" aria-live="polite"></div>
<form hidden id="newBuyer" onsubmit="saveBuyer();return false"><label>New customer name<input id="buyerName" required maxlength="100" autocomplete="off"></label><button>Save and select</button></form>
</details><div id="items"></div></div>
<div class="payment"><div class="amount">Total <b id="total"></b></div>
<div class="between"><label for="cash">Cash received</label><button class="link" id="exact">Exact amount</button></div>
<div class="cash"><span>৳</span><input id="cash" inputmode="decimal" autocomplete="off" placeholder="0.00"></div>
<div id="change" aria-live="polite"></div><button id="pay" class="active" disabled><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="M4 12l5 5L20 6"/></svg>Complete sale</button></div></article></div>
<footer>Demo workspace · Prices in BDT · Refreshing clears sample sales</footer>
<button id="dock" class="active" hidden onclick="el('cart').scrollIntoView();el('cash').focus()"></button>
</main><script>

const el=id=>document.getElementById(id)
const stock=[['Blue backpack','BAG-BLU','Bags',850,10],['Cotton T-shirt','TEE-01','Clothing',450,2],['Leather wallet','WAL-03','Accessories',1200,8],['Canvas tote','BAG-02','Bags',350,3],['Polo shirt','POL-04','Clothing',750,15]].map(([name,sku,cat,price,qty])=>({name,sku,cat,price:price*100,qty,n:0}))
let low=false,count=0,revenue=0
const money=n=>'৳'+(n/100).toLocaleString('en-BD',{minimumFractionDigits:2,maximumFractionDigits:2})
function mobile(raw){
  let value=raw.replace(/[০-৯]/g,d=>String(d.charCodeAt(0)-0x9e6)).replace(/[ ()-]/g,"")
  if(/^01[3-9][0-9]{8}$/.test(value))value="+88"+value
  if(/^8801[3-9][0-9]{8}$/.test(value))value="+"+value
  if(!/^[+]8801[3-9][0-9]{8}$/.test(value))throw Error("Enter a Bangladesh mobile number, e.g. 01700 000000.")
  return value
}

const orders=[]
const buyers=[]
let buyer=null
function escapeText(value){
 return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
}
function setBuyer(index){
 buyer=buyers[index]||null
 el('buyerLabel').textContent=buyer?buyer.name+' · '+buyer.phone.slice(-4):'Walk-in customer'
 el('removeBuyer').hidden=!buyer
 el('customerBox').open=false
 el('phone').value='';el('buyerName').value=''
 resetLookup()
}
function resetLookup(){
 el('buyerResults').innerHTML=''
 el('newBuyer').hidden=true
 el('buyerName').value=''
}
function searchBuyer(){
 resetLookup()
 try{
 const number=mobile(el('phone').value)
 const matches=buyers.map((b,i)=>b.phone===number?'<div class="person"><strong>'+escapeText(b.name)+'</strong><button type="button" onclick="setBuyer('+i+')">Select</button><button type="button" onclick="purchases('+i+')">History</button></div>':'').join('')
 el('buyerResults').innerHTML=(matches||'<small>No matches yet.</small>')+'<div id="purchases"></div>'
 el('newBuyer').hidden=false
 }catch(e){el('buyerResults').textContent=e.message}
}
function saveBuyer(){
 const name=el('buyerName').value.trim()
 const phone=mobile(el('phone').value)
 if(!name||buyers.some(b=>b.phone===phone&&b.name.toLowerCase()===name.toLowerCase())){
   el('buyerResults').textContent='Enter a different name or search again to select an existing customer.';return
 }
 buyers.push({name,phone})
 setBuyer(buyers.length-1)
}
function purchases(index){
 const lines=orders.map((o,i)=>o.buyer===buyers[index]?'<p>#'+(i+1)+' · '+o.time+' · '+money(o.total-o.refunded)+'<br>'+o.lines+'</p>':'').filter(Boolean).reverse().slice(0,30)
 el('purchases').innerHTML='<strong>'+escapeText(buyers[index].name)+'</strong>'+(lines.join('')||'<small>No purchases yet.</small>')
}
el('phone').oninput=resetLookup

const tiles=["<svg aria-hidden=\"true\" width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5\"/></svg>","<svg aria-hidden=\"true\" width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M12 3 2 21h20zM12 10v4M12 17v.1\"/></svg>","<svg aria-hidden=\"true\" width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M5 2l3 2 4-2 4 2 3-2v20l-3-2-4 2-4-2-3 2zM9 9h6M9 14h6\"/></svg>","<svg aria-hidden=\"true\" width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M3 5h17v14H3zM20 10h-6v4h6M6 5V3h11v2\"/></svg>"]
const illustrations=[
['#e6efff','<path d="M20 11V7q0-5 8-5t8 5v4" fill="none" stroke="#214487" stroke-width="3"/><rect x="7" y="20" width="42" height="29" rx="7" fill="#22488f"/><path d="M11 46V21Q11 7 28 7t17 14v25q0 6-6 6H17q-6 0-6-6" fill="#426ed4"/><rect x="14" y="29" width="28" height="19" rx="5" fill="#2b53a5"/><path d="M16 35h24" stroke="#91b4ff" stroke-width="2"/><rect x="24" y="16" width="8" height="8" rx="2" fill="#ffd08a"/>'],
['#f5eae3','<path d="M19 6 5 13 1 26l11 5 3-6-1 25h28l-1-25 3 6 11-5-4-13-14-7q-9 10-18 0" fill="#d88863"/><path d="M19 6q9 15 18 0M15 25l-1-9m27 9 1-9M14 46h28" stroke="#b76543" fill="none" stroke-width="2"/>'],
['#f6ede2','<rect x="6" y="10" width="41" height="30" rx="5" fill="#65341e" transform="rotate(-9 26 25)"/><rect x="6" y="14" width="44" height="32" rx="5" fill="#ae6841"/><rect x="9" y="17" width="38" height="26" rx="3" stroke="#edba8b" stroke-dasharray="2" fill="none"/><rect x="32" y="24" width="21" height="12" rx="5" fill="#794329"/><circle cx="39" cy="30" r="2.5" fill="#f9ce85"/>'],
['#edf3e9','<path d="M17 22V13a11 11 0 0 1 22 0v9" stroke="#64866d" stroke-width="4" fill="none"/><path d="M8 16h40l-2 36H10z" fill="#88a486"/><path d="M17 16v10m22-10v10M10 47h36" stroke="#53705c" stroke-width="3"/><rect x="22" y="29" width="12" height="8" rx="1" fill="#f6e2be"/>'],
['#e8eaf6','<path d="M18 6 5 12 1 27l11 4 3-7-1 26h28l-1-26 3 7 11-4-4-15-13-6" fill="#33466a"/><path d="M18 6l3 13 7-5 7 5 3-13-4-3H22z" fill="#1c2c4a"/><path d="M22 4l6 10 6-10" fill="#a3abc2"/><path d="M28 14v10" stroke="#8794ac"/><circle cx="29" cy="18" r="1" fill="white"/>']]
function picture(i){
 const [color,art]=illustrations[i]
 return '<span class="pic" style="background:'+color+'"><svg aria-hidden="true" width="80%" height="80%" viewBox="0 0 56 56">'+art+'</svg></span>'
}
function bill(){
 const total=stock.reduce((a,p)=>a+p.price*p.n,0)
 const value=el('cash').value.trim()
 const paid=/^[0-9]{1,9}([.][0-9]{1,2})?$/.test(value)?Math.round(Number(value)*100):0
 el('total').textContent=money(total)
 el('change').textContent=(paid<total?'Remaining ':'Change ')+money(Math.abs(paid-total))
 el('pay').disabled=!total||paid<total
 el('exact').disabled=!total
 el('clear').hidden=!total
 el('dock').hidden=!total||el('workspace').hidden
 el('dock').textContent='View order ('+el('qty').textContent+')  ·  '+money(total)
 return {total,paid}
}
function adjust(i,d){
 const p=stock[i]
 if(p.n+d<0||p.n+d>p.qty)return
 p.n+=d
 el('done').hidden=true
 if(stock.every(p=>!p.n))el('cash').value=''
 draw()
}
function draw(){
 el('stats').innerHTML=[['Available pieces',stock.reduce((n,p)=>n+p.qty,0)],['Low stock',stock.filter(p=>p.qty<=3).length],['Sales',count],['Net cash',money(revenue)]].map(([k,v],i)=>'<div class="panel metric"><span class="tile">'+tiles[i]+'</span><div>'+k+'<b>'+v+'</b></div></div>').join('')
 el('qty').textContent=stock.reduce((a,p)=>a+p.n,0)
 el('rows').innerHTML='';el('items').innerHTML=''
 let shown=0
 stock.forEach((p,i)=>{
  if(p.n)el('items').innerHTML+='<div class="item"><div><strong>'+p.name+'</strong><small>'+money(p.price)+' each</small><div class="stepper"><button aria-label="Remove one '+p.name+'" onclick="adjust('+i+',-1)">−</button>'+p.n+'<button aria-label="Add one '+p.name+'" onclick="adjust('+i+',1)" '+(p.n>=p.qty?'disabled':'')+'>+</button></div></div><strong>'+money(p.n*p.price)+'</strong></div>'
  if(low&&p.qty>3||el('cat').value&&p.cat!==el('cat').value||![p.name,p.sku,p.price/100].join(' ').toLowerCase().includes(el('query').value.trim().toLowerCase()))return
  shown++
  el('rows').innerHTML+='<div class="product"><div class="line">'+picture(i)+'<div><strong>'+p.name+'</strong><small>'+p.sku+'</small></div></div><span class="pill '+(p.qty<=3?'warn':'')+'">'+p.qty+' pcs</span><strong>'+money(p.price)+'</strong><button class="add" aria-label="Add '+p.name+'" onclick="adjust('+i+',1)" '+(p.n>=p.qty?'disabled':'')+'>'+(p.qty===0?'Sold out':p.n===p.qty?'In cart':'<svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="M5 12h14M12 5v14"/></svg>Add')+'</button></div>'
 })
 el('low').textContent='Low stock ('+stock.filter(p=>p.qty<=3).length+')'
 el('results').textContent=shown+' of '+stock.length
 if(!el('items').innerHTML)el('items').innerHTML='<div class="empty"><svg width="94" height="76" viewBox="0 0 94 76" aria-hidden="true"><circle cx="47" cy="38" r="36" fill="#f2f0ff"/><path d="M28 27h38l4 35H24z" fill="#d1cafe" stroke="#7665da" stroke-width="2" stroke-linejoin="round"/><path d="M38 32V22a9 9 0 0 1 18 0v10" fill="none" stroke="#5543d9" stroke-width="3" stroke-linecap="round"/><path d="M47 39v13m-6-6h12M14 15v10m-5-5h10m59 10v8m-4-4h8" stroke="#674fdc" stroke-width="2.5" stroke-linecap="round"/></svg><strong>Your cart is empty</strong>Choose a product to start a sale.</div>'
 if(!shown)el('rows').innerHTML='<div class="empty">No matching products. <button onclick="clearFilters()">Clear filters</button></div>'
 bill()
}
function filterMode(value){
 low=value
 el('low').className=low?'active':''
 el('all').className=low?'':'active'
 draw()
}
function clearFilters(){el('cat').value='';el('query').value='';filterMode(false)}
const counts=[]
const costs=[60000,30000,78000,20000,48000]
function returnUnit(i,j,condition,reason){
 const o=orders[i],piece=o?.pieces[j]
 if(!piece||piece.returned||!['restock','damaged'].includes(condition)||!reason.trim())return false
 piece.returnDay=dhakaDay();piece.returned=condition
 piece.reason=reason.trim()
 o.refunded+=piece.price
 revenue-=piece.price
 if(condition==='restock')stock[piece.index].qty++
 draw();page(true)
 return true
}
function refundForm(i,j,form){
 const reason=form.elements.reason.value.trim()
 if(!reason){form.elements.reason.focus();return}
 if(confirm('Record a sample cash refund of '+money(orders[i].pieces[j].price)+'?'))
   returnUnit(i,j,form.elements.condition.value,reason)
}
function returnsFor(i){
 const o=orders[i]
 el('returnLines').innerHTML='<h2>Sale #'+(i+1)+' · Returns</h2>'+o.pieces.map((p,j)=>{
 const label='<strong>'+stock[p.index].name+' · '+money(p.price)+'</strong>'
 if(p.returned)return '<p>'+label+' · Refunded · '+p.returned+' · '+escapeText(p.reason)+'</p>'
 return '<form class="refund" onsubmit="refundForm('+i+','+j+',this);return false">'+label+
 '<select name="condition" required aria-label="Condition"><option value="">Condition</option><option value="restock">Restock</option><option value="damaged">Damaged</option></select>'+
 '<input required name="reason" maxlength="200" placeholder="Reason" aria-label="Reason"><button>Refund</button></form>'
 }).join('')
 el('returnLines').scrollIntoView()
}
function recordCount(opening,counted){
 if(![opening,counted].every(v=>/^[0-9]{1,9}([.][0-9]{1,2})?$/.test(v)))return false
 const expected=Math.round(Number(opening)*100)+revenue
 counts.unshift({expected,variance:Math.round(Number(counted)*100)-expected})
 page(true);return true
}
function report(){
 const pieces=orders.flatMap(o=>o.pieces)
 const profit=revenue-pieces.reduce((n,p)=>n+(p.returned?0:p.cost),0)
 return '<h2>Demo cash summary</h2><p>Refunds '+money(orders.reduce((n,o)=>n+o.refunded,0))+
 ' · Damaged pieces '+pieces.filter(p=>p.returned==='damaged').length+' · Gross profit '+money(profit)+'</p>'+
 '<small>Based on sample costs. Excludes expenses and damage write-offs.</small>'+
 '<form class="refund" onsubmit="recordCount(this.elements.opening.value,this.elements.counted.value);return false">'+
 '<label>Opening cash<input type="number" step="0.01" min="0" max="999999999.99" name="opening" required></label>'+
 '<label>Counted cash<input type="number" step="0.01" min="0" max="999999999.99" name="counted" required></label><button>Save count</button></form>'+
 counts.slice(0,5).map(c=>'<p>Expected '+money(c.expected)+' · Difference '+money(c.variance)+'</p>').join('')+
 '<div id="returnLines"></div>'
}
function receipt(i){
 const r=orders[i]
 el('done').hidden=false
 el('done').innerHTML='<strong>Sample receipt #'+(i+1)+' · '+r.time+'</strong><p>'+(r.buyer?escapeText(r.buyer.name)+'<br>':'')+r.lines+'</p>Total '+money(r.total)+' · Cash '+money(r.paid)+' · Change '+money(r.paid-r.total)+(r.refunded?'<p>Refunded '+money(r.refunded)+' · Net '+money(r.total-r.refunded)+'</p>':'')+' <button onclick="window.print()">Print receipt</button><button onclick="this.parentElement.hidden=true">Close</button>'
 el('done').scrollIntoView()
}
function dhakaDay(now=new Date()){
  const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Dhaka',day:'2-digit',month:'2-digit',year:'numeric'}).formatToParts(now)
  return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-')
}
function shiftDay(day,n){
  const d=new Date(day+'T00:00:00Z')
  d.setUTCDate(d.getUTCDate()+n)
  return d.toISOString().slice(0,10)
}
function bucket(day,unit){
  if(unit==='month')return day.slice(0,7)
  if(unit==='week')return shiftDay(day,-((new Date(day+'T00:00:00Z').getUTCDay()+6)%7))
  return day
}
function summarize(data,start,end,unit){
  if(!start||!end||start>end||end>shiftDay(start,365))throw Error('Select a range of 1–366 days.')
  const periods=new Map(),products=new Map()
  for(let day=start;day<=end;day=shiftDay(day,1))periods.set(bucket(day,unit),0)
  let net=0,cost=0,refunds=0
  for(const row of data.activity){
    if(row.day<start||row.day>end)continue
    const key=bucket(row.day,unit)
    periods.set(key,periods.get(key)+row.net)
    net+=row.net;cost+=row.cost;refunds+=row.refunds
    const p=products.get(row.sku)||{sku:row.sku,name:row.name,qty:0,net:0}
    p.qty+=row.qty;p.net+=row.net;products.set(row.sku,p)
  }
  const expenses=data.expenses.filter(e=>e.day>=start&&e.day<=end)
  const spent=expenses.reduce((sum,e)=>sum+e.amount,0)
  return {net,refunds,spent,gross:net-cost,after:net-cost-spent,expenses,
    points:[...periods],value:data.stock.reduce((sum,p)=>sum+p.valuation,0),
    low:data.stock.filter(p=>p.qty<=p.threshold).sort((a,b)=>a.qty-b.qty),
    best:[...products.values()].filter(p=>p.qty>0).sort((a,b)=>b.qty-a.qty||b.net-a.net).slice(0,5)}
}
const safe=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const taka=n=>(n<0?'−':'')+'৳'+(Math.abs(n)/100).toLocaleString('en-BD',{minimumFractionDigits:2,maximumFractionDigits:2})
function reportMarkup(r,unit){
  const scale=Math.max(1,...r.points.map(([,n])=>Math.abs(n)))
  const rows=(list,format,empty)=>list.length?list.map(item=>'<div class="ar-line">'+format(item)+'</div>').join(''):'<p>'+empty+'</p>'
  const cards=[['Net sales',r.net],['Gross profit',r.gross],['Expenses',r.spent],['After expenses',r.after]]
  return '<div class="ar-metrics">'+cards.map(([k,n])=>'<div>'+k+'<strong>'+taka(n)+'</strong></div>').join('')+'</div>'+
    '<p>Sales before returns '+taka(r.net+r.refunds)+' · Refunds '+taka(r.refunds)+' · Excludes damage write-offs and taxes.</p>'+
    '<div class="ar-card"><h2>Net sales by '+unit+'</h2><small>Dhaka dates · Weeks begin Monday · Negative values indicate net refunds.</small>'+
    '<div class="ar-chart" tabindex="0" aria-label="Scrollable net sales chart">'+r.points.map(([date,n])=>
      '<div class="ar-bar"><small>'+taka(n)+'</small><div><i class="'+(n<0?'negative':'')+'" style="height:'+Math.round(Math.abs(n)*90/scale)+'px"></i></div><small>'+date+'</small></div>').join('')+'</div></div>'+
    '<div class="ar-pair"><div class="ar-card"><h2>Best sellers</h2><small>Ranked by pieces sold less returns</small>'+
    rows(r.best,p=>'<span>'+safe(p.name)+'<small>'+safe(p.sku)+' · '+Number(p.qty)+' pcs</small></span><strong>'+taka(p.net)+'</strong>','No positive net sales volume.')+
    '</div><div class="ar-card"><h2>Low stock · '+r.low.length+'</h2><small>Available inventory now at cost · '+taka(r.value)+'</small>'+
    rows(r.low,p=>'<span>'+safe(p.name)+'<small>'+safe(p.sku)+' · Reorder at '+Number(p.threshold)+'</small></span><strong>'+Number(p.qty)+' left</strong>','All products above their reorder levels.')+
    '</div></div><div class="ar-card"><h2>Expense records</h2>'+
    rows(r.expenses,e=>'<span>'+safe(e.description)+'<small>'+safe(e.day)+'</small></span><strong>'+taka(e.amount)+'</strong>','No expenses for these dates.')+'</div>'
}
function mountReports(root,load,save){
  const today=dhakaDay()
  root.innerHTML='<h1>Analytics</h1><form class="ar-tools"><label>From<input type="date" name="start" required></label><label>Through<input type="date" name="end" required></label>'+
    '<label>Group by<select name="unit"><option value="day">Daily</option><option value="week">Weekly</option><option value="month">Monthly</option></select></label><button class="active">Apply dates</button></form>'+
    '<details class="ar-card"><summary>Record an operating expense</summary><p>For costs paid outside the cash drawer. Entries do not change the drawer balance.</p>'+
    '<form class="ar-tools"><label>Date<input name="day" type="date" required></label><label>Description<input required maxlength="120" name="description"></label>'+
    '<label>Amount (৳)<input required name="amount" inputmode="decimal"></label><button class="active">Record expense</button></form></details>'+
    '<p role="status" hidden></p><div class="ar-output"></div>'
  const [filters,form]=root.querySelectorAll('form')
  const status=root.querySelector('[role=status]'),output=root.querySelector('.ar-output')
  const {start,end,unit}=filters.elements
  for(const field of [start,end,form.elements.day])field.max=today
  start.value=shiftDay(today,-6);end.value=today;form.elements.day.value=today
  let pending
  function message(text){status.hidden=!text;status.textContent=text}
  async function update(post=false){
    if(root.getAttribute('aria-busy')==='true')return
    root.setAttribute('aria-busy','true')
    root.querySelectorAll('input,select,button').forEach(c=>c.disabled=true)
    let saved=false
    try{
      if(post){
        const {day,description,amount}=form.elements
        if(!description.value.trim()||!/^\d{1,9}(\.\d{1,2})?$/.test(amount.value.trim())||Number(amount.value)<=0)
          throw Error('Enter a description and positive BDT amount with up to two decimals.')
        const item={day:day.value,description:description.value.trim(),amount:Math.round(Number(amount.value)*100)}
        const key=JSON.stringify(item)
        if(!pending||pending.key!==key)pending={key,id:crypto.randomUUID()}
        await save({...item,id:pending.id})
        saved=true;pending=undefined;description.value='';amount.value=''
        if(day.value<start.value||day.value>end.value)start.value=end.value=day.value
      }
      output.innerHTML=''
      message('Loading report…')
      if(!start.value||!end.value||start.value>end.value||end.value>shiftDay(start.value,365))throw Error('Select a range of 1–366 days.')
      const data=await load(start.value,end.value)
      output.innerHTML=reportMarkup(summarize(data,start.value,end.value,unit.value),unit.value)
      message(saved?'Expense saved.':'')
    }catch(e){message((saved?'Saved. Refresh the report. ':'')+e.message)}
    finally{root.setAttribute('aria-busy','false');root.querySelectorAll('input,select,button').forEach(c=>c.disabled=false)}
  }
  filters.onsubmit=e=>{e.preventDefault();update()}
  form.onsubmit=e=>{e.preventDefault();update(true)}
  void update()
}

const demoExpenses=[]
function demoReport(){
 const activity=[]
 for(const o of orders)for(const piece of o.pieces){
   const {name,sku}=stock[piece.index]
   activity.push({day:o.day,sku,name,qty:1,net:piece.price,cost:piece.cost,refunds:0})
   if(piece.returned)activity.push({day:piece.returnDay,sku,name,qty:-1,net:-piece.price,cost:-piece.cost,refunds:piece.price})
 }
 return {activity,expenses:demoExpenses,stock:stock.map((p,i)=>({...p,threshold:3,valuation:p.qty*costs[i]}))}
}
function analyticsPage(){
 page(false)
 el('workspace').hidden=true;el('stats').hidden=true;el('dock').hidden=true
 el('title').textContent='Shop reports'
 el('sell').className='';el('reportsBtn').className='active'
 el('reports').hidden=false
 mountReports(el('reports'),async()=>demoReport(),async e=>{if(!demoExpenses.some(x=>x.id===e.id))demoExpenses.unshift(e)})
}
function page(history){
 el("reports").hidden=true;el("reportsBtn").className="";el("stats").hidden=false
 el('workspace').hidden=history;el('history').hidden=!history;el('done').hidden=true
 el('sales').className=history?'active':'';el('sell').className=history?'':'active'
 el('title').textContent=history?'Sales history':'Point of sale'
 el('history').innerHTML=report()+(orders.map((o,i)=>'<div class="between"><span>Sale #'+(i+1)+(o.buyer?' · '+escapeText(o.buyer.name):'')+'<small>'+o.time+'</small></span><strong>'+money(o.total-o.refunded)+'</strong><button onclick="receipt('+i+')">Receipt</button><button onclick="returnsFor('+i+')">Returns</button></div>').reverse().join('')||'<div class="empty">Completed sales will appear here.</div>')
 bill()
}
el('date').textContent=new Date().toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Dhaka'})
el('query').oninput=el('cat').onchange=draw
el('low').onclick=()=>filterMode(true)
el('all').onclick=()=>filterMode(false)
el('clear').onclick=()=>{stock.forEach(p=>p.n=0);el('cash').value='';draw()}
el('exact').onclick=()=>{el('cash').value=(bill().total/100).toFixed(2);bill()}
el('cash').oninput=bill
el('pay').onclick=()=>{
 const {paid,total}=bill()
 if(!total||paid<total)return
 count++;revenue+=total
 const lines=stock.filter(p=>p.n).map(p=>p.name+' × '+p.n+' · '+money(p.n*p.price)).join('<br>')
 const pieces=stock.flatMap((p,index)=>Array.from({length:p.n},()=>({index,price:p.price,cost:costs[index]})))
 orders.push({day:dhakaDay(),lines,total,paid,buyer,pieces,refunded:0,time:new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Dhaka'})})
 stock.forEach(p=>{p.qty-=p.n;p.n=0})
 setBuyer(-1);el('cash').value='';draw();receipt(count-1)
}
draw()
</script></body></html>`
const server=createServer((req,res)=>{
  if(req.url.split("?")[0]!=="/")return res.writeHead(404).end()
  res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"})
  res.end(page)
})
server.listen(Number(process.env.PORT||5181),"127.0.0.1",()=>console.log("http://127.0.0.1:"+server.address().port+"/"))
