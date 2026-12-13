export const columns={
  employees:["employee_id","login","full_name","phone","address","email","designation","emergency","shift_start","joined","active","attendance","target","salary","commission_bp","commission","orders","gross","refunds","net"],
  customers:["id","name","phone","email","address","segment","purchases","last_purchase","registered","created_by","orders","gross","refunds","net"],
  sales:["number","occurred","cashier","processed_by","channel","delivery","notes","customer_id","customer_name","gross","refunds","net"]
}
export type Kind=keyof typeof columns
export type Row=Record<string,string|number|boolean|null>
export const monetary=new Set(["delivery","target","salary","commission","gross","refunds","net"])
export function quote(value:string){
  return '"'+value.replaceAll('"','""')+'"'
}
export function csv(kind:Kind,rows:Row[],month:string){
  const keys=columns[kind]
  const lines=[["period",...keys.map(k=>monetary.has(k)?k+"_bdt":k)].join(",")]
  for(const row of rows){
    lines.push([month,...keys.map(k=>{
      if(monetary.has(k))return (Number(row[k]??0)/100).toFixed(2)
      let value=String(row[k]??"")
      if(/^[\s\u0000-\u001f]*[=+@\-]/.test(value))value="'"+value
      return quote(value)
    })].join(","))
  }
  return "\uFEFF"+lines.join("\r\n")+"\r\n"
}
