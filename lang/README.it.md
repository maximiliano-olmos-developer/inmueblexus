<p align="center">
  🌐 <a href="../README.md"><img alt="Español" src="https://img.shields.io/badge/Espa%C3%B1ol-161B22?style=flat-square&labelColor=0D1117"></a> <a href="README.en.md"><img alt="English" src="https://img.shields.io/badge/English-161B22?style=flat-square&labelColor=0D1117"></a> <a href="README.de.md"><img alt="Deutsch" src="https://img.shields.io/badge/Deutsch-161B22?style=flat-square&labelColor=0D1117"></a> <a href="README.fr.md"><img alt="Français" src="https://img.shields.io/badge/Fran%C3%A7ais-161B22?style=flat-square&labelColor=0D1117"></a> <a href="README.it.md"><img alt="Italiano" src="https://img.shields.io/badge/Italiano-00D4FF?style=flat-square&labelColor=0D1117"></a> <a href="README.pt.md"><img alt="Português" src="https://img.shields.io/badge/Portugu%C3%AAs-161B22?style=flat-square&labelColor=0D1117"></a>
</p>

<p align="center">
  <img src="../assets/banner.svg" alt="INMUEBLEXUS — Property Intelligence Platform" width="100%">
</p>

<p align="center">
  <img src="../assets/logo-inmueblexus-completo.png" alt="INMUEBLEXUS" width="220">
</p>

<p align="center">
  <a href="#what"><img alt="COS’È" src="https://img.shields.io/badge/01-COS%E2%80%99%C3%88-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#status"><img alt="STATO" src="https://img.shields.io/badge/02-STATO-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#shots"><img alt="SCREENSHOT" src="https://img.shields.io/badge/03-SCREENSHOT-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#how"><img alt="FUNZIONAMENTO" src="https://img.shields.io/badge/04-FUNZIONAMENTO-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#try"><img alt="PROVALO" src="https://img.shields.io/badge/05-PROVALO-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#scope"><img alt="AMBITO" src="https://img.shields.io/badge/06-AMBITO-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#limits"><img alt="LIMITI" src="https://img.shields.io/badge/07-LIMITI-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
</p>

---

<a id="what"></a>
## 01 · Cos’è

**Analizza un immobile con dati ufficiali e ottieni un fascicolo verificabile.**

INMUEBLEXUS è un’estensione di Chrome (Manifest V3) che interroga il **Catastro** spagnolo a partire dal **riferimento catastale** di un immobile e genera un **fascicolo** in cui ogni dato riporta **fonte, data, stato di verifica e limitazioni**.

- **Pilota previsto:** Isole Canarie. I dati non protetti del Catastro coprono tutta la Spagna tranne Paesi Baschi e Navarra.
- **Progetto indipendente**, separato da «Orbital Intelligence».
- **Nessun backend, nessun account, nessun pagamento.** I fascicoli restano sul tuo dispositivo.

---

<a id="status"></a>
## 02 · Stato reale

**Versione 0.4.0 (non pubblicata) · Fase 0 e primo taglio verticale (MVP tecnico).** Le etichette di stato sono letterali: è segnato come testato solo ciò che è stato davvero testato.

