import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import {getAuth,browserLocalPersistence,setPersistence,signInWithEmailAndPassword,signOut,sendPasswordResetEmail} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import {getFirestore,doc,getDoc,setDoc} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';
import {getStorage,ref,uploadString,getDownloadURL} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-storage.js';
import {firebaseConfig} from './firebase-config.js';
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),storage=getStorage(app);
auth.languageCode='es';
await setPersistence(auth,browserLocalPersistence);
await auth.authStateReady();
const catalogRef=doc(db,'store','main');
function translate(error){
 const messages={'auth/invalid-credential':'Email o contraseña incorrectos.','auth/invalid-email':'Ingresá un email válido.','auth/too-many-requests':'Demasiados intentos. Esperá unos minutos.','auth/network-request-failed':'No pudimos conectar. Revisá tu conexión.','auth/operation-not-allowed':'El método de acceso todavía no está habilitado.','auth/user-disabled':'Esta cuenta está deshabilitada.','storage/unauthorized':'No tenés permiso para cargar imágenes.','permission-denied':'No tenés permiso para guardar estos cambios.','unavailable':'No pudimos conectar con Firebase. Volvé a intentar.'};
 return Error(messages[error.code]||error.message||'No se pudo completar la operación.');
}
async function isAdmin(){if(!auth.currentUser)return false;return (await auth.currentUser.getIdTokenResult()).claims.admin===true;}
function validateStore(next){
 for(const p of next.products||[])window.AdvanStore.validateProduct(p);
 if(!Array.isArray(next.products)||!Array.isArray(next.categories)||!next.settings||!Array.isArray(next.settings.payments)||!next.settings.payments.length)throw Error('Revisá el catálogo y los medios de pago.');
 if(next.settings.whatsapp&&!/^\d{8,15}$/.test(next.settings.whatsapp))throw Error('Ingresá WhatsApp con código de país y solo números.');
 if(next.products.some(p=>!p.name||!Number.isFinite(p.price)||p.price<0||!Number.isInteger(p.stock)||p.stock<0||!next.categories.some(c=>c.id===p.category)))throw Error('Revisá nombre, precio, stock y categoría.');
 if(new Set(next.products.map(p=>p.id)).size!==next.products.length||new Set(next.categories.map(c=>c.id)).size!==next.categories.length)throw Error('Identificadores duplicados.');
 if(new TextEncoder().encode(JSON.stringify(next)).length>850000)throw Error('El catálogo alcanzó su límite de tamaño. Contactá al administrador técnico.');
}
export async function request(url,options={}){
 try{
  const method=options.method||'GET';
  if(url==='/api/auth')return {authenticated:await isAdmin(),setupRequired:false,email:auth.currentUser?.email||null};
  if(url==='/api/login'){
   const data=JSON.parse(options.body);await signInWithEmailAndPassword(auth,data.username.trim(),data.password);
   if(!await isAdmin()){await signOut(auth);throw Error('Esta cuenta no tiene acceso a la administración.');}return {ok:true};
  }
  if(url==='/api/logout'){await signOut(auth);return {ok:true};}
  if(url==='/api/store'&&method==='GET'){const snap=await getDoc(catalogRef);if(!snap.exists())throw Error('El catálogo todavía no está configurado.');return snap.data();}
  if(!await isAdmin())throw Error('Iniciá sesión como administrador para continuar.');
  if(url==='/api/store'&&method==='PUT'){const next=JSON.parse(options.body);validateStore(next);await setDoc(catalogRef,next);return {ok:true};}
  if(url==='/api/images'&&method==='POST'){
   const {data}=JSON.parse(options.body);const match=data.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);if(!match)throw Error('Usá imágenes JPG, PNG o WebP.');
   if(atob(match[2]).length>5*1024*1024)throw Error('Cada imagen puede pesar hasta 5 MB.');
   const target=ref(storage,`products/${auth.currentUser.uid}/${crypto.randomUUID()}.${match[1]==='jpeg'?'jpg':match[1]}`);
   await uploadString(target,data,'data_url',{contentType:'image/'+match[1],cacheControl:'public,max-age=31536000,immutable'});
   return {url:await getDownloadURL(target)};
  }
  throw Error('Operación no disponible.');
 }catch(error){throw translate(error);}
}
export async function resetPassword(email){try{await sendPasswordResetEmail(auth,email.trim());}catch(error){throw translate(error);}}
