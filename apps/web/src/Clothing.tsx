import {useState} from "react"
import {money,poisha} from "./money"

type Details={sku:string,size:string,colour:string,photographed:boolean,price:number}
export function Fields({product}:{product?:Details}){
  return <>
    <label>Size<input name="size" maxLength={24} defaultValue={product?.size} placeholder="M or 32"/></label>
    <label>Colour<input name="colour" maxLength={48} defaultValue={product?.colour} placeholder="Olive"/></label>
  </>
}

export function ReceivingPrices({product}:{product?:Details}){
  const [cost,setCost]=useState(""),[profit,setProfit]=useState("")
  let calculated=""
  try{if(profit)calculated=((poisha(cost)+poisha(profit))/100).toFixed(2)}catch{}
  return <>
    <label>Unit cost (BDT)<input required name="cost" inputMode="decimal" value={cost} onChange={e=>setCost(e.target.value)}/></label>
    <label>Fixed profit per piece (BDT)<input name="profit" placeholder="Optional" inputMode="decimal" value={profit} onChange={e=>setProfit(e.target.value)}/></label>
    {profit?<label>Calculated retail (BDT)<input name="price" readOnly value={calculated}/></label>:
      <label>Retail price (BDT)<input required name="price" inputMode="decimal" readOnly={!!product} defaultValue={product?product.price/100:""}/></label>}
    {profit&&product&&<small>Current retail {money(product.price)}. This changes the price for the whole SKU. Replace old labels.</small>}
  </>
}

async function compress(file:File){
  if(file.size>5000000||!["image/jpeg","image/png","image/webp"].includes(file.type))throw Error("Choose a JPG, PNG or WebP up to 5 MB.")
  const bitmap=await createImageBitmap(file)
  try{
    const scale=Math.min(1,800/Math.max(bitmap.width,bitmap.height))
    const canvas=document.createElement("canvas")
    canvas.width=Math.max(1,Math.round(bitmap.width*scale))
    canvas.height=Math.max(1,Math.round(bitmap.height*scale))
    const ctx=canvas.getContext("2d")!
    ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
    const data=canvas.toDataURL("image/jpeg",0.8).split(",")[1]
    if(data.length>550000)throw Error("Choose a smaller image.")
    return data
  }finally{bitmap.close()}
}

export function DetailsEditor({product,save}:{product:Details,save:(data:object)=>Promise<void>}){
  const [message,say]=useState(""),[busy,wait]=useState(false)
  const [preview,setPreview]=useState(product.photographed?"/api/v1/stock/photo/"+product.sku:"")
  return <details><summary>Size, colour and product photo</summary>
    {preview&&<img width="120" src={preview} alt="Current product"/>}
    <form className="entry" onSubmit={async e=>{
      e.preventDefault()
      const form=e.currentTarget,data=new FormData(form),file=data.get("image") as File
      wait(true);say("")
      try{
        const photo=data.has("remove")?"":file.size?await compress(file):null
        await save({size:data.get("size"),colour:data.get("colour"),photo})
        if(photo!==null)setPreview(photo?"data:image/jpeg;base64,"+photo:"")
        say("Product updated.")
      }catch(error){say(String(error))}finally{wait(false)}
    }}>
      <Fields product={product}/>
      <label>Product photo<input type="file" name="image" accept="image/jpeg,image/png,image/webp"/></label>
      <label><input type="checkbox" name="remove"/> Remove photo</label>
      <button disabled={busy}>Save product details</button>
      <span role="status">{message}</span>
    </form>
  </details>
}
