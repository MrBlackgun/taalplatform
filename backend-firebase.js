/* Echte opslag in Firestore. Zelfde vier functies als backend-fake.js:
   read(code), write(code, doc), backup(code, id, doc), subscribe(code, cb, errCb).
   Een doc is {json:"<alle voortgang als tekst>", u:<tijdstip van laatste wijziging>}.
   Opslagplaats in Firestore:  progress/<herstelcode>   en   progress/<herstelcode>/backups/<id> */
window.firebaseBackend = function (cfg) {
  const F = window.FB;
  const app = F.initializeApp(cfg);
  const auth = F.getAuth(app);
  const db = F.getFirestore(app);

  /* Anoniem inloggen: Firebase geeft dit apparaat een onzichtbaar account (geen wachtwoord of e-mail nodig).
     De regels in firestore.rules eisen dat je zo'n account hebt, zodat alleen onze app erbij kan. */
  let signedIn = null;
  function ready() {
    if (!signedIn) {
      signedIn = (async () => {
        await auth.authStateReady();
        if (!auth.currentUser) await F.signInAnonymously(auth);
      })().catch(e => { signedIn = null; throw e; });
    }
    return signedIn;
  }

  /* Zonder internet blijft een Firestore-aanroep eindeloos wachten. Daarom: na 12 seconden opgeven.
     De app valt dan terug op "alleen lokaal opgeslagen" en probeert het later opnieuw. */
  function limit(p) {
    return Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('time-out')), 12000))]);
  }

  const mainRef = code => F.doc(db, 'progress', code);
  const backupRef = (code, id) => F.doc(db, 'progress', code, 'backups', id);
  const clean = d => ({ json: String(d.json), u: Number(d.u) || 0 });

  return {
    async read(code) {
      await limit(ready());
      const snap = await limit(F.getDoc(mainRef(code)));
      return snap.exists() ? clean(snap.data()) : null;
    },
    async write(code, d) {
      await limit(ready());
      await limit(F.setDoc(mainRef(code), clean(d)));
    },
    async backup(code, id, d) {
      await limit(ready());
      await limit(F.setDoc(backupRef(code, id), clean(d)));
    },
    /* Alleen voor "Test verbinding" in Instellingen: lukt inloggen, en mag de database gelezen worden? */
    async diagnose() {
      const out = {};
      try { await limit(ready()); out.auth = true; } catch (e) { out.auth = false; out.code = e.code || e.message; return out; }
      try { await limit(F.getDoc(mainRef('DIAGNOSETESTDIAGNOSE'))); out.db = true; } catch (e) { out.db = false; out.code = e.code || e.message; }
      return out;
    },
    /* Luisteren: Firestore stuurt een bericht zodra een ander apparaat iets wijzigt. */
    subscribe(code, cb, errCb) {
      let stop = null, gone = false;
      ready().then(() => {
        if (gone) return;
        stop = F.onSnapshot(
          mainRef(code),
          snap => {
            /* Wijzigingen die dit apparaat zelf net schreef, nog niet door de server bevestigd: overslaan. */
            if (snap.metadata.hasPendingWrites) return;
            cb(snap.exists() ? clean(snap.data()) : null);
          },
          err => { if (errCb) errCb(err); }
        );
      }).catch(e => { if (errCb) errCb(e); });
      return () => { gone = true; if (stop) stop(); };
    }
  };
};
