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
