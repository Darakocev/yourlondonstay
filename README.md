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

## Legal pages, privacy and accessibility (December 2026)
| What | Where |
|---|---|
| Booking Terms & House Rules | `terms/index.html` |
| Cancellation & Refund Policy | `cancellation-policy/index.html` |
| Privacy Notice | `privacy/index.html` |
| Cookie Policy | `cookies/index.html` |
| Accessibility Statement | `accessibility/index.html` |
| Not-found page | `404.html` |

- The pages are plain HTML: edit the text directly and change the "Last updated" date at the top.
- If you change the Booking Terms, also change `TERMS` in `js/site-6.js` to the new version date. Guests must tick the terms box before paying, and the version is saved with each card (Stripe metadata) and crypto booking.
- Privacy choices: `js/consent.js` and `css/consent.css` (banner, Privacy settings, Google Maps only after consent). Website statistics (`js/site-2.js`) run without cookies under the PECR statistics exemption and stop as soon as a visitor objects or sends Global Privacy Control.
- `netlify/functions/retention.mjs` runs every day and deletes data when the periods in the Privacy Notice end. Change both together.
- Guest reviews from the website go to `/api/reviews` as "pending". Publish them in **/admin → Reviews** after checking the booking reference. Publish every genuine review, good or bad.
- Airbnb reviews: add every new review to `data/airbnb-reviews.json`, then run `python3 scripts/update_reviews.py`.
- Accessibility target: WCAG 2.2 AA. Check with axe-core or Lighthouse after design changes.
