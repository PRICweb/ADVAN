// ADVAN's explicitly approved reference convention. These are approximate store
// equivalents, not manufacturer size charts: AR = US men + 32 / US women + 30.5.
const fs=require('node:fs');
const cp=require('node:child_process');
const core=require('../public/storefront-core');
function convertProduct(product){
 const p=structuredClone(product);
 if(p.recommendation?.type!=='shoes')return p;
 if(p.sizePairs?.length){p.sizePairs=core.parsePairs(p.sizePairs.map(v=>`${v.ar}|${v.us}|${v.cm||''}|${v.usSizing||''}`).join('\n'));}
 else{
  const source=p.sizes?.length?p.sizes:p.recommendation.sizes||[];
  let division=p.gender==='female'?'women':'men';const pairs=[];
  for(const entry of source){
   let value=String(entry).trim().toUpperCase();
   if(value==='AGOTADO'){p.soldOut=true;p.stock=0;continue;}
   const prefix=value.match(/^(HOMBRE|DAMA|MUJER)\s*/);
   if(prefix){division=prefix[1]==='HOMBRE'?'men':'women';value=value.slice(prefix[0].length);}
   const n=Number(core.requireSize(value));
   const system=['AR','US'].includes(p.sizeSystem)?p.sizeSystem:n>=20?'AR':'US';
   const offset=division==='women'?30.5:32;
   const ar=system==='AR'?n:n+offset,us=system==='US'?n:n-offset;
   pairs.push({ar:core.requireSize(ar),us:core.requireSize(us),cm:'',usSizing:division});
  }
  const divisions=new Set(pairs.map(v=>v.usSizing));
  p.usSizing=divisions.size>1?'mixed':pairs[0]?.usSizing||(p.gender==='female'?'women':'men');
  if(divisions.size>1)p.gender='unisex';
  p.sizePairs=[...new Map(pairs.map(v=>[`${v.ar}|${v.us}|${v.usSizing}`,v])).values()].map(v=>{if(p.usSizing!=='mixed')delete v.usSizing;return v;}).sort((a,b)=>Number(a.ar)-Number(b.ar));
  p.sizeGuide='advan-reference-v1';
 }
 p.sizes=[...new Set(p.sizePairs.map(v=>v.ar))].sort((a,b)=>Number(a)-Number(b));
 p.recommendation.sizes=[...p.sizes];
 p.sizeSystem='AR';
 if(!p.sizePairs.length){p.soldOut=true;p.stock=0;}
 core.validateProduct(p);
 return p;
}
const decode=v=>v.mapValue?Object.fromEntries(Object.entries(v.mapValue.fields||{}).map(([k,x])=>[k,decode(x)])):v.arrayValue?(v.arrayValue.values||[]).map(decode):'stringValue'in v?v.stringValue:'integerValue'in v?Number(v.integerValue):'doubleValue'in v?v.doubleValue:'booleanValue'in v?v.booleanValue:null;
const encode=v=>v===null?{nullValue:null}:typeof v==='string'?{stringValue:v}:typeof v==='boolean'?{booleanValue:v}:typeof v==='number'?Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v}:Array.isArray(v)?{arrayValue:{values:v.map(encode)}}:{mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,encode(x)]))}};
async function main(){
 const url='https://firestore.googleapis.com/v1/projects/advan-975bb/databases/(default)/documents/store/main';
 const response=await fetch(url);if(!response.ok)throw Error('No se pudo leer el catálogo.');const document=await response.json();
 const original=decode({mapValue:{fields:document.fields}}),next=structuredClone(original);
 next.products=next.products.map(convertProduct);
 next.categories=next.categories.map(c=>c.recommendationType==='shoes'||/zapatill|calzado/i.test(c.name)?{...c,filterBySize:true}:c);
 const shoes=next.products.filter(p=>p.recommendation?.type==='shoes');
 console.log(JSON.stringify({shoes:shoes.length,paired:shoes.filter(p=>p.sizePairs.length).length,soldOutWithoutSizes:shoes.filter(p=>!p.sizePairs.length).length,mixed:shoes.filter(p=>p.usSizing==='mixed').length,pairs:shoes.reduce((n,p)=>n+p.sizePairs.length,0)}));
 fs.mkdirSync('backups',{recursive:true});const stamp=new Date().toISOString().replace(/[:.]/g,'-');
 fs.writeFileSync(`backups/shoe-sizes-${stamp}-before.json`,JSON.stringify(document,null,2));
 fs.writeFileSync('data/shoe-sizes-preview.json',JSON.stringify(next,null,2));
 if(!process.argv.includes('--apply'))return;
 const token=cp.execFileSync('cmd.exe',['/d','/c','gcloud','auth','print-access-token'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();
 const result=await fetch(url+'?currentDocument.updateTime='+encodeURIComponent(document.updateTime),{method:'PATCH',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({fields:encode(next).mapValue.fields})});
 if(!result.ok)throw Error('No se guardó la migración: '+result.status+' '+(await result.json()).error?.message);
 const saved=decode({mapValue:{fields:(await result.json()).fields}});
 if(JSON.stringify(saved.products)!==JSON.stringify(next.products)){
  // Firestore changes object-key order; compare normalized product data instead.
  const stable=x=>JSON.stringify(x,(_,v)=>v&&!Array.isArray(v)&&typeof v==='object'?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
  if(stable(saved)!==stable(next))throw Error('La verificación del catálogo guardado no coincide.');
 }
 console.log('Equivalencias guardadas y verificadas. Copia anterior en backups/.');
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={convertProduct};
