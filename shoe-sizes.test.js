const {test}=require('node:test');
const assert=require('node:assert/strict');
const core=require('./public/storefront-core');
const filters=require('./public/catalog-filters');
const {convertProduct}=require('./scripts/shoe-sizes.cjs');
const shoe=sizes=>({id:'shoe',gender:'male',stock:1,price:100,sizes,recommendation:{type:'shoes',sizes}});
test('talles numéricos normalizan coma, punto, ceros y duplicados',()=>{
 assert.equal(core.requireSize(' 07,50 '),'7.5');
 assert.deepEqual(core.parsePairs('040,00 | 08.00 | 026,0'),[{ar:'40',us:'8',cm:'26'}]);
 for(const bad of ['AGOTADO','HOMBRE 8','7x5','7.5.5','-1','0','Infinity'])assert.throws(()=>core.requireSize(bad));
 assert.throws(()=>core.parsePairs('40|8\n40,0|8.0'));
});
test('migración orientativa conserva talles disponibles y convierte ambas numeraciones',()=>{
 const original=shoe(['7,5','8','8.0']);const p=convertProduct(original);
 assert.deepEqual(p.sizes,['39.5','40']);assert.equal(p.sizeGuide,'advan-reference-v1');
 assert.equal(core.matchesSize(p,'7,50','US'),true);assert.equal(core.matchesSize(p,'40','AR'),true);
 assert.deepEqual(original.sizes,['7,5','8','8.0']);
 assert.deepEqual(convertProduct(shoe(['40'])).sizePairs,[{ar:'40',us:'8',cm:''}]);
});
test('modelos mixtos conservan división por talle y no cruzan el filtro',()=>{
 const p=convertProduct(shoe(['HOMBRE 8','9','DAMA 36','39.5']));
 assert.equal(p.gender,'unisex');assert.equal(p.usSizing,'mixed');
 assert.equal(filters.matches(p,{gender:'male',size:'5,5',system:'US'}),false);
 assert.equal(filters.matches(p,{gender:'female',size:'5,5',system:'US'}),true);
 assert.equal(filters.matches(p,{gender:'male',size:'8',system:'US'}),true);
 core.validateProduct(p);
});
test('agotado deja de ser un talle y las equivalencias ya revisadas se conservan',()=>{
 const p=convertProduct(shoe(['AGOTADO']));assert.deepEqual(core.variants(p),[]);assert.equal(p.soldOut,true);assert.equal(p.stock,0);
 const reviewed={...shoe(['40']),sizeGuide:'verified',usSizing:'men',sizePairs:[{ar:'40',us:'7.5',cm:'25.5'}]};
 assert.deepEqual(convertProduct(reviewed).sizePairs,reviewed.sizePairs);assert.equal(convertProduct(reviewed).sizeGuide,'verified');
});
