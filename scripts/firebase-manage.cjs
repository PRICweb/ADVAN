// Uses the signed-in gcloud account. No access tokens are written to disk or logged.
const cp=require('node:child_process');
const fs=require('node:fs');
async function main(){
 const token=process.platform==='win32'?cp.execFileSync('cmd.exe',['/d','/c','gcloud','auth','print-access-token'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim():cp.execFileSync('gcloud',['auth','print-access-token'],{encoding:'utf8'}).trim();
 const project='advan-975bb';
 async function request(url,method='GET',body,allow=[]){const r=await fetch(url,{method,headers:{Authorization:'Bearer '+token,'x-goog-user-project':project,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const data=await r.json();if(!r.ok&&!allow.includes(r.status))throw Error(`${r.status}: ${data.error?.message||'Request failed'}`);return {status:r.status,data};}
 const action=process.argv[2];
 if(action==='storage'){const r=await request(`https://firebasestorage.googleapis.com/v1alpha/projects/${project}/defaultBucket`,'POST',{location:'US-EAST1'});console.log('Storage',r.status,JSON.stringify(r.data));}
 if(action==='auth'){
  const base=`https://identitytoolkit.googleapis.com`;
  const existing=await request(`${base}/admin/v2/projects/${project}/config`,'GET',null,[404]);
  if(existing.status===404)await request(`${base}/v2/projects/${project}/identityPlatform:initializeAuth`,'POST',{});
  await request(`${base}/admin/v2/projects/${project}/config?updateMask=signIn.email,authorizedDomains,client.permissions`,'PATCH',{signIn:{email:{enabled:true,passwordRequired:true}},authorizedDomains:['localhost','127.0.0.1',`${project}.firebaseapp.com`,`${project}.web.app`],client:{permissions:{disabledUserSignup:true,disabledUserDeletion:true}}});
  console.log('Authentication: email/password enabled; public signup disabled.');
 }
 if(action==='admin'){
  const email=process.argv[3];if(!email||!email.includes('@'))throw Error('Pass the explicitly approved admin email as the third argument.');const base=`https://identitytoolkit.googleapis.com/v1/projects/${project}/accounts`;
  const lookup=await request(base+':lookup','POST',{email:[email]});let user=lookup.data.users?.[0];
  if(!user){const created=await request(base,'POST',{email,displayName:'Administrador ADVAN'});user=created.data;}
  if(!user.localId)throw Error('Admin UID not found');
  const claims={...(user.customAttributes?JSON.parse(user.customAttributes):{}),admin:true};
  await request(base+':update','POST',{localId:user.localId,customAttributes:JSON.stringify(claims)});
  console.log('Admin configured:',email,'UID:',user.localId,'(no password generated; reset from the sign-in page).');
 }
 if(action==='seed'){
  const data=JSON.parse(fs.readFileSync('data/store.json','utf8'));
  function value(v){if(v===null)return{nullValue:null};if(typeof v==='string')return{stringValue:v};if(typeof v==='boolean')return{booleanValue:v};if(typeof v==='number')return Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v};if(Array.isArray(v))return{arrayValue:{values:v.map(value)}};return{mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,value(x)]))}};}
  const fields=value(data).mapValue.fields;const url=`https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/store/main`;
  const prior=await request(url,'GET',null,[404]);if(prior.status===200){console.log('Catalog already exists; left unchanged.');return;}
  await request(url+'?currentDocument.exists=false','PATCH',{fields});console.log('Public catalog migrated to Firestore.');
 }
 if(action==='status'){
  for(const [name,url]of [['Auth',`https://identitytoolkit.googleapis.com/admin/v2/projects/${project}/config`],['Storage',`https://firebasestorage.googleapis.com/v1alpha/projects/${project}/defaultBucket`],['Firestore',`https://firestore.googleapis.com/v1/projects/${project}/databases/(default)`]]){const r=await request(url,'GET',null,[404]);console.log(name,r.status);}
 }
 if(action==='pages-domain'){
  const url=`https://identitytoolkit.googleapis.com/admin/v2/projects/${project}/config`;
  const current=await request(url);const authorizedDomains=[...new Set([...(current.data.authorizedDomains||[]),'pricweb.github.io'])];
  await request(url+'?updateMask=authorizedDomains','PATCH',{authorizedDomains});
  console.log('GitHub Pages domain authorized for Firebase Authentication.');
 }
 if(action==='password'){
  let input='';for await(const chunk of process.stdin)input+=chunk;
  const {email,password}=JSON.parse(input);if(!email||!password||password.length<6)throw Error('Email and a password of at least 6 characters are required.');
  const base=`https://identitytoolkit.googleapis.com/v1/projects/${project}/accounts`;
  const lookup=await request(base+':lookup','POST',{email:[email]});let user=lookup.data.users?.[0];
  if(!user?.localId)throw Error('ACCOUNT_NOT_FOUND: account creation and administrator permissions require separate approval.');
  await request(base+':update','POST',{localId:user.localId,password});
  console.log('Password configured for the existing account; permissions unchanged.');
 }
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
