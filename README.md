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

## Installatie in 6 stappen

**Begrippen:** *repo* = een map met je bestanden op GitHub. *GitHub Pages* = gratis website-hosting vanuit die repo. *Firebase* = Google-dienst met een gratis database (*Firestore*) en inlogdienst. *Spark* = het gratis abonnement van Firebase. *Commit* = een wijziging vastleggen op GitHub. *Console* = de website waar je Firebase beheert.

Je hebt nodig: een computer, een GitHub-account (gratis), een Google-account (gratis) en Kladblok (Windows) of een andere teksteditor. Node.js is niet nodig.

### Kan de repo privé zijn?
Met een gratis GitHub-account: **nee**. Gratis GitHub Pages werkt alleen vanuit een **publieke** repo. Een privé-repo met Pages vraagt een betaald plan, en zelfs dan is de **website** voor iedereen met de link bereikbaar (alleen GitHub Enterprise Cloud kan een site echt afschermen).

Is de publieke repo een probleem? Meestal niet:
- Je **voortgang** staat niet in de repo, maar in Firestore, en is alleen toegankelijk met jouw herstelcode van 20 tekens.
- De `apiKey` in `config.js` is bij Firebase **geen wachtwoord**; de beveiliging zit in `firestore.rules`. Wil je extra zekerheid: Google Cloud Console > APIs & Services > Credentials > je "Browser key" > *Website restrictions* > voeg `mrblackgun.github.io/*` toe.
- Publiek zijn dus alleen de lessen en de programmacode. Zet er nooit iets persoonlijks in (wachtwoorden, je herstelcode).

Wil je de bestanden zelf toch privé houden? Dan kan de broncode in een privé-repo of lokaal blijven en de site op Firebase Hosting staan (ook gratis op Spark). De site is dan nog steeds publiek bereikbaar. Dat is een andere installatie; zeg het als je dat wilt.

### 1. GitHub-account en repo maken
1. Heb je nog geen account: ga naar **github.com > Sign up** (e-mailadres, wachtwoord, gebruikersnaam; hier is dat `MrBlackgun`). Bevestig je e-mailadres via de mail die je krijgt.
2. Log in. Klik rechtsboven op het **+** en kies **New repository**.
3. Vul in: *Repository name* `taalplatform` (precies zo, want die naam staat in het webadres), *Public* aangevinkt, en laat de rest leeg (dus geen README, geen .gitignore, geen licentie). Klik **Create repository**.
4. Je ziet een lege pagina. Klik op de link **uploading an existing file**.
5. Pak de zip uit op je pc. Open de uitgepakte map `taalplatform` en selecteer **alles wat erin zit** (Ctrl+A). Sleep dat in het uploadvenster in je browser. Je sleept dus de *inhoud* van de map, niet de map zelf. Controleer in de lijst dat je de mappen `lessons`, `icons`, `vendor`, `src` en `tools` ziet staan.
6. Onderaan: omschrijving `eerste versie`, kies **Commit directly to the main branch**, klik **Commit changes**.

Lukt het slepen van mappen niet (een browser die geen mappen accepteert)? Installeer dan **GitHub Desktop** (desktop.github.com), kies *File > Clone repository*, kies `taalplatform`, kopieer de bestanden in de map die het maakt, en klik *Commit to main* en *Push origin*. Dat is ook de aanbevolen manier voor latere updates en voor de audio.

### 2. GitHub Pages aanzetten
1. In je repo: **Settings** (tabblad rechtsboven) > links **Pages**.
2. Bij *Build and deployment*: *Source* = **Deploy from a branch**. Bij *Branch* kies je **main** en de map **/ (root)**. Klik **Save**.
3. Wacht 1 à 2 minuten en ververs de pagina. Bovenaan staat dan *Your site is live at https://mrblackgun.github.io/taalplatform/*. Open die link: de app moet verschijnen (nog zonder synchronisatie).

### 3. Firebase-project maken
1. Ga naar **console.firebase.google.com** en log in met je Google-account.
2. Klik **Create a project** (of *Add project*). Naam: `taalplatform`. Het ID dat Google eronder toont (bijvoorbeeld `taalplatform-a1b2c`) is je **projectId**; je hebt het zo nodig.
3. *Google Analytics* mag **uit**. Klik **Create project** en wacht tot het klaar is.
4. Het abonnement staat automatisch op **Spark** (gratis). Klik nooit op *Upgrade* en kies nooit Blaze: dat vraagt een betaalkaart.

