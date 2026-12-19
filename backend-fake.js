/* Nep-Firebase: alles in het geheugen van de pagina (weg na verversen). Zelfde vier functies als de echte backend. */
window.FakeBackend={create(){
 const m=new Map(),subs=new Map(),lat=()=>new Promise(r=>setTimeout(r,120));
 const seed=window.demoDoc&&window.demoDoc();if(seed)m.set(window.DEMO_CODE,seed);
 const notify=c=>(subs.get(c)||[]).slice().forEach(f=>setTimeout(()=>f(m.get(c)||null),30));
 return{
  async read(c){await lat();return m.get(c)||null},
  async write(c,d){await lat();m.set(c,{...d});notify(c)},
  async backup(c,id,d){await lat();m.set(c+'/backups/'+id,{...d})},
  subscribe(c,cb){const a=subs.get(c)||[];a.push(cb);subs.set(c,a);setTimeout(()=>cb(m.get(c)||null),60);return()=>a.splice(a.indexOf(cb),1)},
  /* alleen voor de voorbeeldmodus: "een ander apparaat" voegt 25 minuten toe (silent = zonder melding aan deze pagina) */
  simulate(o={}){const c=window.DEMO_CODE,d=m.get(c)||Object.values([...m.values()])[0];if(!d)return;
   const S=JSON.parse(d.json),t=new Date().toLocaleDateString('sv');S.log[t]=(S.log[t]||0)+25;S._u=Date.now()-(o.ago||0);
   m.set(c,{json:JSON.stringify(S),u:S._u});if(!o.silent)notify(c)},
  backupCount(){return[...m.keys()].filter(k=>k.includes('/backups/')).length}}}};
