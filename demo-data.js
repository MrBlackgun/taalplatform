/* Demodata voor de voorbeeldmodus: een leerling die 3 weken bezig is. Datums zijn relatief aan vandaag. */
window.DEMO_CODE='DEMADEMADEMADEMADEMA';
window.demoDoc=function(){
 const ds=o=>{const d=new Date();d.setDate(d.getDate()-o);return d.toLocaleDateString('sv')};
 const ids=REG.lessons.filter(l=>['l0','l1','l2'].includes(l.id)).flatMap(l=>l.v),cards={};
 ids.forEach((id,i)=>{const n=i%4;cards[id]={ef:+(2.5-(i%3)*.15).toFixed(2),n,iv:[0,1,4,10][n],due:Date.now()+((i%5)-2)*864e5}});
 const log={};[45,0,60,35,50,0,70,40,55,30,65,45,50,25].forEach((m,i)=>{if(m)log[ds(13-i)]=m});
 const S={level:'A0+',cards,done:{l0:90,l1:85,l2:80},weeks:{},log,res:[{d:ds(7),n:'A1-eindtoets',p:72}],custom:[],ok:112,bad:31,rate:1,hist:{},start:ds(21),_u:Date.now()-36e5};
 S._base=S._u;return{json:JSON.stringify(S),u:S._u}};
