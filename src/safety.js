// Safety + grounding checks run AFTER the model, in plain code, so they do not
// depend on the model behaving.

const UNIT_ALIASES = [
  [/\b(tablets?|tabs?)\b/g, "tab"],
  [/\b(capsules?|caps?)\b/g, "cap"],
  [/\b(milligrams?|mgs)\b/g, "mg"],
  [/\b(micrograms?|mcg|µg|ug)\b/g, "mcg"],
  [/\b(millilit(re|er)s?|mls)\b/g, "ml"],
  [/\b(grams?|gm)\b/g, "g"],
  [/\b(units?|iu)\b/g, "unit"],
  [/\b(puffs?)\b/g, "puff"],
  [/\b(drops?)\b/g, "drop"],
];

export function normalise(s) {
  let t = String(s || "").toLowerCase();
  for (const [re, rep] of UNIT_ALIASES) t = t.replace(re, rep);
  return t.replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, " ").trim();
}

// Unit -> equivalent grams, so "1g" in the note and "1000 mg" in the output match.
const TO_MG = { mg: 1, g: 1000, mcg: 0.001 };
const DOSE_RE = /(\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?)\s*(mg|mcg|g|ml|unit|tab|cap|puff|drop)\b/g;

export function extractDoses(text) {
  const out = [];
  const t = normalise(text);
  let m;
  DOSE_RE.lastIndex = 0;
  while ((m = DOSE_RE.exec(t))) {
    const num = m[1].replace(/\s+/g, "");
    const unit = m[2];
    out.push({ raw: m[0], num, unit, canon: canonDose(num, unit) });
  }
  return out;
}

function canonDose(num, unit) {
  if (TO_MG[unit] && !num.includes("/")) return (parseFloat(num) * TO_MG[unit]).toString() + "mg";
  return num + unit;
}

// Every dose quantity in a generated string must also appear in the source note.
export function unsupportedDoses(generated, sourceNote) {
  const src = new Set(extractDoses(sourceNote).map((d) => d.canon));
  return extractDoses(generated).filter((d) => !src.has(d.canon)).map((d) => d.raw);
}

// A medicine is "grounded" if a word of 4+ letters from its name appears in the note.
export function medicineGrounded(name, sourceNote) {
  const src = normalise(sourceNote);
  const words = normalise(name).split(/[^a-z]+/).filter((w) => w.length >= 3);
  const skip = new Set(["tablet", "tab", "capsule", "cap", "syrup", "injection", "inj", "cream", "and", "the", "for"]);
  const useful = words.filter((w) => !skip.has(w));
  if (useful.length === 0) return false;
  return useful.some((w) => wordInText(w, src));
}

// The note lines that mention this medicine, so a dose is checked against
// the medicine's own line rather than anywhere in the note.
export function linesForMedicine(name, sourceNote) {
  const words = normalise(name).split(/[^a-z]+/).filter((w) => w.length >= 3)
    .filter((w) => !["tablet", "tab", "capsule", "cap", "syrup", "injection", "inj", "cream", "and", "the", "for"].includes(w));
  const lines = String(sourceNote).split(/\n/).filter((l) => {
    const n = normalise(l);
    return words.some((w) => wordInText(w, n));
  });
  return lines.join("\n");
}

// Match a medicine word, or a common 3-letter abbreviation of it ("Vit" for Vitamin).
function wordInText(w, text) {
  if (text.includes(w.slice(0, Math.min(w.length, 6)))) return true;
  return new RegExp("\\b" + w.slice(0, 3) + "\\b").test(text);
}

// Very rough check for identifiers people should not paste into a public demo.
export function piiWarnings(note) {
  const w = [];
  if (/(\+?234|\b0)[789][01]\d{8}\b/.test(note.replace(/[\s-]/g, ""))) w.push("a phone number");
  if (/\b(hosp(ital)?\s*no|folder\s*no|mrn|hospital number)\b/i.test(note)) w.push("a hospital/folder number");
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(note)) w.push("an email address");
  if (/\b\d{11}\b/.test(note)) w.push("an 11-digit number (possible NIN or phone)");
  return w;
}

// Flesch-Kincaid grade level, so we can show how readable the output is.
export function fkGrade(text) {
  const sentences = Math.max(1, (text.match(/[.!?]+(\s|$)/g) || []).length);
  const words = text.match(/[A-Za-z']+/g) || [];
  if (words.length === 0) return null;
  const syll = words.reduce((n, w) => n + syllables(w), 0);
  const g = 0.39 * (words.length / sentences) + 11.8 * (syll / words.length) - 15.59;
  return Math.max(0, Math.round(g * 10) / 10);
}
function syllables(word) {
  let w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const m = w.match(/[aeiouy]{1,2}/g);
  return m ? m.length : 1;
}

// Medicine names a clinician wrote with a dosage-form prefix (Tab, Cap, Syr, Inj...).
// Used to catch medicines the model left out.
export function prescribedNames(note) {
  const re = /\b(?:tabs?|caps?|syr(?:up)?|inj|susp|oint|cream|gtt|neb)\.?\s+([A-Za-z][A-Za-z-]{2,}(?:\s+[A-Z][a-z]+)?)/gi;
  const names = new Set();
  let m;
  while ((m = re.exec(note))) if (/^[A-Z]/.test(m[1])) names.add(m[1].trim());
  return [...names];
}
