export function mobile(raw:string){
  let value=raw.replace(/[০-৯]/g,d=>String(d.charCodeAt(0)-0x9e6)).replace(/[ ()-]/g,"")
  if(/^01[3-9][0-9]{8}$/.test(value))value="+88"+value
  if(/^8801[3-9][0-9]{8}$/.test(value))value="+"+value
  if(!/^[+]8801[3-9][0-9]{8}$/.test(value))throw Error("Enter a Bangladesh mobile number, e.g. 01700 000000.")
  return value
}
