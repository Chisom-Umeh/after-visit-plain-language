import assert from "node:assert";
import { unsupportedDoses, medicineGrounded, linesForMedicine, piiWarnings, fkGrade } from "../src/safety.js";
import { SAMPLES } from "../src/samples.js";
const mal = SAMPLES[0].note;
assert.deepStrictEqual(unsupportedDoses("Take 4 tablets twice a day", mal), []);
assert.deepStrictEqual(unsupportedDoses("1000 mg every 8 hours", mal), []); // 1g == 1000 mg
assert.deepStrictEqual(unsupportedDoses("Take 500 mg", mal), ["500 mg"]);
assert.deepStrictEqual(unsupportedDoses("1000mg daily", linesForMedicine("Vitamin C", mal)), ["1000mg"]); // per-medicine check
assert.deepStrictEqual(unsupportedDoses("4 tablets", linesForMedicine("Artemether-Lumefantrine", mal)), []);
assert.ok(medicineGrounded("Artemether-lumefantrine (Coartem)", mal));
assert.ok(!medicineGrounded("Chloroquine", mal));
assert.ok(piiWarnings("call 08031234567").length);
assert.ok(fkGrade("Take one tablet. Drink water. Rest at home.") < 6);
console.log("safety tests passed");
assert.ok(medicineGrounded("Vitamin C", mal));
console.log("abbrev ok");
import { prescribedNames } from "../src/safety.js";
console.log(SAMPLES.map(s=>prescribedNames(s.note)));
