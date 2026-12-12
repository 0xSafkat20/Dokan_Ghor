import {poisha} from "./money.ts"

export function changePayload(price:string, current:number, revision:number, reason:string){
  const next=poisha(price)
  if(!next || next===current) throw Error("Enter a different positive price.")
  if(!reason.trim() || reason.trim().length>200) throw Error("Give a short reason.")
  return {price:next,revision,reason:reason.trim()}
}
export function tagState(row:{revision:number,last_print_revision:number|null}){
  if(row.last_print_revision===null)return "No print record"
  return row.last_print_revision===row.revision?"Print requested":"Price changed · replace tag"
}
