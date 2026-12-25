// The built-in protocol: a plasmid miniprep. Amounts, times and order come from the handbook of the manufacturer, the sentences are my own.
const PDF = 'https://www.qiagen.com/en-us/resources/download/kithandbookandprotocol/hb-1206-006-hb-qiaprep-miniprep-0320-ww';
export const QUELLE = { name: 'QIAGEN, QIAprep Miniprep Handbook', ausgabe: ['Dezember 2020, HB-1206-007', 'December 2020, HB-1206-007'], seite: (n) => `${PDF}#page=${n}` };

/** The six parts of the procedure: simple name for the map, technical term for the laboratory. */
export const PHASEN = [
  { name: ['Verteilen', 'Resuspend'], fach: ['Resuspension', 'Resuspension'] },
  { name: ['Öffnen', 'Open'], fach: ['Lyse', 'Lysis'] },
  { name: ['Trennen', 'Separate'], fach: ['Neutralisation', 'Neutralisation'] },
  { name: ['Festhalten', 'Hold'], fach: ['Bindung', 'Binding'] },
  { name: ['Waschen', 'Wash'], fach: ['Waschen', 'Washing'] },
  { name: ['Ablösen', 'Release'], fach: ['Elution', 'Elution'] },
];

// One entry per step. phase: part of the procedure. buch: [step, page] in the handbook. farbe: look of the liquid afterwards. lupe: picture in the magnifier.
const schritt = (phase, buch, farbe, lupe, de, en, warum, why) => ({ phase, buch, farbe, lupe, de, en, warum: [warum, why] });
export const ZEILEN = [
  schritt(0, [1, 26], 'cells', 'cells', '250 µl Puffer P1 zum Bakterien-Pellet geben', 'Add 250 µl Buffer P1 to the bacterial pellet',
    'P1 löst die Bakterien vom Boden. RNase darin zerstört störende RNA.', 'P1 loosens the bacteria. RNase in it destroys unwanted RNA.'),
  schritt(0, [1, 26], 'cells', 'cells', 'Das Pellet resuspendieren, bis keine Klumpen mehr da sind', 'Resuspend the pellet until no clumps are left',
    'Jede einzelne Zelle muss frei schwimmen, sonst geht DNA verloren.', 'Every single cell must float freely, or DNA is lost.'),
  schritt(1, [2, 26], 'lysed', 'burst', '250 µl Puffer P2 zugeben', 'Add 250 µl Buffer P2',
    'P2 öffnet die Zellen. Höchstens 5 Minuten, dann muss der nächste Puffer hinein.', 'P2 opens the cells. After 5 minutes at most, the next buffer has to go in.'),
  schritt(1, [2, 26], 'lysed', 'burst', '6 mal invertieren', 'Invert 6 times',
    'Sanft kippen, nicht schütteln: Die lange Chromosomen-DNA darf nicht zerreißen.', 'Turn gently, do not shake: the long chromosomal DNA must not tear.'),
  schritt(2, [3, 27], 'flakes', 'flakes', '350 µl Puffer N3 zugeben', 'Add 350 µl Buffer N3',
    'N3 macht die Mischung neutral. Eiweiß und Zellreste flocken weiß aus.', 'N3 neutralises the mix. Protein and cell debris form white flakes.'),
  schritt(2, [3, 27], 'flakes', 'flakes', 'Sofort 6 mal invertieren', 'Invert 6 times immediately',
    'Sofort mischen, damit alles gleichmäßig ausflockt.', 'Mix at once, so everything forms flakes evenly.'),
  schritt(2, [4, 27], 'clear', 'split', '10 min bei 13.000 rpm zentrifugieren', 'Centrifuge for 10 min at 13,000 rpm',
    'Der weiße Abfall sammelt sich am Boden. Die DNA-Ringe bleiben oben in der klaren Flüssigkeit.', 'The white waste collects at the bottom. The DNA rings stay in the clear liquid above.'),
  schritt(3, [5, 27], 'clear', 'rings', '800 µl Überstand auf die Säule geben', 'Apply 800 µl supernatant to the column',
    'Nur die klare Flüssigkeit nehmen, nichts vom weißen Abfall.', 'Take only the clear liquid, none of the white waste.'),
  schritt(3, [6, 27], 'clear', 'bind', '1 min bei 13.000 rpm zentrifugieren', 'Centrifuge for 1 min at 13,000 rpm',
    'Die DNA bleibt an der weißen Scheibe in der Säule hängen. Der Rest läuft durch.', 'The DNA sticks to the white disc in the column. The rest runs through.'),
  schritt(3, [6, 27], 'clear', 'bind', 'Durchfluss verwerfen', 'Discard the flow-through',
    'Unten ist nur noch Abfall.', 'Only waste is left at the bottom.'),
  schritt(4, [7, 27], 'clear', 'wash', '500 µl Puffer PB auf die Säule geben', 'Add 500 µl Buffer PB to the column',
    'PB wäscht Enzyme weg, die DNA zerschneiden. Bei manchen Bakterienstämmen ist das nicht nötig.', 'PB washes away enzymes that cut DNA. Some bacterial strains do not need this.'),
  schritt(4, [7, 27], 'clear', 'wash', '1 min bei 13.000 rpm zentrifugieren', 'Centrifuge for 1 min at 13,000 rpm',
    'Der Waschpuffer läuft durch, die DNA bleibt.', 'The wash buffer runs through, the DNA stays.'),
  schritt(4, [7, 27], 'clear', 'wash', 'Durchfluss verwerfen', 'Discard the flow-through',
    'Der Abfall kommt weg.', 'The waste goes away.'),
  schritt(4, [8, 27], 'clear', 'wash', '750 µl Puffer PE auf die Säule geben', 'Add 750 µl Buffer PE to the column',
    'PE wäscht Salze weg. Wichtig ist das Ethanol darin: Es hält die DNA an der Säule fest.', 'PE washes salts away. The ethanol in it matters: it keeps the DNA on the column.'),
  schritt(4, [8, 27], 'clear', 'wash', '1 min bei 13.000 rpm zentrifugieren', 'Centrifuge for 1 min at 13,000 rpm',
    'Der Waschpuffer läuft durch, die DNA bleibt.', 'The wash buffer runs through, the DNA stays.'),
  schritt(4, [9, 27], 'clear', 'wash', 'Durchfluss verwerfen', 'Discard the flow-through',
    'Wichtig vor dem nächsten Schritt, sonst bleibt Ethanol in der Säule.', 'Important before the next step, or ethanol stays in the column.'),
  schritt(4, [9, 27], 'clear', 'dry', 'Noch einmal 1 min bei 13.000 rpm zentrifugieren', 'Centrifuge again for 1 min at 13,000 rpm',
    'Trocken schleudern: Reste von Ethanol können spätere Versuche stören.', 'Spin dry: traces of ethanol can disturb later experiments.'),
  schritt(5, [10, 27], 'clear', 'dry', 'Die Säule in ein sauberes Röhrchen setzen', 'Place the column in a clean tube',
    'Ab jetzt wird die DNA aufgefangen, deshalb ein neues Röhrchen.', 'From now on the DNA is collected, so take a new tube.'),
  schritt(5, [10, 27], 'clear', 'elute', '50 µl Puffer EB auf die Säule geben', 'Add 50 µl Buffer EB to the column',
    'EB löst die DNA wieder von der Scheibe. Genau in die Mitte tropfen.', 'EB releases the DNA from the disc again. Drop it right in the middle.'),
  schritt(5, [10, 27], 'clear', 'elute', '1 min bei Raumtemperatur stehen lassen', 'Let stand for 1 min at room temperature',
    'Die DNA braucht einen Moment, um sich zu lösen.', 'The DNA needs a moment to come off.'),
  schritt(5, [10, 27], 'clear', 'done', '1 min bei 13.000 rpm zentrifugieren', 'Centrifuge for 1 min at 13,000 rpm',
    'Fertig: Die Plasmid-DNA ist unten im Röhrchen.', 'Done: the plasmid DNA is at the bottom of the tube.'),
];

