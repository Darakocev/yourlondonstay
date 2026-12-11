// Version of the Booking Terms (date shown on /terms/). Guests accept it before paying; it is stored with each booking.
// When you change the terms: add the new date first in ACCEPTED_TERMS, and change TERMS in js/site-6.js to the same date.
export const TERMS_VERSION = "2026-12-10";
export const ACCEPTED_TERMS = [TERMS_VERSION];
export const termsOk = (v) => typeof v === "string" && ACCEPTED_TERMS.includes(v);
