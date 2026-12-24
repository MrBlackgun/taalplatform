/* Instellingen van de app. Wordt ook door de service worker gelezen (daarom self i.p.v. window). */
self.APP_CONFIG={
 version:"0.3.8",              // verhoog bij ELKE wijziging: dan meldt de app "Nieuwe versie beschikbaar"
 backend:"firebase",          // "local" = alleen op dit apparaat | "fake" = demo in het geheugen | "firebase" = echte Firestore
 storageKey:"taalplatform",
 audioExt:"mp3",               // Piper-stemmen staan als mp3 in audio/<stem>/<hash>.mp3
 audioKbps:32,                // bitrate van die mp3's; moet gelijk zijn aan KBPS in tools/generate_audio.py (npm run check controleert dat)
 firebase:{apiKey:"AIzaSyACyY93lxXigxWlUSCua-BeTI7ngD4qh0g",authDomain:"taalplatform.firebaseapp.com",projectId:"taalplatform",appId:"1:339548057084:web:1da3443c653a20cd039679"}   // ingevuld met de gegevens uit de Firebase-console
};
/* Voorbeeldmodus: open de app met ?demo om demodata en nep-Firebase te zien (los van je echte voortgang) */
if(typeof document!=="undefined"&&/[?&]demo\b/.test(location.search)){self.APP_CONFIG.backend="fake";self.APP_CONFIG.storageKey="taalplatform-demo"}
