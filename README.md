# After-Visit Plain Language

Paste a clinician's visit or discharge note and get back plain-language steps a patient can follow at home: what is wrong, each medicine (how much, when, how long), home care, tests ordered, "go to hospital now" danger signs, when to come back, and questions to ask the doctor. English (about a 6th-grade reading level) or Nigerian Pidgin (beta). Print or share. Nothing is stored.

**Live demo:** [https://after-visit.pulcher.workers.dev](https://after-visit.pulcher.workers.dev) — three fictional sample notes are built in. No sign-in needed.

## Disclaimer

This is a demo, not medical advice, and it is not a medical device. It only rewrites what is already in a note written by a doctor or nurse. It never adds medicines or doses. If anything is unclear, ask a doctor, nurse or pharmacist. If you feel very unwell, go to the nearest hospital now.

Do not paste real names, phone numbers, hospital numbers or other patient identifiers. Notes are not saved or logged.

Built and tested only on fictional sample notes and adversarial inputs. Not clinically validated. Pidgin output is a beta feature.

## Setup

You need Node.js 18 or later and a Cloudflare account with [Workers AI](https://developers.cloudflare.com/workers-ai/) enabled.

```bash
git clone https://github.com/Chisom-Umeh/after-visit-plain-language.git
cd after-visit-plain-language
npx wrangler login
npm run build                 # copies web/page.html into src/page.js
npx wrangler dev --remote     # Workers AI needs --remote; then open the URL wrangler prints
npm test                      # unit tests for the safety guards
npx wrangler deploy           # publishes to a workers.dev URL
```

A live smoke test against the deployed demo:

```bash
node test/live.mjs all
```

## How it works

- A **Cloudflare Worker** (`src/index.js`) serves the page and one endpoint, `POST /api/explain`.
- **Workers AI** uses `@cf/meta/llama-3.3-70b-instruct-fp8-fast` with a JSON-schema response format and a strict system prompt: use only what is in the note, expand clinical shorthand such as `tds`, `x 3/7` and `RV 4/52`, send anything unclear to "ask your doctor", and refuse anything that is not a clinician's note.
- **Code-level guard rails** (`src/safety.js`) run after the model, so safety does not depend on the model behaving:
  - *Dose guard*: every dose quantity in the output (mg, g, ml, tablets, units) must appear on that medicine's own line in the note (1 g = 1000 mg is understood). Otherwise the field is replaced with "Not clear in your note — ask your doctor or pharmacist".
  - *Medicine grounding*: any medicine not found in the note is removed and turned into a question for the doctor.
  - *Missed-medicine check*: medicines written with a dosage form (Tab, Cap, Syr, Inj) that the model left out are added back and flagged "ask how to take".
  - *Provenance*: each medicine card shows the exact line from the note it came from.
  - *Empty fields* are never left blank: they become "ask your doctor".
  - *Personal-data warning*: phone numbers, emails and hospital numbers are detected and the user is warned.
  - *Readability*: a Flesch–Kincaid grade of the English output is computed and shown.
- **Privacy**: no database, KV store, logs or analytics; `Cache-Control: no-store`; a strict content security policy; the note only lives for the length of the request.

## Files

- `src/index.js` — Worker, prompt, schema and guard pipeline
- `src/safety.js` — dose guard, grounding, missed-medicine check, personal-data warning, readability
- `src/samples.js` — three fictional sample notes (malaria, new hypertension, post-appendicectomy wound care)
- `web/page.html` — single-page interface (English / Pidgin, print and share)
- `test/` — unit tests and a live smoke test

## Limitations

- An AI model can still misphrase things. The guards target the highest-risk errors (invented doses or medicines, and omitted medicines), not every possible error.
- Pidgin output is beta and should be reviewed by fluent speakers.
- Depends on Cloudflare Workers AI being available.

Built by Chisom Umeh, final-year medical student, for [SLAY HACKS 2026](https://slayy-hacks.devpost.com/).
