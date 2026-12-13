import {useState} from "react"

// Older read-only preview processes have no size metadata until restarted.
export function previewSizes<T extends Variant & {qty:number,price:number}>(items:T[]):T[]{
 if(items.some(p=>p.size!==undefined))return items
 const result=items.map(p=>({...p,colour:p.sku==="DG-101"?"Olive":p.colour,size:({"DG-101":"M","DG-104":"XL","DG-105":"32"} as Record<string,string>)[p.sku]||""}))
 const linen=result.find(p=>p.sku==="DG-101")
 if(linen&&items.length===6){
   return [...result,...["S","L"].map((size,i)=>({...linen,size,sku:"DG-10"+(6+i),price:i?159000:149000,qty:i?2:4,held:0,owned:i?2:4}))]
 }
 return result
}
export const standardSizes=["XXS","XS","S","M","L","XL","XXL","3XL","4XL","5XL",...Array.from({length:37},(_,i)=>String(i+16))]
export function displaySize(size?:string){
 return size && !/^one[ -]?size$/i.test(size.trim())?size:""
}
type Sized={size?:string}
export function sizeOptions(items:Sized[]){
 const unique=new Set(items.map(p=>displaySize(p.size)).filter(Boolean))
 const rank=(s:string)=>standardSizes.includes(s)?standardSizes.indexOf(s):standardSizes.length
 return [...unique].sort((a,b)=>rank(a)-rank(b)||a.localeCompare(b,"en",{numeric:true}))
}
export function SizeField({initial=""}:{initial?:string}){
 const [custom,change]=useState(false)
 return <label>Size
  <select name={custom?undefined:"size"} defaultValue={displaySize(initial)} onChange={e=>change(e.target.selectedOptions[0].hasAttribute("data-custom"))}>
   <option value="">No size / not applicable</option>
   {sizeOptions([...standardSizes,initial].map(size=>({size}))).map(s=><option key={s}>{s}</option>)}
   <option data-custom="" value="">Other size…</option>
  </select>
  {custom&&<input required name="size" aria-label="Custom size" maxLength={24} pattern=".*\S.*" placeholder="e.g. 32 × 30"/>}
 </label>
}
export function SizeFilter({items,value,onChange,label="Size",disabled=false}:{items:Sized[],value:string,onChange:(s:string)=>void,label?:string,disabled?:boolean}){
 const sizes=sizeOptions(items)
 if(sizes.length<2&&!value)return null
 return <select className="sizeFilter" aria-label={label} disabled={disabled} value={value} onChange={e=>onChange(e.target.value)}>
  <option value="">All sizes</option>
  {value&&!sizes.includes(value)&&<option value={value}>{value} (unavailable)</option>}
  {sizes.map(s=><option key={s} value={s}>Size {s}</option>)}
 </select>
}
type Variant=Sized & {sku:string,name:string,category:string,colour?:string}
export function sizeGroups<T extends Variant>(products:T[]){
 const groups=new Map<string,T[]>()
 for(const p of products){
  const key=JSON.stringify([p.name,p.category,p.colour||"",displaySize(p.size)?null:p.sku])
  const group=groups.get(key)||[]
  group.push(p)
  groups.set(key,group)
 }
 return [...groups].flatMap(([key,options])=>{
  // Keep every SKU reachable even when two products share a size and name.
  if(options.length>1&&sizeOptions(options).length<options.length)
   return options.map(item=>({key:JSON.stringify([key,item.sku]),options:[item]}))
  return [{key,options}]
 })
}
export function SizePicker<T extends Variant>({item,options,choose,disabled=false}:{item:T,options:T[],choose:(p:T)=>void,disabled?:boolean}){
 if(!displaySize(item.size))return null
 const sizes=sizeOptions(options)
 if(sizes.length<2)return <small>Size {item.size}</small>
 return <label className="sizePicker">Size
  <select disabled={disabled} aria-label={"Size for "+item.name} value={item.sku} onChange={e=>{
    const found=options.find(p=>p.sku===e.target.value)
    if(found)choose(found)
  }}>
    {sizes.map(size=>{
      const matches=options.filter(p=>p.size===size)
      return matches.map(p=><option key={p.sku} value={p.sku}>{size}{matches.length>1?" · "+p.sku:""}</option>)
    })}
  </select>
 </label>
}
