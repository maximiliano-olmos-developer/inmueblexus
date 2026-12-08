<p align="center">
  🌐 <a href="../README.md"><img alt="Español" src="https://img.shields.io/badge/Espa%C3%B1ol-161B22?style=flat-square&labelColor=0D1117"></a> <a href="README.en.md"><img alt="English" src="https://img.shields.io/badge/English-161B22?style=flat-square&labelColor=0D1117"></a> <a href="README.de.md"><img alt="Deutsch" src="https://img.shields.io/badge/Deutsch-161B22?style=flat-square&labelColor=0D1117"></a> <a href="README.fr.md"><img alt="Français" src="https://img.shields.io/badge/Fran%C3%A7ais-00D4FF?style=flat-square&labelColor=0D1117"></a> <a href="README.it.md"><img alt="Italiano" src="https://img.shields.io/badge/Italiano-161B22?style=flat-square&labelColor=0D1117"></a> <a href="README.pt.md"><img alt="Português" src="https://img.shields.io/badge/Portugu%C3%AAs-161B22?style=flat-square&labelColor=0D1117"></a>
</p>

<p align="center">
  <img src="../assets/banner.svg" alt="INMUEBLEXUS — Property Intelligence Platform" width="100%">
</p>

<p align="center">
  <img src="../assets/logo-inmueblexus-completo.png" alt="INMUEBLEXUS" width="220">
</p>

<p align="center">
  <a href="#what"><img alt="PRÉSENTATION" src="https://img.shields.io/badge/01-PR%C3%89SENTATION-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#status"><img alt="ÉTAT" src="https://img.shields.io/badge/02-%C3%89TAT-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#shots"><img alt="CAPTURES" src="https://img.shields.io/badge/03-CAPTURES-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#how"><img alt="FONCTIONNEMENT" src="https://img.shields.io/badge/04-FONCTIONNEMENT-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#try"><img alt="ESSAYER" src="https://img.shields.io/badge/05-ESSAYER-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#scope"><img alt="PÉRIMÈTRE" src="https://img.shields.io/badge/06-P%C3%89RIM%C3%88TRE-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#limits"><img alt="LIMITES" src="https://img.shields.io/badge/07-LIMITES-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
</p>

---

<a id="what"></a>
## 01 · Présentation

**Étudiez un bien avec des données officielles et obtenez un dossier vérifiable.**

INMUEBLEXUS est une extension Chrome (Manifest V3) qui interroge le **Catastro** espagnol à partir de la **référence cadastrale** d’un bien et génère un **dossier** où chaque donnée porte sa **source, sa date, son statut de vérification et ses limites**.

- **Pilote prévu :** îles Canaries. Les données non protégées du Catastro couvrent toute l’Espagne sauf le Pays basque et la Navarre.
- **Projet indépendant**, distinct d’« Orbital Intelligence ».
- **Pas de backend, pas de comptes, pas de paiements.** Les dossiers sont enregistrés sur votre appareil.

---

<a id="status"></a>
## 02 · État réel

**Version 0.4.0 (non publiée) · Phase 0 et première tranche verticale (MVP technique).** Les statuts sont littéraux : seul ce qui a réellement été testé est marqué comme testé.

