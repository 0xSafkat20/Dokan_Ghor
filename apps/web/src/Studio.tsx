import {useEffect,useState} from "react"
import "./studio.css"

export const defaults={brand:"",headline:"Shop the collection",accent:"#147048",background:"#fafbf8",radius:15,dense:false,chart:true,mix:true,recent:true,alerts:true}
type Theme=typeof defaults
function read():Theme{
 try{
   const saved=JSON.parse(localStorage.getItem("dg.studio")||"{}")
   // Upgrade the previous default palette, keeping custom colours and other preferences.
   if(saved.accent==="#6546e8"&&saved.background==="#f6f7fb"&&!saved.themeVersion){
     saved.accent=defaults.accent
     saved.background=defaults.background
     if(saved.radius===8)saved.radius=defaults.radius
   }
   return {...defaults,...saved}
 }catch{return defaults}
}
export function useStudio(){
 const [theme,set]=useState(read)
 useEffect(()=>{
   function update(){set(read())}
   window.addEventListener("storage",update)
   return ()=>window.removeEventListener("storage",update)
 },[])
 useEffect(()=>{
   const el=document.documentElement
   el.style.setProperty("--accent",theme.accent)
   el.style.setProperty("--canvas",theme.background)
   el.style.setProperty("--corner",theme.radius+"px")
   el.dataset.dense=String(theme.dense)
 },[theme])
 return {theme,set}
}
export function Mark(){return <svg viewBox="0 0 36 36" width="34" height="34" aria-hidden="true"><rect width="36" height="36" rx="9" fill="var(--accent)"/><path d="M9 15h18v12H9zM8 13l3-6h14l3 6" fill="white"/><path d="M14 18a4 4 0 0 0 8 0" fill="none" stroke="var(--accent)" strokeWidth="2.3" strokeLinecap="round"/></svg>}
export function Studio({theme,set,close}:{theme:Theme,set:(t:Theme)=>void,close:()=>void}){
 const [original]=useState(theme),[error,say]=useState("")
 function cancel(){set(original);close()}
 function change(part:Partial<Theme>){set({...theme,...part})}
 return <dialog className="dgStudio" ref={d=>{if(d&&!d.open)d.showModal()}} onCancel={cancel}>
 <div className="dgFlex"><h2>Appearance</h2><button aria-label="Close" onClick={cancel}>×</button></div>
 <p>Colours and spacing apply to this workspace. The store also uses your business name and headline.</p>
 <label>Business name<input maxLength={45} value={theme.brand} placeholder="Use shop name" onChange={e=>change({brand:e.target.value})}/></label>
 <label>Store headline<input maxLength={72} value={theme.headline} onChange={e=>change({headline:e.target.value})}/></label>
 <div className="dgFlex">{[defaults.accent,"#6546e8","#1b56ac","#ad3846","#262b36"].map(accent=><button key={accent} aria-label={"Use "+accent} style={{background:accent,color:"white",width:42}} onClick={()=>change({accent})}>{accent===theme.accent?"✓":""}</button>)}</div>
 <div className="dgFlex">{(["accent","background"] as const).map(k=><label key={k}>{k==="accent"?"Accent":"Page background"}<input type="color" value={theme[k]} onChange={e=>change({[k]:e.target.value})}/></label>)}</div>
 <label>Corner radius · {theme.radius}px<input type="range" min="0" max="18" value={theme.radius} onChange={e=>change({radius:+e.target.value})}/></label>
 {(["dense","chart","mix","recent","alerts"] as const).map((key,i)=><label className="dgCheck" key={key}><input type="checkbox" checked={theme[key]} onChange={e=>change({[key]:e.target.checked})}/>{["Compact spacing","Sales chart","Inventory mix","Recent receipts","Low stock"][i]}</label>)}
 {error&&<p role="alert">{error}</p>}
 <div className="dgFlex"><button onClick={()=>set(defaults)}>Reset</button><button className="active" onClick={()=>{try{localStorage.setItem("dg.studio",JSON.stringify({...theme,themeVersion:2}));close()}catch{say("Browser storage is unavailable.")}}}>Save changes</button></div>
 </dialog>
}
