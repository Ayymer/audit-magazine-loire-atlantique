# Observatoire du magazine Loire-Atlantique (20 numéros · #176 à #195)

Site statique de restitution éditoriale et territoriale destiné à la rédaction du magazine *Loire-Atlantique*, couvrant 4 années complètes (`#176` nov.–déc. 2022 à `#195` nov.–déc. 2026) et conçu avec le design system [Lime](https://design.how/systems/lime).

## Contenu du dépôt
- `SPEC.md` : spécification complète du site (4 vues, tokens Lime light/dark, règles anti-slop, graphiques SVG, carte interactive des 207 communes, export CSV, déploiement GitHub Pages).
- `public/data/audit-data.json` : jeu de données unifié et vérifié issu des 5 onglets Macro (`1 153` articles géolocalisés en texte intégral, `1 135` entrées éditoriales sur `960` pages, `207` polygones de communes, `38` zones blanches, `Top 25`, `6` délégations, typologies).
- `exports/audit-20-numeros-communes.csv` : export CSV de la base géolocalisation (`1 153` articles).
- `exports/audit-editorial-20-numeros.csv` : export CSV de la base éditoriale & pagination (`1 135` entrées · `960` pages).
