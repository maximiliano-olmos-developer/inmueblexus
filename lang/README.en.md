<p align="center">
  🌐 <a href="../README.md"><img alt="Español" src="https://img.shields.io/badge/Espa%C3%B1ol-161B22?style=flat-square&labelColor=0D1117"></a> <a href="README.en.md"><img alt="English" src="https://img.shields.io/badge/English-00D4FF?style=flat-square&labelColor=0D1117"></a> <a href="README.de.md"><img alt="Deutsch" src="https://img.shields.io/badge/Deutsch-161B22?style=flat-square&labelColor=0D1117"></a> <a href="README.fr.md"><img alt="Français" src="https://img.shields.io/badge/Fran%C3%A7ais-161B22?style=flat-square&labelColor=0D1117"></a> <a href="README.it.md"><img alt="Italiano" src="https://img.shields.io/badge/Italiano-161B22?style=flat-square&labelColor=0D1117"></a> <a href="README.pt.md"><img alt="Português" src="https://img.shields.io/badge/Portugu%C3%AAs-161B22?style=flat-square&labelColor=0D1117"></a>
</p>

<p align="center">
  <img src="../assets/banner.svg" alt="INMUEBLEXUS — Property Intelligence Platform" width="100%">
</p>

<p align="center">
  <img src="../assets/logo-inmueblexus-completo.png" alt="INMUEBLEXUS" width="220">
</p>

<p align="center">
  <a href="#what"><img alt="WHAT IT IS" src="https://img.shields.io/badge/01-WHAT%20IT%20IS-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#status"><img alt="STATUS" src="https://img.shields.io/badge/02-STATUS-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#shots"><img alt="SCREENSHOTS" src="https://img.shields.io/badge/03-SCREENSHOTS-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#how"><img alt="HOW IT WORKS" src="https://img.shields.io/badge/04-HOW%20IT%20WORKS-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#try"><img alt="TRY IT" src="https://img.shields.io/badge/05-TRY%20IT-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#scope"><img alt="SCOPE" src="https://img.shields.io/badge/06-SCOPE-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#limits"><img alt="LIMITS" src="https://img.shields.io/badge/07-LIMITS-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
</p>

---

<a id="what"></a>
## 01 · What it is

**Research a property with official data and get a case file you can verify.**

INMUEBLEXUS is a Chrome extension (Manifest V3) that looks up a Spanish property from its **cadastral reference** in the **Catastro** and builds a **case file** where every field carries its **source, date, verification status and limitations**.

- **Planned pilot:** Canary Islands. Unprotected Catastro data covers all of Spain except the Basque Country and Navarre.
- **Independent project**, separate from "Orbital Intelligence".
- **No backend, no accounts, no payments.** Case files are stored on your device.

---

<a id="status"></a>
## 02 · Honest status

**Version 0.4.0 (unpublished) · Phase 0 and first vertical slice (technical MVP).** Status labels are literal: only what was actually tested is marked as tested.

| Feature | Status |
| --- | --- |
| Validate cadastral reference (14 or 20 characters) | ✅ Implemented, unit-tested |
| Catastro lookup: descriptive data and coordinates | ✅ Tested in Chrome with a **rural** parcel (7 Dec 2026) |
| Every field with source, date and status | ✅ Visible in the screenshots |
| Map tab: Spain view and orthophoto with marker | ✅ Visually tested in Chrome |
| Compare declared and cadastral area | 🧪 Implemented, tested with synthetic responses |
| Documentation checklist | 🧪 Implemented |
| Case files stored on the device | 🧪 Implemented |
| Printable basic report / "Save as PDF" | 🧪 Implemented |
| Cadastral-reference finder in text | 🧪 New in 0.2.0 |
| Button to search the open listing (`scripting` permission) | ⚠️ Unconfirmed |
| Estimate the reference from the listing's approximate location (Consulta_RCCOOR) | 🧪 Implemented, tested with synthetic responses · ⚠️ untested with real listings and service |
| Search by address (Consulta_DNPLOC) | 🧪 Implemented, tested with synthetic responses · ⚠️ untested with the real service |
| Automatic listing reading: reference or approximate location (optional) | 🧪 Implemented, tested with synthetic responses · ⚠️ untested with real listings |
| Export and import case files (local JSON backup) | 🧪 |
| Click a parcel on the map to get its reference | ⚠️ Unconfirmed |
| Urban parcels, several properties per parcel, Canary Islands | ⚠️ Unconfirmed |
| Terms of use of listing portals and of the Catastro and IGN services | ⚠️ Unconfirmed |

---

<a id="shots"></a>
## 03 · Real screenshots

Extension 0.2.0 in Chrome's side panel with a listing open in the tab (7 Dec 2026, rural parcel in Vilalba, Lugo). Every field shows its source and date; "Address" appears as **not available** because the source returned nothing: the extension never fills gaps. Not a guarantee of results for other parcels.

