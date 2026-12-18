import type { AuditData } from '../types';
import { escapeHtml, fmtInt, fmtPages, fmtPct, ICONS } from '../utils/format';

export function renderMethodologieView(container: HTMLElement, data: AuditData): void {
  const { meta, sources, geoSummary, editorialSummary } = data;
  const publicDatasets = sources.datasets.filter((d) => d.id !== 'macro-audit');
  const delegScopeCount = geoSummary.scopes.find((s) => s.id === 'delegation')?.count ?? 0;
  const deptScopeCount = geoSummary.scopes.find((s) => s.id === 'departemental')?.count ?? 0;
  const daisyIssues = sources.issues.filter((i) => i.daisyZipUrl);
  const pdfOnlyIssues = sources.issues.filter((i) => !i.daisyZipUrl);
  const daisyCounts = daisyIssues.map((i) => i.geoArticles);
  const minDaisy = Math.min(...daisyCounts);
  const maxDaisy = Math.max(...daisyCounts);
  const issue181 = sources.issues.find((i) => i.issue === '#181');
  const pagesPerIssue = meta.totalPages / meta.issueCount;

  const totalGeoFromIssues = sources.issues.reduce((acc, i) => acc + i.geoArticles, 0);
  const totalEdFromIssues = sources.issues.reduce((acc, i) => acc + i.editorialEntries, 0);
  const totalPagesFromIssues = sources.issues.reduce((acc, i) => acc + i.pages, 0);

  const formatMap = new Map(editorialSummary.byFormat.map((f) => [f.label, f]));
  const glossaryFormats = [
    {
      label: 'Brève',
      calibrage: '1/4 à 1/2 page',
      definition:
        'Information courte et autonome (annonce locale, rendez-vous agenda, décision rapide), lue en quelques secondes.',
      rubriques: 'Près de chez vous, Quoi de neuf ?, Bon à savoir & Agenda',
    },
    {
      label: 'Court',
      calibrage: '1/3 à 1 page',
      definition:
        'Éclairage synthétique ou encadré développé : édito, délibération expliquée, initiative locale ou repère pratique.',
      rubriques: 'Édito, C’est voté, Vos initiatives, Bon à savoir',
    },
    {
      label: 'Moyen',
      calibrage: '1/2 à 2 pages',
      definition:
        'Article structuré avec angle, témoignage ou questions-réponses, sans atteindre l’ampleur d’un grand format.',
      rubriques: 'Quoi de neuf ?, Près de chez vous, Je m’engage, Je me souviens',
    },
    {
      label: 'Long',
      calibrage: '1 à 7 pages',
      definition:
        'Grand format éditorial : enquête, reportage, grand portrait, dossier thématique, reportage photo ou bande dessinée.',
      rubriques: 'Grand Dossier, En images, La BD, Portrait',
    },
    {
      label: 'Autopromo',
      calibrage: '1 pleine page',
      definition:
        'Page de communication ou de campagne institutionnelle du Département (services, dispositifs, appels à participation) hors rédactionnel classique.',
      rubriques: 'Habillage & Autopromo',
    },
    {
      label: 'Repère',
      calibrage: '1 pleine page (2 / n°)',
      definition:
        'Pages structurelles d’orientation qui ouvrent chaque numéro : la couverture (une) et le sommaire / ours.',
      rubriques: 'Habillage & Autopromo',
    },
  ];

  const glossaryFormatsHtml = glossaryFormats
    .map((item) => {
      const stats = formatMap.get(item.label);
      return `
        <tr>
          <td class="cell-primary">${escapeHtml(item.label)}</td>
          <td><span class="badge badge-neutral">${escapeHtml(item.calibrage)}</span></td>
          <td>${escapeHtml(item.definition)}</td>
          <td>${escapeHtml(item.rubriques)}</td>
          <td class="num">
            ${
              stats
                ? `<span class="cell-primary">${fmtInt(stats.count)}</span> <span class="cell-secondary">(${fmtPct(stats.pagePct)} p.)</span>`
                : '—'
            }
          </td>
        </tr>
      `;
    })
    .join('');

  const datasetsRowsHtml = sources.datasets
    .map(
      (ds) => `
      <tr>
        <td><span class="badge badge-neutral">${escapeHtml(ds.category)}</span></td>
        <td class="cell-primary">${escapeHtml(ds.name)}</td>
        <td>${escapeHtml(ds.producer)}</td>
        <td>${escapeHtml(ds.coverage)}</td>
        <td class="num">
          <a class="source-pill-link" href="${escapeHtml(ds.url)}" target="_blank" rel="noopener noreferrer">
            Consulter ${ICONS.external}
          </a>
        </td>
      </tr>
    `
    )
    .join('');

  const ambiguousChipsHtml = sources.ambiguousCommunes
    .map((name) => `<span class="chip-static">${escapeHtml(name)}</span>`)
    .join('');

  const issueRowsHtml = sources.issues
    .map((item) => {
      const isPdf = !item.daisyZipUrl;
      const badgeClass = isPdf ? 'badge-warn' : 'badge-neutral';
      const links: string[] = [];
      if (item.pageUrl) {
        links.push(
          `<a class="source-pill-link" href="${escapeHtml(item.pageUrl)}" target="_blank" rel="noopener noreferrer">Page ${ICONS.external}</a>`
        );
      }
      if (item.pdfUrl) {
        links.push(
          `<a class="source-pill-link" href="${escapeHtml(item.pdfUrl)}" target="_blank" rel="noopener noreferrer">PDF ${ICONS.external}</a>`
        );
      }
      if (item.daisyZipUrl) {
        links.push(
          `<a class="source-pill-link" href="${escapeHtml(item.daisyZipUrl)}" target="_blank" rel="noopener noreferrer">DAISY ${ICONS.external}</a>`
        );
      }
      if (item.calameoUrl) {
        links.push(
          `<a class="source-pill-link" href="${escapeHtml(item.calameoUrl)}" target="_blank" rel="noopener noreferrer">Calaméo ${ICONS.external}</a>`
        );
      }

      return `
        <tr>
          <td class="num">
            <span class="cell-primary">${escapeHtml(item.issue)}</span>
            <span class="cell-secondary">${escapeHtml(item.parution)}</span>
          </td>
          <td><span class="badge ${badgeClass}">${escapeHtml(item.extractionSource)}</span></td>
          <td class="num">${fmtInt(item.geoArticles)}</td>
          <td class="num">${fmtInt(item.editorialEntries)}</td>
          <td class="num">${fmtPages(item.pages)}</td>
          <td><div class="source-links-row">${links.join('')}</div></td>
        </tr>
      `;
    })
    .join('');

  container.innerHTML = `
    <section class="view-hero">
      <div class="hero-stat-block">
        <h2 class="hero-figure">${fmtInt(publicDatasets.length)} sources publiques</h2>
        <p class="hero-lead">
          Chaque chiffre présenté dans cet observatoire s'appuie sur ${fmtInt(publicDatasets.length)} sources publiques de référence et le tableur d'audit consolidé : archives officielles du Département de Loire-Atlantique, populations de référence INSEE 2023 et contours administratifs IGN / Etalab.
        </p>
      </div>
      <div class="hero-inline-facts">
        <span class="hero-fact"><span class="hero-fact-val">${fmtInt(meta.issueCount)}</span> numéros sources (${escapeHtml(meta.issueRange)})</span>
        <span class="hero-fact-sep" aria-hidden="true"></span>
        <span class="hero-fact"><span class="hero-fact-val">${fmtInt(meta.totalPopulation)}</span> habitants (INSEE 2023)</span>
        <span class="hero-fact-sep" aria-hidden="true"></span>
        <span class="hero-fact"><span class="hero-fact-val">${fmtInt(meta.communesTotal)}</span> communes</span>
        <span class="hero-fact-sep" aria-hidden="true"></span>
        <span class="hero-fact"><span class="hero-fact-val">${fmtPages(meta.totalPages)}</span> pages vérifiées</span>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <div class="section-heading">
          <h3 class="section-title">Glossaire : définitions des formats et notions clés</h3>
          <p class="section-subtitle">
            Pour lire tous les graphiques sans ambiguïté, voici ce que recouvre chaque format éditorial et chaque terme utilisé dans l’observatoire.
          </p>
        </div>
      </div>

      <div class="table-shell" style="margin-bottom: 20px;">
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Format</th>
                <th>Calibrage type</th>
                <th>Définition</th>
                <th>Rubriques typiques</th>
                <th class="num">Volume (20 n°)</th>
              </tr>
            </thead>
            <tbody>
              ${glossaryFormatsHtml}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <ul class="method-list">
          <li>
            <strong>Entrée éditoriale (${fmtInt(meta.editorialEntryCount)}) vs Article géolocalisé (${fmtInt(meta.geoArticleCount)}) :</strong> une <em>entrée éditoriale</em> correspond à tout bloc occupant de l’espace dans les 48 pages d’un numéro (y compris couverture, sommaire, autopromos et jeux photo). Un <em>article géolocalisé</em> désigne uniquement un contenu rédactionnel extrait en texte intégral pour l’analyse territoriale.
          </li>
          <li>
            <strong>Commune unique vs Multi-communes :</strong> un article est classé <em>commune unique</em> lorsqu’une seule commune de Loire-Atlantique est détectée dans son texte, et <em>multi-communes</em> dès qu’il en cite deux ou davantage.
          </li>
          <li>
            <strong>Ancre principale :</strong> pour un article multi-communes, commune retenue comme point d’entrée sur la carte (pondérée par la présence dans le titre puis dans l’attaque du texte), les autres communes citées restant liées et surlignées.
          </li>
          <li>
            <strong>Aucune mention détectée (« zone blanche ») :</strong> commune de Loire-Atlantique pour laquelle aucun des ${fmtInt(meta.geoArticleCount)} articles analysés sur 4 ans ne comporte de citation détectée. Cela ne préjuge pas d’actions du Département hors magazine.
          </li>
          <li>
            <strong>Archive DAISY-texte :</strong> format structuré accessible (XML/texte) publié officiellement par le Département pour les personnes empêchées de lire, utilisé ici comme source propre pour ${fmtInt(daisyIssues.length)} numéros sur ${fmtInt(meta.issueCount)}.
          </li>
        </ul>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <div class="section-heading">
          <h3 class="section-title">Sources des données et provenance des populations</h3>
          <p class="section-subtitle">
            Les effectifs d'habitants affichés dans l'observatoire (<strong>${fmtInt(meta.totalPopulation)}</strong> habitants au total en Loire-Atlantique, dont <strong>${fmtInt(meta.zeroPopulation)}</strong> habitants dans les <strong>${fmtInt(meta.communesZero)}</strong> communes sans mention détectée) proviennent exclusivement de la source officielle <strong>${escapeHtml(meta.populationSource)}</strong>.
          </p>
        </div>
      </div>

      <div class="table-shell">
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Catégorie</th>
                <th>Source</th>
                <th>Producteur</th>
                <th>Périmètre</th>
                <th class="num">Accès</th>
              </tr>
            </thead>
            <tbody>
              ${datasetsRowsHtml}
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <div class="section-heading">
          <h3 class="section-title">Deux bases complémentaires (${fmtInt(meta.geoArticleCount)} articles et ${fmtInt(meta.editorialEntryCount)} entrées)</h3>
          <p class="section-subtitle">
            L'audit combine deux grilles d'analyse distinctes sur les mêmes ${fmtInt(meta.issueCount)} numéros. Leurs effectifs diffèrent volontairement selon leur objet.
          </p>
        </div>
      </div>

      <div class="table-shell">
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Critère</th>
                <th>Base géolocalisation (texte intégral)</th>
                <th>Base éditoriale et pagination</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="cell-primary">Volume total</td>
                <td class="cell-primary num">${fmtInt(meta.geoArticleCount)} articles</td>
                <td class="cell-primary num">${fmtInt(meta.editorialEntryCount)} entrées · ${fmtPages(meta.totalPages)} pages</td>
              </tr>
              <tr>
                <td class="cell-primary">Périmètre inclus</td>
                <td>Articles rédactionnels uniquement, extraits en texte intégral (couvertures, sommaires, autopromos et jeux photo exclus).</td>
                <td>Exhaustivité de la pagination (${fmtPages(pagesPerIssue)} pages par numéro), incluant couvertures, sommaires, autopromos, tribunes et jeux photo.</td>
              </tr>
              <tr>
                <td class="cell-primary">Sources d'extraction</td>
                <td>${fmtInt(daisyIssues.length)} numéros issus des archives structurées officielles DAISY-texte et ${fmtInt(pdfOnlyIssues.length)} numéro (#181) extrait du PDF officiel de 48 pages.</td>
                <td>Relevé page à page sur les 20 PDF officiels, classé en 6 formats, 15 rubriques/typologies et 13 thématiques.</td>
              </tr>
              <tr>
                <td class="cell-primary">Vues alimentées</td>
                <td>Synthèse (volet territorial), Territoires (carte des 207 communes et zones blanches), Base complète (onglet géolocalisation).</td>
                <td>Synthèse (volet éditorial), Formats et typologies, Base complète (onglet éditorial et pagination).</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <div class="section-heading">
          <h3 class="section-title">Protocole de géolocalisation et désambiguïsation</h3>
          <p class="section-subtitle">
            Règles appliquées pour relier chaque article aux ${fmtInt(meta.communesTotal)} communes de Loire-Atlantique tout en limitant les faux positifs sur les noms ambigus.
          </p>
        </div>
      </div>

      <div class="grid-2">
        <div class="panel callout-stack">
          <h4 class="callout-title">Appariement communal et hiérarchie d'ancrage</h4>
          <ul class="method-list">
            <li>
              <strong>Normalisation préalable du texte :</strong> avant détection, les ligatures (œ/oe), les accents, les contractions d'articles (au, aux, du, des) et les césures typographiques InDesign en fin de ligne sont normalisés, et les bandeaux de délégation de la rubrique <em>Près de chez vous</em> sont écartés pour ne pas sur-attribuer les chefs-lieux.
            </li>
            <li>
              <strong>Détection en texte intégral :</strong> recherche sur les <strong>${fmtInt(meta.communesTotal)}</strong> noms officiels INSEE, enrichie des communes déléguées et lieux emblématiques rattachés à leur commune actuelle (par exemple Ancenis vers Ancenis-Saint-Géréon, Varades vers Loireauxence, Île Dumet vers Piriac-sur-Mer, Garenne Lemot vers Gétigné). Le record <em>${escapeHtml(meta.maxMultiArticle.issue)} · ${escapeHtml(meta.maxMultiArticle.title)}</em> (<strong>${fmtInt(meta.maxMultiArticle.count)}</strong> communes) inclut ainsi des correspondances par lieu ou alias et non 19 noms de communes littéraux.
            </li>
            <li>
              <strong>Comptage des mentions.</strong> Une commune compte une fois par article. Pour un trajet, les deux communes nommées comptent, avec ou sans espaces autour du tiret. Ainsi, l’axe Nantes-Pornic compte pour Nantes et Pornic.
            </li>
            <li>
              <strong>Vérification du contexte.</strong> Nantes-Sud est rattaché à Nantes. Sainte-Anne-de-Campbon est l’<a href="https://www.sainte-anne-sur-brivet.fr/wp-content/uploads/2023/10/Ste-Anne-sur-Brivet-modif-PLU-partie-1-rapport.pdf#page=3" target="_blank" rel="noopener noreferrer">ancien nom de Sainte-Anne-sur-Brivet</a>. Dans le numéro 187, page 43, <em>La Marne</em> désigne une péniche à Nantes. La commune homonyme est donc écartée pour cet article.
            </li>
            <li>
              <strong>Ancre principale.</strong> Le titre est prioritaire. Chaque mention vaut 5 points dans le titre, 2 dans les 380 premiers caractères du texte et 1 ensuite. À égalité, la première mention l’emporte. Cette estimation peut différer du sujet principal de l’article.
            </li>
            <li>
              <strong>Gestion multi-communes (${fmtInt(meta.multiCommuneCount)} articles · ${fmtPct(meta.multiCommunePct)}) :</strong> un seul repère est placé sur l'ancre principale tandis que tous les polygones liés sont surlignés simultanément sur la carte, sans dupliquer les épingles.
            </li>
            <li>
              <strong>Repli délégation ou départemental :</strong> en l'absence de commune détectée, l'article est classé au niveau de sa délégation (<strong>${fmtInt(delegScopeCount)}</strong> articles) ou en portée départementale Tout le 44 (<strong>${fmtInt(deptScopeCount)}</strong> articles).
            </li>
          </ul>
        </div>

        <div class="panel callout-stack">
          <h4 class="callout-title">Règle stricte pour les ${fmtInt(sources.ambiguousCommunes.length)} noms communs homonymes</h4>
          <p class="callout-text">
            Certaines communes de Loire-Atlantique partagent leur nom avec un mot courant du français ou un autre territoire. Pour limiter les erreurs, ces ${fmtInt(sources.ambiguousCommunes.length)} communes ne sont retenues qu'en présence d'un contexte géographique explicite (préposition de lieu, mention de la délégation, commune voisine ou précision locale) :
          </p>
          <div class="chip-row" aria-label="Liste des 15 communes soumises à une règle de contexte géographique">
            ${ambiguousChipsHtml}
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <div class="section-heading">
          <h3 class="section-title">Limites méthodologiques connues</h3>
          <p class="section-subtitle">Points d'attention à garder en tête lors de l'interprétation éditoriale des résultats.</p>
        </div>
      </div>

      <div class="panel-bordered">
        <ul class="method-list">
          <li>
            <strong>Extraction spécifique du numéro #181 :</strong> contrairement aux ${fmtInt(daisyIssues.length)} autres parutions qui disposaient d'une archive structurée DAISY-texte (${fmtInt(minDaisy)} à ${fmtInt(maxDaisy)} articles par numéro), le numéro #181 a été extrait depuis le PDF officiel de 48 pages (<strong>${fmtInt(issue181?.geoArticles ?? 42)}</strong> articles détectés), ce qui peut légèrement sous-représenter certaines brèves de cette parution.
          </li>
          <li>
            <strong>Mentions textuelles et sujets principaux :</strong> la détection en texte intégral comptabilise toute citation pertinente d'une commune, y compris en référence secondaire dans un dossier ou un agenda. C'est pourquoi la vue <em>Territoires</em> distingue systématiquement le nombre d’articles qui mentionnent la commune et ceux qui la retiennent comme ancre principale.
          </li>
          <li>
            <strong>Marge d'erreur résiduelle sur les noms propres :</strong> malgré la liste de désambiguïsation des ${fmtInt(sources.ambiguousCommunes.length)} homonymes, des erreurs peuvent subsister sur certains patronymes, enseignes ou toponymes extérieurs au département ; une relecture rédactionnelle reste recommandée avant toute communication institutionnelle chiffrée.
          </li>
        </ul>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <div class="section-heading">
          <h3 class="section-title">Inventaire des ${fmtInt(sources.issues.length)} numéros sources (#195 à #176)</h3>
          <p class="section-subtitle">Traçabilité complète par parution avec accès direct à la fiche officielle, au PDF, à l'archive DAISY-texte et à la liseuse Calaméo.</p>
        </div>
      </div>

      <div class="table-shell">
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Numéro</th>
                <th>Extraction</th>
                <th class="num">Articles (géo)</th>
                <th class="num">Entrées (éditorial)</th>
                <th class="num">Pages</th>
                <th>Liens officiels</th>
              </tr>
            </thead>
            <tbody>
              ${issueRowsHtml}
              <tr>
                <td class="cell-primary">Total (${fmtInt(sources.issues.length)} numéros)</td>
                <td>${fmtInt(daisyIssues.length)} DAISY-texte · ${fmtInt(pdfOnlyIssues.length)} PDF</td>
                <td class="num cell-primary">${fmtInt(totalGeoFromIssues)}</td>
                <td class="num cell-primary">${fmtInt(totalEdFromIssues)}</td>
                <td class="num cell-primary">${fmtPages(totalPagesFromIssues)}</td>
                <td>
                  <a class="source-pill-link" href="${escapeHtml(meta.macroWorkbookUrl)}" target="_blank" rel="noopener noreferrer">
                    Tableur Macro ${ICONS.external}
                  </a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="section" id="mentions-legales">
      <div class="section-header">
        <div class="section-heading">
          <h3 class="section-title">Crédits, licences et mentions légales</h3>
          <p class="section-subtitle">
            Cadre académique indépendant, séparation des licences (code, données et contenus du magazine) et informations légales LCEN / RGPD.
          </p>
        </div>
      </div>

      <div class="legal-stack">
        <div class="panel-bordered callout-stack">
          <div class="legal-card-head">
            <h4 class="callout-title">Statut du projet (non officiel)</h4>
            <span class="badge badge-warn">Projet académique · Non officiel</span>
          </div>
          <p class="callout-text">
            Projet académique indépendant de recherche et design éditorial mené en 2026 dans le cadre du Master Media Design Lab à l'École de design Nantes Atlantique (EDNA · Projet long, Groupe 1). Cet observatoire n'est pas un site officiel du Département de Loire-Atlantique et n'engage pas la collectivité.
          </p>
        </div>

        <div class="panel callout-stack">
          <h4 class="callout-title">Licences (3 niveaux distincts)</h4>
          <ul class="method-list">
            <li>
              <strong>Code source :</strong> <span class="badge badge-neutral">Licence MIT</span> (open source) — dépôt public <a href="https://github.com/Ayymer/observatoire-magazine-loire-atlantique" target="_blank" rel="noopener noreferrer">github.com/Ayymer/observatoire-magazine-loire-atlantique</a>.
            </li>
            <li>
              <strong>Indicateurs et agrégations d'audit (CSV / JSON) et données publiques réutilisées :</strong> <span class="badge badge-neutral">Licence Ouverte 2.0</span> (<a href="https://www.data.gouv.fr/pages/legal/licences/etalab-2-0" target="_blank" rel="noopener noreferrer">Licence Ouverte / Open Licence 2.0 — Etalab</a>). Cette licence couvre nos propres métriques et agrégations d'audit ainsi que les jeux de données publics réutilisés (<strong>INSEE — populations légales 2023, décret de décembre 2025 en vigueur au 1er janvier 2026</strong> ; <strong>IGN / Etalab — Admin Express COG 2026, millésime au 1er janvier 2026</strong>, pour les contours des ${fmtInt(meta.communesTotal)} communes), <strong>à l'exclusion expresse des titres, extraits et contenus éditoriaux du magazine <em>Loire-Atlantique</em></strong>.
            </li>
            <li>
              <strong>Contenus du magazine <em>Loire-Atlantique</em> :</strong> <span class="badge badge-neutral">Droits réservés</span> — les textes, titres, extraits, photographies et maquettes des numéros ${escapeHtml(meta.issueRange)} restent la propriété exclusive du <strong>Département de Loire-Atlantique</strong>, de ses journalistes et de ses photographes. Ils sont référencés exclusivement à des fins d'analyse éditoriale et de recherche, avec liens directs vers les archives officielles.
            </li>
          </ul>
        </div>

        <div class="grid-2">
          <div class="panel callout-stack">
            <h4 class="callout-title">Crédits</h4>
            <ul class="method-list">
              <li>
                <strong>Réalisation, audit, données et développement :</strong> <a href="https://aymericfremont.com" target="_blank" rel="noopener noreferrer">Aymeric Fremont</a>.
              </li>
              <li>
                <strong>Cadre pédagogique :</strong> <a href="https://www.lecolededesign.com/" target="_blank" rel="noopener noreferrer">École de design Nantes Atlantique (EDNA · Media Design Lab)</a>.
              </li>
              <li>
                <strong>Système de design :</strong> <a href="https://design.how/systems/lime" target="_blank" rel="noopener noreferrer">Lime</a> (<a href="https://github.com/arla6ka/design.how" target="_blank" rel="noopener noreferrer">github.com/arla6ka/design.how</a>).
              </li>
              <li>
                <strong>Prototype compagnon :</strong> <a href="https://ayymer.github.io/carte-magazine-loire-atlantique/" target="_blank" rel="noopener noreferrer">Le Mag' 44</a>.
              </li>
            </ul>
          </div>

          <div class="panel callout-stack">
            <h4 class="callout-title">Mentions légales (LCEN) &amp; confidentialité (RGPD)</h4>
            <ul class="method-list">
              <li>
                <strong>Éditeur &amp; contact :</strong> Aymeric Fremont (<a href="https://aymericfremont.com" target="_blank" rel="noopener noreferrer">aymericfremont.com</a>) — pour toute question, demande de rectification ou demande de retrait de contenu, contact via <a href="https://aymericfremont.com" target="_blank" rel="noopener noreferrer">aymericfremont.com</a>.
              </li>
              <li>
                <strong>Hébergeur :</strong> GitHub Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis (GitHub Pages).
              </li>
              <li>
                <strong>Confidentialité &amp; cookies :</strong> aucun traceur analytique ni cookie publicitaire côté application ; seule la préférence clair/sombre est stockée localement dans votre navigateur (<code>localStorage</code>).
              </li>
              <li>
                <strong>Données techniques standards :</strong> l'hébergeur <strong>GitHub Pages</strong> (GitHub Inc.) journalise les adresses IP à des fins de sécurité, et les polices sont chargées depuis <strong>Google Fonts</strong> (<code>fonts.googleapis.com</code> / <code>fonts.gstatic.com</code>).
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  `;
}
