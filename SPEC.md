# Observatoire éditorial et territorial — Magazine Loire-Atlantique (20 numéros · #176 à #195)

Site statique destiné à être envoyé directement à la rédaction du magazine *Loire-Atlantique* (Département de Loire-Atlantique). Il restitue en français clair l'intégralité des 5 onglets de l'audit Macro sur 4 ans (20 numéros contigus, `#176` nov.–déc. 2022 à `#195` nov.–déc. 2026) : géolocalisation et couverture des 207 communes, multi-communes, formats, pagination (960 pages), rubriques, thématiques et base complète consultable et exportable.

## 1. Source de données unique (ne rien inventer)

Toutes les données sont pré-calculées dans `public/data/audit-data.json` (copié aussi dans `data/audit-data.json` si structure statique racine). Ne jamais inventer ni modifier un chiffre.

Chiffres clés de vérification :
- **20 numéros** contigus (`#176` à `#195`, novembre 2022 – décembre 2026)
- **Base géolocalisation (texte intégral) :** `1 153` articles (`758` géolocalisés = `65,7 %` : `462` commune unique `40,1 %`, `296` multi-communes `25,7 %`, `22` délégation `1,9 %`, `373` départemental Tout le 44 `32,4 %`). Note méthodologique à afficher discrètement : 19 numéros issus des archives structurées officielles `DAISY-texte`, n° 181 extrait du PDF officiel 48 pages.
- **Couverture territoriale :** `169 / 207` communes citées au moins une fois (`81,6 %`) ; `38` communes sans aucun article sur 4 ans (`18,4 %`, représentant `98 804` habitants).
- **Base éditoriale & pagination (20 numéros) :** `1 135` entrées éditoriales couvrant exactement `960,0` pages (`48,0` pages × 20 numéros), incluant couvertures, sommaires, autopromos et jeux photo, réparties en 6 formats, 15 rubriques/typologies et 13 thématiques.
- **Lien prototype carte en ligne :** `https://ayymer.github.io/carte-magazine-loire-atlantique/`

## 2. Design system : Lime (`https://design.how/systems/lime`) — règles strictes

Respecter fidèlement le design system Lime :

### Tokens de couleur (light par défaut + toggle dark via `[data-theme="dark"]`)
Utiliser uniquement des CSS custom properties (jamais de valeurs hex en dur dans les composants) :
- `--page`: `#ffffff` (dark `#0e0e0c`)
- `--surface`: `#f6f5f2` (dark `#1a1a17`) — cartes plates, puits, en-têtes de tableau
- `--surface-2`: `#efeeea` (dark `#262622`) — contrôles au repos, survol de ligne
- `--surface-3`: `#e6e4df` (dark `#32322d`) — état pressé, pistes de barres
- `--raised`: `#ffffff` (dark `#1f1f1c`) — panneaux flottants (Sheet, popover, tooltip)
- `--field`: `#f6f5f2` (dark `#1a1a17`) — champs de saisie et selects
- `--scrim`: `rgb(15 15 13 / 0.5)` (dark `rgb(0 0 0 / 0.64)`)
- `--fg`: `#0f0f0d` (dark `#f4f3ee`) — titres, texte principal
- `--fg-2`: `#4a4943` (dark `#c9c7be`) — descriptions, cellules de tableau
- `--fg-3`: `#6b6a63` (dark `#9a9890`) — légendes, hints, icônes secondaires
- `--fg-inverse`: `#ffffff` (dark `#0f0f0d`) — texte sur bouton `--ink`
- `--line`: `#e6e4df` (dark `#2e2e29`) — filets fins
- `--line-strong`: `#cfcdc6` (dark `#3f3f39`) — bordures de champs
- `--control`: `#85827a` (dark `#8a8880`)
- `--ink`: `#0f0f0d` (dark `#f4f3ee`) — bouton secondaire solide
- `--ink-hover`: `#2a2a26` (dark `#e1dfd7`)
- `--accent`: `#e4f222` (dark `#cad649`) — **UNIQUEMENT** sur l'action primaire unique (`Ouvrir la carte prototype`) et les segments actifs
- `--accent-hover`: `#d6e41a` (dark `#d6e262`)
- `--accent-active`: `#c4d211` (dark `#bac534`)
- `--on-accent`: `#0f0f0d` — **JAMAIS** de texte blanc sur le lime
- `--accent-wash`: `#f5f9c4` (dark `#2b2e0c`) — ligne sélectionnée, élément mis en avant
- `--accent-line`: `#7c8700` (dark `#cad649`) — anneau `:focus-visible` 2px, traits/icônes/accent sur fond clair
- `--success`: `#1e8e4a` / `--success-tint`: `#e5f5ea` / `--success-text`: `#17703a`
- `--warn`: `#c27a00` / `--warn-tint`: `#fff3d6` / `--warn-text`: `#8a5200`
- `--danger`: `#d93636` / `--danger-tint`: `#fdebeb` / `--danger-text`: `#b42323`

