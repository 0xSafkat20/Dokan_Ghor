export function validateLogin(value:string){
  if(!/^[a-z][a-z0-9_-]{2,31}$/.test(value)||["admin","staff"].includes(value))
    throw Error("Use a personal login of 3–32 lowercase letters, digits, _ or -, starting with a letter. Admin and staff are reserved.")
  return value
}
export function validatePassword(value:string){
  if(!value.trim()||value.length<12||new TextEncoder().encode(value).length>72)
    throw Error("Use at least 12 characters and no more than 72 UTF-8 bytes.")
  return value
}
