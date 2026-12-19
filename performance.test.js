const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('el catálogo público usa caché, pero el pedido siempre exige datos frescos',async()=>{
 const data=new Map();let requests=0,offline=false;
 const context={window:{},localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},fetch:async()=>{requests++;if(offline)throw Error('offline');return{ok:true,json:async()=>({fields:{products:{arrayValue:{values:[]}},categories:{arrayValue:{values:[]}}}})}},Date,Error,JSON,Object,Number};
 vm.runInNewContext(fs.readFileSync('public/firebase-bridge.js','utf8'),context);
 const cloud=await context.window.AdvanCloudReady;
 await cloud.request('/api/store');await cloud.request('/api/store');assert.equal(requests,1);
 await cloud.request('/api/store',{fresh:true});assert.equal(requests,2);
 offline=true;await assert.rejects(cloud.request('/api/store',{fresh:true}),/conexión/);
 assert.equal((await cloud.request('/api/store')).products.length,0);
});
test('categoría muestra 24 y cada carga agrega 20 sin repetir productos',()=>{
 const handlers={},grid={html:'',insertAdjacentHTML(_,html){this.html+=html;}},progress={},button={};
 const elements={'#page-progress':progress,'#load-more':button};
 const context={window:{addEventListener(){}},document:{addEventListener:(type,fn)=>(handlers[type]??=[]).push(fn),querySelector:()=>grid},fetch:async()=>({ok:true,json:async()=>({})}),navigator:{},location:{protocol:'http:',hostname:'test'},$:(s)=>elements[s],Map,Set,Array,Date,Number,String,Promise,Error,setTimeout,clearTimeout};
 vm.runInNewContext(fs.readFileSync('public/performance.js','utf8'),context);const perf=context.window.AdvanPerf,products=Array.from({length:71},(_,i)=>i),render=i=>`[${i}]`;
 grid.html=perf.collection('category',products,render).html;assert.equal(grid.html,products.slice(0,24).map(render).join(''));
 const event={target:{closest:s=>s==='#load-more'?button:null}};
 handlers.click[0](event);assert.equal(grid.html,products.slice(0,44).map(render).join(''));
 handlers.click[0](event);assert.equal(grid.html,products.slice(0,64).map(render).join(''));
 handlers.click[0](event);assert.equal(grid.html,products.map(render).join(''));assert.equal(button.disabled,true);
 assert.equal(perf.collection('different-filter',products,render).html,products.slice(0,24).map(render).join(''));
});
test('administración y visor no forman parte de la descarga inicial',()=>{
 const html=fs.readFileSync('public/index.html','utf8');
 assert.doesNotMatch(html,/<script[^>]+(?:admin-panel|firebase-client|firebase-admin|image-viewer)\.js/);
 const bridge=fs.readFileSync('public/firebase-bridge.js','utf8');assert.doesNotMatch(bridge,/^import /m);
 const app=fs.readFileSync('public/app.js','utf8');assert.match(app,/if\(!authenticated\)/);assert.match(app,/await AdvanPerf.script\('admin-panel.js'\)/);
});