### Typographie, rayons, élévation et anti-slop Lime
- Police : `Hanken Grotesk` (Google Fonts `400;500;600` uniquement — **jamais de graisse 700**), `ui-sans-serif, system-ui, sans-serif`.
- Échelle stricte : `12px`, `14px`, `16px`, `18px`, `22px`, `28px`, `36px`.
- **`font-variant-numeric: tabular-nums`** sur TOUS les chiffres, pourcentages, compteurs et colonnes numériques (colonnes numériques alignées à droite `text-align: end`).
- **Casse de phrase stricte en français** : zéro MAJUSCULES décoratives (`text-transform: uppercase` interdit), zéro `letter-spacing` positif, zéro sur-titre/eyebrow au-dessus des titres (`01 · Synthèse` interdit), zéro emoji, zéro tiret cadratin (`—`) dans la prose.
- **Anti-slop obligatoire :**
  - Pas de rangée de 4 cartes statistiques identiques. Ouvrir chaque vue par un grand chiffre de synthèse (`36px` ou `28px`, `font-weight: 600`) accompagné d'une phrase éditoriale claire (`14px`–`16px`, `--fg-2`, max `65ch`).
  - Utiliser l'espace avant d'encadrer : pas de carte imbriquée dans une carte, pas de tuile d'icône décorative, pas de barre colorée latérale (`border-left`), pas de dégradé décoratif ni de glassmorphisme.
  - **Une seule action primaire lime avec glow subtil** dans l'en-tête (`Ouvrir la carte prototype`), toute autre action en variante `secondary` (`--surface-2`), `outline` ou `ink` (`--ink`).
  - Rayons par rôle : boutons/chips/badges/segmented en pill (`999px`), champs de saisie en `12px`, cartes/panneaux en `16px`, panneau latéral (Sheet) en `24px`.
  - En-tête sticky sans bordure en haut de page, affichant `border-bottom: 1px solid var(--line)` dès que la page défile.
  - Anneau focus clavier `2px solid var(--accent-line)` avec `outline-offset: 2px` sur chaque élément interactif.

## 3. Architecture des 4 vues (navigation par Tabs Lime)

Navigation claire sur une seule page fluide (avec hash URL `#synthese`, `#territoires`, `#formats`, `#base` pour liens partageables) + bascule thème Clair/Sombre + bouton secondaire `Exporter CSV` + action primaire lime `Ouvrir la carte prototype`.

### Vue 1 : `Synthèse` (20 numéros · 1 153 articles · 4 ans)
1. **Chiffre clé d'ouverture :** `65,7 %` des articles citent au moins une commune de Loire-Atlantique (`758` sur `1 153`), soit le double de l'impression donnée par la seule rubrique *Près de chez vous* (`30,4 %`). Phrase d'explication directe pour la rédaction.
2. **Répartition géographique globale (graphique Donut SVG natif + liste interactive) :** `Commune unique` (`462` · `40,1 %`), `Multi-communes` (`296` · `25,7 %`), `Départemental (Tout le 44)` (`373` · `32,4 %`), `Délégation / Territoire` (`22` · `1,9 %`). Palette strictly Lime (`--fg`, `--accent-line`, `--surface-3`/`--fg-3`, `--warn`), infobulle au survol, clic sur un segment renvoie vers la `Base complète` pré-filtrée sur cette portée.
3. **Évolution sur 20 numéros (`#176` à `#195`) :** Graphique en barres empilées SVG (20 colonnes chronologiques, hover détaillant parution, total, part géolocalisée, commune unique / multi / Tout le 44, et mention discrète pour `#181` extrait du PDF).
4. **Géolocalisation par rubrique :** Liste classée avec barres proportionnelles SVG montrant pour les 16 rubriques le nombre total d'articles et la part géolocalisée (`Je me souviens 95 %`, `Agenda 86 %`, `Portrait 85 %`, `En images 84 %`, `Vos initiatives 66 %`, `Grand Dossier 51 %`, etc.).
5. **Le défi multi-communes (`296` articles · `25,7 %`) :** Distribution (`149` à 2 communes, `68` à 3, `60` à 4–5, `19` à 6+ dont le record `#188 · 10 idées pour cet été` avec 19 communes) + encadré synthétique expliquant la solution retenue sur la carte prototype (1 ancre principale + surlignage simultané des polygones liés, sans dupliquer les épingles).

