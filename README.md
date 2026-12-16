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

## Admin dashboard (`/admin`)
Login: user **Admin** (password stored only as a scrypt hash in `netlify/lib/admin-auth.mjs`; set `ADMIN_PASSWORD_HASH` in Netlify to change it).
Sections: **Bookings** (Stripe bookings, confirmation-email and special-request status), **Prices** (calendar → `/api/prices`, used by the website and by Stripe/crypto checkout), **Analytics** (live visitors, journey per visit, 5% reminder log). Full report: `/admin/stats.html`.

| File | Purpose |
|---|---|
| `admin/index.html` | Dashboard UI |
| `netlify/functions/admin.mjs` | Admin API `/api/admin/*` (token login, 5 wrong tries → 15 min lock) |
| `netlify/functions/prices.mjs` | Public prices for the calendar |
| `netlify/functions/lead.mjs` | Saves enquiry email only when “email me a 5% code” is ticked |
| `netlify/functions/reminders.mjs` | Hourly: 3 days after the enquiry, no booking → code `STAY5-XXXXXX`, 5%, 24 h, single use |
| `netlify/functions/unsubscribe.mjs` | Unsubscribe link in the email |

Netlify environment variables for the reminder email: `RESEND_API_KEY` (free plan at resend.com, verify the yourlondonstay.com domain) and `MAIL_FROM` (e.g. `Your London Stay <stay@yourlondonstay.com>`). Without them no email is sent.

## Automatic guest welcome email
Right after a booking (card or crypto) the guest gets an email from 4yourlondonstay@gmail.com with the booking reference,
dates, the full address and two PDFs attached (Welcome Pack, How to get here). The address and the PDFs are never stored in
this public repository. Setup:
1. Google account 4yourlondonstay@gmail.com → Security → 2-Step Verification ON → App passwords → create one.
2. Netlify → Environment variables: `GMAIL_APP_PASSWORD` = that app password, `GUEST_ADDRESS` = full street address → redeploy.
3. /admin → Guest emails → upload the two PDFs.
4. /admin → Guest emails → "Send a test email".
Without `GMAIL_APP_PASSWORD` nothing changes: guests get the short FormSubmit confirmation as before.

## Translated pages (/es/ /fr/ /de/ /pt/ /ru/ /zh/ /ja/ /ar/ /hi/ /id/)
English `index.html` is the source. Translations live in `i18n/<lang>.json`; short texts written by the booking scripts are in `js/ui-i18n.js`.
After any change to `index.html`: `python3 scripts/i18n.py extract` (lists new/changed strings in `i18n/en.json`), add their
translations to each `i18n/<lang>.json`, then `python3 scripts/i18n.py build` (rewrites every `/<lang>/index.html`, hreflang links and `sitemap.xml`).
Untranslated strings fall back to English. All other languages use Google Translate from the language button.
