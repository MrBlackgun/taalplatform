/* Start van de app. Staat in een eigen bestand zodat alle onderdelen (Autostand, badge) al geladen zijn voordat het eerste scherm getekend wordt. */
/* ===== start ===== */
REG.finish();S=Store.load();if(S.rate==0.8)S.rate=1;week();resumeRun();render();
/* Vraag de browser om de opslag niet automatisch op te ruimen (voorkomt kwijtraken van voortgang en herstelcode op iPhone) */
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
Store.init({get:()=>S,set:s=>{S=s},after:()=>{week();render()},status:setSync,busy:()=>!!R}).then(()=>{const j=Store.pendingJoin();
 if(j)banner('join',`<b>Koppelen met herstelcode ${j.match(/.{4}/g).join('-')}?</b> Je huidige voortgang op dit apparaat wordt eerst apart bewaard.<br><button class="b sm" data-a=jyes>Koppel</button><button class="b s sm" data-a=jno>Annuleer</button>`)});
