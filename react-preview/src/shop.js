export const pages=['Checkout','Inventory','Price lookup','Customers','Sales history','Returns & drawer','Receive stock','Suppliers','Purchases','Edit prices','QR labels','Analytics','Team','Password']
export const products=[
 ['Blue backpack','BAG-BLU','Bags',850,10,600],
 ['Cotton T-shirt','TEE-01','Clothing',450,2,300],
 ['Leather wallet','WAL-03','Accessories',1200,8,780],
 ['Canvas tote','BAG-02','Bags',350,3,200],
 ['Polo shirt','POL-04','Clothing',750,15,480]
].map(([name,sku,cat,price,qty,cost],i)=>({name,sku,cat,price:price*100,qty,cost:cost*100,i,n:0}))
export const money=n=>'৳'+(n/100).toLocaleString('en-BD',{minimumFractionDigits:2,maximumFractionDigits:2})
export const sum=(rows,fn)=>rows.reduce((total,r)=>total+fn(r),0)
export const amount=value=>/^\d{1,9}(\.\d{1,2})?$/.test(value)?Math.round(Number(value)*100):0
export const adjust=(stock,i,d)=>stock.map(p=>p.i===i?{...p,n:Math.min(p.qty,Math.max(0,p.n+d))}:p)
export function sale(stock,cash){
 const total=sum(stock,p=>p.price*p.n)
 if(!total||amount(cash)<total)return null
 return {total,change:amount(cash)-total,lines:stock.flatMap(p=>Array.from({length:p.n},()=>({...p})))}
}
export const net=orders=>sum(orders,o=>sum(o.lines,p=>p.returned?0:p.price))
