// Visitors load public catalog data only; admin SDKs are deferred until sign-in.
window.AdvanCloudReady=Promise.resolve((()=>{
 const key='advan-public-catalog-v2',url='https://firestore.googleapis.com/v1/projects/advan-975bb/databases/(default)/documents/store/main';let client;
 const admin=()=>client||(client=import('./firebase-client.js').catch(error=>{client=null;throw error;}));
 const decode=v=>v.mapValue?Object.fromEntries(Object.entries(v.mapValue.fields||{}).map(([k,x])=>[k,decode(x)])):v.arrayValue?(v.arrayValue.values||[]).map(decode):'stringValue'in v?v.stringValue:'integerValue'in v?Number(v.integerValue):'doubleValue'in v?v.doubleValue:'booleanValue'in v?v.booleanValue:null;
 function cached(){try{return JSON.parse(localStorage.getItem(key));}catch{return null;}}
 function cache(data){try{localStorage.setItem(key,JSON.stringify({at:Date.now(),data}));}catch{}}
 async function request(path,options={}){
  const method=options.method||'GET';
  if(path==='/api/store'&&method==='GET'){
   const previous=cached();if(!options.fresh&&previous?.data&&Date.now()-previous.at<60000)return previous.data;
   try{const response=await fetch(url,{cache:'no-store'});if(!response.ok)throw Error('No pudimos actualizar el catálogo.');const document=await response.json();const data=decode({mapValue:{fields:document.fields}});cache(data);return data;}catch(error){if(!options.fresh&&previous?.data)return previous.data;throw Error('Necesitamos conexión para verificar los precios y la disponibilidad.');}
  }
  const cloud=await admin();const result=await cloud.request(path,options);if(path==='/api/store'&&method==='PUT')cache(JSON.parse(options.body));return result;
 }
 return {request,resetPassword:async email=>(await admin()).resetPassword(email)};
})());