### Vue 2 : `Territoires` (207 communes & zones blanches)
1. **Chiffre clé d'ouverture :** `169 / 207` communes couvertes (`81,6 %`) et `38` zones blanches (`18,4 %` · `98 804` habitants sans article sur 4 ans).
2. **Carte SVG interactive des 207 communes de Loire-Atlantique :**
   - Utilise les vrais tracés `communesGeo` de `audit-data.json` (`viewBox` calculé automatiquement ou `0 0 900 760` calé sur les coordonnées `cx/cy/path` réelles).
   - Palette neutre-à-olive Lime (blanc/surface pour 0, tons gris-olive progressifs selon le volume de citations, olive soutenu pour les plus citées).
   - Contrôle `Segmented` pour basculer entre **Toutes les communes (densité)** et **Mettre en avant les 38 zones blanches** (`--warn-tint` / `--warn`), plus filtre par délégation.
   - Survol : infobulle flottante (`--raised`, `--shadow-menu`) avec nom, délégation, population, nombre de citations et d'articles en sujet principal.
   - Clic sur une commune : ouvre le panneau latéral (`Sheet` 400px) listant tous les articles citant cette commune (ou un message clair s'il s'agit d'une zone blanche, avec population et lien direct vers la recherche).
3. **Répartition par délégation (6 délégations) :** Tableau propre montrant communes couvertes / zones blanches / % de couverture / population en zone blanche / articles citant la délégation.
4. **Top 25 des communes les plus citées & Liste complète des 38 zones blanches :** Deux tableaux triables côte à côte (ou empilés sur mobile), colonnes numériques alignées à droite, clic sur une commune du Top 25 ouvrant ses articles dans le `Sheet`.

### Vue 3 : `Formats et typologies` (Audit éditorial complet · 20 numéros · 960 pages)
1. **Chiffre clé d'ouverture :** `960` pages analysées sur `20` numéros (`48` pages par numéro, `1 135` entrées éditoriales), dont près de la moitié consacrée aux formats longs.
2. **Répartition par format (graphique en barres horizontales + tableau) :** `Long`, `Moyen`, `Court`, `Brève`, `Autopromo`, `Repère` — bascule `Segmented` entre **Part des pages (%)** et **Nombre d'entrées**.
3. **Thématiques éditoriales (13 sujets) :** Graphique en barres horizontales trié par pages cumulées (avec bascule pages / nombre d'articles) mettant en lumière le poids de *Solidarité / Social*, *Culture & Patrimoine*, *Environnement*, *Éducation*, *Mobilité*, *Seniors*, etc.
4. **Poids des 15 rubriques & référentiel des typologies :** Tableau clair associant chaque rubrique à son nombre d'entrées, ses pages cumulées, sa part de pagination, sa longueur type et son rôle éditorial (issu de l'onglet `Typologies`).

### Vue 4 : `Base complète` (Explorer & exporter les 2 bases Macro)
1. **Bascule `Segmented` :**
   - **Base géolocalisation (`1 153` articles)** : filtres combinables par recherche texte, numéro (`#176`–`#195`), rubrique, portée géographique, multi-communes (`Tous` / `Multi-communes uniquement`), délégation, commune.
   - **Base éditoriale & pagination (`1 135` entrées · `960` pages)** : filtres par recherche texte, numéro, rubrique/typologie, format, thématique.
2. **Tableau Lime triable et paginé** (ex. 50 lignes par page, compteur de résultats exact, colonnes numériques alignées à droite, bouton `Réinitialiser les filtres`, bouton `Exporter la sélection (CSV)` téléchargeant un CSV UTF-8 avec BOM directement ouvrable dans Excel).
3. **Panneau latéral (`Sheet` 400px)** au clic sur une ligne : titre complet, numéro/parution, rubrique, résumé/extrait, liste complète des communes citées (cliquables pour filtrer), délégations, placement carte, et liens directs vers le **PDF officiel** et **Calaméo**.

## 4. Stack technique & déploiement GitHub Pages

- Construire une application propre, rapide et maintenable (Vite + TypeScript ou vanilla HTML/CSS/JS modulaire — sans librairie de graphiques externe lourde : privilégier des graphiques SVG natifs sur mesure parfaitement alignés aux tokens CSS Lime).
- Configurer `base: '/audit-magazine-loire-atlantique/'` (si Vite) ou des chemins relatifs `./` (si vanilla) pour que le déploiement sur `https://ayymer.github.io/audit-magazine-loire-atlantique/` fonctionne sans aucune erreur 404 d'asset.
- Ajouter un workflow GitHub Actions `.github/workflows/deploy.yml` (ou publier la branche `gh-pages` + `.nojekyll`) afin que le site soit déployé automatiquement sur GitHub Pages.
- Ajouter des balises `<title>`, `<meta name="description">`, `og:title`, `og:description` en français (sans aucune donnée privée) et une feuille de style `@media print` propre.
- Vérifier zéro erreur TypeScript / console / réseau, tester le responsive (desktop `1440px` et mobile `390px`), tester le mode sombre, chaque onglet, la carte SVG des 207 communes, le panneau latéral, et l'export CSV.
- Pousser sur `origin main` (et `gh-pages` si publication directe) avec un historique git propre.
