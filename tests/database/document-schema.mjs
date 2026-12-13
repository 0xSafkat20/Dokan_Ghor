import {PGlite} from '@electric-sql/pglite'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
const root=new URL('../../',import.meta.url)
const migrations=new URL('apps/api/src/main/resources/db/migration/',root)
const db=new PGlite()
const files=readdirSync(migrations).filter(f=>f.endsWith('.sql')).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))
for(const f of files)await db.exec(readFileSync(new URL(f,migrations),'utf8'))
const query=async sql=>(await db.query(sql)).rows
const cols=await query(`select c.relname as t,a.attname as col,format_type(a.atttypid,a.atttypmod) as typ,
 a.attnotnull as required,a.attidentity as identity_kind,pg_get_expr(d.adbin,d.adrelid) as def
 from pg_attribute a join pg_class c on c.oid=a.attrelid
 left join pg_attrdef d on d.adrelid=c.oid and d.adnum=a.attnum
 where c.relnamespace='public'::regnamespace and c.relkind='r' and a.attnum>0 and not a.attisdropped
 order by 1,a.attnum`)
const rules=await query(`select conrelid::regclass::text as t,contype as kind,pg_get_constraintdef(oid) as rule
 from pg_constraint where connamespace='public'::regnamespace and contype in ('p','f','u','c') order by 1,2,3`)
const idx=await query("select tablename as t,indexdef from pg_indexes where schemaname='public' order by 1,2")
const tables=[...new Set(cols.map(c=>c.t))]
const fks=rules.filter(r=>r.kind==='f')
const groups={
 'Supply, labels and movements':'receipts units price_history print_jobs print_items movements supplier_entries',
 'Checkout, customers and returns':'customers cash_sales sale_items exchanges cash_counts drawer_days',
 'Storefront and allocation':'web_orders web_lines web_events',
 'Identity and personnel':'employees account_events attendance leave_requests',
 'Payroll and expenses':'staff_months operating_expenses expense_voids'
}
const out=['# Dokan_Ghor database reference','[Master plan](../Dokan_Ghor_PLAN.md) · [Migration SQL](../apps/api/src/main/resources/db/migration)',
'Generated from '+files.length+' migrations in an empty PGlite database. '+tables.length+' application tables, '+cols.length+' columns and '+fks.length+' foreign keys. Flyway metadata and shop data are excluded.',
'## Reading the charts','Arrows go from a referencing column to its target. Each arrow is a declared foreign key. See the dictionary for nullability, uniqueness and checks. Shared tables recur across charts. A text label such as entered_by is not a foreign key unless listed.']
let drawn=0
for(const [title,list] of Object.entries(groups)){
 out.push('### '+title,'~~~mermaid\nflowchart TD')
 for(const {t,rule} of fks){
  const [,col,parent,key]=rule.match(/FOREIGN KEY \((.+?)\) REFERENCES (\w+)\((.+?)\)/)
  if(!(t==='units'&&col==='reserved_for'?title.startsWith('Storefront'):list.split(' ').includes(t)))continue
  drawn++
  out.push('  '+t+' -->|"'+col+' → '+key+'"| '+parent)
 }
 out.push('~~~')
}
if(drawn!==fks.length)throw Error('Missing chart edges '+drawn+'/'+fks.length+JSON.stringify([...new Set(fks.map(f=>f.t))]))
out.push('## Migration order',files.map(f=>'- ['+f+'](../apps/api/src/main/resources/db/migration/'+f+')').join('\n'),
'V14 also defines reserve_web_units and attempts allocation for older confirmations in placement order. The SQL is authoritative for function bodies and data migrations.',
'## Dictionary',tables.map(t=>'['+t+'](#'+t+')').join(' · '))
for(const t of tables){
 out.push('### '+t,'| Column | Type | Required | Default |\n|---|---|---|---|')
 for(const c of cols.filter(c=>c.t===t))out.push('| '+c.col+' | '+c.typ+' | '+(c.required?'Yes':'No')+' | '+(c.identity_kind?'Identity':c.def??'—')+' |')
 out.push('','~~~sql',...rules.filter(r=>r.t===t).map(r=>r.rule),...idx.filter(r=>r.t===t).map(r=>r.indexdef),'~~~')
}
const md=out.join('\n').replace(/^(##+ .+)$/gm,'\n$1\n').replace(/^~~~mermaid/gm,'\n~~~mermaid').replace(/^~~~$/gm,'~~~\n')
writeFileSync(new URL('docs/database.md',root),md+'\n')
console.log(out[2])
await db.close()
