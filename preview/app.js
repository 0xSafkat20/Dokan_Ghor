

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
 if(!el('items').innerHTML)el('items').innerHTML='<div class="empty"><svg width="94" height="76" viewBox="0 0 94 76" aria-hidden="true"><circle cx="47" cy="38" r="36" fill="#f2f0ff"/><path d="M28 27h38l4 35H24z" fill="#d1cafe" stroke="#7665da" stroke-width="2" stroke-linejoin="round"/><path d="M38 32V22a9 9 0 0 1 18 0v10" fill="none" stroke="#08796c" stroke-width="3" stroke-linecap="round"/><path d="M47 39v13m-6-6h12M14 15v10m-5-5h10m59 10v8m-4-4h8" stroke="#674fdc" stroke-width="2.5" stroke-linecap="round"/></svg><strong>Your cart is empty</strong>Choose a product to start a sale.</div>'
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
// Remove a row here to hide an individual preview page.
const previewPages=[
 ['sell','Checkout'],['inventory','Inventory'],['lookup','Price lookup'],
 ['customers','Customers'],['sales','Sales history'],['returns','Returns & drawer'],
 ['receive','Receive stock'],['suppliers','Suppliers'],['purchases','Purchases'],
 ['pricing','Edit prices'],['labels','QR labels'],['reportsBtn','Analytics'],
 ['team','Team'],['password','Password']
]
function renderNav(current){
 el('pageNav').innerHTML=previewPages.map(([key,title])=>'<button id="'+key+'" '+(key===current?'class="active" aria-current="page"':'')+' onclick="visitPage(this.id)">'+title+'</button>').join('')
}
const deliveries=[]
const vendors=['Demo supplier']
function visitPage(key){
 if(key==='sell'||key==='sales'||key==='reportsBtn'){
   if(key==='reportsBtn')analyticsPage()
   else page(key==='sales')
   return
 }
 page(key==='returns')
 renderNav(key)
 el('title').textContent=previewPages.find(([k])=>k===key)?.[1]||'Shop'
 if(key==='returns')return
 el('workspace').hidden=true
 el('dock').hidden=true
 el('stats').hidden=key!=='inventory'
 const panel=el('otherPage')
 panel.hidden=false
 const option=stock.map((p,i)=>'<option value="'+i+'">'+p.name+' / '+p.sku+'</option>').join('')
 const select='<label>Product<select name="item">'+option+'</select></label>'
 const line=(a,b)=>'<div class="moduleLine"><strong>'+a+'</strong><span>'+b+'</span></div>'
 const form=(fields,button)=>'<form onsubmit="saveSample(this);return false" data-view="'+key+'">'+fields+'<button class="active">'+button+'</button></form>'
 const shopLink='<p>Requires a running shop server. Use your staff account to manage these settings.</p><a href="http://localhost:8080/login" target="_blank" rel="noopener">Open staff login</a>'
 switch(key){
 case 'inventory':
  panel.innerHTML=stock.map((p,i)=>line(picture(i)+p.name+' / '+p.sku,p.qty+' pcs · '+money(p.price))).join('');break
 case 'lookup':
  panel.innerHTML='<label>Search by SKU or name<input type="search" oninput="filterPrices(this)" placeholder="Try BAG-BLU"></label>'+stock.map(p=>line(p.name+' / '+p.sku,money(p.price))).join('');break
 case 'customers':
  panel.innerHTML='<button onclick="page(false)">Back to checkout</button>'
  panel.append(el('customerBox'));el('customerBox').open=true;break
 case 'pricing':
  panel.innerHTML=form(select+'<label>New price (BDT)<input name="price" type="number" min="0.01" max="999999" step="0.01" required></label>','Update sample price')+'<p>Changes also apply to items in the current cart.</p>';break
 case 'receive':
  panel.innerHTML=form(select+'<label>Supplier<select name="vendor">'+vendors.map(v=>'<option>'+escapeText(v)+'</option>').join('')+'</select></label><label>Pieces<input name="pieces" type="number" min="1" max="500" required></label>','Receive sample stock');break
 case 'suppliers':
  panel.innerHTML=form('<label>Supplier name<input required name="vendor" maxlength="120"></label>','Add sample supplier')+vendors.map(v=>line(escapeText(v),deliveries.filter(d=>d.vendor===v).reduce((n,d)=>n+d.qty,0)+' pcs received')).join('');break
 case 'purchases':
  panel.innerHTML=deliveries.map(d=>line(escapeText(d.vendor)+' / '+d.sku,d.qty+' pcs · '+money(d.total))).join('')||'<p>No purchases yet. Use Receive stock to add a sample delivery.</p>';break
 case 'labels':
  panel.innerHTML='<p>Sample label details. Individual QR codes and printing require the shop server.</p>'+stock.map(p=>line(p.name+' / '+p.sku,money(p.price)+' · '+p.qty+' available')).join('');break
 case 'team':panel.innerHTML=line('Demo user','Sample account')+shopLink;break
 case 'password':panel.innerHTML='<h2>Change password</h2>'+shopLink;break
 }
}
function filterPrices(input){
 for(const row of el('otherPage').querySelectorAll('.moduleLine'))row.hidden=!row.textContent.toLowerCase().includes(input.value.toLowerCase().trim())
}
function saveSample(form){
 const f=new FormData(form),i=Number(f.get('item')),vendor=String(f.get('vendor')).trim()
 if(!form.checkValidity())return
 switch(form.dataset.view){
 case 'receive':{
   const qty=Number(f.get('pieces'))
   stock[i].qty+=qty
   deliveries.unshift({vendor,qty,sku:stock[i].sku,total:qty*costs[i]})
   break
 }
 case 'pricing':stock[i].price=Math.round(Number(f.get('price'))*100);break
 case 'suppliers':if(!vendor||vendors.includes(vendor))return;vendors.push(vendor);break
 }
 draw()
 visitPage(form.dataset.view)
 const saved=document.createElement('p')
 saved.setAttribute('role','status')
 saved.textContent='Saved in this demo until refresh.'
 el('otherPage').prepend(saved)
}
renderNav('sell')
function analyticsPage(){
 page(false)
 el('workspace').hidden=true;el('stats').hidden=true;el('dock').hidden=true
 el('title').textContent='Shop reports'
 renderNav('reportsBtn')
 el('reports').hidden=false
 mountReports(el('reports'),async()=>demoReport(),async e=>{if(!demoExpenses.some(x=>x.id===e.id))demoExpenses.unshift(e)})
}
function page(history){
 el("reports").hidden=true;el("stats").hidden=false
 el('workspace').hidden=history;el('history').hidden=!history;el('done').hidden=true
 renderNav(history?'sales':'sell')
 if(el('customerBox').parentElement===el('otherPage'))el('buyerAnchor').after(el('customerBox'))
 el('otherPage').hidden=true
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
let demoActive=false
function openAccount(){
  if(demoActive){
    demoActive=false
    document.getElementById('accountBtn').textContent='Log in'
    document.querySelector('.tools .demo').textContent='Sample data'
    return
  }
  document.getElementById('accountError').hidden=true
  document.getElementById('demoName').value=''
  document.getElementById('demoPin').value=''
  document.getElementById('account').showModal()
}
function demoLogin(){
  const field=id=>document.getElementById(id)
  const ok=field('demoName').value.trim()==='demo'&&field('demoPin').value==='1234'
  field('demoPin').value=''
  if(!ok){
    field('accountError').hidden=false
    field('accountError').textContent='Check the sample username and PIN.'
    return
  }
  demoActive=true
  field('accountBtn').textContent='Log out'
  document.querySelector('.tools .demo').textContent='Demo user'
  field('account').close()
}
