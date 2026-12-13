import {test} from "node:test"
import assert from "node:assert/strict"
import {fileURLToPath} from "node:url"
import {createServer} from "vite"
import {createElement} from "react"
import {renderToStaticMarkup} from "react-dom/server"

test("render all navigation permission combinations and check every destination",async t=>{
  const server=await createServer({
    root:fileURLToPath(new URL(".",import.meta.url)),configFile:false,
    esbuild:{jsx:"automatic"},server:{middlewareMode:true,hmr:false,watch:null},
    optimizeDeps:{noDiscovery:true},appType:"custom"
  })
  t.after(()=>server.close())
  const {Navigation,labels,filterTools}=await server.ssrLoadModule("/src/Navigation.tsx")
  const groups=[["Sales tools",["History","Scan"]],["Stock tools",[]]]
  const search=(q,admin=false)=>filterTools(q,["Dashboard","Sell"],admin,groups)
  assert.deepEqual(search("  CHECKOUT  "),{workspace:["Sell"],insights:[],manage:[]})
  assert.deepEqual(search("Reports"),{workspace:[],insights:[],manage:[]})
  assert.deepEqual(search("Reports",true).insights,["Reports"])
  assert.deepEqual(search(" sales tools ").manage[0].items,["History","Scan"])
  assert.deepEqual(search("price lookup").manage[0].items,["Scan"])
  assert.deepEqual(search("stock tools").manage,[])
  const rules={
    Dashboard:"all",Sell:"sell",Orders:"orders",Inventory:"all",Customers:"sell",
    Analytics:"admin",Reports:"admin",History:"all",Scan:"all",Returns:"admin",
    Receive:"admin",Pricing:"admin",Suppliers:"admin",Purchases:"admin",Labels:"print",
    Team:"admin",Workforce:"all",Password:"all"
  }
  for(let mask=0;mask<16;mask++){
    const flags={admin:!!(mask&1),sell:!!(mask&2),orders:!!(mask&4),print:!!(mask&8)}
    const html=renderToStaticMarkup(createElement(Navigation,{...flags,brand:"Pilot",mode:"Dashboard",count:0,disabled:false}))
    const buttons=[...html.matchAll(/<button[^>]*>(.*?)<\/button>/gs)].map(m=>m[1].replace(/<[^>]*>/g,"").replaceAll("&amp;","&"))
    const expected=Object.keys(rules).filter(name=>rules[name]==="all"||flags[rules[name]]).map(name=>labels[name]||name)
    assert.deepEqual(buttons.slice(1),[...expected,"Appearance"],JSON.stringify(flags))
    assert.match(html,/href="\/store"/)
    assert.equal(html.match(/aria-current="page"/g)?.length,1)
  }
})

test("size dropdowns retain custom values and select distinct priced SKUs",async t=>{
  const server=await createServer({
    root:fileURLToPath(new URL(".",import.meta.url)),configFile:false,
    esbuild:{jsx:"automatic"},server:{middlewareMode:true,hmr:false,watch:null},
    optimizeDeps:{noDiscovery:true},appType:"custom"
  })
  t.after(()=>server.close())
  const {SizePicker,SizeField,SizeFilter,sizeOptions,sizeGroups}=await server.ssrLoadModule("/src/Sizes.tsx")
  const shirt={name:"Shirt",colour:"Olive",category:"Apparel",sku:"M1",size:"M",price:100,qty:2}
  const large={...shirt,sku:"L1",size:"L",price:150,qty:1}
  const renderPicker=(item,options)=>renderToStaticMarkup(createElement(SizePicker,{item,options,choose:()=>{}}))
  assert.equal(renderPicker({...shirt,size:"One size"},[shirt]),"")
  assert.equal(renderPicker(shirt,[shirt]),"<small>Size M</small>")
  assert.match(renderPicker(shirt,[shirt,large]),/<select/)
  assert.equal(renderToStaticMarkup(createElement(SizeFilter,{items:[shirt,{size:"One size"}],value:"",onChange:()=>{}})),"")
  assert.doesNotMatch(renderToStaticMarkup(createElement(SizeField)),/One size/)
  assert.equal(sizeGroups([shirt,{...shirt,sku:"M2"}]).length,2)
  const variants=[shirt,large,{...shirt,sku:"B",colour:"Blue"},{...shirt,sku:"N",size:""},{...shirt,sku:"Z",size:""}]
  const groups=sizeGroups(variants)
  assert.equal(groups.length,4)
  assert.deepEqual(sizeOptions(variants),["M","L"])
  const options=groups[0].options
  const bag=new Map()
  const picker=SizePicker({item:shirt,options,choose:item=>bag.set(item.sku,item.price)})
  const select=picker.props.children[1]
  for(const sku of ["M1","L1","B","missing"])select.props.onChange({target:{value:sku}})
  assert.deepEqual([...bag],[["M1",100],["L1",150]])
  assert.match(renderToStaticMarkup(createElement(SizeField,{initial:"32 Long"})),/selected="">32 Long/)
  assert.match(renderToStaticMarkup(createElement(SizeField)),/>XXL<\/option>/)
})
