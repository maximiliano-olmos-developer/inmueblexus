<p align="center">
  🌐 <a href="../README.md"><img alt="Español" src="https://img.shields.io/badge/Espa%C3%B1ol-161B22?style=flat-square&labelColor=0D1117"></a> <a href="README.en.md"><img alt="English" src="https://img.shields.io/badge/English-161B22?style=flat-square&labelColor=0D1117"></a> <a href="README.de.md"><img alt="Deutsch" src="https://img.shields.io/badge/Deutsch-00D4FF?style=flat-square&labelColor=0D1117"></a> <a href="README.fr.md"><img alt="Français" src="https://img.shields.io/badge/Fran%C3%A7ais-161B22?style=flat-square&labelColor=0D1117"></a> <a href="README.it.md"><img alt="Italiano" src="https://img.shields.io/badge/Italiano-161B22?style=flat-square&labelColor=0D1117"></a> <a href="README.pt.md"><img alt="Português" src="https://img.shields.io/badge/Portugu%C3%AAs-161B22?style=flat-square&labelColor=0D1117"></a>
</p>

<p align="center">
  <img src="../assets/banner.svg" alt="INMUEBLEXUS — Property Intelligence Platform" width="100%">
</p>

<p align="center">
  <img src="../assets/logo-inmueblexus-completo.png" alt="INMUEBLEXUS" width="220">
</p>

<p align="center">
  <a href="#what"><img alt="WAS ES IST" src="https://img.shields.io/badge/01-WAS%20ES%20IST-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#status"><img alt="STATUS" src="https://img.shields.io/badge/02-STATUS-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#shots"><img alt="SCREENSHOTS" src="https://img.shields.io/badge/03-SCREENSHOTS-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#how"><img alt="FUNKTIONSWEISE" src="https://img.shields.io/badge/04-FUNKTIONSWEISE-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#try"><img alt="AUSPROBIEREN" src="https://img.shields.io/badge/05-AUSPROBIEREN-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#scope"><img alt="UMFANG" src="https://img.shields.io/badge/06-UMFANG-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#limits"><img alt="GRENZEN" src="https://img.shields.io/badge/07-GRENZEN-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
</p>

---

<a id="what"></a>
## 01 · Was es ist

**Recherchiere eine Immobilie mit amtlichen Daten und erhalte eine überprüfbare Akte.**

INMUEBLEXUS ist eine Chrome-Erweiterung (Manifest V3), die eine spanische Immobilie anhand ihrer **Katasterreferenz** im **Catastro** abfragt und eine **Akte** erstellt, in der jedes Feld **Quelle, Datum, Prüfstatus und Einschränkungen** trägt.

- **Geplanter Pilot:** Kanarische Inseln. Die nicht geschützten Catastro-Daten decken ganz Spanien außer dem Baskenland und Navarra ab.
- **Eigenständiges Projekt**, unabhängig von „Orbital Intelligence“.
- **Kein Backend, keine Konten, keine Zahlungen.** Akten werden auf deinem Gerät gespeichert.

---

<a id="status"></a>
## 02 · Ehrlicher Status

**Version 0.4.0 (unveröffentlicht) · Phase 0 und erster vertikaler Schnitt (technisches MVP).** Die Statusangaben sind wörtlich gemeint: Als getestet gilt nur, was wirklich getestet wurde.

