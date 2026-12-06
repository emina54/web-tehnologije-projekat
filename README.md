# ScenarijPro

Web aplikacija za pisanje filmskih i pozorišnih scenarija, razvijena kao samostalni projekat iz predmeta **Web tehnologije** na Elektrotehničkom fakultetu Univerziteta u Sarajevu.

## Funkcionalnosti

- **Uređivač scenarija** koji automatski prepoznaje naslove scena (INT./EXT.), imena likova, dijaloge i scenske upute
- **Rad više korisnika** na istom scenariju, uz zaključavanje linije koju neko trenutno uređuje
- **Historija izmjena**: pamti se svaka promjena teksta
- **Preimenovanje likova** kroz cijeli scenarij
- **Kontrolne tačke**: spašavanje verzije scenarija i vraćanje na raniju verziju

## Tehnologije

- **Backend:** Node.js, Express (REST API)
- **Baza podataka:** MySQL, Sequelize ORM
- **Frontend:** HTML, CSS, JavaScript, AJAX i Fetch
- **Testiranje:** Mocha, Chai, Supertest, Sinon

## Struktura projekta

- `server.js` – Express server i REST API
- `baza.js` – konekcija na MySQL bazu
- `models/` – Sequelize modeli (Scenario, Line, Delta, Checkpoint)
- `html/` – stranice aplikacije (uređivač, pregled scenarija, postavke korisnika)
- `css/` – stilovi stranica
- `js/` – uređivač teksta, AJAX/Fetch pozivi i testovi

## Pokretanje

1. Instalirati [Node.js](https://nodejs.org) i MySQL.
2. U MySQL-u kreirati praznu bazu `wt26`. Tabele se kreiraju automatski pri prvom pokretanju servera.
3. U fajlu `baza.js` upisati korisničko ime, lozinku i port svoje MySQL baze (podrazumijevano je port `3307`).
4. U folderu projekta pokrenuti:

   ```bash
   npm install
   npm start
   ```

   Server se pokreće na `http://localhost:3000` i služi kao API za aplikaciju.
5. Dok server radi, otvoriti `html/writing.html` u pregledniku.

## Testovi

- **Testovi API-ja** (server mora biti pokrenut):

  ```bash
  npx mocha js/testS3.js
  ```

- **Testovi uređivača teksta i AJAX/Fetch poziva** pokreću se u pregledniku otvaranjem fajlova `js/test.html`, `js/tests3Ajax.html` i `js/tests3Fetch.html`.

## Autorica

Emina Hadžić
