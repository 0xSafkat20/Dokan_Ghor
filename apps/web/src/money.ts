export function poisha(input:string){
  if(!/^\d{1,9}(\.\d{1,2})?$/.test(input)) throw Error("Enter a BDT amount with up to two decimal places.")
  const [whole,part=""]=input.split(".")
  return Number(whole)*100+Number(part.padEnd(2,"0"))
}
export const money=(n:number)=>"৳"+(n/100).toLocaleString("en-BD",{minimumFractionDigits:2,maximumFractionDigits:2})
export function today(){
  const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Dhaka",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts()
  return ["year","month","day"].map(k=>parts.find(p=>p.type===k)?.value).join("-")
}

export function drawerDifference(cash:string,expected:number|undefined){
  if(expected===undefined)return undefined
  try{return poisha(cash)-expected}catch{return undefined}
}
