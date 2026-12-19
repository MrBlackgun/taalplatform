/* Dit bestand wordt met esbuild gebundeld tot vendor/firebase.js.
   "Bundelen" = de stukjes van de Firebase-bibliotheek die we nodig hebben samenvoegen tot één bestand,
   zodat de app ze van je eigen site laadt en niet van een server van Google. */
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';

/* We hangen alles aan window.FB, zodat backend-firebase.js het kan gebruiken zonder import. */
window.FB = { initializeApp, getAuth, signInAnonymously, getFirestore, doc, getDoc, setDoc, onSnapshot };
