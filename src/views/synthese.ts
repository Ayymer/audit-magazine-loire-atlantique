import type {
  AuditData,
  EditorialFilters,
  GeoFilters,
  ScopeId,
  SheetPayload,
  ViewId,
} from '../types';
import { escapeHtml, fmtInt, fmtPages, fmtPct, ICONS, scopeColorVar } from '../utils/format';
import { getTooltip } from '../components/tooltip';

export interface SyntheseActions {
  openBaseGeo: (filters: Partial<GeoFilters>) => void;
  openBaseEditorial: (filters: Partial<EditorialFilters>) => void;
  navigateView: (view: ViewId) => void;
  openSheet: (payload: SheetPayload) => void;
}

type ThemeMetric = 'pages' | 'count';
let themeMetric: ThemeMetric = 'pages';

const FORMAT_STYLE: Record<string, { bg: string; fg: string; border?: string }> = {
  Long: { bg: 'var(--fg)', fg: 'var(--fg-inverse)' },
  Moyen: { bg: 'var(--accent-line)', fg: '#ffffff' },
  Brève: { bg: 'var(--control)', fg: '#ffffff' },
  Court: { bg: 'var(--page)', fg: 'var(--fg)', border: 'var(--line-strong)' },
  Autopromo: { bg: 'var(--surface-3)', fg: 'var(--fg-2)' },
  Repère: { bg: 'var(--surface-2)', fg: 'var(--fg-2)' },
};

const KEY_RUBRIQUES = [
  {
    name: 'Grand Dossier',
    note: 'Articles de fond reliés autour d’un thème central ; structure la moitié de la lecture longue.',
  },
  {
    name: 'Près de chez vous',
    note: 'Premier réservoir d’entrées (brèves locales) : idéal pour la recherche par commune.',
  },
  {
    name: 'En images',
    note: 'Reportages photo pleine page : exige une mise en page mobile respectant l’ordre et les légendes.',
  },
  {
    name: 'La BD',
    note: 'Format narratif récurrent (5 pages par numéro) à préserver tel quel en lecture numérique.',
  },
];

function renderStackedFormatBar(
  rows: AuditData['editorialSummary']['byFormat'],
  mode: 'pagePct' | 'countPct'
): string {
  return rows
    .map((f) => {
      const pct = f[mode];
      const st = FORMAT_STYLE[f.label] ?? { bg: 'var(--surface-3)', fg: 'var(--fg)' };
      const labelText =
        pct >= 20 ? `${escapeHtml(f.label)} · ${fmtPct(pct)}` : pct >= 11 ? fmtPct(pct) : '';
      const borderStyle = st.border ? `box-shadow: inset 0 0 0 1px ${st.border};` : '';
      return `
        <button
          type="button"
          class="format-seg"
          data-open-format="${escapeHtml(f.label)}"
          style="width: ${pct.toFixed(2)}%; background-color: ${st.bg}; color: ${st.fg}; ${borderStyle}"
          aria-label="${escapeHtml(f.label)} : ${fmtPct(f.pagePct)} des pages (${fmtPages(f.pages)} p.), ${fmtPct(f.countPct)} des entrées (${fmtInt(f.count)})"
        >
          ${labelText ? `<span class="format-seg-label">${labelText}</span>` : ''}
        </button>
      `;
    })
    .join('');
}