| Funzione | Stato |
| --- | --- |
| Validare il riferimento catastale (14 o 20 caratteri) | ✅ Implementato, test unitari |
| Interrogazione del Catastro: dati descrittivi e coordinate | ✅ Testato in Chrome con una particella **rustica** (7/12/2026) |
| Ogni dato con fonte, data e stato | ✅ Visibile negli screenshot |
| Scheda Mappa: vista della Spagna e ortofoto con marcatore | ✅ Testato visivamente in Chrome |
| Confrontare superficie dichiarata e catastale | 🧪 Implementato, testato con risposte sintetiche |
| Checklist della documentazione | 🧪 Implementato |
| Fascicoli salvati sul dispositivo | 🧪 Implementato |
| Rapporto base stampabile / «Salva come PDF» | 🧪 Implementato |
| Ricerca di riferimenti catastali nel testo | 🧪 Novità della 0.2.0 |
| Pulsante per cercare nell’annuncio aperto (permesso `scripting`) | ⚠️ Non confermato |
| Stimare il riferimento dalla posizione approssimativa dell’annuncio (Consulta_RCCOOR) | 🧪 Implementato, testato con risposte sintetiche · ⚠️ non testato con annunci e servizio reali |
| Ricerca per indirizzo (Consulta_DNPLOC) | 🧪 Implementato, testato con risposte sintetiche · ⚠️ non testato con il servizio reale |
| Lettura automatica dell’annuncio: riferimento o posizione approssimativa (facoltativa) | 🧪 Implementato, testato con risposte sintetiche · ⚠️ non testato con annunci reali |
| Esportare e importare i fascicoli (copia JSON locale) | 🧪 |
| Clic su una particella della mappa per ottenere il riferimento | ⚠️ Non confermato |
| Particelle urbane, più immobili per particella, Canarie | ⚠️ Non confermato |
| Condizioni d’uso dei portali e dei servizi di Catastro e IGN | ⚠️ Non confermato |

---

<a id="shots"></a>
## 03 · Screenshot reali

Estensione 0.2.0 nel pannello laterale di Chrome con un annuncio aperto nella scheda (7/12/2026, particella rustica a Vilalba, Lugo). Ogni dato mostra fonte e data; «Indirizzo» appare come **non disponibile** perché la fonte non ha restituito nulla: l’estensione non riempie mai i vuoti. Nessuna garanzia per altre particelle.

<p align="center">
  <img src="../assets/store/store-1-analizar.jpg" alt="Analizza: dati ufficiali con fonte e data." width="100%">
</p>

<p align="center"><sub>Analizza: dati ufficiali con fonte e data.</sub></p>

| | |
| :---: | :---: |
| <img src="../assets/store/store-2-mapa-espana.jpg" alt="Map / Mapa"> | <img src="../assets/store/store-3-mapa-ortofoto.jpg" alt="Orthophoto / Ortofoto"> |

> La pagina a sinistra appartiene a un portale immobiliare di terzi ed è mostrata solo come contesto. **INMUEBLEXUS non è affiliato ad alcun portale** e l’estensione non estrae prezzo, foto o descrizioni dagli annunci: può solo cercare, su richiesta, il riferimento catastale nel testo visibile oppure, in mancanza, la posizione approssimativa per **stimare** la particella (sempre segnalata come stima).

---

<a id="how"></a>
## 04 · Come funziona

```mermaid
flowchart LR
    A(["✦ RIFERIMENTO<br/>digitato o trovato nell’annuncio"]) ==> B["✓ VALIDARE<br/>14 o 20 caratteri"]
    B ==> C["⌕ INTERROGARE<br/>Catastro (dati non protetti)"]
    C ==> D["▦ ANALIZZARE<br/>risposta XML"]
    D ==> E["◐ FASCICOLO<br/>valore + fonte + data + stato"]
    E ==> F(["⇪ RAPPORTO<br/>stampabile · PDF"])
    E -. "salvato sul tuo dispositivo" .-> G[("Fascicoli locali")]
    D -. "valore assente" .-> H["«Non disponibile»<br/>mai inventato"]
    classDef c1 fill:#062a3a,stroke:#00d4ff,stroke-width:2px,color:#e6fbff
    classDef c2 fill:#2a0f45,stroke:#a855f7,stroke-width:2px,color:#f3e8ff
    classDef c3 fill:#06301f,stroke:#34d399,stroke-width:2px,color:#e3fff3
    classDef c4 fill:#3a2a05,stroke:#fbbf24,stroke-width:2px,color:#fff7db
    class A,B c1
    class C,D c2
    class E,F,G c3
    class H c4
```

