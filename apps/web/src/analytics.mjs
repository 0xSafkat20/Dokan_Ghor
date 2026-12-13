export function dhakaDay(now=new Date()){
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
export function summarize(data,start,end,unit){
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
  const spent=expenses.reduce((sum,e)=>sum+(e.reason?0:e.amount),0)
  return {net,refunds,spent,gross:net-cost,after:net-cost-spent,expenses,
    free:data.stock.reduce((sum,p)=>sum+p.qty,0), held:data.stock.reduce((sum,p)=>sum+(p.held??0),0),
    owned:data.stock.reduce((sum,p)=>sum+(p.owned??p.qty),0),
    points:[...periods],value:data.stock.reduce((sum,p)=>sum+p.valuation,0),
    low:data.stock.filter(p=>p.qty<=p.threshold).sort((a,b)=>a.qty-b.qty),
    best:[...products.values()].filter(p=>p.qty>0).sort((a,b)=>b.qty-a.qty||b.net-a.net).slice(0,5)}
}
const safe=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const taka=n=>(n<0?'−':'')+'৳'+(Math.abs(n)/100).toLocaleString('en-BD',{minimumFractionDigits:2,maximumFractionDigits:2})
export function reportMarkup(r,unit,allowVoid=false){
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
    '</div><div class="ar-card"><h2>Low stock · '+r.low.length+'</h2><small>'+r.free+' free · '+r.held+' held · '+r.owned+' owned<br>Owned inventory at cost · '+taka(r.value)+'</small>'+
    rows(r.low,p=>'<span>'+safe(p.name)+'<small>'+safe(p.sku)+' · Reorder at '+Number(p.threshold)+'</small></span><strong>'+Number(p.qty)+' left</strong>','All products above their reorder levels.')+
    '</div></div><div class="ar-card"><h2>Expense records</h2>'+
    rows(r.expenses,e=>'<span>'+safe(e.description)+'<small>'+safe(e.day)+(e.reason?' / Voided by '+safe(e.actor)+' / '+safe(e.reason):'')+'</small></span><strong>'+taka(e.amount)+(e.id&&!e.reason&&!e.payroll&&allowVoid?'<button data-void="'+safe(e.id)+'">Void</button>':'')+'</strong>','No expenses for these dates.')+'</div>'
}
export function workbook(report){
  const rows=[["Period","Net sales BDT"],...report.points.map(([day,n])=>[day,n/100]),
    ["Net sales",report.net/100],["Refunds",report.refunds/100],["Gross profit",report.gross/100],
    ["Expenses",report.spent/100],["After expenses",report.after/100],["Stock cost now",report.value/100],
    ["Expense date","Description","BDT","Void reason"],
    ...report.expenses.map(e=>[e.day,e.description,e.amount/100,e.reason||""])]
  return '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Shop"><Table>'+
    rows.map(row=>'<Row>'+row.map(v=>'<Cell><Data ss:Type="'+(typeof v==='number'?'Number':'String')+'">'+safe(v)+'</Data></Cell>').join('')+'</Row>').join('')+
    '</Table></Worksheet></Workbook>'
}
export function mountReports(root,load,save,cancel){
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
      output.innerHTML=reportMarkup(summarize(data,start.value,end.value,unit.value),unit.value,!!cancel)
      if(cancel){
        const report=summarize(data,start.value,end.value,unit.value)
        const excel=document.createElement('button'),pdf=document.createElement('button')
        excel.textContent='Excel XML'
        excel.onclick=()=>{
          const link=document.createElement('a')
          link.href=URL.createObjectURL(new Blob([workbook(report)],{type:'application/xml'}))
          link.download='shop-'+dataRange+'.xml'
          link.click()
          setTimeout(()=>URL.revokeObjectURL(link.href),30000)
        }
        const dataRange=start.value+' to '+end.value
        const title=document.createElement('h2')
        title.textContent=dataRange
        pdf.textContent='Print / Save PDF'
        pdf.onclick=()=>window.print()
        const periods=document.createElement('div')
        periods.className='print-periods'
        for(const [period,total] of report.points){
          const line=document.createElement('p')
          line.textContent=period+' / '+taka(total)
          periods.append(line)
        }
        output.prepend(title,excel,pdf)
        output.append(periods)
      }
      message(saved?'Expense saved.':'')
    }catch(e){message((saved?'Saved. Refresh the report. ':'')+e.message)}
    finally{root.setAttribute('aria-busy','false');root.querySelectorAll('input,select,button').forEach(c=>c.disabled=false)}
  }
  output.onclick=async e=>{
    const id=e.target.dataset?.void
    if(!id||!cancel)return
    const reason=prompt('Reason for voiding this expense (up to 200 characters). Enter the corrected expense separately.')?.trim()
    if(!reason)return
    if(reason.length>200)return message('Reason is too long.')
    e.target.disabled=true
    try{await cancel(id,reason);await update()}catch(err){message(err.message);e.target.disabled=false}
  }
  filters.onsubmit=e=>{e.preventDefault();update()}
  form.onsubmit=e=>{e.preventDefault();update(true)}
  void update()
}
