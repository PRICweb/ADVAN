const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);
const root = path.join(__dirname, 'public');
const dir = process.env.ADVAN_DATA_DIR || path.join(__dirname, 'data');
fs.mkdirSync(dir, { recursive: true });
const file = path.join(dir, 'store.json');
const initial = {
 settings: {whatsapp:'', business:'ADVAN', payments:['Transferencia bancaria','Efectivo al retirar'], deliveryFee:0},
 categories:[{id:'paletas',name:'Paletas',description:'Tu próximo punto empieza acá.'},{id:'pelotas',name:'Pelotas',description:'Precisión en cada intercambio.'},{id:'accesorios',name:'Accesorios',description:'Los detalles hacen la diferencia.'}],
 products:[
 {id:'p1',category:'paletas',name:'Vertex 04',brand:'BULLPADEL',price:289000,stock:8,image:'racket',color:'#b9e34a',tag:'MÁS ELEGIDA',description:'Potencia y control para llevar tu juego al próximo nivel.'},
 {id:'p2',category:'paletas',name:'Metalbone Carbon',brand:'ADIDAS',price:325000,stock:5,image:'racket',color:'#e9ac70',tag:'NUEVO',description:'Una paleta versátil para jugadores que buscan precisión.'},
 {id:'p3',category:'paletas',name:'AT10 Genius',brand:'NOX',price:310000,stock:4,image:'racket',color:'#a9b9c5',tag:'',description:'Equilibrio y comodidad en cada golpe.'},
 {id:'p4',category:'paletas',name:'Air Veron',brand:'BABOLAT',price:268000,stock:6,image:'racket',color:'#86b8cb',tag:'',description:'Ligera, ágil y lista para acompañar tu juego.'},
 {id:'p5',category:'pelotas',name:'Pro S · Tubo x3',brand:'HEAD',price:12500,stock:24,image:'balls',color:'#c3e64b',tag:'',description:'Tres pelotas de pádel para entrenamiento y competición.'},
 {id:'p6',category:'pelotas',name:'Premium Pro · Tubo x3',brand:'BULLPADEL',price:14500,stock:20,image:'balls',color:'#d5eb72',tag:'',description:'Rebote consistente y excelente durabilidad.'},
 {id:'p7',category:'accesorios',name:'Overgrip Pro · Pack x3',brand:'WILSON',price:8900,stock:30,image:'grip',color:'#e9e5dc',tag:'ESENCIAL',description:'Agarre cómodo y absorbente para cada partido.'},
 {id:'p8',category:'accesorios',name:'Paletero Tour',brand:'NOX',price:95000,stock:7,image:'bag',color:'#b9e34a',tag:'',description:'Espacio para tus paletas y todo lo que necesitás en cancha.'},
 {id:'p9',category:'accesorios',name:'Gorra Performance',brand:'ADIDAS',price:24000,stock:10,image:'cap',color:'#d4d1c8',tag:'',description:'Ligera y cómoda para entrenar al aire libre.'},
 {id:'p10',category:'accesorios',name:'Botella Sport · 750 ml',brand:'ADVAN',price:18500,stock:15,image:'bottle',color:'#b6c5ac',tag:'',description:'Tu hidratación siempre a mano.'}]
};
if (!fs.existsSync(file)) fs.writeFileSync(file, JSON.stringify(initial,null,2));
let store = JSON.parse(fs.readFileSync(file));
const authFile = path.join(dir,'auth.json');
const sessions = new Map();
const attempts = new Map();
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));}
async function body(req,limit=1500000){let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>limit)throw Error('Solicitud demasiado grande');}return JSON.parse(raw||'{}');}
function authorized(req){const token=(req.headers.cookie||'').split('; ').find(x=>x.startsWith('advan_session='))?.slice(14);const expiry=sessions.get(token);if(!expiry||expiry<Date.now()){sessions.delete(token);return false;}return true;}
const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/api/store'&&req.method==='GET')return json(res,200,store);
 if(url.pathname==='/api/images'&&req.method==='POST'){
 if(!authorized(req))return json(res,401,{error:'Iniciá sesión para subir imágenes.'});
 if(req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`&&req.headers.origin!==`https://${req.headers.host}`)return json(res,403,{error:'Origen inválido.'});
 const {data}=await body(req,8000000);const match=typeof data==='string'&&data.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);if(!match)throw Error('Usá imágenes JPG, PNG o WebP.');
 const bytes=Buffer.from(match[2],'base64');if(bytes.length>5*1024*1024)throw Error('Cada imagen puede pesar hasta 5 MB.');
 const format=bytes[0]===255&&bytes[1]===216&&bytes[2]===255?'jpeg':bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'png':bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'?'webp':null;
 if(format!==match[1])throw Error('El archivo no es una imagen válida.');const folder=path.join(root,'uploads');fs.mkdirSync(folder,{recursive:true});const name=crypto.randomUUID()+'.'+(format==='jpeg'?'jpg':format);fs.writeFileSync(path.join(folder,name),bytes);return json(res,201,{url:'/uploads/'+name});}
 if(url.pathname==='/api/auth'&&req.method==='GET')return json(res,200,{authenticated:authorized(req),setupRequired:!fs.existsSync(authFile)});
 if(url.pathname==='/api/login'&&req.method==='POST'){
 const ip=req.socket.remoteAddress;const previous=attempts.get(ip);const attempt=previous&&previous.until>Date.now()?previous:{count:0,until:Date.now()+15*60000};attempts.set(ip,attempt);if(attempt.count>=10)return json(res,429,{error:'Demasiados intentos. Esperá 15 minutos y volvé a intentar.'});attempt.count++;
 const {username,password}=await body(req);if(typeof username!=='string'||typeof password!=='string')return json(res,400,{error:'Completá usuario y contraseña.'});
 if(!fs.existsSync(authFile)){
 if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress))return json(res,403,{error:'La configuración inicial debe realizarse desde el equipo servidor.'});
 if(password.length<10||username.length<3)return json(res,400,{error:'Usá un usuario de al menos 3 caracteres y una contraseña de al menos 10.'});
 const salt=crypto.randomBytes(16).toString('hex');const hash=(await scrypt(password,salt,64)).toString('hex');fs.writeFileSync(authFile,JSON.stringify({username,salt,hash}));
 }else{const auth=JSON.parse(fs.readFileSync(authFile));const hash=await scrypt(password,auth.salt,64);if(username!==auth.username||!crypto.timingSafeEqual(hash,Buffer.from(auth.hash,'hex')))return json(res,401,{error:'Usuario o contraseña incorrectos.'});}
 attempts.delete(ip);const token=crypto.randomBytes(32).toString('hex');sessions.set(token,Date.now()+8*3600000);res.setHeader('Set-Cookie',`advan_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${process.env.COOKIE_SECURE==='true'?'; Secure':''}`);return json(res,200,{ok:true});}
 if(url.pathname==='/api/logout'&&req.method==='POST'){const token=(req.headers.cookie||'').split('; ').find(x=>x.startsWith('advan_session='))?.slice(14);sessions.delete(token);res.setHeader('Set-Cookie','advan_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');return json(res,200,{ok:true});}
 if(url.pathname==='/api/store'&&req.method==='PUT'){
 if(!authorized(req))return json(res,401,{error:'Iniciá sesión para continuar.'});
 if(req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`&&req.headers.origin!==`https://${req.headers.host}`)return json(res,403,{error:'Origen inválido.'});
 const next=await body(req);if(!Array.isArray(next.products)||!Array.isArray(next.categories)||!next.settings||!Array.isArray(next.settings.payments)||!next.settings.payments.length)throw Error('Datos inválidos. Agregá al menos un medio de pago.');
 if(next.settings.whatsapp&&!/^\d{8,15}$/.test(next.settings.whatsapp))throw Error('Ingresá el WhatsApp con código de país, solo números.');
 if(next.products.some(p=>!p.name||!Number.isFinite(p.price)||p.price<0||!Number.isInteger(p.stock)||p.stock<0||!next.categories.some(c=>c.id===p.category)))throw Error('Revisá nombre, categoría, precio y stock de los productos.');
 if(next.categories.some(c=>!c.name||!c.id)||new Set(next.categories.map(c=>c.id)).size!==next.categories.length||new Set(next.products.map(p=>p.id)).size!==next.products.length)throw Error('Categorías o identificadores inválidos.');
 store=next;fs.writeFileSync(file,JSON.stringify(store,null,2));return json(res,200,{ok:true});}
 if(url.pathname.startsWith('/api/'))return json(res,404,{error:'Ruta no encontrada.'});
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end();}
 let target=path.resolve(root,'.'+decodeURIComponent(url.pathname));if(!target.startsWith(root+path.sep)&&target!==root){res.writeHead(403);return res.end();}
 if(!path.extname(target))target=path.join(root,'index.html');
 if(!fs.existsSync(target)){res.writeHead(404);return res.end('No encontrado');}
 res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'})[path.extname(target)]||'application/octet-stream','X-Content-Type-Options':'nosniff'});fs.createReadStream(target).pipe(res);
 }catch(e){json(res,400,{error:e.message||'No se pudo procesar la solicitud.'});}});
if(require.main===module)server.listen(process.env.PORT||3000,()=>console.log('ADVAN disponible en http://localhost:'+(process.env.PORT||3000)));
module.exports=server;
