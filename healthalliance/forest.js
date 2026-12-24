// Runs the trained random forest from HealthAlliance: 100 decision trees, each gives a number, the result is the average.
export function loadForest(buffer, { nodes, roots }) {
  const value = new Float32Array(buffer, 0, nodes);
  const right = new Uint16Array(buffer, nodes * 4, nodes);
  const cut = new Uint8Array(buffer, nodes * 6, nodes);
  const feature = new Int8Array(buffer, nodes * 7, nodes);
  /** patient = [age, diagnoses, medications, earlier stays, male ? 1 : 0] */
  const votes = (patient) => roots.map((root) => {
    let node = root;
    while (feature[node] >= 0) node = patient[feature[node]] <= cut[node] ? node + 1 : root + right[node];
    return value[node];
  });
  const predict = (patient) => votes(patient).reduce((a, b) => a + b, 0) / roots.length;
  return Object.assign(predict, { votes });      // votes: the answer of every single tree, for the 3D forest
}
export const band = (p) => (p < 0.3 ? 'LOW' : p < 0.6 ? 'MEDIUM' : 'HIGH');
