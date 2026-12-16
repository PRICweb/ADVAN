(()=>{
 const dialog=document.createElement('dialog');dialog.id='image-viewer';dialog.className='image-viewer';dialog.setAttribute('aria-label','Imagen ampliada del producto');
 dialog.innerHTML='<div class="viewer-toolbar"><span id="viewer-counter"></span><div class="viewer-zoom"><button type="button" data-zoom="out" aria-label="Reducir zoom">−</button><output id="viewer-scale" aria-live="polite">100%</output><button type="button" data-zoom="in" aria-label="Aumentar zoom">+</button><button type="button" data-zoom="reset" aria-label="Restablecer zoom">Restablecer</button></div><button type="button" id="viewer-close" aria-label="Volver al detalle del producto">← Volver atrás</button></div><div id="viewer-stage" class="viewer-stage" tabindex="0" aria-label="Imagen: usá más y menos para zoom; arrastrá para mover"><div id="viewer-media"></div></div><div class="viewer-bottom"><button type="button" data-viewer-direction="-1" aria-label="Foto anterior">←</button><span>Rueda o dos dedos para ampliar · Arrastrá para mover · Esc para cerrar</span><button type="button" data-viewer-direction="1" aria-label="Foto siguiente">→</button></div>';
 document.body.append(dialog);
 const stage=dialog.querySelector('#viewer-stage'),media=dialog.querySelector('#viewer-media'),pointers=new Map();
 let scale=1,x=0,y=0,gesture=null,origin=null;
 function paint(){
  const rect=stage.getBoundingClientRect();const maxX=(scale-1)*rect.width/2,maxY=(scale-1)*rect.height/2;
  x=Math.max(-maxX,Math.min(maxX,x));y=Math.max(-maxY,Math.min(maxY,y));
  media.style.transform=`translate(${x}px,${y}px) scale(${scale})`;
  dialog.querySelector('#viewer-scale').textContent=Math.round(scale*100)+'%';
  stage.classList.toggle('zoomed',scale>1);
  dialog.querySelector('[data-zoom="out"]').disabled=scale<=1;
  dialog.querySelector('[data-zoom="in"]').disabled=scale>=5;
 }
 function zoom(next,cx,cy){
  next=Math.max(1,Math.min(5,next));const rect=stage.getBoundingClientRect();
  const px=(cx??rect.left+rect.width/2)-(rect.left+rect.width/2),py=(cy??rect.top+rect.height/2)-(rect.top+rect.height/2);
  x=px-(px-x)*next/scale;y=py-(py-y)*next/scale;scale=next;paint();
 }
 function thumbnails(){return [...document.querySelectorAll('#product-dialog .gallery-thumbnails button')];}
 function refresh(){
  const source=document.querySelector('#gallery-main img,#gallery-main svg');if(!source)return false;
  const clone=source.cloneNode(true);clone.removeAttribute('style');clone.removeAttribute('loading');clone.setAttribute('draggable','false');clone.classList.add('viewer-image');
  if(clone.tagName.toLowerCase()==='svg'){clone.setAttribute('role','img');clone.setAttribute('aria-label','Vista ampliada del producto');clone.removeAttribute('aria-hidden');}
  media.replaceChildren(clone);scale=1;x=0;y=0;pointers.clear();gesture=null;
  const thumbs=thumbnails(),index=Math.max(0,thumbs.findIndex(t=>t.classList.contains('selected')));
  dialog.querySelector('#viewer-counter').textContent=`${index+1} / ${Math.max(1,thumbs.length)}`;
  for(const button of dialog.querySelectorAll('[data-viewer-direction]'))button.disabled=thumbs.length<2;
  paint();return true;
 }
 function open(){origin=document.querySelector('#gallery-main');if(!refresh())return;dialog.showModal();paint();dialog.querySelector('#viewer-close').focus();}
 function move(direction){const thumbs=thumbnails();if(thumbs.length<2)return;const i=Math.max(0,thumbs.findIndex(t=>t.classList.contains('selected')));thumbs[(i+direction+thumbs.length)%thumbs.length].click();refresh();}
 document.addEventListener('click',e=>{if(e.target.closest('[data-expand-image]'))open();});
 document.addEventListener('keydown',e=>{if(e.target.matches('[data-expand-image]')&&['Enter',' '].includes(e.key)){e.preventDefault();open();}});
 dialog.addEventListener('click',e=>{
  if(e.target===dialog){const bounds=dialog.getBoundingClientRect();if(e.clientX<bounds.left||e.clientX>bounds.right||e.clientY<bounds.top||e.clientY>bounds.bottom)dialog.close();return;}
  const button=e.target.closest('button');if(!button)return;
  if(button.id==='viewer-close')dialog.close();
  if(button.dataset.zoom==='in')zoom(scale+.25);
  if(button.dataset.zoom==='out')zoom(scale-.25);
  if(button.dataset.zoom==='reset'){scale=1;x=0;y=0;paint();}
  if(button.dataset.viewerDirection)move(Number(button.dataset.viewerDirection));
 });
 dialog.addEventListener('close',()=>{pointers.clear();media.replaceChildren();origin?.focus();});
 dialog.addEventListener('keydown',e=>{
  if(['+','=','-','0','ArrowLeft','ArrowRight'].includes(e.key))e.preventDefault();
  if(e.key==='+'||e.key==='=')zoom(scale+.25);if(e.key==='-')zoom(scale-.25);
  if(e.key==='0'){scale=1;x=0;y=0;paint();}
  if(e.key==='ArrowLeft')move(-1);if(e.key==='ArrowRight')move(1);
 });
 stage.addEventListener('wheel',e=>{e.preventDefault();zoom(scale*Math.exp(-e.deltaY*.002),e.clientX,e.clientY);},{passive:false});
 stage.addEventListener('dblclick',e=>zoom(scale>1?1:2.5,e.clientX,e.clientY));
 function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
 function startGesture(){const points=[...pointers.values()];gesture=points.length>=2?{distance:distance(points[0],points[1]),scale,cx:(points[0].x+points[1].x)/2,cy:(points[0].y+points[1].y)/2}:points.length?{px:points[0].x,py:points[0].y,x,y}:null;}
 stage.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();stage.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});startGesture();});
 stage.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId)||!gesture)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const points=[...pointers.values()];
  if(points.length>=2&&gesture.distance){const cx=(points[0].x+points[1].x)/2,cy=(points[0].y+points[1].y)/2;zoom(gesture.scale*distance(points[0],points[1])/Math.max(1,gesture.distance),cx,cy);x+=cx-gesture.cx;y+=cy-gesture.cy;gesture.cx=cx;gesture.cy=cy;paint();}
  else if(points.length===1){x=gesture.x+e.clientX-gesture.px;y=gesture.y+e.clientY-gesture.py;paint();}
 });
 function endPointer(e){pointers.delete(e.pointerId);startGesture();}
 stage.addEventListener('pointerup',endPointer);stage.addEventListener('pointercancel',endPointer);stage.addEventListener('lostpointercapture',endPointer);
 window.addEventListener('resize',()=>{if(dialog.open)paint();});
 // Keep the store navigation at the same viewport position in every store route.
 const header=document.querySelector('body>header');
 if(header&&typeof ResizeObserver!=='undefined')new ResizeObserver(()=>document.documentElement.style.setProperty('--header-height',header.getBoundingClientRect().height+'px')).observe(header);
})();
