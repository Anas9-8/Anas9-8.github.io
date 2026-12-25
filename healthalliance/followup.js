// The same rules as src/followup.py. tests/followup.test.mjs compares both with the same cases.
export const STEPS = {
  plan: ['Bedarf prüfen, Entlassplan schreiben', 'Assess needs, write the discharge plan', '§ 3 (2)'],
  letter: ['Entlassbrief mit Telefonnummer mitgeben', 'Hand over the letter with a phone number', '§ 3 (7)'],
  medication_plan: ['Medikationsplan mitgeben', 'Hand over a medication plan', '§ 7 (3)'],
  appointment: ['Frühen Termin beim Arzt ausmachen', 'Arrange an early doctor’s appointment', '§ 8 (4)'],
  care_service: ['Pflegedienst Bescheid geben', 'Tell the care service', '§ 8 (2)'],
};
export const MEDICATION_PLAN_FROM = 3;

/** The required steps for one patient. The score of the model is deliberately not an input. */
export const requiredSteps = (medicines, complexNeed, homeCare) =>
  ['plan', 'letter', medicines >= MEDICATION_PLAN_FROM && 'medication_plan', complexNeed && 'appointment', homeCare && 'care_service'].filter(Boolean);

/** All patients, highest score first, and whether a call still fits into the capacity. */
export const orderCalls = (scores, capacity) =>
  Object.keys(scores).sort((a, b) => scores[b] - scores[a] || (a < b ? -1 : 1)).map((id, position) => [id, position < capacity]);
