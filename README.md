# Koppel – webbplats

Startsidan för Koppel: appen för allt kring livet med hund, med gratis promenadvänner och betygsatta hundvakter. Sverige först, lansering 2027.

Sidan är en enda statisk HTML-fil utan byggsteg och publiceras med GitHub Pages från grenen `main`.

## Innehåll

| Sökväg | Vad |
| --- | --- |
| `index.html` | Hela sidan: stilar inline, ett litet skript för kölistan |
| `assets/screens/` | Skärmbilder från app-prototypen (14 st) |
| `assets/fonts/` | Figtree, självhostad (SIL Open Font License, se `OFL-LICENSE.txt`) |
| `assets/favicon.svg` | Ikon |
| `.nojekyll` | Säger åt GitHub Pages att inte köra Jekyll |

Typsnittet ligger lokalt i stället för att hämtas från Google Fonts, så att besökarnas IP-adresser inte skickas till Google (GDPR).

## Innan sidan delas

- [ ] Fyll i platshållarna: `[BOLAGSNAMN AB]`, `[ORG.NR]`, `[E-POST]`, `[PRIS]`, `[AVGIFT]`
- [ ] Koppla kölistan till ett e-postverktyg (till exempel Brevo eller Mailchimp). I dag visar formuläret bara ett tack och sparar ingenting. Se `TODO` i skriptet längst ned i `index.html`.
- [ ] Lägg till integritetspolicy och tillgänglighetsredogörelse (länkarna i sidfoten pekar på `#`)
- [ ] Byt namnet Koppel om varumärkeskontrollen (PRV/EUIPO) visar att det är upptaget
- [ ] Egen domän: lägg en `CNAME`-fil i roten och peka DNS mot GitHub Pages

## Lokalt

Öppna `index.html` direkt i webbläsaren, eller kör `python3 -m http.server` i mappen och gå till http://localhost:8000.

## Källa

Designen kommer från Koppel-webbplatsen på Claudes designyta. Siffrorna om hundar i Sverige kommer från Jordbruksverket via Konsumentguiden (2024).
