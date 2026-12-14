(function(){
 const key='advan-theme';
 const system=window.matchMedia('(prefers-color-scheme: dark)');
 let preference='system';
 try{const saved=localStorage.getItem(key);if(['light','dark','system'].includes(saved))preference=saved;}catch{}
 function apply(){
  const theme=preference==='system'?(system.matches?'dark':'light'):preference;
  document.documentElement.dataset.theme=theme;
  document.documentElement.style.colorScheme=theme;
  const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=theme==='dark'?'#121513':'#ffffff';
  const select=document.getElementById('theme-select');if(select)select.value=preference;
  const toggle=document.getElementById('theme-toggle');if(toggle){toggle.setAttribute('aria-label',theme==='dark'?'Activar tema claro':'Activar tema oscuro');toggle.setAttribute('aria-pressed',String(theme==='dark'));}
 }
 apply();
 system.addEventListener('change',()=>{if(preference==='system')apply();});
 window.addEventListener('storage',e=>{if(e.key===key){preference=['light','dark','system'].includes(e.newValue)?e.newValue:'system';apply();}});
 document.addEventListener('DOMContentLoaded',()=>{
  apply();document.getElementById('theme-select').addEventListener('change',e=>{preference=e.target.value;try{localStorage.setItem(key,preference);}catch{}apply();});
  document.getElementById('theme-toggle').addEventListener('click',()=>{preference=document.documentElement.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem(key,preference);}catch{}apply();});
 });
})();
