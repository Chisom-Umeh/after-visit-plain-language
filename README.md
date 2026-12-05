# After-Visit Plain Language

Paste a clinician's visit or discharge note; get back plain-language steps a patient can follow at home: what is wrong, each medicine (how much, when, how long), home care, tests ordered, "go to hospital now" danger signs, when to come back, and questions to ask the doctor. English (about a 6th-grade reading level) or Nigerian Pidgin (beta). Print or share. Nothing is stored.

Live demo: https://after-visit.pulcher.workers.dev (three fictional sample notes built in)

> Demo only, not medical advice. It rewrites what is already in the note and never adds medicines or doses. Do not paste real patient identifiers.

## How it works

- **Cloudflare Worker** (`src/index.js`) serves the page and one endpoint, `POST /api/explain`.
- **Workers AI** — `@cf/meta/llama-3.3-70b-instruct-fp8-fast` with a JSON-schema response format and a strict system prompt (use only what is in the note, expand clinical shorthand such as `tds`, `x 3/7`, `RV 4/52`, send anything unclear to "ask your doctor", refuse anything that is not a clinician's note).
- **Code-level guard rails** (`src/safety.js`), run after the model so safety does not depend on the model behaving:
  - *Dose guard*: every dose quantity in the output (mg, g, ml, tablets, units...) must appear on that medicine's own line in the note (1 g = 1000 mg is understood). Otherwise the field is replaced with "Not clear in your note - ask your doctor or pharmacist".
  - *Medicine grounding*: any medicine not found in the note is removed and turned into a question for the doctor.
  - *Missed-medicine check*: medicines written with a dosage form (Tab, Cap, Syr, Inj...) that the model left out are added back, flagged "ask how to take".
  - *Provenance*: each medicine card shows the exact line from the note it came from.
  - *Empty fields* are never left blank: they become "ask your doctor".
  - *Personal-data warning*: phone numbers, emails, hospital numbers are detected and the user is warned.
  - *Readability*: Flesch-Kincaid grade of the English output is computed and shown.
- **Privacy**: no database, KV, logs or analytics; `Cache-Control: no-store`; strict CSP; the note only lives for the length of the request.

## Run locally

```bash
npm run build                 # web/page.html -> src/page.js
npx wrangler dev --remote     # Workers AI needs --remote (Cloudflare account required)
npm test                      # unit tests for the safety guards
npx wrangler deploy
```

## Files

- `src/index.js` — Worker, prompt, schema, guard pipeline
- `src/safety.js` — dose guard, grounding, missed-medicine check, PII warning, readability
- `src/samples.js` — three fictional sample notes (malaria, new hypertension, post-appendicectomy wound care)
- `web/page.html` — single-page UI (English / Pidgin, print and share)
- `test/` — unit tests and a live smoke test (`node test/live.mjs all`)

## Limitations

- An AI model can still misphrase things; the guards target the highest-risk errors (invented doses/medicines, omissions), not every possible error.
- Pidgin output is beta and should be reviewed by fluent speakers.
- Built and tested only on the three fictional notes plus adversarial inputs; not clinically validated. Not a medical device.
- Depends on Cloudflare Workers AI availability.

Built by Chisom Umeh, final-year medical student, for SLAY HACKS 2026.
