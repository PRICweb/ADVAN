import {getFirestore,doc,setDoc} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';
function validateStore(next){
 if(!Array.isArray(next.products)||!Array.isArray(next.categories)||!next.settings||!next.settings.payments?.length)throw Error('Revisá el catálogo y los medios de pago.');
 for(const p of next.products)window.AdvanStore.validateProduct(p);
 if(next.settings.whatsapp&&!/^\d{8,15}$/.test(next.settings.whatsapp))throw Error('Ingresá WhatsApp con código de país y solo números.');
 if(next.products.some(p=>!p.name||!Number.isFinite(p.price)||p.price<0||!Number.isInteger(p.stock)||p.stock<0||!next.categories.some(c=>c.id===p.category)))throw Error('Revisá nombre, precio y categoría.');
 if(new Set(next.products.map(p=>p.id)).size!==next.products.length||new Set(next.categories.map(c=>c.id)).size!==next.categories.length)throw Error('Identificadores duplicados.');
 if(new TextEncoder().encode(JSON.stringify(next)).length>850000)throw Error('El catálogo alcanzó su límite de tamaño.');
}
async function derivatives(data){
 const blob=await(await fetch(data)).blob(),bitmap=await createImageBitmap(blob),result={};
 try{for(const [kind,size,quality]of [['card',480,.84],['detail',1600,.9]]){const scale=Math.min(1,size/bitmap.width,size/bitmap.height),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);const compressed=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));if(compressed&&compressed.size<blob.size)result[kind]=compressed;}}finally{bitmap.close();}return result;
}
export async function request(url,options,{app,auth}){
 if(url==='/api/store'&&options.method==='PUT'){const next=JSON.parse(options.body);validateStore(next);await setDoc(doc(getFirestore(app),'store','main'),next);return {ok:true};}
 if(url==='/api/images'&&options.method==='POST'){
  const {data}=JSON.parse(options.body),match=data.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);if(!match)throw Error('Usá imágenes JPG, PNG o WebP.');if(atob(match[2]).length>5*1024*1024)throw Error('Cada imagen puede pesar hasta 5 MB.');
  const {getStorage,ref,uploadString,uploadBytes,getDownloadURL}=await import('https://www.gstatic.com/firebasejs/13.5.0/firebase-storage.js');const storage=getStorage(app),prefix=`products/${auth.currentUser.uid}/${crypto.randomUUID()}`,cacheControl='public,max-age=31536000,immutable';
  const original=ref(storage,`${prefix}.${match[1]==='jpeg'?'jpg':match[1]}`);await uploadString(original,data,'data_url',{contentType:'image/'+match[1],cacheControl});const source=await getDownloadURL(original),variants={card:source,detail:source};
  // A derivative failure never discards or hides the successfully saved original.
  try{const blobs=await derivatives(data);for(const [kind,blob]of Object.entries(blobs)){const target=ref(storage,`${prefix}-${kind}.webp`);await uploadBytes(target,blob,{contentType:'image/webp',cacheControl});variants[kind]=await getDownloadURL(target);}}catch{}
  return {url:source,variants};
 }
 throw Error('Operación no disponible.');
}
