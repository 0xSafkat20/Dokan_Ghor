import React from "react"

const drawings:Record<string,React.ReactNode>={
 "Canvas tote":<>
  <path d="M73 89V56a27 27 0 0 1 54 0v33" fill="none" stroke="#b8996c" strokeWidth="10"/>
  <path d="M36 74H164L157 183Q100 191 43 183Z" fill="#dfc391"/>
  <path d="M43 84H157M69 75v28h9V75m44 0v28h9V75" fill="none"/>
  <path d="M75 148q25-63 50 0z" fill="#235546"/><circle cx="119" cy="121" r="7" fill="#f7efd6"/>
 </>,
 "Travel backpack":<>
  <rect x="84" y="20" width="32" height="31" rx="10" fill="none" strokeWidth="7"/>
  <rect x="29" y="103" width="142" height="72" rx="13" fill="#29333c"/>
  <rect x="40" y="31" width="120" height="156" rx="42" fill="#475c67"/>
  <path d="M51 116V79Q51 44 100 44T149 79V116" fill="none" strokeWidth="4"/>
  <rect x="54" y="106" width="92" height="66" rx="14" fill="#394953"/>
  <path d="M59 124h82m-12 0v12" stroke="#b8b6a8" strokeWidth="3"/>
  <rect x="89" y="68" width="22" height="22" rx="4" fill="#bd8857"/>
 </>,
 "Leather wallet":<>
  <rect x="22" y="57" width="156" height="103" rx="12" fill="#613b29"/>
  <rect x="22" y="64" width="156" height="100" rx="10" fill="#975b39"/>
  <rect x="28" y="70" width="144" height="88" rx="7" fill="none" strokeDasharray="3 2" stroke="#ddb084"/>
  <path d="M180 99h-36a15 15 0 1 0 0 30h36Z" fill="#73412a"/><circle cx="148" cy="114" r="5" fill="#d7b477"/>
 </>,
 "Woven belt":<>
  <ellipse cx="104" cy="106" rx="72" ry="48" fill="#492e22"/>
  {[0,1,2,3].map(i=><ellipse key={i} cx="104" cy="82" rx={72-i*11} ry={44-i*7} fill="#664735" strokeWidth="4"/>)}
  <path d="M32 80Q45 133 176 103v33Q45 172 32 113Z" fill="#805337"/>
  <rect x="108" y="105" width="54" height="41" rx="5" fill="none" stroke="#c0ad88" strokeWidth="7"/><path d="M135 125h29" stroke="#cfbf9d" strokeWidth="5"/>
 </>
}
function Shirt({polo}:{polo:boolean}){
 return <g fill={polo?"#334962":"#78815d"}>
  <path d="M74 31L38 46 8 103l34 16 13-24-3 84q48 10 96 0l-3-84 13 24 34-16-30-57-36-15Z"/>
  <path d="M74 31Q100 18 126 31L100 63Z" fill="#202720"/>
  <path d={polo?"M94 54h12v43H94Z":"M96 54h8v130h-8Z"}/>
  <path d="M74 27l26 31-24 15-12-36zm52 0-26 31 24 15 12-36z"/>
  <path d="M39 48l16 47m106-47-16 47M14 95l32 16m140-16-32 16M53 171q47 10 94 0" fill="none"/>
  {!polo&&<path d="M112 79h25v24l-12 6-13-6Z"/>}
  {(polo?[68,84]:[69,89,109,129,149,169]).map(y=><circle key={y} cx="100" cy={y} r="2" fill="#ede8cf"/>)}
 </g>
}
export function ProductImage({item,preview,eager=false}:{item:{sku:string,name:string,photographed:boolean},preview:boolean,eager?:boolean}){
 const [failed,fail]=React.useState("")
 if(item.photographed&&failed!==item.sku)return <img loading={eager?"eager":"lazy"} onError={()=>fail(item.sku)} src={"/api/v1/store/photo/"+encodeURIComponent(item.sku)} alt={item.name}/>
 const drawing=preview&&(drawings[item.name]||(["Linen shirt","Cotton polo"].includes(item.name)&&<Shirt polo={item.name==="Cotton polo"}/>))
 return drawing?<svg viewBox="0 0 200 210" aria-label={item.name} role="img" stroke="#171c1a" strokeOpacity=".32" strokeLinejoin="round">{drawing}</svg>:<span className="missing">{item.name.slice(0,2).toUpperCase()}<small>Photo coming soon</small></span>
}
