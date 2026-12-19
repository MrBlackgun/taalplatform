/* Register voor lesdata. Elk weekbestand roept registerWeek(weeknummer, {...}) aan. */
window.REG={words:[],lessons:[],ut:{},fd:{},gdone:{},weekOf:{},plan:[]};
function registerWeek(n,d){
 (d.words||[]).forEach(w=>REG.words.push(w));
 if(d.lesson){REG.lessons.push(d.lesson);REG.weekOf[d.lesson.id]=n;
  if(d.ut)REG.ut[d.lesson.id]=d.ut;(d.gdone||[]).forEach(g=>REG.gdone[g]=d.lesson.id)}
 Object.assign(REG.fd,d.fd||{})}
REG.finish=()=>REG.lessons.sort((a,b)=>REG.weekOf[a.id]-REG.weekOf[b.id]);
