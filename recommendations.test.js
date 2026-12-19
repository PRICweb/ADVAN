const {test}=require('node:test');
const assert=require('node:assert/strict');
const {rank}=require('./public/recommendations');
const {featured}=require('./public/recommendations');
const categories=[{id:'r',recommendationType:'racket'},{id:'s',recommendationType:'shoes'},{id:'off'}];
const products=[
 {id:'control',category:'r',price:100,stock:2,recommendation:{type:'racket',levels:['beginner'],style:'control',weight:'light'}},
 {id:'power',category:'r',price:200,stock:2,recommendation:{type:'racket',levels:['advanced'],style:'power',weight:'heavy'}},
 {id:'sold',category:'r',price:50,stock:0,recommendation:{type:'racket',levels:['all'],style:'control'}},
 {id:'unknown',category:'r',price:50,stock:2},
 {id:'shoe',sizeSystem:'AR',category:'s',price:150,stock:2,recommendation:{type:'shoes',levels:['all'],surface:'clay',fit:'wide',sizes:['40','41']}},
 {id:'disabled',category:'off',price:50,stock:2,recommendation:{type:'racket',levels:['all'],style:'control'}}
];
test('ordena por cantidad de preferencias e incluye alternativas fuera del presupuesto al final',()=>{
 const results=rank(products,categories,{type:'racket',level:'beginner',style:'control',weight:'light',budget:'150'});
 assert.deepEqual(results.map(r=>r.product.id),['control','power']);assert.ok(results[0].reasons.includes('Dentro de tu presupuesto'));
 assert.equal(results[0].score,4);assert.equal(results[1].score,0);assert.equal(results[1].overBudget,true);
 const lowerBudget=rank(products,categories,{type:'racket',level:'beginner',style:'control',budget:'20'});
 assert.equal(lowerBudget[0].matchedPreferences,2);assert.equal(lowerBudget[0].overBudget,true);
});
test('zapatillas requieren talle disponible y no mezclan tipos de productos',()=>{
 const answers={type:'shoes',level:'beginner',surface:'clay',fit:'wide',size:'40'};
 assert.deepEqual(rank(products,categories,answers).map(r=>r.product.id),['shoe']);
 assert.deepEqual(rank(products,categories,{...answers,size:'44'}),[]);
});
test('considera forma, balance, gramos, materiales, potencia, control, jugador y modelo',()=>{
 const p={id:'spec',category:'r',brand:'ADVAN',model:'Test Carbon',price:200,stock:1,recommendation:{type:'racket',shape:'round',balance:'low',weightGrams:355,materials:'carbon',power:2,control:5,playerType:'defensive'}};
 const answers={type:'racket',brand:'ADVAN',model:'Carbon',shape:'round',balance:'low',weight:'light',materials:'carbon',style:'control',playerType:'defensive',budget:'250'};
 const result=rank([p],categories,answers)[0];assert.ok(result);assert.equal(result.score,9);assert.equal(result.totalPreferences,9);assert.ok(result.reasons.includes('Prioriza control'));
 assert.equal(rank([p],categories,{type:'racket',level:'beginner'})[0].matchedPreferences,0);
});
test('primero todas las preferencias, luego una menos, hasta cero; sin ponderar algunas más que otras',()=>{
 const answers={type:'racket',level:'beginner',brand:'ADVAN',shape:'round',balance:'low',style:'control'};
 const make=(id,overrides)=>({id,category:'r',brand:'ADVAN',price:100,stock:1,recommendation:{type:'racket',levels:['beginner'],shape:'round',balance:'low',style:'control',...overrides}});
 const all=make('all',{}),oneLess=make('one-less',{balance:'high'}),twoLess=make('two-less',{balance:'high',shape:'diamond'});
 const zero={...make('zero',{levels:['advanced'],shape:'diamond',balance:'high',style:'power'}),brand:'OTHER'};
 const results=rank([zero,twoLess,oneLess,all],categories,answers);
 assert.deepEqual(results.map(r=>r.product.id),['all','one-less','two-less','zero']);
 assert.deepEqual(results.map(r=>r.score),[5,4,3,0]);assert.equal(results[1].missingPreferences.length,1);
 const modelOnly={...zero,id:'model-only',model:'Requested model'};
 const manyFields=make('many-fields',{});
 assert.equal(rank([modelOnly,manyFields],categories,{...answers,model:'Requested model'})[0].product.id,'many-fields');
});
test('sin preferencia no penaliza y un dato ausente no cuenta como coincidencia',()=>{
 const p={id:'partial',category:'r',price:100,stock:1,recommendation:{type:'racket',levels:['all']}};
 const result=rank([p],categories,{type:'racket',level:'beginner',shape:'round',balance:'any',model:''})[0];
 assert.equal(result.totalPreferences,2);assert.equal(result.matchedPreferences,1);assert.deepEqual(result.missingPreferences,['Forma']);
});
test('inicio prioriza destacados y usa ventas confirmadas dentro de cada grupo',()=>{
 const items=[{id:'a',salesCount:10},{id:'b',featured:true,salesCount:2},{id:'c',featured:true,salesCount:5}];
 assert.deepEqual(featured(items).map(p=>p.id),['c','b','a']);assert.equal(items[0].id,'a');
});
