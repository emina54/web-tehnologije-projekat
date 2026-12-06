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
- **Testiranje:** Mocha, Chai, Supertest

## Pokretanje

1. Instalirati [Node.js](https://nodejs.org) i MySQL.
2. U fajlu `baza.js` upisati podatke za svoju MySQL bazu.
3. U folderu projekta pokrenuti:

   npm install
   npm start

4. Otvoriti aplikaciju u pregledniku na adresi `http://localhost:3000`.

## Autorica

Emina Hadžić
