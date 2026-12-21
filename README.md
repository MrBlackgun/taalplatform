# Русский шаг за шагом (taalplatform)

Russisch leren van A1 naar B1. Werkt als app op je iPhone (PWA) en synchroniseert je voortgang via Firebase.

## Wat staat waar

| Bestand | Wat het doet |
|---|---|
| `index.html` | De pagina; laadt alle scripts |
| `config.js` | Instellingen: versienummer en Firebase-gegevens |
| `lessons/week-NN.js` | Eén bestand per lesweek |
| `storage.js` | Lokaal opslaan + synchroniseren (nieuwste wijziging wint, oudere versie wordt back-up) |
| `backend-firebase.js` | Praat met Firestore (de echte opslag) |
| `backend-fake.js` | Nep-opslag voor `?demo` |
| `vendor/firebase.js` | Firebase-bibliotheek, gebundeld met esbuild (niet zelf bewerken) |
| `firestore.rules` | Beveiligingsregels voor de database |
| `sw.js` | Service worker: offline openen en de melding "Nieuwe versie beschikbaar" |
| `audio-keys.js` | Hoe een tekst een audio-bestandsnaam wordt (gedeeld door app en script) |
| `audio-store.js` | Offline bewaren van audio, los van de service worker |
| `car.js` | De tab **Auto**: luisteren-only playlist, ook offline |
| `badge.js` | Badge op het app-icoon (taken van vandaag nog open) |
| `start.js` | Start de app (laadt als laatste) |
| `tools/` | `check.mjs` (controle), `make-texts.mjs` (lijst teksten), `generate_audio.py` (audio maken), `make-preview.mjs` (voorbeeld) |

## Beveiliging (sinds v0.3.6)

- **Regels:** plak `firestore.rules` opnieuw volledig in Firebase-console > Firestore Database > Regels > Publiceren. Een herstelcode moet nu precies 20 tekens uit het alfabet van de app zijn (A-Z en 2-9, zonder I en O).
- **Nieuwe herstelcode:** Instellingen > "Nieuwe herstelcode maken". De voortgang verhuist naar een nieuwe code, de oude code wordt onbruikbaar en andere apparaten krijgen de melding om opnieuw te koppelen.
- **CSP:** `index.html` heeft een `Content-Security-Policy`-regel (alleen eigen scripts en verbindingen met Google/Firebase). Werkt inloggen niet meer? Test met Instellingen > "Test verbinding" en verwijder zo nodig tijdelijk die ene meta-regel.
- **Zelf doen (geen code):** tweestapsverificatie bij GitHub en Google; Dependabot aan op GitHub; in Google Cloud Console de API-sleutel beperken tot `https://mrblackgun.github.io/*` en de API's Identity Toolkit en Cloud Firestore; `localhost` weghalen bij Authorized domains.