| Funktion | Status |
| --- | --- |
| Katasterreferenz prüfen (14 oder 20 Zeichen) | ✅ Implementiert, Unit-Tests |
| Catastro-Abfrage: beschreibende Daten und Koordinaten | ✅ In Chrome mit einem **ländlichen** Flurstück getestet (7.12.2026) |
| Jedes Feld mit Quelle, Datum und Status | ✅ In den Screenshots sichtbar |
| Karten-Tab: Spanienansicht und Orthofoto mit Marker | ✅ In Chrome visuell getestet |
| Erklärte und Kataster-Fläche vergleichen | 🧪 Implementiert, mit synthetischen Antworten getestet |
| Checkliste der Unterlagen | 🧪 Implementiert |
| Akten auf dem Gerät speichern | 🧪 Implementiert |
| Druckbarer Basisbericht / „Als PDF sichern“ | 🧪 Implementiert |
| Suche nach Katasterreferenzen im Text | 🧪 Neu in 0.2.0 |
| Schaltfläche zur Suche im geöffneten Inserat (Berechtigung `scripting`) | ⚠️ Unbestätigt |
| Referenz anhand des ungefähren Standorts des Inserats schätzen (Consulta_RCCOOR) | 🧪 Implementiert, mit synthetischen Antworten getestet · ⚠️ nicht mit echten Inseraten und Dienst getestet |
| Suche nach Adresse (Consulta_DNPLOC) | 🧪 Implementiert, mit synthetischen Antworten getestet · ⚠️ nicht mit dem echten Dienst getestet |
| Automatisches Lesen des Inserats: Referenz oder ungefährer Standort (optional) | 🧪 Implementiert, mit synthetischen Antworten getestet · ⚠️ nicht mit echten Inseraten getestet |
| Akten exportieren und importieren (lokale JSON-Sicherung) | 🧪 |
| Klick auf ein Flurstück zur Referenz | ⚠️ Unbestätigt |
| Städtische Flurstücke, mehrere Objekte je Flurstück, Kanarische Inseln | ⚠️ Unbestätigt |
| Nutzungsbedingungen der Portale sowie der Dienste von Catastro und IGN | ⚠️ Unbestätigt |

---

<a id="shots"></a>
## 03 · Echte Screenshots

Erweiterung 0.2.0 im Seitenpanel von Chrome mit geöffnetem Inserat im Tab (7.12.2026, ländliches Flurstück in Vilalba, Lugo). Jedes Feld zeigt Quelle und Datum; „Adresse“ erscheint als **nicht verfügbar**, weil die Quelle nichts lieferte: Die Erweiterung füllt keine Lücken. Keine Garantie für andere Flurstücke.

<p align="center">
  <img src="../assets/store/store-1-analizar.jpg" alt="Analysieren: amtliche Daten mit Quelle und Datum." width="100%">
</p>

<p align="center"><sub>Analysieren: amtliche Daten mit Quelle und Datum.</sub></p>

| | |
| :---: | :---: |
| <img src="../assets/store/store-2-mapa-espana.jpg" alt="Map / Mapa"> | <img src="../assets/store/store-3-mapa-ortofoto.jpg" alt="Orthophoto / Ortofoto"> |

> Die Seite links gehört zu einem Immobilienportal eines Dritten und dient nur als Kontext. **INMUEBLEXUS ist mit keinem Portal verbunden**, und die Erweiterung liest weder Preis, Fotos noch Beschreibungen aus Inseraten aus: Sie kann nur auf Abruf die Katasterreferenz im sichtbaren Text suchen.

---

<a id="how"></a>
## 04 · Funktionsweise

```mermaid
flowchart LR
    A(["✦ REFERENZ<br/>eingegeben oder im Inserat gefunden"]) ==> B["✓ PRÜFEN<br/>14 oder 20 Zeichen"]
    B ==> C["⌕ ABFRAGEN<br/>Catastro (nicht geschützte Daten)"]
    C ==> D["▦ AUSWERTEN<br/>XML-Antwort"]
    D ==> E["◐ AKTE<br/>Wert + Quelle + Datum + Status"]
    E ==> F(["⇪ BERICHT<br/>druckbar · PDF"])
    E -. "auf deinem Gerät gespeichert" .-> G[("Lokale Akten")]
    D -. "fehlender Wert" .-> H["„Nicht verfügbar“<br/>nie erfunden"]
    classDef c1 fill:#062a3a,stroke:#00d4ff,stroke-width:2px,color:#e6fbff
    classDef c2 fill:#2a0f45,stroke:#a855f7,stroke-width:2px,color:#f3e8ff
    classDef c3 fill:#06301f,stroke:#34d399,stroke-width:2px,color:#e3fff3
    classDef c4 fill:#3a2a05,stroke:#fbbf24,stroke-width:2px,color:#fff7db
    class A,B c1
    class C,D c2
    class E,F,G c3
    class H c4
```

