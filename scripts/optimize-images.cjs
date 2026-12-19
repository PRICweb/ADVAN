// Creates derivatives only. Never overwrites or deletes source images or catalog URLs.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const sharp=require('../data/image-tools/node_modules/sharp');
const bucket='advan-975bb.firebasestorage.app',dir='backups/image-originals',progress='data/image-optimization-progress.json';
const decode=v=>v.mapValue?Object.fromEntries(Object.entries(v.mapValue.fields||{}).map(([k,x])=>[k,decode(x)])):v.arrayValue?(v.arrayValue.values||[]).map(decode):'stringValue'in v?v.stringValue:'integerValue'in v?Number(v.integerValue):'doubleValue'in v?v.doubleValue:'booleanValue'in v?v.booleanValue:null;
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
async function retry(fn){let error;for(let i=0;i<3;i++){try{return await fn();}catch(e){error=e;}}throw error;}
async function main(){
 fs.mkdirSync(dir,{recursive:true});
 const r=await fetch('https://firestore.googleapis.com/v1/projects/advan-975bb/databases/(default)/documents/store/main');if(!r.ok)throw Error('Catalog read failed');const document=await r.json();
 fs.writeFileSync('backups/catalog-before-image-optimization.json',JSON.stringify(document,null,2));
 const store=decode({mapValue:{fields:document.fields}}),urls=[...new Set(store.products.flatMap(p=>p.images?.length?p.images:[p.image]).filter(x=>x?.startsWith('https://firebasestorage.googleapis.com/')))];
 const results=fs.existsSync(progress)?JSON.parse(fs.readFileSync(progress)):{};
 let token='';function accessToken(){return token||(token=cp.execFileSync('cmd.exe',['/d','/c','gcloud','auth','print-access-token'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim());}
 async function upload(name,buffer){
  const downloadToken=crypto.randomUUID(),boundary='advan-'+crypto.randomUUID();
  const metadata={name,contentType:'image/webp',cacheControl:'public,max-age=31536000,immutable',metadata:{firebaseStorageDownloadTokens:downloadToken}};
  const body=Buffer.concat([Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: image/webp\r\n\r\n`),buffer,Buffer.from(`\r\n--${boundary}--`)]);
  const response=await fetch(`https://storage.googleapis.com/upload/storage/v1/b/${bucket}/o?uploadType=multipart&ifGenerationMatch=0`,{method:'POST',headers:{Authorization:'Bearer '+accessToken(),'Content-Type':'multipart/related; boundary='+boundary},body});
  if(response.status===412){const existing=await fetch(`https://storage.googleapis.com/storage/v1/b/${bucket}/o/${encodeURIComponent(name)}`,{headers:{Authorization:'Bearer '+accessToken()}});if(!existing.ok)throw Error('Existing derivative unavailable');const metadata=await existing.json();return `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(name)}?alt=media&token=${metadata.metadata.firebaseStorageDownloadTokens.split(',')[0]}`;}
  if(!response.ok)throw Error('Derivative upload failed: '+response.status);
  const url=`https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(name)}?alt=media&token=${downloadToken}`;
  const check=await fetch(url);if(!check.ok||hash(Buffer.from(await check.arrayBuffer()))!==hash(buffer))throw Error('Uploaded image verification failed');return url;
 }
 let done=0;let cursor=0;const errors=[];
 await Promise.all(Array.from({length:4},async()=>{while(cursor<urls.length){const url=urls[cursor++];try{
  if(!results[url])await retry(async()=>{
   const id=hash(url).slice(0,24),file=path.join(dir,id+'.original');let buffer;
   if(fs.existsSync(file))buffer=fs.readFileSync(file);else{const response=await fetch(url);if(!response.ok)throw Error('Original fetch failed '+response.status);buffer=Buffer.from(await response.arrayBuffer());fs.writeFileSync(file,buffer);}
   const source=sharp(buffer).rotate(),meta=await source.metadata(),prefix=decodeURIComponent(new URL(url).pathname.split('/o/')[1]).split('/').slice(0,2).join('/');
   const entry={card:url,detail:url,originalBytes:buffer.length,width:meta.width,height:meta.height,cardBytes:buffer.length,detailBytes:buffer.length,sha256:hash(buffer)};
   for(const [kind,size,quality]of [['card',480,84],['detail',1600,90]]){const output=await source.clone().resize({width:size,height:size,fit:'inside',withoutEnlargement:true}).webp({quality,effort:5,smartSubsample:true}).toBuffer();await sharp(output).stats();if(output.length<buffer.length){entry[kind]=await upload(`${prefix}/optimized-v1-${id}-${kind}.webp`,output);entry[kind+'Bytes']=output.length;}}
   results[url]=entry;fs.writeFileSync(progress,JSON.stringify(results));
  });
 }catch(error){errors.push({url,error:error.message});}if(++done%25===0)console.log(`${done}/${urls.length} photos processed`);}}));
 if(errors.length){fs.writeFileSync('data/image-optimization-errors.json',JSON.stringify(errors,null,2));throw Error(errors.length+' images failed; originals preserved. Rerun to resume.');}
 const manifest={version:1,images:Object.fromEntries(urls.map(url=>[decodeURIComponent(new URL(url).pathname.split('/o/')[1]),{id:hash(url).slice(0,24),c:results[url].card===url?'':new URL(results[url].card).searchParams.get('token'),d:results[url].detail===url?'':new URL(results[url].detail).searchParams.get('token')}]))};fs.writeFileSync('public/image-manifest.json',JSON.stringify(manifest));
 for(const name of ['advan-symbol','advan-wordmark']){const src=`public/assets/${name}.jpg`,dest=`public/assets/${name}.webp`;fs.copyFileSync(src,path.join(dir,name+'.jpg'));await sharp(src).webp({quality:92,effort:6}).toFile(dest);}
 const report={images:urls.length,originalBytes:urls.reduce((n,u)=>n+results[u].originalBytes,0),cardBytes:urls.reduce((n,u)=>n+results[u].cardBytes,0),detailBytes:urls.reduce((n,u)=>n+results[u].detailBytes,0),originalsPreserved:true};fs.writeFileSync('data/image-optimization-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