### 4. Web-app registreren en `config.js` invullen
1. Op de startpagina van je project klik je op het icoon **`</>`** (*Web*). Staat het er niet, ga dan naar het **tandwiel > Project settings** en scrol naar *Your apps*.
2. *App nickname*: `taalplatform`. Laat **Also set up Firebase Hosting** **uit**. Klik **Register app**.
3. Je ziet nu een blok code met `const firebaseConfig = { ... }`. Daarin staan vier waarden die je nodig hebt (de rest van het blok negeer je):

| In Firebase | Voorbeeld | Betekenis |
|---|---|---|
| `apiKey` | `AIzaSyB...` | Herkenning van je app bij Google. Geen wachtwoord. |
| `authDomain` | `taalplatform-a1b2c.firebaseapp.com` | Adres van de inlogdienst |
| `projectId` | `taalplatform-a1b2c` | Naam van je project |
| `appId` | `1:123456789:web:abc123` | Naam van je app binnen het project |

4. **`config.js` aanpassen op je pc.** Open `config.js` met Kladblok (rechtermuisknop > *Openen met* > Kladblok). Zoek deze regel:
   ```js
   firebase:{apiKey:"",authDomain:"",projectId:"",appId:""}
   ```
   Plak je waarden tussen de aanhalingstekens, zonder spaties, zodat het er zo uitziet (met je eigen waarden):
   ```js
   firebase:{apiKey:"AIzaSyB...",authDomain:"taalplatform-a1b2c.firebaseapp.com",projectId:"taalplatform-a1b2c",appId:"1:123456789:web:abc123"}
   ```
   Let op: de aanhalingstekens `"` moeten gewone rechte tekens blijven, en elke waarde moet tussen `"` staan met een komma ertussen (geen komma achter de laatste).
5. Verhoog hierboven in dezelfde regel `version:"0.3.1"` naar bijvoorbeeld `"0.3.2"`. Dat getal is wat de app vertelt dat er iets nieuws is. Verhoog hem bij **elke** wijziging.
6. Wat de andere regels in `config.js` doen, voor het geval je er ooit in kijkt:

| Instelling | Standaard | Betekenis |
|---|---|---|
| `version` | `0.3.1` | Versienummer; bij een nieuw nummer toont de app "Nieuwe versie beschikbaar" |
| `backend` | `"firebase"` | `"firebase"` = synchroniseren via Firestore; `"local"` = alleen op dit apparaat; `"fake"` = demo |
| `storageKey` | `"taalplatform"` | Naam van de opslag in je browser. Niet wijzigen, anders lijkt je voortgang weg |
| `audioExt` | `"mp3"` | Bestandstype van de stemmen |
| `audioKbps` | `32` | Kwaliteit van de mp3's; moet gelijk zijn aan `KBPS` in `tools/generate_audio.py` |
| `firebase` | je vier waarden | Verbinding met je Firebase-project |

7. Sla `config.js` op en zet hem op GitHub: open in je repo het bestand `config.js`, klik op het **potlood** (*Edit this file*), vervang de inhoud door je aangepaste tekst (alles selecteren, plakken) en klik **Commit changes**. Met GitHub Desktop kopieer je het bestand gewoon over het oude heen en doe je *Commit* en *Push*.

### 5. Anoniem inloggen aanzetten
1. In de Firebase-console, links: **Build > Authentication**. Klik **Get started**.
2. Tabblad **Sign-in method** > kies **Anonymous** > zet **Enable** aan > **Save**. Anoniem betekent: de app logt je in zonder e-mail of wachtwoord; je herstelcode is je enige sleutel.
3. Tabblad **Settings** > **Authorized domains** > **Add domain** > vul `mrblackgun.github.io` in (zonder `https://` en zonder pad) > **Add**.

### 6. Database en regels
1. Links: **Build > Firestore Database > Create database**.
2. *Database ID* laat je op `(default)`. Kies een **Europese locatie** (`eur3` of `europe-west4`; dat kun je later niet meer wijzigen). Kies **Start in production mode** en klik **Create**.
3. Tabblad **Rules**. Selecteer alle tekst (Ctrl+A), verwijder die, open `firestore.rules` uit je map in Kladblok, kopieer de **volledige** inhoud en plak die in het venster. Klik **Publish**. Bovenaan zie je een melding dat de regels zijn gepubliceerd.

