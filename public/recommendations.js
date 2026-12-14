(function(root){
 const labels={beginner:'Principiante',intermediate:'Intermedio',advanced:'Avanzado',control:'Control',balanced:'Equilibrio',power:'Potencia',light:'Ligera',medium:'Media',heavy:'Pesada',clay:'Espiga / polvo de ladrillo',hard:'Cancha dura',all:'Todos los niveles / superficies',standard:'Ajuste estándar',wide:'Horma ancha',round:'Forma redonda',teardrop:'Forma de lágrima',diamond:'Forma de diamante',low:'Balance bajo',high:'Balance alto',carbon:'Carbono',fiberglass:'Fibra de vidrio',hybrid:'Combinación de materiales',defensive:'Juego defensivo',versatile:'Juego versátil',attacking:'Juego ofensivo'};
 function categoryType(c){return c?.recommendationType||({paletas:'racket',zapatillas:'shoes'})[c?.name?.trim().toLowerCase()]||'';}
 function featuredOrder(a,b){return Number(!!b.featured)-Number(!!a.featured)||(b.salesCount||0)-(a.salesCount||0);}
 function featured(products){return [...products].sort(featuredOrder);}
 function rank(products,categories,answers){
  return products.flatMap(p=>{
   const r=p.recommendation||{},category=categories.find(c=>c.id===p.category);
   if(r.type!==answers.type||categoryType(category)!==answers.type||p.stock<1||!Object.values(r).some((v)=>Array.isArray(v)?v.length:!!v&&v!==r.type))return [];
   if(answers.budget&&p.price>Number(answers.budget))return [];
   if(answers.type==='shoes'&&answers.size&&!(r.sizes||[]).includes(answers.size))return [];
   let score=0;const reasons=[];
   if(answers.level&&(r.levels||[]).some(v=>v===answers.level||v==='all')){score+=3;reasons.push('Apta para tu nivel de juego');}
   if(answers.brand&&answers.brand!=='any'&&p.brand.toLowerCase()===answers.brand.toLowerCase()){score+=2;reasons.push('Tu marca preferida: '+p.brand);}
   if(answers.model&&(p.model||p.name).toLowerCase().includes(answers.model.toLowerCase())){score+=4;reasons.push('Coincide con el modelo que buscás');}
   const weight=r.weightGrams?(r.weightGrams<360?'light':r.weightGrams<375?'medium':'heavy'):r.weight;
   const fields=answers.type==='racket'?['shape','balance','weight','materials','playerType']:['surface','fit'];
   for(const field of fields){const value=field==='weight'?weight:r[field];if(answers[field]&&answers[field]!=='any'&&(value===answers[field]||value==='all')){score+=2;reasons.push(field==='balance'&&value==='medium'?'Balance medio':labels[value]||value);}}
   if(answers.style){let matched=r.style===answers.style;const power=Number(r.power),control=Number(r.control);if(power>0&&control>0){matched=answers.style==='control'?control>power:answers.style==='power'?power>control:Math.abs(power-control)<=1;}if(matched){score+=3;reasons.push(answers.style==='control'?'Prioriza control':answers.style==='power'?'Prioriza potencia':'Equilibra potencia y control');}}
   if(!score)return [];
   if(answers.budget)reasons.push('Dentro de tu presupuesto');
   if(answers.size)reasons.push('Talle '+answers.size+' en el perfil del producto');
   return [{product:p,score,reasons}];
  }).sort((a,b)=>b.score-a.score||a.product.price-b.product.price);
 }
 const api={rank,labels,featured,featuredOrder};if(typeof module!=='undefined')module.exports=api;else root.AdvanRecommendations=api;
})(typeof globalThis!=='undefined'?globalThis:this);
