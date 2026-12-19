(function(root){
 const clean=v=>{const s=String(v??'').trim().replace(/,/g,'.').replace(/\s+/g,' ').toUpperCase();return /^\d+(\.\d+)?$/.test(s)?String(Number(s)):s;};
 const numericSize=v=>{const s=clean(v);return /^\d+(\.\d+)?$/.test(s)&&Number(s)>0?s:'';};
 function requireSize(v){const s=numericSize(v);if(!s)throw Error('Los talles de zapatillas deben ser números, por ejemplo 40, 7.5 o 7,5.');return s;}
 const shoe=p=>p.recommendation?.type==='shoes';
 function available(p){return !!p&&!p.soldOut&&p.stock!==0;}
 function offer(p,now=Date.now()){const o=p.offer;return !!o&&o.enabled===true&&Number.isFinite(o.price)&&o.price>=0&&o.price<p.price&&Number.isFinite(Date.parse(o.endsAt))&&Date.parse(o.endsAt)>now;}
 function price(p,now=Date.now()){return offer(p,now)?p.offer.price:p.price;}
 function parsePairs(text){
  const pairs=String(text||'').split(/\n|;/).map(line=>line.trim()).filter(Boolean).map(line=>{const [ar,us,cm,division,...extra]=line.split('|').map(clean);if(!ar||!us||extra.length)throw Error('Usá un par por línea: AR | US | CM | División (los últimos dos son opcionales).');const row={ar:requireSize(ar),us:requireSize(us),cm:cm?requireSize(cm):''};if(division){row.usSizing={HOMBRE:'men',MUJER:'women',MEN:'men',WOMEN:'women'}[division];if(!row.usSizing)throw Error('La división del talle debe ser hombre o mujer.');}return row;});
  for(const field of ['ar','us'])if(new Set(pairs.map(p=>(p.usSizing||'')+':'+p[field])).size!==pairs.length)throw Error('No repitas talles AR o US dentro de la misma división.');return pairs;
 }
 function variants(p){
  if(p.sizePairs?.length)return p.sizePairs.filter(row=>numericSize(row.ar)&&numericSize(row.us)).map(row=>{const ar=clean(row.ar),us=clean(row.us),sizing=row.usSizing||p.usSizing;return {key:'pair:'+ar+'|'+us+(row.usSizing?'|'+row.usSizing:''),ar,us,cm:numericSize(row.cm),gender:sizing==='women'?'female':'male',label:`AR ${ar} / US ${us}${sizing==='women'?' (mujer)':sizing==='men'?' (hombre)':''}`};}).sort((a,b)=>Number(a.ar)-Number(b.ar)||a.gender.localeCompare(b.gender));
  const values=p.sizes?.length?p.sizes:p.recommendation?.sizes||[];
  return [...new Set(values.map(shoe(p)?numericSize:clean).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es',{numeric:true})).map(value=>({key:'size:'+value,ar:'',us:'',label:value,value}));
 }
 function matchesSize(p,size,system='AR',gender=''){if(!size)return true;const value=clean(size);return variants(p).some(v=>(!gender||gender==='unisex'||p.usSizing!=='mixed'||v.gender===gender)&&(v.ar||v.us?system!=='ORIGINAL'&&(system==='US'?v.us:v.ar)===value:(!shoe(p)||system==='ORIGINAL'||p.sizeSystem===system)&&v.value===value));}
 function key(item){return JSON.stringify([item.id,item.variantKey||'']);}
 function add(cart,p,variantKey=''){
  if(!available(p))throw Error('Este producto está agotado.');
  const choices=variants(p);if(choices.length&&!choices.some(v=>v.key===variantKey))throw Error('Elegí un talle disponible.');
  const item={id:p.id,variantKey,qty:1};const current=cart.find(c=>key(c)===key(item));if(current){if(current.qty>=999)throw Error('La cantidad máxima por producto es 999.');current.qty++;}else cart.push(item);return cart;
 }
 function problems(cart,products){return cart.flatMap(item=>{const p=products.find(p=>p.id===item.id);if(!p)return['Un producto ya no está en el catálogo.'];if(!available(p))return[p.name+': agotado.'];if(!Number.isInteger(item.qty)||item.qty<1||item.qty>999)return[p.name+': revisá la cantidad.'];const choices=variants(p);if((choices.length&&!choices.some(v=>v.key===item.variantKey))||(!choices.length&&item.variantKey))return[p.name+': elegí nuevamente el talle.'];return[];});}
 function variantLabel(item,p){return variants(p).find(v=>v.key===item.variantKey)?.label||'';}
 function total(cart,products,now=Date.now()){return cart.reduce((sum,item)=>{const p=products.find(p=>p.id===item.id);return sum+(p?price(p,now)*item.qty:0);},0);}
 function validateProduct(p,{requireFuture=false}={}){
  if(p.offer?.enabled&&(!Number.isFinite(p.offer.price)||p.offer.price<0||p.offer.price>=p.price||!Number.isFinite(Date.parse(p.offer.endsAt))||requireFuture&&Date.parse(p.offer.endsAt)<=Date.now()))throw Error('La oferta necesita un precio menor al habitual y una fecha futura.');
  if(p.sizePairs?.length){const text=p.sizePairs.map(v=>`${v.ar||''}|${v.us||''}|${v.cm||''}|${v.usSizing||''}`).join('\n');parsePairs(text);if(!['men','women','mixed'].includes(p.usSizing))throw Error('Indicá si la numeración US corresponde a hombre o mujer.');if(p.usSizing==='mixed'&&p.sizePairs.some(v=>!['men','women'].includes(v.usSizing)))throw Error('Indicá hombre o mujer en cada equivalencia del modelo mixto.');}
  if(shoe(p)&&(p.sizes||p.recommendation.sizes||[]).some(v=>!numericSize(v)))throw Error('Los talles de zapatillas solo pueden contener números.');
 }
 const api={clean,numericSize,requireSize,available,offer,price,parsePairs,variants,matchesSize,key,add,problems,variantLabel,total,validateProduct};if(typeof module!=='undefined')module.exports=api;else root.AdvanStore=api;
})(typeof globalThis!=='undefined'?globalThis:this);
