import type { AuditData, GeoFilters, ScopeId, SheetPayload } from '../types';
import { escapeHtml, fmtInt, fmtPct, ICONS, scopeColorVar } from '../utils/format';
import { getTooltip } from '../components/tooltip';

export interface SyntheseActions {
  openBaseGeo: (filters: Partial<GeoFilters>) => void;
  openSheet: (payload: SheetPayload) => void;
}

type RubriqueSort = 'pct' | 'total';

let rubriqueSort: RubriqueSort = 'pct';

export function renderSyntheseView(
  container: HTMLElement,
  data: AuditData,
  actions: SyntheseActions
): void {
  const { meta, geoSummary } = data;
  const presDeChezVous = geoSummary.byRubrique.find((r) => r.rubrique === 'Près de chez vous');
  const pdcvPct = presDeChezVous ? (presDeChezVous.total / meta.geoArticleCount) * 100 : 30.4;
  const recordArticle = data.geoArticles.find(
    (a) => a.issue === meta.maxMultiArticle.issue && a.communeCount === meta.maxMultiArticle.count
  );

  // Donut geometry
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

  // Sorted rubriques
  const sortedRubriques = [...geoSummary.byRubrique].sort((a, b) =>
    rubriqueSort === 'pct'
      ? b.geolocPct - a.geolocPct || b.total - a.total
      : b.total - a.total || b.geolocPct - a.geolocPct
  );

  const rubriquesHtml = sortedRubriques
    .map((r) => {
      const pctWidth = Math.max(0, Math.min(100, r.geolocPct));
      return `
        <button type="button" class="ranked-row" data-rubrique="${escapeHtml(r.rubrique)}">
          <span class="ranked-label" title="${escapeHtml(r.rubrique)}">${escapeHtml(r.rubrique)}</span>
          <svg class="ranked-bar-svg" viewBox="0 0 240 14" preserveAspectRatio="none" aria-hidden="true">
            <rect x="0" y="3" width="240" height="8" rx="4" fill="var(--surface-3)" />
            <rect x="0" y="3" width="${((pctWidth / 100) * 240).toFixed(1)}" height="8" rx="4" fill="var(--accent-line)" />
          </svg>
          <span class="ranked-metric-primary">${fmtPct(r.geolocPct)}</span>
          <span class="ranked-metric-secondary">${fmtInt(r.geolocCount)} / ${fmtInt(r.total)}</span>
        </button>
      `;
    })
    .join('');

  const maxMultiBucket = Math.max(...geoSummary.multiBuckets.map((b) => b.count), 1);
  const multiBucketsHtml = geoSummary.multiBuckets
    .map((b) => {
      const w = (b.count / maxMultiBucket) * 200;
      return `
        <div class="ranked-row ranked-row-static">
          <span class="ranked-label">${escapeHtml(b.label)}</span>
          <svg class="ranked-bar-svg" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true">
            <rect x="0" y="3" width="200" height="8" rx="4" fill="var(--surface-3)" />
            <rect x="0" y="3" width="${w.toFixed(1)}" height="8" rx="4" fill="var(--fg)" />
          </svg>
          <span class="ranked-metric-primary">${fmtInt(b.count)}</span>
          <span class="ranked-metric-secondary">${fmtPct(b.pct)}</span>
        </div>
      `;
    })
    .join('');

  container.innerHTML = `
    <section class="view-hero">
      <div class="hero-stat-block">
        <h2 class="hero-figure">${fmtPct(meta.geolocalizedPct)}</h2>
        <p class="hero-lead">
          Des articles du magazine citent au moins une commune de Loire-Atlantique (<strong>${fmtInt(meta.geolocalizedCount)}</strong> sur <strong>${fmtInt(meta.geoArticleCount)}</strong>), soit plus du double de l'impression donnée par la seule rubrique <em>Près de chez vous</em> (<strong>${fmtPct(pdcvPct)}</strong>).
        </p>
      </div>
      <div class="hero-inline-facts">
        <span class="hero-fact"><span class="hero-fact-val">${fmtInt(meta.issueCount)}</span> numéros (${escapeHtml(meta.issueRange)})</span>
        <span class="hero-fact-sep" aria-hidden="true"></span>
        <span class="hero-fact"><span class="hero-fact-val">${fmtInt(meta.communesCovered)} / ${fmtInt(meta.communesTotal)}</span> communes couvertes (${fmtPct(meta.communesCoveredPct)})</span>
        <span class="hero-fact-sep" aria-hidden="true"></span>
        <span class="hero-fact"><span class="hero-fact-val">${fmtInt(meta.multiCommuneCount)}</span> articles multi-communes (${fmtPct(meta.multiCommunePct)})</span>
        <span class="hero-fact-sep" aria-hidden="true"></span>
        <span class="hero-fact"><span class="hero-fact-val">${fmtInt(meta.totalPages)}</span> pages analysées</span>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <div class="section-heading">
          <h3 class="section-title">Répartition géographique globale</h3>
          <p class="section-subtitle">Cliquez sur une catégorie pour explorer les articles correspondants dans la base complète.</p>
        </div>
      </div>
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
    </section>

    <section class="section">
      <div class="section-header">
        <div class="section-heading">
          <h3 class="section-title">Évolution sur 20 numéros (${escapeHtml(meta.issueRange)})</h3>
          <p class="section-subtitle">Volume d'articles et part géolocalisée par parution, de novembre 2022 à décembre 2026. Cliquez sur un numéro pour filtrer la base.</p>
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
          Note méthodologique : 19 numéros sont issus des archives structurées officielles DAISY-texte ; le n° 181 (repéré par un point ambre) a été extrait du PDF officiel de 48 pages.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <div class="section-heading">
          <h3 class="section-title">Géolocalisation par rubrique</h3>
          <p class="section-subtitle">Part des articles citant au moins une commune pour les 16 rubriques du magazine. Cliquez sur une ligne pour consulter les articles.</p>
        </div>
        <div class="segmented" role="group" aria-label="Tri des rubriques">
          <button type="button" class="segmented-btn" data-rubrique-sort="pct" aria-pressed="${rubriqueSort === 'pct'}">Par taux géolocalisé</button>
          <button type="button" class="segmented-btn" data-rubrique-sort="total" aria-pressed="${rubriqueSort === 'total'}">Par volume d'articles</button>
        </div>
      </div>
      <div class="panel">
        <div class="ranked-list">${rubriquesHtml}</div>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <div class="section-heading">
          <h3 class="section-title">Le défi multi-communes (${fmtInt(meta.multiCommuneCount)} articles · ${fmtPct(meta.multiCommunePct)})</h3>
          <p class="section-subtitle">Un quart des articles mentionne simultanément deux communes ou davantage, ce qui impose une représentation dédiée sur la carte.</p>
        </div>
      </div>
      <div class="grid-asymmetric">
        <div class="panel">
          <div class="ranked-list">${multiBucketsHtml}</div>
          ${
            recordArticle
              ? `
            <div style="margin-top: 16px;">
              <button type="button" class="record-link" id="open-record-multi">
                <span>
                  <span class="record-link-sub">Record de l'audit (${fmtInt(meta.maxMultiArticle.count)} communes citées)</span><br />
                  <span class="record-link-title">${escapeHtml(meta.maxMultiArticle.issue)} · ${escapeHtml(meta.maxMultiArticle.title)}</span>
                </span>
                ${ICONS.arrowRight}
              </button>
            </div>
          `
              : ''
          }
        </div>
        <div class="panel-bordered callout-stack">
          <h4 class="callout-title">Solution retenue sur la carte prototype</h4>
          <p class="callout-text">
            Pour éviter de dupliquer les épingles et saturer la lecture sur les articles multi-communes, chaque sujet dispose d'une ancre principale sur sa commune majeure et surligne simultanément tous les polygones liés au survol ou à la sélection.
          </p>
          <p class="callout-text">
            Les articles sans ancrage communal direct (${fmtInt(
              geoSummary.scopes.find((s) => s.id === 'departemental')?.count ?? 0
            )} sujets départementaux et ${fmtInt(
              geoSummary.scopes.find((s) => s.id === 'delegation')?.count ?? 0
            )} sujets à l'échelle d'une délégation) restent accessibles dans la base en ligne sans encombrer la carte.
          </p>
          <div>
            <button type="button" class="btn btn-secondary" id="filter-multi-btn">
              Voir les ${fmtInt(meta.multiCommuneCount)} articles multi-communes ${ICONS.arrowRight}
            </button>
          </div>
        </div>
      </div>
    </section>
  `;

  // Bind interactive behaviors
  const tooltip = getTooltip();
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

  // Rubrique sort toggle & row click
  container.querySelectorAll<HTMLButtonElement>('[data-rubrique-sort]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.rubriqueSort as RubriqueSort;
      if (next !== rubriqueSort) {
        rubriqueSort = next;
        renderSyntheseView(container, data, actions);
      }
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-rubrique]').forEach((btn) => {
    btn.addEventListener('click', () => {
      actions.openBaseGeo({ rubrique: btn.dataset.rubrique ?? '' });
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