### Controleren
1. Open `https://mrblackgun.github.io/taalplatform/` (op je pc of op je iPhone in **Safari**). Bij een update: sluit de app helemaal en open hem opnieuw; je ziet "Nieuwe versie beschikbaar" en tikt op **Vernieuwen**.
2. Ga naar **Instellingen > Test verbinding**. Die test stap voor stap: config, inloggen, database lezen en schrijven, en zegt in het Nederlands wat je nog moet doen, met het stapnummer van deze README. Pas als je daar *Alles werkt* ziet, is stap 1 t/m 6 gelukt.
3. Onder het menu staat dan "Gesynchroniseerd hh:mm". In **Instellingen > Herstelcode** zie je je code.
4. Op een tweede apparaat open je de link met `?join=<code>` (of gebruik de QR-code / WhatsApp-knop) en kies **Koppel**.
5. Op de iPhone installeren: **Safari > Deel-knop > Zet op beginscherm**. Let op: de app op het beginscherm heeft een aparte opslag; koppel hem dus ook met je herstelcode (Instellingen > Koppel).

### Als iets niet werkt
| Melding in *Test verbinding* | Oorzaak en oplossing |
|---|---|
| "config.js heeft nog geen Firebase-gegevens" | Stap 4 nog niet gedaan, of het bestand op GitHub is nog het oude. Controleer de datum van `config.js` in je repo. |
| "apiKey in config.js klopt niet" | Waarde onvolledig of verkeerd gekopieerd. Kopieer opnieuw uit *Project settings > Your apps*. |
| "Anoniem inloggen staat nog niet aan" | Stap 5.2. |
| "Authorized domains" | Stap 5.3; schrijf het domein precies als `mrblackgun.github.io`. |
| "Firestore-database bestaat nog niet" | Stap 6.1 en 6.2. |
| "Firestore weigert dit" / `permission-denied` | De regels zijn niet gepubliceerd of niet volledig geplakt (stap 6.3). |
| De pagina laat de oude versie zien | Wacht 1 à 2 minuten na het committen, sluit de app helemaal en open hem opnieuw. Op een pc: Ctrl+F5. |
| De pagina geeft "404" | Pages staat nog niet aan of de repo is niet publiek (stap 2). |

## Audio (stemmen) maken, eenmalig

De app werkt zonder audio (dan hoor je de stem van je telefoon). Voor de vier AI-stemmen (irina, denis, dmitri, ruslan) en een Nederlandse stem voor de Autostand maak je mp3-bestanden met Piper. Dat draait op je eigen pc en kost niets.

**Wat je krijgt:** nu ongeveer 2.850 kleine bestanden, samen ongeveer 15 MB. Na alle 24 A1-weken ongeveer 36 MB en 7.000 bestanden; tot B1 ruim onder de 110 MB. GitHub Pages heeft ruim 1 GB, dus dat past ruim.

**Stappen (Windows):**
1. Installeer **Python 3.12** van python.org. Vink bij de installatie **Add python.exe to PATH** aan. (Nieuwere Python-versies hebben soms nog geen onderdelen voor Piper.)
2. Pak de repo uit in een map, bijvoorbeeld `C:\taalplatform`. Open in die map een terminal: typ `cmd` in de adresbalk van de Verkenner en druk op Enter.
3. Maak een eigen Python-omgeving en installeer Piper en de mp3-maker (eenmalig):
   ```
   python -m venv .venv
   .venv\Scripts\activate
   pip install piper-tts lameenc
   ```
   `venv` = een afgesloten map met alleen de onderdelen voor dit project. `pip install` = onderdelen ophalen.