<p align="center">
  <img src="../assets/store/store-1-analizar.jpg" alt="Analyze: official data with source and date." width="100%">
</p>

<p align="center"><sub>Analyze: official data with source and date.</sub></p>

| | |
| :---: | :---: |
| <img src="../assets/store/store-2-mapa-espana.jpg" alt="Map / Mapa"> | <img src="../assets/store/store-3-mapa-ortofoto.jpg" alt="Orthophoto / Ortofoto"> |

> The page on the left belongs to a third-party property portal and is shown only as context. **INMUEBLEXUS is not affiliated with any portal**, and the extension does not extract price, photos or descriptions from listings: it can only search, on demand, for the cadastral reference in the visible text or, failing that, its approximate location to **estimate** the parcel (always flagged as an estimate).

---

<a id="how"></a>
## 04 · How it works

```mermaid
flowchart LR
    A(["✦ REFERENCE<br/>typed or found in listing"]) ==> B["✓ VALIDATE<br/>14 or 20 characters"]
    B ==> C["⌕ QUERY<br/>Catastro (unprotected data)"]
    C ==> D["▦ PARSE<br/>XML response"]
    D ==> E["◐ CASE FILE<br/>value + source + date + status"]
    E ==> F(["⇪ REPORT<br/>printable · PDF"])
    E -. "stored on your device" .-> G[("Local case files")]
    D -. "missing value" .-> H["“Not available”<br/>never invented"]
    classDef c1 fill:#062a3a,stroke:#00d4ff,stroke-width:2px,color:#e6fbff
    classDef c2 fill:#2a0f45,stroke:#a855f7,stroke-width:2px,color:#f3e8ff
    classDef c3 fill:#06301f,stroke:#34d399,stroke-width:2px,color:#e3fff3
    classDef c4 fill:#3a2a05,stroke:#fbbf24,stroke-width:2px,color:#fff7db
    class A,B c1
    class C,D c2
    class E,F,G c3
    class H c4
```

- **Verify, don't assume.** Every field shows its source, date and verification status.
- **Traceability.** From non-destructive testing: every result can be traced to its origin.
- **Never invent.** If the source returns nothing, the field reads *not available*.
- **Your data stays on your device.** No backend or accounts.
- **Minimal, on-demand permissions.** Catastro access is granted explicitly; `scripting` is only used when you press the listing-search button.
- **Honest status labels.** What is unconfirmed is marked unconfirmed.

---

<a id="try"></a>
## 05 · Try the extension

**Requirements:** Node.js, npm and Chrome.

```bash
cd extension
npm install
npm run build     # type-check + build extension/dist
npm test          # 58 unit tests
```

1. Open `chrome://extensions` → enable **Developer mode** → **Load unpacked** → select `extension/dist`.
2. Click the extension icon: the side panel opens.
3. Click **Allow Catastro access**, type a real cadastral reference (14 or 20 characters; it appears on the IBI tax receipt) and click **Query Catastro**.
4. Save the case file and open the **Basic report**. On the report page, **Download PDF** opens the print dialog: choose "Save as PDF".

> **Important:** the Catastro XML parser was tested with synthetic responses and, manually, with one real rural parcel. Urban cases, parcels with several properties and the Canary Islands are still missing. If a field shows "not available" or a format error appears, [open an issue](../../../issues) with the message (no personal data) and the parser will be fixed.

---

<a id="scope"></a>
## 06 · What it does and does not do

| ✅ Does | ⛔ Does not do (yet) |
| --- | --- |
| Validates the cadastral reference | Extract price, photos or descriptions from portals |
| Queries the Catastro: descriptive data and coordinates | Search by address |
| Shows every field with source, date and status | Urban planning |
| Compares declared and cadastral area | Liens and debts |
| Documentation checklist | Renovation and investment estimates |
| Map tab with Catastro parcels | Accounts, payments and backend |
| Case files stored on the device |  |
| Printable basic report |  |

From the portal it only searches, **on demand**, for the cadastral reference in the visible text. **Nothing in the right-hand column is presented as working.**

---

<a id="limits"></a>
## 07 · Known limitations

- Tested with **one** real rural parcel; urban, multi-property and Canary Islands cases pending.
- The listing-search button and click-on-parcel are **unconfirmed**.
- Terms of use of portals and of the Catastro and IGN services still to be reviewed before publishing.
- Version 0.4.0 is **not published** on the Chrome Web Store.

---

## 08 · Contact

Project by **Maximiliano Olmos Sánchez** — independent developer, former aerospace NDT inspector.

<p>
  <a href="https://github.com/maximiliano-olmos-developer"><img alt="GitHub" src="https://img.shields.io/badge/GITHUB-181717?style=for-the-badge&logo=github&logoColor=white"></a>
  <a href="https://www.linkedin.com/in/maximiliano-olmos-sanchez"><img alt="LinkedIn" src="https://img.shields.io/badge/LINKEDIN-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white"></a>
</p>

<p align="center"><sub>Think · Build · Ship · Evolve</sub></p>
