# Virtual Lab: einfach erklärt

## Was macht das Projekt?

Ein Laborprotokoll ist meistens ein Text. Neue Mitarbeitende müssen sich vorstellen, was am Tisch passiert. Das Virtual Lab liest den Text und zeigt jeden Schritt in 3D: welches Gerät, welche Flüssigkeit, wie viel, wie lange und warum. Zu jedem Schritt steht die Seite im Handbuch.

## Schritt für Schritt

1. Der Text wird Zeile für Zeile gelesen. Eine Zeile ist ein Schritt.
2. Feste Wörter sagen, was zu tun ist: pipettieren, mischen, zentrifugieren, warten, heizen, kühlen, übertragen, verwerfen.
3. Das Programm merkt sich Menge, Zeit, Drehzahl und Temperatur.
4. Auf dem Tisch stehen nur die Geräte, die der Text braucht.
5. Die Kamera geht zu jedem Schritt nah heran. Die Lupe zeigt, was im Röhrchen passiert.
6. Auf dem Bildschirm steht die Nummer des Schritts und die Seite im Handbuch, mit Link.
7. Der Besucher kann einen Fehler auswählen. Am Ende sieht er, was mit der DNA passiert ist.
8. Einen unbekannten Schritt nennt das Programm. Es zeigt nichts Erfundenes.

## Warum diese Werkzeuge?

- **three.js:** zeigt 3D im Browser, ohne Installation.
- **Blender:** Damit sind der Raum, die Geräte und das Licht gebaut.
- **Feste Wörter statt KI:** Ein falsch verstandener Schritt wäre im Labor gefährlich. So ist klar, was erkannt wurde.
- **Kein Server:** Der Text bleibt im Browser. Eigene Protokolle verlassen den Rechner nicht.

## 10 Fragen im Vorstellungsgespräch

**1. Welches Problem löst das?**

Text zeigt nicht, was am Tisch passiert. Hier sieht man den Ablauf vor dem ersten echten Versuch.

**2. Warum Plasmid-Miniprep?**

Fast jeder in der Molekularbiologie kennt es. So kann man sofort prüfen, ob die Schritte stimmen.

**3. Woher kommen die Schritte?**

Aus dem QIAprep Miniprep Handbook von QIAGEN, Dezember 2020, Seite 26 und 27. Jeder der 21 Schritte hat einen Link zu seiner Seite. Der Text ist mit eigenen Worten geschrieben.

**4. Was passiert bei der Miniprep?**

Bakterien werden geöffnet, Eiweiß und Zellreste fallen aus, die Plasmid-DNA bleibt an einer Säule hängen, wird gewaschen und abgelöst.

**5. Was passiert, wenn im Waschpuffer das Ethanol fehlt?**

Die DNA löst sich schon beim Waschen von der Säule. Am Ende ist fast nichts im Röhrchen. Darum steht im Handbuch auf Seite 19, dass man Ethanol zum Puffer PE geben muss.

**6. Kann man eigene Protokolle benutzen?**

Ja, als Text mit einem Schritt pro Zeile. Bekannte Schritte werden gezeigt, unbekannte genannt.

**7. Benutzt das Programm KI?**

Nein. Es sucht feste Wörter und Zahlen. KI-Werkzeuge haben beim Programmieren geholfen.

**8. Lernt man damit schneller?**

Das habe ich nicht gemessen. Eine unabhängige Studie dazu habe ich nicht gefunden. Es ersetzt auch keine Einweisung im echten Labor.

**9. Wie erweitert man es?**

Neue Wörter in protokoll.js, neue Geräte in Blender, neue Bewegungen in szene.js.

**10. Welchen Teil hat KI geschrieben?**

Ein großer Teil des Codes entstand mit KI-Werkzeugen. Ich habe die Aufgabe festgelegt, und Tests prüfen das Ergebnis. Die Teile und ihre Grenzen kann ich erklären.

## Vorführung in 2 Minuten

1. Die Seite öffnen und den Ablauf starten.
2. Beim weißen Niederschlag anhalten und die Lupe zeigen: Hier trennt sich Abfall von DNA.
3. Auf die Seitenzahl drücken: Das Handbuch öffnet sich an der richtigen Stelle.
4. Den Fehler „Ethanol fehlt“ wählen und zur letzten Station gehen: Die Bande im Gel fehlt.
5. Ein kurzes eigenes Protokoll einfügen, mit einer unbekannten Zeile, zum Beispiel „Gel unter UV-Licht fotografieren“. Das Labor sagt, dass es das nicht zeigen kann.