4. Luister eerst naar proefjes (haalt eenmalig de stemmen op, ongeveer 60 MB per stem):
   ```
   python tools\generate_audio.py --sample
   ```
   Open daarna de bestanden in `tools\sample\`. Een stem die je niet bevalt, laat je weg met `--stems` (zie hieronder).
5. Maak alles. Dit duurt ongeveer 20 tot 60 minuten. Stoppen met Ctrl+C mag; opnieuw starten gaat verder waar het bleef:
   ```
   python tools\generate_audio.py
   ```
   Alleen bepaalde stemmen: `python tools\generate_audio.py --stems irina nl`. Controleren: `python tools\generate_audio.py --check`.
6. Zet de map `audio` in je repo. Een gewone upload via de website accepteert maar 100 bestanden tegelijk, dus gebruik **GitHub Desktop** (desktop.github.com): kies **File > Clone repository** voor `taalplatform`, kopieer de map `audio` erin, schrijf onderaan een korte omschrijving, klik **Commit to main** en daarna **Push origin**.
7. Verhoog `version` in `config.js`. Na een minuut vindt de app de stemmen zelf (Instellingen > Stem).

**Na nieuwe lessen:** draai `npm run texts` (maakt `tools/texts.json` opnieuw; `npm run check` waarschuwt als je dat vergeet) en daarna weer `python tools\generate_audio.py`. Alleen de nieuwe bestanden worden gemaakt. Zonder Node.js: vraag mij om de nieuwe `texts.json`.

Een ontbrekend bestand is geen probleem: de app valt dan terug op de stem van je telefoon.

## Autostand (alleen luisteren)

Tab **Auto**. Thuis op wifi: kies wat je wilt horen en hoe lang, tik op **Audio offline bewaren > Voor de Autostand** (laat de app open tot het klaar is) en daarna op **Maak playlist klaar**. In de auto tik je één keer op **Start**. Je hoort: woord, Nederlandse vertaling, woord nog eens, voorbeeldzin, met pauzes om na te zeggen. Verder bedien je alleen met de knoppen op je stuur, Bluetooth of koptelefoon (vorige/volgende werkt per woord).

Hoe het werkt: alle stukjes plakt de app aan elkaar tot één lang audiobestand. Eén lang bestand blijft doorspelen als het scherm uitgaat; losse bestanden achter elkaar worden op een iPhone vaak stilgezet. De audio bewaart de app zelf (zie `audio-store.js`); de service worker blijft audio doorsturen naar het netwerk, zodat de Range-verzoeken van de iPhone geen kans hebben om mis te gaan.

Eerste keer testen op je iPhone, voordat je erop rekent: (1) vliegtuigstand aan, playlist maken en afspelen; (2) scherm vergrendelen en kijken of het doorspeelt; (3) doe (2) zowel in de app vanaf het beginscherm als in Safari. Speelt de app vanaf het beginscherm niet door bij een vergrendeld scherm, gebruik dan Safari voor de Autostand.

## Uitnodigen en koppelen

In Instellingen: **Kopieer code**, **Deel...**, **Deel via WhatsApp** of **Toon QR-code** (de QR-bibliotheek laadt pas als je erop tikt). Let op: een app op het beginscherm van een iPhone heeft een andere opslag dan Safari. Opent de ander de link of QR-code in Safari, dan koppelt Safari. Wil die persoon de app vanaf het beginscherm gebruiken, dan opent hij die app, gaat naar Instellingen en plakt de herstelcode bij **Koppel**.

## Badge

Instellingen > **Badge aanzetten**. Het icoon toont het aantal taken van vandaag dat nog niet is afgevinkt. Op iPhone werkt het alleen voor een app op het beginscherm (iOS 16.4 of nieuwer) en na toestemming voor meldingen; er worden geen meldingen verstuurd. Zonder eigen server kan de telefoon de badge alleen aanpassen terwijl de app draait: hij klopt dus op het moment dat je de app verlaat, en een nieuwe dag toont pas een getal zodra je de app opent.

## Werken met de app

- Elke wijziging in een bestand: `version` in `config.js` ophogen, anders ziet je telefoon de nieuwe versie niet.
- Nieuw bestand toegevoegd? Zet het in `index.html` én in de lijst `FILES` in `sw.js`.
- `?demo` achter de link toont demodata en nep-Firebase, los van je echte voortgang.
- Wijziging eerst bekijken? `npm run preview` maakt `preview.html` (alles in één bestand, altijd met demodata). Open dat in je browser voordat je iets uploadt.
- Zonder Firebase-gegevens in `config.js` werkt de app gewoon, maar alleen lokaal op dat apparaat.

## Alleen als je de Firebase-bibliotheek wilt vernieuwen (meestal niet nodig)
Op een computer met Node.js: `npm install` en dan `npm run build`; dat maakt `vendor/firebase.js` opnieuw. `npm run check` controleert of alle bestanden kloppen.

## Beperkingen
- Audio die niet is gegenereerd, speelt met de stem van je telefoon. Eigen woorden die je zelf toevoegt hebben geen opgenomen audio.
- Wie jouw herstelcode kent, kan je voortgang lezen en overschrijven. Deel hem dus alleen met mensen die je vertrouwt.
- Back-ups bij conflicten blijven staan in Firestore; ze zijn klein en komen zelden voor.
