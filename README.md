# YourLondonStay – Admin panel za ceni

Admin panel na `yourlondonstay.com/admin` kade se najavuvate so lozinka i gi menuvate cenite za sekoj den, mesec i godina.

## Što sodrži
| Fajl | Namena |
|---|---|
| `admin/index.html` | Admin panel (kalendar, najava, standardni ceni po den od nedelata, doplata za 3–4 gosti, zatvoreni denovi, min. prestoj, +/- %) |
| `netlify/functions/prices.mjs` | API: GET = javni ceni, PUT = zacuvuvanje (samo so lozinka). Podatocite se vo Netlify Blobs |
| `assets/pricing.js` | Pomošna skripta za booking stranicata: `YLSPricing.load()` → `nightly(datum, gosti)` i `quote(checkIn, checkOut, gosti)` |
| `package.json` | Zavisnost `@netlify/blobs` |

## Postavuvanje (5 minuti)
1. Kopirajte gi fajlovite vo root na postoečkiot projekt na sajtot (pokraj `index.html`). Ništo postoečko ne se prebrišuva.
2. Netlify → Site configuration → Environment variables → dodadete `ADMIN_PASSWORD` = silna lozinka (min. 16 znaci). Nikogaš ne ja stavajte vo kodot.
3. Deploy. Otvorete `https://yourlondonstay.com/admin/`.
4. Na booking stranicata zamenete gi fiksnite £125 / £152 so:
   ```html
   <script src="/assets/pricing.js"></script>
   <script>
     YLSPricing.load().then(P => {
       const q = P.quote("2027-01-13", "2027-01-16", 2); // q.total, q.nights, q.ok
     });
   </script>
   ```

## Kako raboti cenata
- Cena za 1–2 gosti = rachno postavena cena za toj den, ako ja ima; inaku standardnata cena za denot od nedelata.
- 3 i 4 gosti = cena + doplata × (gosti − 2).
- Zatvoren den = ne moze da se rezervira. Min. prestoj se proveruva na denot na doagjanje.

## Bezbednost
- Lozinkata se proveruva na serverot (timing-safe), ne vo prelistuvačot.
- `/admin` ima `noindex`, Google ne go prikazuva.
- Ako Lodgify ostane glaven kanal za ceni, odlučete koj sistem e "izvorot na vistina" za da nema dvojni ceni.