/** Three classic mistakes. Each one changes a single line of the protocol. ab: from this line on the magnifier shows the damage.
 *  neu: the changed line, null: the line is left out. folgen: other reasons for later lines. ergebnis: what the gel shows. seiten: where the handbook describes it. */
export const FEHLER = {
  vortex: { name: ['P2 gevortext statt gekippt', 'P2 vortexed, not inverted'], zeile: 3, ab: 3, schaden: 'stuecke', seiten: [26, 38],
    neu: { de: 'Das Röhrchen 10 s vortexen', en: 'Vortex the tube for 10 s', warum: ['Fehler: Kräftiges Mischen zerreißt die lange Chromosomen-DNA in viele Stücke.', 'Mistake: shaking tears the long chromosomal DNA into many pieces.'] },
    folgen: { 6: ['Kleine Stücke der zerrissenen DNA bleiben oben bei den Ringen. Am Röhrchen sieht man das nicht.', 'Small pieces of the torn DNA stay above with the rings. The tube does not show it.'], 20: ['Fertig. Aber neben den Ringen schwimmen fremde Stücke.', 'Done. But foreign pieces float next to the rings.'] },
    ergebnis: [['Verschmutzt', 'Contaminated'], ['Im Eluat leuchtet ein Streifen, der dort nicht hingehört: Stücke der zerrissenen Chromosomen-DNA.', 'The eluate shows a smear that does not belong there: pieces of the torn chromosomal DNA.']] },
  ethanol: { name: ['Ethanol im Puffer PE vergessen', 'Ethanol missing in Buffer PE'], zeile: 13, ab: 13, schaden: 'verloren', seiten: [19, 37],
    neu: { de: '750 µl Puffer PE (Ethanol vergessen) auf die Säule geben', en: 'Add 750 µl Buffer PE (ethanol forgotten) to the column', warum: ['Fehler: Auf der Flasche fehlt der Haken. Ohne Ethanol hält die DNA nicht an der Säule.', 'Mistake: the tick on the bottle is missing. Without ethanol the DNA does not stay on the column.'] },
    folgen: { 14: ['Die DNA läuft mit dem Puffer durch und sammelt sich unten.', 'The DNA runs through with the buffer and collects at the bottom.'], 15: ['Jetzt landet die DNA im Abfall. Niemand merkt es.', 'Now the DNA goes into the waste. Nobody notices.'], 18: ['EB soll die DNA lösen. Aber auf der Scheibe ist fast keine mehr.', 'EB should release the DNA. But there is hardly any left on the disc.'], 20: ['Fertig. Aber im Röhrchen ist fast keine DNA.', 'Done. But there is hardly any DNA in the tube.'] },
    ergebnis: [['Röhrchen fast leer', 'The tube is almost empty'], ['Die DNA leuchtet beim Waschen, nicht im Eluat. Sie liegt im Abfall. Der Versuch beginnt von vorn.', 'The DNA shows up in the wash, not in the eluate. It is in the waste. The experiment starts all over again.']] },
  nass: { name: ['Nicht trocken geschleudert', 'Dry spin left out'], zeile: 16, ab: 16, schaden: 'nass', seiten: [27, 37], neu: null,
    folgen: { 17: ['Fehler: Das Trockenschleudern fehlt. In der Säule steht noch Ethanol.', 'Mistake: the dry spin is missing. There is still ethanol in the column.'], 20: ['Fertig. Aber im Röhrchen ist noch Ethanol.', 'Done. But there is still ethanol in the tube.'] },
    ergebnis: [['Sieht gut aus. Ist es aber nicht.', 'Looks fine. But it is not.'], ['Das Gel zeigt diesen Fehler nicht. Im Röhrchen ist noch Ethanol, und das kann Enzyme im nächsten Versuch stören.', 'The gel does not show this mistake. There is still ethanol in the tube, and it can disturb enzymes in the next experiment.']] },
};
export const GELUNGEN = [['Sauber', 'Clean'], ['Im Eluat leuchtet nur eine Bande: die DNA-Ringe. Genau so soll es aussehen.', 'The eluate shows a single band: the DNA rings. This is how it should look.']];

/** The lines of the protocol, with one mistake or without. index: number of the line in the correct protocol. */
export function zeilen(fehler) {
  const f = FEHLER[fehler]; if (!f) return ZEILEN.map((z, index) => ({ ...z, index }));
  const alle = ZEILEN.map((z, index) => ({ ...z, index, warum: f.folgen[index] ?? z.warum, schaden: index >= f.ab ? f.schaden : null }));
  if (f.neu) Object.assign(alle[f.zeile], f.neu, { falsch: true }); else { alle[f.zeile + 1].falsch = true; alle.splice(f.zeile, 1); }
  return alle;
}
/** The protocol as plain text, exactly what a visitor could paste. */
export const alsText = (sprache, fehler) => zeilen(fehler).map((z) => z[sprache]).join('\n');
