import {useEffect,useRef} from "react"
import {mountReports} from "./analytics.mjs"
import "./analytics.css"

export function Analytics({csrf}:{csrf:string}){
  const host=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    async function api(path:string,body?:object){
      const result=await fetch("/api/v1/analytics"+path,body?{
        method:"POST",headers:{"Content-Type":"application/json","X-CSRF-TOKEN":csrf},
        body:JSON.stringify(body)
      }:{})
      if(result.redirected||result.status===401){location.replace("/login");throw Error("Session expired.")}
      if(!result.ok)throw Error("Could not complete the request. Check your entries and access.")
      return result.json()
    }
    mountReports(host.current!, (start,end)=>api("?start="+start+"&end="+end),item=>api("/expenses",item),(id,reason)=>api("/expenses/"+id+"/void",{reason}))
  },[csrf])
  return <div id="reports" ref={host}/>
}
