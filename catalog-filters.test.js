const {test}=require('node:test');
const assert=require('node:assert/strict');
const {capabilities,matches,sizeOptions,sizes}=require('./public/catalog-filters');
test('talles combinados con división incluyen unisex y respetan el talle elegido',()=>{
 const products=[{gender:'male',sizes:['40','41']},{gender:'female',sizes:['38','39']},{gender:'unisex',recommendation:{sizes:['39','40.5']}},{sizes:['40']}];
 assert.equal(matches(products[0],{size:'40',gender:'male'}),true);
 assert.equal(matches(products[0],{size:'40',gender:'female'}),false);
 assert.equal(matches(products[2],{size:'39',gender:'female'}),true);
 assert.equal(matches(products[2],{size:'39',gender:'male'}),true);
 assert.equal(matches(products[3],{gender:'male'}),false);
 assert.deepEqual(sizeOptions(products,'female'),['38','39','40.5']);
});
test('habilita talles para calzado e indumentaria, división para paletas y permite configurarlo por categoría',()=>{
 assert.deepEqual(capabilities({name:'Zapatillas'}),{size:true,gender:true});
 assert.deepEqual(capabilities({name:'Indumentaria'}),{size:true,gender:true});
 assert.deepEqual(capabilities({name:'Paletas'}),{size:false,gender:true});
 assert.deepEqual(capabilities({name:'Pelotas'}),{size:false,gender:false});
 assert.deepEqual(capabilities({name:'Zapatillas',filterBySize:false,filterByGender:false}),{size:false,gender:false});
});
test('conserva talles anteriores del recomendador y normaliza talles de indumentaria',()=>{
 assert.deepEqual(sizes({recommendation:{sizes:[' s ','M','s',40]}}),['S','M','40']);
 assert.deepEqual(sizeOptions([{sizes:['10','9','40.5','40']}]),['9','10','40','40.5']);
});
