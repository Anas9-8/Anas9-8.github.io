// Six invented patients who go home today. The first five numbers are what the model gets, the rest is entered by the staff.
export const PATIENTS = [
  { id: 'A', name: ['Frau A.', 'Ms A.'], age: 78, diag: 9, med: 22, stays: 6, male: 0, medicines: 8, complex: true, care: true },
  { id: 'B', name: ['Herr B.', 'Mr B.'], age: 45, diag: 4, med: 8, stays: 0, male: 1, medicines: 2, complex: false, care: false },
  { id: 'C', name: ['Frau C.', 'Ms C.'], age: 66, diag: 9, med: 17, stays: 2, male: 0, medicines: 5, complex: false, care: false },
  { id: 'D', name: ['Herr D.', 'Mr D.'], age: 82, diag: 9, med: 14, stays: 1, male: 1, medicines: 6, complex: true, care: true },
  { id: 'E', name: ['Frau E.', 'Ms E.'], age: 34, diag: 3, med: 6, stays: 0, male: 0, medicines: 1, complex: false, care: false },
  { id: 'F', name: ['Herr F.', 'Mr F.'], age: 71, diag: 8, med: 25, stays: 3, male: 1, medicines: 7, complex: false, care: false },
];
export const features = (p) => [p.age, p.diag, p.med, p.stays, p.male];