export function renderSyntheseView(
  container: HTMLElement,
  data: AuditData,
  actions: SyntheseActions
): void {
  const { meta, geoSummary, editorialSummary } = data;
  const longFmt = editorialSummary.byFormat.find((f) => f.label === 'Long');
  const breveFmt = editorialSummary.byFormat.find((f) => f.label === 'Brève');
  const departementalScope = geoSummary.scopes.find((s) => s.id === 'departemental');
  const recordArticle = data.geoArticles.find(
    (a) => a.issue === meta.maxMultiArticle.issue && a.communeCount === meta.maxMultiArticle.count
  );

  // Format breakdown ordered by pages desc for consistent visual reading across both bars
  const formatsOrdered = [...editorialSummary.byFormat].sort((a, b) => b.pages - a.pages);

  // Key rubriques enriched with editorialSummary numbers
  const rubriqueMap = new Map(editorialSummary.byRubrique.map((r) => [r.label, r]));
  const keyRubriquesHtml = KEY_RUBRIQUES.map((item) => {
    const row = rubriqueMap.get(item.name);
    if (!row) return '';
    return `
      <button type="button" class="pillar-row" data-open-ed-rubrique="${escapeHtml(item.name)}">
        <span class="pillar-row-top">
          <span class="pillar-row-title">${escapeHtml(item.name)}</span>
          <span class="pillar-row-meta">${fmtInt(row.count)} entrées · ${fmtPages(row.pages)} p. (${fmtPct(row.pagePct)})</span>
        </span>
        <span class="pillar-row-note">${escapeHtml(item.note)}</span>
      </button>
    `;
  }).join('');

  // Top 6 editorial themes
  const sortedThemes = [...editorialSummary.byTheme].sort((a, b) =>
    themeMetric === 'pages' ? b.pages - a.pages : b.count - a.count
  );
  const topThemes = sortedThemes.slice(0, 6);
  const maxThemeVal = Math.max(
    ...topThemes.map((t) => (themeMetric === 'pages' ? t.pagePct : t.count)),
    1
  );
  const topThemesHtml = topThemes
    .map((t) => {
      const val = themeMetric === 'pages' ? t.pagePct : t.count;
      const w = (val / maxThemeVal) * 240;
      const primary = themeMetric === 'pages' ? fmtPct(t.pagePct) : fmtInt(t.count);
      const secondary = themeMetric === 'pages' ? `${fmtPages(t.pages)} p.` : fmtPct(t.countPct);
      return `
        <button type="button" class="ranked-row" data-open-theme="${escapeHtml(t.label)}">
          <span class="ranked-label" title="${escapeHtml(t.label)}">${escapeHtml(t.label)}</span>
          <svg class="ranked-bar-svg" viewBox="0 0 240 14" preserveAspectRatio="none" aria-hidden="true">
            <rect x="0" y="3" width="240" height="8" rx="4" fill="var(--surface-3)" />
            <rect x="0" y="3" width="${w.toFixed(1)}" height="8" rx="4" fill="var(--accent-line)" />
          </svg>
          <span class="ranked-metric-primary">${primary}</span>
          <span class="ranked-metric-secondary">${secondary}</span>
        </button>
      `;
    })
    .join('');

  // Geographic donut geometry
  const radius = 86;
  const circumference = 2 * Math.PI * radius;
  let offsetAcc = 0;
  const donutSlices = geoSummary.scopes.map((s) => {
    const frac = s.count / meta.geoArticleCount;
    const length = frac * circumference;
    const gap = 2.5;
    const dash = Math.max(0, length - gap);
    const slice = {
      ...s,
      color: scopeColorVar(s.id),
      dashArray: `${dash.toFixed(2)} ${(circumference - dash).toFixed(2)}`,
      dashOffset: (-offsetAcc).toFixed(2),
    };
    offsetAcc += length;
    return slice;
  });

  // Stacked 20-issue chart geometry
  const chartW = 860;
  const chartH = 264;
  const padL = 36;
  const padR = 12;
  const padT = 18;
  const padB = 46;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const maxTotal = Math.max(...geoSummary.byIssue.map((i) => i.total), 65);
  const yMax = Math.ceil(maxTotal / 10) * 10;
  const colStep = plotW / geoSummary.byIssue.length;
  const barW = Math.min(26, colStep - 10);

  const yTicks = [0, 20, 40, 60].filter((t) => t <= yMax);
  const gridLinesSvg = yTicks
    .map((tick) => {
      const y = padT + plotH - (tick / yMax) * plotH;
      return `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${chartW - padR}" y2="${y.toFixed(1)}" class="chart-grid-line" />
        <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="chart-axis-text">${tick}</text>
      `;
    })
    .join('');

  const issueColsSvg = geoSummary.byIssue
    .map((item, idx) => {
      const colX = padL + idx * colStep;
      const barX = colX + (colStep - barW) / 2;
      const segments: { key: ScopeId; val: number; fill: string }[] = [
        { key: 'commune-unique', val: item.unique, fill: scopeColorVar('commune-unique') },
        { key: 'multi-communes', val: item.multi, fill: scopeColorVar('multi-communes') },
        { key: 'delegation', val: item.delegation, fill: scopeColorVar('delegation') },
        { key: 'departemental', val: item.departemental, fill: scopeColorVar('departemental') },
      ];
      let currentY = padT + plotH;
      const rects = segments
        .filter((seg) => seg.val > 0)
        .map((seg) => {
          const h = (seg.val / yMax) * plotH;
          currentY -= h;
          return `<rect x="${barX.toFixed(1)}" y="${currentY.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(1, h - 0.8).toFixed(1)}" rx="2" fill="${seg.fill}" />`;
        })
        .join('');

      const centerX = colX + colStep / 2;
      const isPdf = item.source === 'PDF';
      const labelNum = item.issue.replace('#', '');
      return `
        <g class="issue-col" data-issue="${escapeHtml(item.issue)}" tabindex="0" role="button" aria-label="Numéro ${escapeHtml(item.issue)}, ${escapeHtml(item.parution)} : ${item.total} articles dont ${fmtPct(item.geolocPct)} géolocalisés">
          <rect class="issue-col-bg" x="${(colX + 1).toFixed(1)}" y="${padT - 4}" width="${(colStep - 2).toFixed(1)}" height="${plotH + 40}" rx="6" />
          ${rects}
          <text x="${centerX.toFixed(1)}" y="${(padT + plotH + 18).toFixed(1)}" text-anchor="middle" class="chart-axis-text">${escapeHtml(labelNum)}</text>
          ${
            isPdf
              ? `<circle cx="${centerX.toFixed(1)}" cy="${(padT + plotH + 29).toFixed(1)}" r="3" fill="var(--warn)" />`
              : ''
          }
        </g>
      `;
    })
    .join('');

  container.innerHTML = `
    <section class="view-hero">
      <div class="hero-stat-block">
        <h2 class="hero-figure">${fmtPages(meta.totalPages)} pages · ${fmtInt(meta.issueCount)} numéros</h2>
        <p class="hero-lead">
          Quatre ans de magazine départemental (${escapeHtml(meta.issueRange)}, ${escapeHtml(meta.period)}) analysés sous deux angles complémentaires : sa <strong>fabrique éditoriale</strong> (<strong>${fmtPct(longFmt?.pagePct ?? 46.5)}</strong> des pages en formats longs, <strong>${fmtInt(breveFmt?.count ?? 410)}</strong> brèves, <strong>${fmtInt(editorialSummary.byTheme.length)}</strong> thématiques) et son <strong>ancrage territorial</strong> (<strong>${fmtPct(meta.geolocalizedPct)}</strong> des <strong>${fmtInt(meta.geoArticleCount)}</strong> articles citent au moins une commune, <strong>${fmtPct(departementalScope?.pct ?? 30)}</strong> concernent tout le 44).
        </p>
      </div>
      <div class="hero-inline-facts">
        <span class="hero-fact"><span class="hero-fact-val">${fmtInt(meta.editorialEntryCount)}</span> entrées éditoriales</span>
        <span class="hero-fact-sep" aria-hidden="true"></span>
        <span class="hero-fact"><span class="hero-fact-val">${fmtPct(longFmt?.pagePct ?? 46.5)}</span> de pagination en formats longs</span>
        <span class="hero-fact-sep" aria-hidden="true"></span>
        <span class="hero-fact"><span class="hero-fact-val">${fmtPct(meta.geolocalizedPct)}</span> d'articles localisés (${fmtInt(meta.geolocalizedCount)} / ${fmtInt(meta.geoArticleCount)})</span>
        <span class="hero-fact-sep" aria-hidden="true"></span>
        <span class="hero-fact"><span class="hero-fact-val">${fmtInt(meta.communesCovered)} / ${fmtInt(meta.communesTotal)}</span> communes couvertes</span>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <div class="section-heading">
          <h3 class="section-title">Anatomie éditoriale : ${fmtInt(breveFmt?.count ?? 410)} brèves pour ${fmtInt(longFmt?.count ?? 214)} formats longs</h3>
          <p class="section-subtitle">Les formats longs occupent près de la moitié des 960 pages (${fmtPct(longFmt?.pagePct ?? 46.5)}), tandis que les brèves concentrent plus d'un tiers des entrées (${fmtPct(breveFmt?.countPct ?? 36.1)}). Cliquez sur un bloc ou une rubrique pour filtrer la base.</p>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" data-goto-view="formats">
          Formats et typologies ${ICONS.arrowRight}
        </button>
      </div>

      <div class="grid-asymmetric">
        <div class="panel format-compare-panel">
          <div class="format-bar-group">
            <div class="format-bar-head">
              <span class="format-bar-title">Part des ${fmtPages(meta.totalPages)} pages (100 %)</span>
              <span class="format-bar-highlight">Long : ${fmtPct(longFmt?.pagePct ?? 46.5)} (${fmtPages(longFmt?.pages ?? 446)} p.)</span>
            </div>
            <div class="format-stacked-track" role="group" aria-label="Répartition des 960 pages par format">
              ${renderStackedFormatBar(formatsOrdered, 'pagePct')}
            </div>
          </div>

          <div class="format-bar-group">
            <div class="format-bar-head">
              <span class="format-bar-title">Part des ${fmtInt(meta.editorialEntryCount)} entrées (100 %)</span>
              <span class="format-bar-highlight">Brève : ${fmtPct(breveFmt?.countPct ?? 36.1)} (${fmtInt(breveFmt?.count ?? 410)} entrées)</span>
            </div>
            <div class="format-stacked-track" role="group" aria-label="Répartition des 1 135 entrées par format">
              ${renderStackedFormatBar(formatsOrdered, 'countPct')}
            </div>
          </div>

          <div class="format-legend-grid">
            ${formatsOrdered
              .map((f) => {
                const st = FORMAT_STYLE[f.label] ?? { bg: 'var(--surface-3)', fg: 'var(--fg)' };
                const borderStyle = st.border ? `border: 1px solid ${st.border};` : '';
                return `
                  <button type="button" class="format-legend-item" data-open-format="${escapeHtml(f.label)}">
                    <span class="legend-dot" style="background-color: ${st.bg}; ${borderStyle}"></span>
                    <span class="format-legend-name">${escapeHtml(f.label)}</span>
                    <span class="format-legend-nums">${fmtPct(f.pagePct)} p. · ${fmtInt(f.count)}</span>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>

        <div class="panel-bordered">
          <h4 class="callout-title" style="margin-bottom: 12px;">Quatre rubriques structurantes</h4>
          <div class="pillar-list">${keyRubriquesHtml}</div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <div class="section-heading">
          <h3 class="section-title">De quoi parle le magazine ? (Top 6 sur ${fmtInt(editorialSummary.byTheme.length)} thématiques)</h3>
          <p class="section-subtitle">Solidarité / Social et Culture & Patrimoine concentrent à elles seules près de 40 % de la pagination. Cliquez sur une thématique pour explorer ses articles.</p>
        </div>
        <div class="section-controls">
          <div class="segmented" role="group" aria-label="Métrique des thématiques">
            <button type="button" class="segmented-btn" data-theme-metric="pages" aria-pressed="${themeMetric === 'pages'}">Part des pages</button>
            <button type="button" class="segmented-btn" data-theme-metric="count" aria-pressed="${themeMetric === 'count'}">Nombre d'articles</button>
          </div>
        </div>
      </div>
      <div class="panel">
        <div class="ranked-list">${topThemesHtml}</div>
        <div class="panel-footer-action">
          <button type="button" class="btn btn-secondary btn-sm" data-goto-view="formats">
            Voir les ${fmtInt(editorialSummary.byTheme.length)} thématiques et ${fmtInt(editorialSummary.byRubrique.length)} rubriques ${ICONS.arrowRight}
          </button>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <div class="section-heading">
          <h3 class="section-title">Ancrage territorial : ${fmtPct(meta.geolocalizedPct)} localisés, ${fmtPct(departementalScope?.pct ?? 30)} tout le 44</h3>
          <p class="section-subtitle">Plus des deux tiers des ${fmtInt(meta.geoArticleCount)} articles citent au moins une commune, mais un tiers couvre tout le département : la carte complète la recherche sans la remplacer.</p>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" data-goto-view="territoires">
          Carte des ${fmtInt(meta.communesTotal)} communes ${ICONS.arrowRight}
        </button>
      </div>

      <div class="grid-asymmetric">
        <div class="panel">
          <div class="donut-layout">
            <div class="donut-wrap">
              <svg class="donut-svg" viewBox="0 0 220 220" role="img" aria-label="Répartition des 1 153 articles par portée géographique">
                <circle cx="110" cy="110" r="${radius}" fill="none" stroke="var(--surface-3)" stroke-width="24" />
                <g transform="rotate(-90 110 110)">
                  ${donutSlices
                    .map(
                      (s) => `
                    <circle
                      class="donut-slice"
                      data-scope="${escapeHtml(s.id)}"
                      cx="110"
                      cy="110"
                      r="${radius}"
                      fill="none"
                      stroke="${s.color}"
                      stroke-width="24"
                      stroke-dasharray="${s.dashArray}"
                      stroke-dashoffset="${s.dashOffset}"
                      tabindex="0"
                      role="button"
                      aria-label="${escapeHtml(s.label)} : ${fmtInt(s.count)} articles (${fmtPct(s.pct)})"
                    />
                  `
                    )
                    .join('')}
                </g>
              </svg>
              <div class="donut-center" id="donut-center">
                <span class="donut-center-val">${fmtInt(meta.geoArticleCount)}</span>
                <span class="donut-center-label">articles analysés</span>
              </div>
            </div>

            <div class="scope-list">
              ${donutSlices
                .map(
                  (s) => `
                <button type="button" class="scope-row" data-scope="${escapeHtml(s.id)}">
                  <span class="scope-swatch" style="background-color: ${s.color};"></span>
                  <span>
                    <span class="scope-name">${escapeHtml(s.label)}</span>
                    <span class="scope-sub">${escapeHtml(s.placement)}</span>
                  </span>
                  <span class="scope-count">${fmtInt(s.count)}</span>
                  <span class="scope-pct">${fmtPct(s.pct)}</span>
                </button>
              `
                )
                .join('')}
            </div>
          </div>
        </div>

        <div class="panel-bordered callout-stack">
          <h4 class="callout-title">Deux repères clés côté territoire</h4>
          <p class="callout-text">
            <strong>${fmtInt(meta.communesCovered)} communes sur ${fmtInt(meta.communesTotal)}</strong> (${fmtPct(meta.communesCoveredPct)}) sont citées au moins une fois sur 4 ans ; <strong>${fmtInt(meta.communesZero)} communes</strong> (${fmtInt(meta.zeroPopulation)} habitants, INSEE 2023) n'ont aucune mention détectée.
          </p>
          <p class="callout-text">
            <strong>${fmtInt(meta.multiCommuneCount)} articles (${fmtPct(meta.multiCommunePct)})</strong> citent au moins deux communes simultanément, ce qui justifie les liens multi-communes plutôt que la duplication d'épingles.
          </p>
          ${
            recordArticle
              ? `
            <button type="button" class="record-link" id="open-record-multi">
              <span>
                <span class="record-link-sub">Record multi-communes (${fmtInt(meta.maxMultiArticle.count)} communes)</span><br />
                <span class="record-link-title">${escapeHtml(meta.maxMultiArticle.issue)} · ${escapeHtml(meta.maxMultiArticle.title)}</span>
              </span>
              ${ICONS.arrowRight}
            </button>
          `
              : ''
          }
          <div>
            <button type="button" class="btn btn-secondary btn-sm" id="filter-multi-btn">
              Voir les ${fmtInt(meta.multiCommuneCount)} articles multi-communes ${ICONS.arrowRight}
            </button>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <div class="section-heading">
          <h3 class="section-title">Rythme sur 20 numéros (${escapeHtml(meta.issueRange)})</h3>
          <p class="section-subtitle">Volume d'articles et part géolocalisée par parution, de novembre 2022 à décembre 2026 (~58 articles par numéro de 48 pages). Cliquez sur une barre pour filtrer la base.</p>
        </div>
      </div>
      <div class="panel">
        <div class="chart-legend">
          <span class="legend-item"><span class="legend-dot" style="background-color: var(--fg);"></span>Commune unique</span>
          <span class="legend-item"><span class="legend-dot" style="background-color: var(--accent-line);"></span>Multi-communes</span>
          <span class="legend-item"><span class="legend-dot" style="background-color: var(--warn);"></span>Délégation</span>
          <span class="legend-item"><span class="legend-dot" style="background-color: var(--control);"></span>Départemental (Tout le 44)</span>
        </div>
        <div class="stacked-chart-scroll">
          <svg class="stacked-svg" viewBox="0 0 ${chartW} ${chartH}" role="img" aria-label="Évolution du nombre d'articles géolocalisés sur 20 numéros">
            ${gridLinesSvg}
            ${issueColsSvg}
          </svg>
        </div>
        <p class="chart-footnote">
          Note méthodologique : 19 numéros sont issus des archives structurées officielles DAISY-texte ; le n° 181 (repéré par un point ambre) a été extrait du PDF officiel de 48 pages. Le comptage par format porte sur ${fmtInt(meta.editorialEntryCount)} entrées éditoriales, le relevé territorial sur ${fmtInt(meta.geoArticleCount)} articles.
        </p>
      </div>
    </section>
  `;

  // Bind interactive behaviors
  const tooltip = getTooltip();

  // Format segments & legend hover/click
  container.querySelectorAll<HTMLButtonElement>('[data-open-format]').forEach((btn) => {
    const label = btn.dataset.openFormat ?? '';
    const fmt = editorialSummary.byFormat.find((f) => f.label === label);
    if (fmt && btn.classList.contains('format-seg')) {
      const tipHtml = `
        <div class="tooltip-title">Format · ${escapeHtml(fmt.label)}</div>
        <div class="tooltip-grid">
          <span class="tooltip-key">Part des pages</span><span class="tooltip-val">${fmtPct(fmt.pagePct)} (${fmtPages(fmt.pages)} p.)</span>
          <span class="tooltip-key">Part des entrées</span><span class="tooltip-val">${fmtPct(fmt.countPct)} (${fmtInt(fmt.count)})</span>
        </div>
      `;
      btn.addEventListener('mouseenter', (ev) => tooltip.show(tipHtml, ev.clientX, ev.clientY));
      btn.addEventListener('mousemove', (ev) => tooltip.move(ev.clientX, ev.clientY));
      btn.addEventListener('mouseleave', () => tooltip.hide());
    }
    btn.addEventListener('click', () => {
      tooltip.hide();
      actions.openBaseEditorial({ format: label });
    });
  });

  // Key rubriques click -> Base éditoriale
  container.querySelectorAll<HTMLButtonElement>('[data-open-ed-rubrique]').forEach((btn) => {
    btn.addEventListener('click', () => {
      actions.openBaseEditorial({ rubrique: btn.dataset.openEdRubrique ?? '' });
    });
  });

  // Theme metric toggle & click -> Base éditoriale
  container.querySelectorAll<HTMLButtonElement>('[data-theme-metric]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.themeMetric as ThemeMetric;
      if (next !== themeMetric) {
        themeMetric = next;
        renderSyntheseView(container, data, actions);
      }
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-open-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      actions.openBaseEditorial({ theme: btn.dataset.openTheme ?? '' });
    });
  });

  // Direct view navigation shortcuts
  container.querySelectorAll<HTMLButtonElement>('[data-goto-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.gotoView as ViewId;
      if (target) actions.navigateView(target);
    });
  });

  // Donut interactions
  const centerEl = container.querySelector<HTMLElement>('#donut-center');
  const setDonutCenter = (scopeId: ScopeId | null) => {
    container.querySelectorAll<HTMLElement | SVGElement>('[data-scope]').forEach((el) => {
      el.classList.toggle('is-active', scopeId !== null && el.dataset.scope === scopeId);
    });
    if (!centerEl) return;
    if (!scopeId) {
      centerEl.innerHTML = `<span class="donut-center-val">${fmtInt(meta.geoArticleCount)}</span><span class="donut-center-label">articles analysés</span>`;
      return;
    }
    const s = geoSummary.scopes.find((item) => item.id === scopeId);
    if (s) {
      centerEl.innerHTML = `<span class="donut-center-val">${fmtPct(s.pct)}</span><span class="donut-center-label">${fmtInt(s.count)} articles</span>`;
    }
  };

  container.querySelectorAll<HTMLElement | SVGElement>('[data-scope]').forEach((el) => {
    const scopeId = el.dataset.scope as ScopeId;
    const scope = geoSummary.scopes.find((s) => s.id === scopeId);
    if (!scope) return;

    el.addEventListener('mouseenter', (ev) => {
      setDonutCenter(scopeId);
      const me = ev as MouseEvent;
      if (el instanceof SVGElement) {
        tooltip.show(
          `<div class="tooltip-title">${escapeHtml(scope.label)}</div>
           <div class="tooltip-meta">${escapeHtml(scope.placement)}</div>
           <div class="tooltip-grid">
             <span class="tooltip-key">Articles</span><span class="tooltip-val">${fmtInt(scope.count)}</span>
             <span class="tooltip-key">Part du total</span><span class="tooltip-val">${fmtPct(scope.pct)}</span>
           </div>`,
          me.clientX,
          me.clientY
        );
      }
    });
    el.addEventListener('mousemove', (ev) => {
      if (el instanceof SVGElement) {
        const me = ev as MouseEvent;
        tooltip.move(me.clientX, me.clientY);
      }
    });
    el.addEventListener('mouseleave', () => {
      setDonutCenter(null);
      tooltip.hide();
    });
    el.addEventListener('click', () => {
      tooltip.hide();
      actions.openBaseGeo({ scopeId });
    });
    el.addEventListener('keydown', (ev) => {
      if ((ev as KeyboardEvent).key === 'Enter' || (ev as KeyboardEvent).key === ' ') {
        ev.preventDefault();
        actions.openBaseGeo({ scopeId });
      }
    });
  });

  // 20-issue stacked bar interactions
  container.querySelectorAll<SVGGElement>('.issue-col').forEach((col) => {
    const issueCode = col.dataset.issue ?? '';
    const item = geoSummary.byIssue.find((i) => i.issue === issueCode);
    if (!item) return;

    const tooltipHtml = `
      <div class="tooltip-title">${escapeHtml(item.issue)} · ${escapeHtml(item.parution)}</div>
      ${item.source === 'PDF' ? '<div class="tooltip-meta">Extrait du PDF officiel 48 pages</div>' : ''}
      <div class="tooltip-grid">
        <span class="tooltip-key">Total articles</span><span class="tooltip-val">${fmtInt(item.total)}</span>
        <span class="tooltip-key">Géolocalisés</span><span class="tooltip-val">${fmtInt(item.geolocCount)} (${fmtPct(item.geolocPct)})</span>
        <span class="tooltip-key">Commune unique</span><span class="tooltip-val">${fmtInt(item.unique)}</span>
        <span class="tooltip-key">Multi-communes</span><span class="tooltip-val">${fmtInt(item.multi)}</span>
        <span class="tooltip-key">Délégation</span><span class="tooltip-val">${fmtInt(item.delegation)}</span>
        <span class="tooltip-key">Tout le 44</span><span class="tooltip-val">${fmtInt(item.departemental)}</span>
      </div>
    `;

    col.addEventListener('mouseenter', (ev) => tooltip.show(tooltipHtml, ev.clientX, ev.clientY));
    col.addEventListener('mousemove', (ev) => tooltip.move(ev.clientX, ev.clientY));
    col.addEventListener('mouseleave', () => tooltip.hide());
    col.addEventListener('click', () => {
      tooltip.hide();
      actions.openBaseGeo({ issue: item.issue });
    });
    col.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        actions.openBaseGeo({ issue: item.issue });
      }
    });
  });

  // Record multi-commune & CTA
  container.querySelector<HTMLButtonElement>('#open-record-multi')?.addEventListener('click', () => {
    if (recordArticle) {
      actions.openSheet({ kind: 'geo-article', id: recordArticle.id });
    }
  });

  container.querySelector<HTMLButtonElement>('#filter-multi-btn')?.addEventListener('click', () => {
    actions.openBaseGeo({ multiOnly: true });
  });
}
