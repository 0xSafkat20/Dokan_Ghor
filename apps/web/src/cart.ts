export type Line={token:string,revision:number,code:number,name:string,price:number,status:string}
export function addUnit(cart:Line[],unit:Line){
  if(unit.status!=="AVAILABLE")throw Error("This item is unavailable.")
  if(cart.some(u=>u.token===unit.token))throw Error("That piece is already in the cart.")
  if(cart.length>=100)throw Error("Maximum 100 pieces per sale.")
  return [...cart,unit]
}
export function payment(cart:Line[],cash:number,delivery=0){
  const merchandise=cart.reduce((n,u)=>n+u.price,0)
  const total=merchandise+delivery
  return {total,change:cash-total,valid:merchandise>0&&Number.isSafeInteger(delivery)&&delivery>=0&&cash>=total&&cash<=99999999999}
}
