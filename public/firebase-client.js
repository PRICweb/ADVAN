import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import {getAuth,browserLocalPersistence,setPersistence,signInWithEmailAndPassword,signOut,sendPasswordResetEmail} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import {firebaseConfig} from './firebase-config.js';
const app=initializeApp(firebaseConfig),auth=getAuth(app);
auth.languageCode='es';
await setPersistence(auth,browserLocalPersistence);
await auth.authStateReady();

function translate(error){
 const messages={'auth/invalid-credential':'Email o contraseña incorrectos.','auth/invalid-email':'Ingresá un email válido.','auth/too-many-requests':'Demasiados intentos. Esperá unos minutos.','auth/network-request-failed':'No pudimos conectar. Revisá tu conexión.','auth/operation-not-allowed':'El método de acceso todavía no está habilitado.','auth/user-disabled':'Esta cuenta está deshabilitada.','storage/unauthorized':'No tenés permiso para cargar imágenes.','permission-denied':'No tenés permiso para guardar estos cambios.','unavailable':'No pudimos conectar con Firebase. Volvé a intentar.'};
 return Error(messages[error.code]||error.message||'No se pudo completar la operación.');
}
async function isAdmin(){if(!auth.currentUser)return false;return (await auth.currentUser.getIdTokenResult()).claims.admin===true;}

export async function request(url,options={}){
 try{
  const method=options.method||'GET';
  if(url==='/api/auth')return {authenticated:await isAdmin(),setupRequired:false,email:auth.currentUser?.email||null};
  if(url==='/api/login'){
   const data=JSON.parse(options.body);await signInWithEmailAndPassword(auth,data.username.trim(),data.password);
   if(!await isAdmin()){await signOut(auth);throw Error('Esta cuenta no tiene acceso a la administración.');}return {ok:true};
  }
  if(url==='/api/logout'){await signOut(auth);return {ok:true};}
  if(!await isAdmin())throw Error('Iniciá sesión como administrador para continuar.');
  return (await import('./firebase-admin.js')).request(url,options,{app,auth});

 }catch(error){throw translate(error);}
}
export async function resetPassword(email){try{await sendPasswordResetEmail(auth,email.trim());}catch(error){throw translate(error);}}