| Fonction | État |
| --- | --- |
| Valider la référence cadastrale (14 ou 20 caractères) | ✅ Implémenté, tests unitaires |
| Requête au Catastro : données descriptives et coordonnées | ✅ Testé dans Chrome sur une parcelle **rurale** (7/12/2026) |
| Chaque donnée avec source, date et statut | ✅ Visible sur les captures |
| Onglet Carte : vue de l’Espagne et orthophoto avec marqueur | ✅ Testé visuellement dans Chrome |
| Comparer surface déclarée et cadastrale | 🧪 Implémenté, testé avec des réponses synthétiques |
| Liste de contrôle des documents | 🧪 Implémenté |
| Dossiers enregistrés sur l’appareil | 🧪 Implémenté |
| Rapport de base imprimable / « Enregistrer en PDF » | 🧪 Implémenté |
| Recherche de références cadastrales dans un texte | 🧪 Nouveau en 0.2.0 |
| Bouton de recherche dans l’annonce ouverte (permission `scripting`) | ⚠️ Non confirmé |
| Estimer la référence d’après l’emplacement approximatif de l’annonce (Consulta_RCCOOR) | 🧪 Implémenté, testé avec des réponses synthétiques · ⚠️ non testé avec de vraies annonces ni le service réel |
| Recherche par adresse (Consulta_DNPLOC) | 🧪 Implémenté, testé avec des réponses synthétiques · ⚠️ non testé avec le service réel |
| Lecture automatique de l’annonce : référence ou emplacement approximatif (optionnel) | 🧪 Implémenté, testé avec des réponses synthétiques · ⚠️ non testé avec de vraies annonces |
| Exporter et importer les dossiers (sauvegarde JSON locale) | 🧪 |
| Clic sur une parcelle pour obtenir sa référence | ⚠️ Non confirmé |
| Parcelles urbaines, plusieurs biens par parcelle, Canaries | ⚠️ Non confirmé |
| Conditions d’utilisation des portails et des services du Catastro et de l’IGN | ⚠️ Non confirmé |

---

<a id="shots"></a>
## 03 · Captures réelles

Extension 0.2.0 dans le panneau latéral de Chrome, avec une annonce ouverte dans l’onglet (7/12/2026, parcelle rurale à Vilalba, Lugo). Chaque donnée affiche sa source et sa date ; « Adresse » apparaît comme **non disponible** car la source n’a rien renvoyé : l’extension ne comble jamais les vides. Aucune garantie pour d’autres parcelles.

<p align="center">
  <img src="../assets/store/store-1-analizar.jpg" alt="Analyser : données officielles avec source et date." width="100%">
</p>

<p align="center"><sub>Analyser : données officielles avec source et date.</sub></p>

| | |
| :---: | :---: |
| <img src="../assets/store/store-2-mapa-espana.jpg" alt="Map / Mapa"> | <img src="../assets/store/store-3-mapa-ortofoto.jpg" alt="Orthophoto / Ortofoto"> |

> La page de gauche appartient à un portail immobilier tiers et n’est montrée que comme contexte. **INMUEBLEXUS n’est affilié à aucun portail**, et l’extension n’extrait ni prix, ni photos, ni descriptions des annonces : elle peut seulement chercher, à la demande, la référence cadastrale dans le texte visible ou, à défaut, l’emplacement approximatif pour **estimer** la parcelle (toujours signalée comme estimation).

---

<a id="how"></a>
## 04 · Fonctionnement

```mermaid
flowchart LR
    A(["✦ RÉFÉRENCE<br/>saisie ou trouvée dans l’annonce"]) ==> B["✓ VALIDER<br/>14 ou 20 caractères"]
    B ==> C["⌕ INTERROGER<br/>Catastro (données non protégées)"]
    C ==> D["▦ ANALYSER<br/>réponse XML"]
    D ==> E["◐ DOSSIER<br/>valeur + source + date + statut"]
    E ==> F(["⇪ RAPPORT<br/>imprimable · PDF"])
    E -. "enregistré sur votre appareil" .-> G[("Dossiers locaux")]
    D -. "valeur absente" .-> H["« Non disponible »<br/>jamais inventé"]
    classDef c1 fill:#062a3a,stroke:#00d4ff,stroke-width:2px,color:#e6fbff
    classDef c2 fill:#2a0f45,stroke:#a855f7,stroke-width:2px,color:#f3e8ff
    classDef c3 fill:#06301f,stroke:#34d399,stroke-width:2px,color:#e3fff3
    classDef c4 fill:#3a2a05,stroke:#fbbf24,stroke-width:2px,color:#fff7db
    class A,B c1
    class C,D c2
    class E,F,G c3
    class H c4
```

