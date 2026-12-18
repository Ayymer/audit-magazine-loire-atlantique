# Observatoire éditorial et territorial du magazine *Loire-Atlantique* (`#176` à `#195`)

Observatoire éditorial et territorial de 4 années complètes du magazine bimestriel *Loire-Atlantique* (20 numéros, 960 pages), restituant la couverture des 207 communes et la structure des formats, rubriques et thématiques.

- **Observatoire en ligne :** [observatoire-mag44.aymericfremont.com](https://observatoire-mag44.aymericfremont.com/)
- **Prototype interactif compagnon (*Le Mag' 44*) :** [ayymer.github.io/carte-magazine-loire-atlantique](https://ayymer.github.io/carte-magazine-loire-atlantique/)
- **Portfolio :** [aymericfremont.com](https://aymericfremont.com)

> **Avertissement (projet académique non officiel)**
> Ce site est un projet académique indépendant de recherche et design éditorial mené en 2026 dans le cadre du Master Media Design Lab à l'École de design Nantes Atlantique (EDNA · Projet long, Groupe 1). Il ne s'agit pas d'un site officiel du Département de Loire-Atlantique et ses contenus n'engagent pas la collectivité.

## Chiffres clés

| Indicateur | Valeur | Précision |
| --- | ---: | --- |
| **Numéros analysés** | **20** | `#176` à `#195` (novembre 2022 – décembre 2026) |
| **Pages auditées** | **960** | 48 pages par numéro (relevé page à page) |
| **Entrées éditoriales** | **1 135** | Classées par format, rubrique et thématique |
| **Articles analysés** | **1 153** | 1 153 articles analysés (dont 785 localisés sur au moins une commune : 472 commune unique et 313 multi-communes) — 19 archives DAISY-texte + n° 181 (PDF officiel) |
| **Articles localisés** | **785** | `68,1 %` — **472** commune unique et **313** multi-communes |
| **Portée départementale (Tout le 44)** | **346** | `30,0 %` des articles rédactionnels |
| **Portée délégation / territoire** | **22** | `1,9 %` des articles rédactionnels |
| **Communes citées** | **179 / 207** | `86,5 %` des communes de Loire-Atlantique |
| **Communes sans mention détectée** | **28** | `13,5 %` — représentant **68 905 habitants** (INSEE 2023) |

## Les 5 vues de l'observatoire

1. **Synthèse** : vue d'ensemble croisant couverture territoriale, équilibre des formats et évolution sur les 20 numéros.
2. **Territoires** : carte interactive des 207 communes de Loire-Atlantique, classement des communes les plus citées, analyse par délégation et inventaire des 28 communes sans mention détectée.
3. **Formats et typologies** : répartition des 1 135 entrées et des 960 pages par format éditorial (brève, court, moyen, long, autopromo, repère), rubrique et thématique.
4. **Base complète** : exploration filtrable et triable des deux bases (1 153 articles analysés — dont 785 localisés sur au moins une commune : 472 commune unique et 313 multi-communes — et 1 135 entrées éditoriales) avec panneau latéral de détail et liens vers les numéros officiels.
5. **Méthodologie et sources** : glossaire des formats, provenance des sources publiques, règles de géolocalisation et de désambiguïsation, limites méthodologiques, inventaire des 20 numéros, crédits, licences et mentions légales.

**Export CSV :** le bouton **Exporter CSV** (en-tête) et la vue *Base complète* permettent d'exporter la sélection active en CSV ; les jeux consolidés sont également archivés dans [`exports/`](./exports/) et [`public/data/audit-data.json`](./public/data/audit-data.json).

## Développement local et build

Prérequis : Node.js 20+ (Node 22 utilisé en CI) et npm.

```bash
npm ci
npm run dev
npm run build
```

- `npm run dev` lance le serveur local Vite avec rechargement à chaud.
- `npm run build` exécute la vérification TypeScript (`tsc --noEmit`) puis génère le site statique dans `dist/` (avec chemins relatifs `base: './'` et copie de `public/CNAME`).
- `npm run preview` permet de prévisualiser le build de production localement.

## Crédits & sources

- **Réalisation, audit, données et développement :** [Aymeric Fremont](https://aymericfremont.com)
- **Cadre pédagogique :** [École de design Nantes Atlantique (EDNA · Media Design Lab)](https://www.lecolededesign.com/) — Master Media Design Lab, Projet long (Groupe 1, 2026)
- **Système de design :** [Lime](https://design.how/systems/lime) ([github.com/arla6ka/design.how](https://github.com/arla6ka/design.how))
- **Archives du magazine *Loire-Atlantique* :** numéros `#176` à `#195` publiés par le Département de Loire-Atlantique — [tous les magazines Loire-Atlantique](https://www.loire-atlantique.fr/44/nos-magazines/tous-les-magazines-loire-atlantique/c_1340623) (archives structurées DAISY-texte et éditions PDF officielles)
- **Populations communales :** **INSEE — populations légales 2023** (décret de décembre 2025 en vigueur au 1er janvier 2026, via `geo.api.gouv.fr`)
- **Contours administratifs des 207 communes :** **IGN / Etalab — Admin Express COG 2026** (millésime au 1er janvier 2026, via `geo.api.gouv.fr`)

## Licences & confidentialité

Ce dépôt distingue **3 niveaux de licences** :

1. **Code source et outillage applicatif :** [Licence MIT](./LICENSE) (`Copyright (c) 2026 Aymeric Fremont`).
2. **Indicateurs et agrégations d'audit (`exports/*.csv`, `public/data/audit-data.json`) et données publiques réutilisées :** [Licence Ouverte / Open Licence 2.0 (Etalab)](https://www.data.gouv.fr/pages/legal/licences/etalab-2-0). Cette licence couvre nos propres métriques et agrégations structurées ainsi que les jeux publics réutilisés (**INSEE — populations légales 2023, décret de décembre 2025 en vigueur au 1er janvier 2026** ; **IGN / Etalab — Admin Express COG 2026, millésime au 1er janvier 2026**), **à l'exclusion expresse des titres, extraits et contenus éditoriaux du magazine *Loire-Atlantique***.
3. **Contenus du magazine *Loire-Atlantique* :** **droits réservés**. Les textes, titres, extraits, photographies et maquettes des numéros `#176` à `#195` demeurent la propriété exclusive du **Département de Loire-Atlantique**, de ses journalistes et de ses photographes ; ils ne sont référencés ici qu'à des fins d'analyse éditoriale et de recherche académique, avec liens directs vers les archives officielles.

**Confidentialité (RGPD) & contact :**
- **Aucun traceur analytique ni cookie publicitaire côté application** ; seule la préférence clair/sombre est stockée localement dans le navigateur (`localStorage`).
- **Données techniques standards :** l'hébergeur **GitHub Pages** (GitHub Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis) journalise les adresses IP à des fins de sécurité, et les polices sont chargées depuis **Google Fonts** (`fonts.googleapis.com` / `fonts.gstatic.com`).
- **Contact / demande de rectification ou de retrait :** via [aymericfremont.com](https://aymericfremont.com).
