const {test}=require('node:test');
const assert=require('node:assert/strict');
const core=require('./public/storefront-core');
const shoe={id:'s',name:'Zapatilla',price:100,stock:99,recommendation:{type:'shoes'},usSizing:'men',sizePairs:[{ar:'40',us:'8',cm:'26'},{ar:'41',us:'9',cm:'27'}]};
test('la selección AR y US identifica el mismo talle; el carrito combina solo variantes iguales',()=>{
 assert.equal(core.matchesSize(shoe,'40','AR'),true);assert.equal(core.matchesSize(shoe,'8','US'),true);
 assert.equal(core.matchesSize(shoe,'8','AR'),false);
 const sizes=core.variants(shoe),cart=[];core.add(cart,shoe,sizes[0].key);core.add(cart,shoe,sizes[0].key);core.add(cart,shoe,sizes[1].key);
 assert.equal(cart.length,2);assert.equal(cart[0].qty,2);assert.equal(cart[1].qty,1);assert.match(core.variantLabel(cart[0],shoe),/AR 40 \/ US 8/);assert.equal(core.total(cart,[shoe]),300);
 assert.throws(()=>core.add([],shoe),/Elegí un talle/);
});
test('los talles históricos mezclados no se convierten por suposición',()=>{
 const legacy={...shoe,sizePairs:[],sizes:['40','41']};assert.equal(core.matchesSize(legacy,'40','AR'),false);assert.equal(core.matchesSize(legacy,'40','US'),false);assert.equal(core.matchesSize(legacy,'40','ORIGINAL'),true);
});
test('oferta vigente, vencimiento exacto y precio normal son consistentes',()=>{
 const now=Date.now(),p={...shoe,offer:{enabled:true,price:60,endsAt:new Date(now+60000).toISOString()}};
 assert.equal(core.offer(p,now),true);assert.equal(core.price(p,now),60);assert.equal(core.total([{id:'s',qty:2}],[p],now),120);
 assert.equal(core.offer(p,now+60000),false);assert.equal(core.price(p,now+60000),100);
 assert.equal(core.offer({...p,offer:{...p.offer,enabled:false}},now),false);
 const expired={...p,offer:{...p.offer,endsAt:new Date(now-1).toISOString()}};assert.doesNotThrow(()=>core.validateProduct(expired));assert.throws(()=>core.validateProduct(expired,{requireFuture:true}));
});
test('agotados, productos eliminados y cambios de talle impiden cerrar un pedido',()=>{
 const item={id:'s',qty:1,variantKey:core.variants(shoe)[0].key};assert.deepEqual(core.problems([item],[shoe]),[]);
 assert.equal(core.problems([item],[{...shoe,soldOut:true}]).length,1);assert.throws(()=>core.add([],{...shoe,soldOut:true},item.variantKey),/agotado/);
 assert.equal(core.problems([item],[]).length,1);assert.equal(core.problems([item],[{...shoe,sizePairs:[shoe.sizePairs[1]]}]).length,1);
 assert.equal(core.available({...shoe,soldOut:false,stock:99}),true);
});
test('las equivalencias requieren ambos sistemas y no admiten pares duplicados',()=>{
 assert.deepEqual(core.parsePairs('40 | 8 | 26\n40.5 | 8.5 | 26.5'),[{ar:'40',us:'8',cm:'26'},{ar:'40.5',us:'8.5',cm:'26.5'}]);
 assert.throws(()=>core.parsePairs('40 |'));assert.throws(()=>core.parsePairs('40|8\n40|9'));assert.throws(()=>core.parsePairs('40|8\n41|8'));
});