- **Vérifier, ne pas supposer.** Chaque donnée affiche sa source, sa date et son statut.
- **Traçabilité.** Héritée du contrôle non destructif : tout résultat remonte à son origine.
- **Ne jamais inventer.** Si la source ne renvoie rien, la donnée est *non disponible*.
- **Vos données restent sur votre appareil.** Ni backend ni comptes.
- **Permissions minimales, à la demande.** L’accès au Catastro est accordé explicitement ; `scripting` n’est utilisé qu’au clic sur le bouton de recherche dans l’annonce.
- **Statuts honnêtes.** Ce qui n’est pas confirmé est marqué comme tel.

---

<a id="try"></a>
## 05 · Essayer l’extension

**Prérequis :** Node.js, npm et Chrome.

```bash
cd extension
npm install
npm run build     # type-check + build extension/dist
npm test          # 58 unit tests
```

1. Ouvrir `chrome://extensions` → activer le **mode développeur** → **Charger l’extension non empaquetée** → choisir `extension/dist`.
2. Cliquer sur l’icône de l’extension : le panneau latéral s’ouvre.
3. Cliquer sur **Autoriser l’accès au Catastro**, saisir une vraie référence cadastrale (14 ou 20 caractères ; elle figure sur l’avis d’IBI) et cliquer sur **Interroger le Catastro**.
4. Enregistrer le dossier et ouvrir le **Rapport de base**. Sur la page du rapport, **Télécharger le PDF** ouvre la boîte d’impression : choisir « Enregistrer en PDF ».

> **Important :** l’analyse de la réponse XML du Catastro a été testée avec des réponses synthétiques et, manuellement, avec une parcelle rurale réelle. Il manque les cas urbains, les parcelles à plusieurs biens et les Canaries. Si une donnée apparaît comme « non disponible » ou si une erreur de format s’affiche, [ouvrez un ticket](../../../issues) avec le message (sans données personnelles) et l’analyseur sera corrigé.

---

<a id="scope"></a>
## 06 · Ce qu’elle fait et ne fait pas

| ✅ Fait | ⛔ Ne fait pas (encore) |
| --- | --- |
| Valide la référence cadastrale | Extraire prix, photos ou descriptions des portails |
| Interroge le Catastro : données descriptives et coordonnées | Recherche par adresse |
| Affiche chaque donnée avec source, date et statut | Urbanisme |
| Compare surface déclarée et cadastrale | Charges et dettes |
| Liste de contrôle des documents | Estimations de travaux et d’investissement |
| Onglet Carte avec les parcelles du Catastro | Comptes, paiements et backend |
| Dossiers enregistrés sur l’appareil |  |
| Rapport de base imprimable |  |

Du portail, elle ne cherche que, **à la demande**, la référence cadastrale dans le texte visible. **Rien de la colonne de droite n’est présenté comme fonctionnel.**

---

<a id="limits"></a>
## 07 · Limites connues

- Testé avec **une** parcelle rurale réelle ; cas urbains, multi-biens et Canaries en attente.
- Le bouton de recherche dans l’annonce et le clic sur parcelle sont **non confirmés**.
- Les conditions d’utilisation des portails et des services du Catastro et de l’IGN restent à examiner avant publication.
- La version 0.4.0 n’est **pas publiée** sur le Chrome Web Store.

---

## 08 · Contact

Projet de **Maximiliano Olmos Sánchez** — développeur indépendant, ancien contrôleur CND dans l’aérospatiale.

<p>
  <a href="https://github.com/maximiliano-olmos-developer"><img alt="GitHub" src="https://img.shields.io/badge/GITHUB-181717?style=for-the-badge&logo=github&logoColor=white"></a>
  <a href="https://www.linkedin.com/in/maximiliano-olmos-sanchez"><img alt="LinkedIn" src="https://img.shields.io/badge/LINKEDIN-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white"></a>
</p>

<p align="center"><sub>Think · Build · Ship · Evolve</sub></p>