- **Verificare, non supporre.** Ogni dato mostra fonte, data e stato di verifica.
- **Tracciabilità.** Dal mondo delle prove non distruttive: ogni risultato risale alla sua origine.
- **Mai inventare.** Se la fonte non restituisce un dato, appare *non disponibile*.
- **I tuoi dati restano sul tuo dispositivo.** Nessun backend né account.
- **Permessi minimi e su richiesta.** L’accesso al Catastro è concesso esplicitamente; `scripting` si usa solo quando premi il pulsante di ricerca nell’annuncio.
- **Etichette di stato oneste.** Ciò che non è confermato è segnato come tale.

---

<a id="try"></a>
## 05 · Provare l’estensione

**Requisiti:** Node.js, npm e Chrome.

```bash
cd extension
npm install
npm run build     # type-check + build extension/dist
npm test          # 58 unit tests
```

1. Apri `chrome://extensions` → attiva la **Modalità sviluppatore** → **Carica estensione non pacchettizzata** → seleziona `extension/dist`.
2. Fai clic sull’icona dell’estensione: si apre il pannello laterale.
3. Premi **Consenti accesso al Catastro**, inserisci un vero riferimento catastale (14 o 20 caratteri; compare sulla ricevuta dell’IBI) e premi **Interroga Catastro**.
4. Salva il fascicolo e apri il **Rapporto base**. Nella pagina del rapporto, **Scarica PDF** apre la finestra di stampa: scegli «Salva come PDF».

> **Importante:** l’analisi della risposta XML del Catastro è stata testata con risposte sintetiche e, manualmente, con una particella rustica reale. Mancano i casi urbani, le particelle con più immobili e le Canarie. Se un dato risulta «non disponibile» o compare un errore di formato, [apri una issue](../../../issues) con il messaggio (senza dati personali) e correggeremo il parser.

---

<a id="scope"></a>
## 06 · Cosa fa e cosa no

| ✅ Fa | ⛔ Non fa (ancora) |
| --- | --- |
| Valida il riferimento catastale | Estrarre prezzo, foto o descrizioni dai portali |
| Interroga il Catastro: dati descrittivi e coordinate | Cercare per indirizzo |
| Mostra ogni dato con fonte, data e stato | Urbanistica |
| Confronta superficie dichiarata e catastale | Oneri e debiti |
| Checklist della documentazione | Stime di ristrutturazione e investimento |
| Scheda Mappa con le particelle del Catastro | Account, pagamenti e backend |
| Fascicoli salvati sul dispositivo |  |
| Rapporto base stampabile |  |

Dal portale cerca solo, **su richiesta**, il riferimento catastale nel testo visibile. **Nulla della colonna di destra è presentato come funzionante.**

---

<a id="limits"></a>
## 07 · Limitazioni note

- Testato con **una** particella rustica reale; casi urbani, multi-immobile e Canarie in sospeso.
- Il pulsante di ricerca nell’annuncio e il clic sulla particella sono **non confermati**.
- Le condizioni d’uso dei portali e dei servizi di Catastro e IGN vanno ancora verificate prima della pubblicazione.
- La versione 0.4.0 **non è pubblicata** sul Chrome Web Store.

---

## 08 · Contatto

Progetto di **Maximiliano Olmos Sánchez** — sviluppatore indipendente, ex ispettore di controlli non distruttivi nell’aerospaziale.

<p>
  <a href="https://github.com/maximiliano-olmos-developer"><img alt="GitHub" src="https://img.shields.io/badge/GITHUB-181717?style=for-the-badge&logo=github&logoColor=white"></a>
  <a href="https://www.linkedin.com/in/maximiliano-olmos-sanchez"><img alt="LinkedIn" src="https://img.shields.io/badge/LINKEDIN-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white"></a>
</p>

<p align="center"><sub>Think · Build · Ship · Evolve</sub></p>
