import {useState,type FormEvent} from "react"
import {poisha,today} from "./money"
import type {Row} from "./reports"

async function thumbnail(file:File){
 if(file.size>5000000||!["image/png","image/jpeg","image/webp"].includes(file.type))throw Error("Select a JPG, PNG or WebP under 5 MB.")
 const bitmap=await createImageBitmap(file)
 const canvas=document.createElement("canvas")
 canvas.width=canvas.height=192
 const size=Math.min(bitmap.width,bitmap.height)
 canvas.getContext("2d")!.drawImage(bitmap,(bitmap.width-size)/2,(bitmap.height-size)/2,size,size,0,0,192,192)
 bitmap.close()
 return canvas.toDataURL("image/jpeg",0.84)
}
export function RecordEditor({row,month,csrf,refresh}:{row:Row,month:string,csrf:string,refresh:()=>void}){
 const [error,say]=useState(""),[busy,wait]=useState(false),[photo,setPhoto]=useState<string>()
 const base="/api/v1/team/"
 async function save(e:FormEvent<HTMLFormElement>,type:string){
   e.preventDefault()
   const data=new FormData(e.currentTarget)
   const field=(key:string)=>String(data.get(key)??"").trim()
   let payload:object
   wait(true);say("")
   try{
     if(type==="terms")payload={period:month+"-01",revision:row.terms_revision,target:poisha(field("target")),salary:poisha(field("salary")),rate:poisha(field("rate"))}
     else if(type==="photo")payload={data:await thumbnail(data.get("file") as File)}
     else if(type==="attendance")payload={day:field("day"),status:field("status")}
     else payload={address:field("address"),email:field("email"),revision:row.revision}
     const path=type==="contact"?"contacts/"+row.id:row.login+"/"+type
     const r=await fetch(base+path,{method:"PUT",headers:{"Content-Type":"application/json","X-CSRF-TOKEN":csrf},body:JSON.stringify(payload)})
     if(!r.ok||r.redirected)throw Error("Could not save. Check the values and refresh before retrying.")
     if(type==="photo")setPhoto((payload as {data:string}).data)
     else refresh()
   }catch(e){say(String(e))}finally{wait(false)}
 }
 async function photoToggle(){
   if(photo!==undefined){setPhoto(undefined);return}
   try{
     const r=await fetch(base+row.login+"/photo",{cache:"no-store"})
     if(!r.ok||r.redirected)throw Error()
     setPhoto((await r.json()).data)
   }catch{say("Unable to fetch photo.")}
 }
 const input=(key:string,label:string,max:number)=><label>{label}<input type="number" min="0" max={max} step="0.01" required name={key} defaultValue={(Number(row[key==="rate"?"commission_bp":key])/100).toFixed(2)}/></label>
 return <fieldset disabled={busy}>
   {error&&<p role="alert">{error}</p>}
   {!row.login?<form className="entry" onSubmit={e=>save(e,"contact")}>
     <label>Address<input name="address" maxLength={300} defaultValue={String(row.address)}/></label>
     <label>Email<input type="email" name="email" maxLength={160} defaultValue={String(row.email)}/></label>
     <button>Update contact</button>
   </form>:<>
     <button onClick={photoToggle}>{photo===undefined?"View photo":"Hide photo"}</button>
     {photo!==undefined&&(photo?<img src={photo} alt="Employee portrait" width="96" height="96"/>:<p>No photograph saved.</p>)}
     <form className="entry" onSubmit={e=>save(e,"photo")}><label>Profile picture<input type="file" name="file" accept="image/jpeg,image/webp,image/png" required/></label><button>Save photo</button></form>
     <h2>Monthly terms · {month}</h2>
     <p>Estimated commission uses positive net merchandise sales. Delivery charges are excluded.</p>
     <form className="entry" onSubmit={e=>save(e,"terms")}>
       {input("target","Target (BDT)",999999999.99)}{input("salary","Base salary (BDT)",999999999.99)}{input("rate","Commission (%)",100)}
       <button>Save monthly terms</button>
     </form>
     <h2>Attendance</h2>
     <form className="entry" onSubmit={e=>save(e,"attendance")}>
       <label>Day<input type="date" required name="day" min={month+"-01"} max={month===today().slice(0,7)?today():new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5)),0)).toISOString().slice(0,10)}/></label>
       <label>Status<select name="status">{["Present","Absent","Leave","Off"].map(s=><option key={s}>{s}</option>)}</select></label>
       <button>Save or replace day</button>
     </form>
   </>}
 </fieldset>
}