- **Prüfen statt annehmen.** Jedes Feld zeigt Quelle, Datum und Prüfstatus.
- **Rückverfolgbarkeit.** Aus der zerstörungsfreien Prüfung: Jedes Ergebnis lässt sich bis zur Quelle zurückverfolgen.
- **Nie erfinden.** Liefert die Quelle nichts, steht dort *nicht verfügbar*.
- **Deine Daten bleiben auf deinem Gerät.** Kein Backend, keine Konten.
- **Minimale Berechtigungen auf Abruf.** Der Catastro-Zugriff wird ausdrücklich erteilt; `scripting` wird nur beim Klick auf die Inseratssuche genutzt.
- **Ehrliche Statusangaben.** Unbestätigtes ist als unbestätigt markiert.

---

<a id="try"></a>
## 05 · Erweiterung ausprobieren

**Voraussetzungen:** Node.js, npm und Chrome.

```bash
cd extension
npm install
npm run build     # type-check + build extension/dist
npm test          # 58 unit tests
```

1. `chrome://extensions` öffnen → **Entwicklermodus** aktivieren → **Entpackte Erweiterung laden** → `extension/dist` wählen.
2. Auf das Symbol der Erweiterung klicken: Das Seitenpanel öffnet sich.
3. **Zugriff auf Catastro erlauben** wählen, eine echte Katasterreferenz eingeben (14 oder 20 Zeichen; steht im IBI-Bescheid) und **Catastro abfragen** klicken.
4. Akte speichern und den **Basisbericht** öffnen. Auf der Berichtsseite öffnet **PDF herunterladen** den Druckdialog: „Als PDF sichern“ wählen.

> **Wichtig:** Der Parser für die Catastro-XML wurde mit synthetischen Antworten und manuell mit einem echten ländlichen Flurstück getestet. Es fehlen städtische Fälle, Flurstücke mit mehreren Objekten und die Kanarischen Inseln. Erscheint ein Feld als „nicht verfügbar“ oder ein Formatfehler, [eröffne ein Issue](../../../issues) mit der Meldung (ohne personenbezogene Daten), dann wird der Parser korrigiert.

---

<a id="scope"></a>
## 06 · Was sie kann und was nicht

| ✅ Kann | ⛔ Kann (noch) nicht |
| --- | --- |
| Prüft die Katasterreferenz | Preis, Fotos oder Beschreibungen aus Portalen auslesen |
| Fragt das Catastro ab: beschreibende Daten und Koordinaten | Suche nach Adresse |
| Zeigt jedes Feld mit Quelle, Datum und Status | Städtebau |
| Vergleicht erklärte und Kataster-Fläche | Lasten und Schulden |
| Checkliste der Unterlagen | Renovierungs- und Investitionsschätzungen |
| Karten-Tab mit Catastro-Flurstücken | Konten, Zahlungen und Backend |
| Akten auf dem Gerät |  |
| Druckbarer Basisbericht |  |

Vom Portal wird nur **auf Abruf** die Katasterreferenz im sichtbaren Text gesucht oder, falls nicht vorhanden, der ungefähre Standort, um das Flurstück zu **schätzen** (immer als Schätzung gekennzeichnet). **Nichts aus der rechten Spalte wird als funktionsfähig dargestellt.**

---

<a id="limits"></a>
## 07 · Bekannte Einschränkungen

- Mit **einem** echten ländlichen Flurstück getestet; städtische, Mehrobjekt- und Kanaren-Fälle stehen aus.
- Die Inseratssuche und der Klick auf Flurstücke sind **unbestätigt**.
- Die Nutzungsbedingungen der Portale sowie der Dienste von Catastro und IGN sind vor der Veröffentlichung zu prüfen.
- Version 0.4.0 ist **nicht** im Chrome Web Store veröffentlicht.

---

## 08 · Kontakt

Projekt von **Maximiliano Olmos Sánchez** — unabhängiger Entwickler, ehemaliger Prüfer für zerstörungsfreie Werkstoffprüfung in der Luft- und Raumfahrt.

<p>
  <a href="https://github.com/maximiliano-olmos-developer"><img alt="GitHub" src="https://img.shields.io/badge/GITHUB-181717?style=for-the-badge&logo=github&logoColor=white"></a>
  <a href="https://www.linkedin.com/in/maximiliano-olmos-sanchez"><img alt="LinkedIn" src="https://img.shields.io/badge/LINKEDIN-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white"></a>
</p>

<p align="center"><sub>Think · Build · Ship · Evolve</sub></p>
