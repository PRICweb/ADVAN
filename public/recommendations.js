(function(root){
 const core=typeof module!=='undefined'?require('./storefront-core'):root.AdvanStore;
 const labels={beginner:'Principiante',intermediate:'Intermedio',advanced:'Avanzado',control:'Control',balanced:'Equilibrio',power:'Potencia',light:'Ligera',medium:'Media',heavy:'Pesada',clay:'Espiga / polvo de ladrillo',hard:'Cancha dura',all:'Todos los niveles / superficies',standard:'Ajuste estándar',wide:'Horma ancha',round:'Forma redonda',teardrop:'Forma de lágrima',diamond:'Forma de diamante',low:'Balance bajo',high:'Balance alto',carbon:'Carbono',fiberglass:'Fibra de vidrio',hybrid:'Combinación de materiales',defensive:'Juego defensivo',versatile:'Juego versátil',attacking:'Juego ofensivo'};
 function categoryType(c){return c?.recommendationType||({paletas:'racket',zapatillas:'shoes'})[c?.name?.trim().toLowerCase()]||'';}
 function featuredOrder(a,b){return Number(!!b.featured)-Number(!!a.featured)||(b.salesCount||0)-(a.salesCount||0);}
 function featured(products){return [...products].sort(featuredOrder);}
 function rank(products,categories,answers){
  const fields=answers.type==='shoes'?['level','brand','model','surface','fit','size','budget']:['level','brand','model','shape','balance','weight','materials','style','playerType','budget'];
  const active=fields.filter(key=>answers[key]!==undefined&&String(answers[key]).trim()!==''&&answers[key]!=='any'&&(key!=='budget'||Number(answers.budget)>0));
  const names={level:'Nivel',brand:'Marca',model:'Modelo',shape:'Forma',balance:'Balance',weight:'Peso',materials:'Materiales',style:'Potencia y control',playerType:'Tipo de jugador',budget:'Presupuesto',surface:'Superficie',fit:'Ajuste',size:'Talle'};
  return products.flatMap(p=>{
   const r=p.recommendation||{},category=categories.find(c=>c.id===p.category);
   if(r.type!==answers.type||categoryType(category)!==answers.type||!core.available(p)||!Object.entries(r).some(([key,v])=>key!=='type'&&(Array.isArray(v)?v.length:v!==null&&v!==undefined&&v!=='')))return [];
   // A different shoe size is not a wearable alternative. Other preferences are relaxed progressively.
   if(answers.type==='shoes'&&active.includes('size')&&!core.matchesSize(p,answers.size,answers.sizeSystem||'AR'))return [];
   const weight=r.weightGrams?(r.weightGrams<360?'light':r.weightGrams<375?'medium':'heavy'):r.weight;
   const checks={
    level:{match:(r.levels||[]).some(v=>v===answers.level||v==='all'),reason:'Apta para tu nivel de juego'},
    brand:{match:String(p.brand||'').toLowerCase()===String(answers.brand||'').toLowerCase(),reason:'Tu marca preferida: '+(p.brand||'')},
    model:{match:String(p.model||p.name).toLowerCase().includes(String(answers.model||'').toLowerCase()),reason:'Coincide con el modelo que buscás'},
    budget:{match:core.price(p)<=Number(answers.budget),reason:'Dentro de tu presupuesto'},
    size:{match:core.matchesSize(p,answers.size,answers.sizeSystem||'AR'),reason:'Talle '+answers.size+' disponible'}
   };
   for(const key of ['shape','balance','weight','materials','playerType','surface','fit']){const value=key==='weight'?weight:r[key];checks[key]={match:!!value&&(value===answers[key]||value==='all'),reason:key==='balance'&&value==='medium'?'Balance medio':labels[value]||names[key]};}
   let styleMatches=r.style===answers.style;const power=Number(r.power),control=Number(r.control);
   if(power>0&&control>0)styleMatches=answers.style==='control'?control>power:answers.style==='power'?power>control:Math.abs(power-control)<=1;
   checks.style={match:styleMatches,reason:answers.style==='control'?'Prioriza control':answers.style==='power'?'Prioriza potencia':'Equilibra potencia y control'};
   const matched=active.filter(key=>checks[key]?.match),missing=active.filter(key=>!checks[key]?.match).map(key=>names[key]);
   return [{product:p,score:matched.length,matchedPreferences:matched.length,totalPreferences:active.length,reasons:matched.map(key=>checks[key].reason),missingPreferences:missing,overBudget:active.includes('budget')&&!checks.budget.match}];
  }).sort((a,b)=>b.score-a.score||core.price(a.product)-core.price(b.product));
 }
 const api={rank,labels,featured,featuredOrder};if(typeof module!=='undefined')module.exports=api;else root.AdvanRecommendations=api;
})(typeof globalThis!=='undefined'?globalThis:this);
