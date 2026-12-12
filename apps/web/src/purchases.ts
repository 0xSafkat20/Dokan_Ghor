export type PurchaseLine={supplier:string,invoice:string,sku:string,name:string,received:string,qty:number,cost:number}
type Invoice={key:string,supplier:string,invoice:string,lines:PurchaseLine[],qty:number,total:bigint}

export function invoicePage(rows:PurchaseLine[]){
  const invoices=new Map<string,Invoice>()
  for(const line of rows){
    const {supplier,invoice}=line
    const key=JSON.stringify([supplier,invoice])
    const entry:Invoice=invoices.get(key)??{key,supplier,invoice,lines:[],qty:0,total:0n}
    entry.lines.push(line)
    entry.qty+=line.qty
    entry.total+=BigInt(line.qty)*BigInt(line.cost)
    invoices.set(key,entry)
  }
  return {items:[...invoices.values()].slice(0,25),more:invoices.size>25}
}

export function invoiceMoney(value:bigint):string{
  if(value<0n)return "-"+invoiceMoney(-value)
  return "BDT "+(value/100n).toLocaleString("en-BD")+"."+String(value%100n).padStart(2,"0")
}

export function balance(s:{purchased:string,paid:string,returned:string}){
  return BigInt(s.purchased)-BigInt(s.paid)-BigInt(s.returned)
}
