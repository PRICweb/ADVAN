// Uses Git Credential Manager without printing or persisting its credentials.
const cp=require('node:child_process');
async function main(){
 const raw=cp.execFileSync('git',['credential','fill'],{input:'protocol=https\nhost=github.com\n\n',encoding:'utf8',stdio:['pipe','pipe','ignore'],env:{...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'Never'}});
 const credentials=Object.fromEntries(raw.trim().split('\n').map(line=>{const i=line.indexOf('=');return [line.slice(0,i),line.slice(i+1)];}));
 const base='https://api.github.com/repos/PRICweb/ADVAN';
 async function request(path,method='GET',body,allowed=[]){const r=await fetch(base+path,{method,headers:{Authorization:'Bearer '+credentials.password,'User-Agent':'ADVAN-setup',Accept:'application/vnd.github+json','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const data=r.status===204?{}:await r.json();if(!r.ok&&!allowed.includes(r.status))throw Error(r.status+': '+data.message);return {status:r.status,data};}
 const action=process.argv[2];
 if(action==='enable-pages'){
  const current=await request('/pages','GET',null,[404]);
  if(current.status===404)await request('/pages','POST',{build_type:'workflow'});
  else if(current.data.build_type!=='workflow')await request('/pages','PUT',{build_type:'workflow'});
  console.log('GitHub Pages enabled with Actions.');
 }
 if(action==='deploy'){await request('/actions/workflows/pages.yml/dispatches','POST',{ref:'main'});console.log('GitHub Pages deployment requested.');}
 if(action==='status'){
  const page=await request('/pages');console.log('Pages:',JSON.stringify({url:page.data.html_url,status:page.data.status,build_type:page.data.build_type}));
  const runs=await request('/actions/workflows/pages.yml/runs?per_page=3');console.log('Deployments:',JSON.stringify(runs.data.workflow_runs.map(r=>({id:r.id,status:r.status,conclusion:r.conclusion,url:r.html_url}))));
 }
 if(action==='jobs'){
  const runs=await request('/actions/workflows/pages.yml/runs?per_page=1');const run=runs.data.workflow_runs[0];
  const jobs=await request('/actions/runs/'+run.id+'/jobs');console.log(JSON.stringify(jobs.data.jobs.map(j=>({name:j.name,conclusion:j.conclusion,steps:j.steps.map(s=>({name:s.name,conclusion:s.conclusion}))})),null,2));
 }
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
