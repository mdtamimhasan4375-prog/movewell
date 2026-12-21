# MoveWell Physio — Physiotherapy & Rehabilitation Centre

A complete, original fictional physiotherapy clinic website for Uttara, Dhaka.
Static HTML/CSS/JS, GitHub Pages compatible — no build step, no backend.

## Pages (19)
- `index.html` — hero, "What brings you in?" condition picker, featured treatments, first-visit steps, therapists, pricing preview, reviews, location, FAQ preview
- `services.html` — 18 treatments, search + category filter + sort (price/name/rating), save/wishlist
- `service.html?id=…` — treatment detail: price, duration, typical sessions, included items, recovery steps, who it's for, reviews, booking CTA
- `therapists.html` — 8 named physiotherapists, qualifications, specialty filter, book-with-therapist
- `book.html` — 4-step booking (treatment → therapist → real upcoming dates & conflict-aware time slots → patient details → confirmation with booking reference)
- `pricing.html` — session packs (5/10/20 with savings), memberships, interactive cost estimator
- `conditions.html` — symptom checker: body area + symptoms → suggested treatment with safe, non-diagnostic urgency guidance
- `exercises.html` — 14-exercise home library, filter by body area, mark done today, daily streak
- `classes.html` — 6 therapeutic group classes with weekly timetable
- `reviews.html` — filterable patient reviews + publish-your-own form
- `about.html`, `contact.html` (validated form), `faq.html`, `policies.html`
- `login.html`, `signup.html`, `forgot.html` (verification-code reset), `dashboard.html`
  (appointments cancel/reschedule, exercise progress, saved treatments, packs/orders, family members, profile)
- `checkout.html` — cart for packs/memberships, promo codes (MOVEWELL10, FIRSTSTEP, FAMILY15), order confirmation

## How it works
- All state lives in the visitor's browser (`localStorage`, `mw_` prefix): accounts, session,
  bookings, saved treatments, exercise progress/streak, cart, orders, family members, theme, messages.
- Passwords are stored only as a salted SHA-256 hash in that same browser storage — never plain
  text, never sent anywhere.
- Booking slots combine deterministic clinic occupancy with the visitor's own existing bookings,
  so a booked slot cannot be double-booked from the same browser.
- Dark/light theme toggle, phone-responsive layout, sticky mobile Call/Book bar, toast notifications,
  form validation on every form.
- Design: deep forest green + sage + warm lime, Sora/Inter type, arch-shaped photography.
- Photography: Pexels (free license), downloaded locally — see `images/SOURCES.md`.

## Run locally
Any static server works, e.g. `python3 -m http.server` in this folder, then open `index.html`.
