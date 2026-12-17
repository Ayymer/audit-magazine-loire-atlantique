import type { AuditData, DelegationSummary, GeoFilters, SheetPayload, SortDir, TopCommune, ZeroCommune } from '../types';
import { densityFillVar, escapeHtml, fmtInt, fmtPct, normalizeText } from '../utils/format';
import { getTooltip } from '../components/tooltip';

export interface TerritoiresActions {
  openSheet: (payload: SheetPayload) => void;
  openBaseGeo: (filters: Partial<GeoFilters>) => void;
}

type MapMode = 'density' | 'zero';

interface TerritoiresState {
  mapMode: MapMode;
  delegationId: string;
  searchQuery: string;
  selectedCode: string;
  delegSortKey: keyof DelegationSummary;
  delegSortDir: SortDir;
  topSortKey: keyof TopCommune;
  topSortDir: SortDir;
  zeroSortKey: keyof ZeroCommune;
  zeroSortDir: SortDir;
}

const state: TerritoiresState = {
  mapMode: 'density',
  delegationId: '',
  searchQuery: '',
  selectedCode: '',
  delegSortKey: 'coveragePct',
  delegSortDir: 'desc',
  topSortKey: 'mentions',
  topSortDir: 'desc',
  zeroSortKey: 'population',
  zeroSortDir: 'desc',
};

function sortBy<T>(rows: T[], key: keyof T, dir: SortDir): T[] {
  return [...rows].sort((a, b) => {
    const av = a[key];
    const bv = b[key];
    let cmp = 0;
    if (typeof av === 'number' && typeof bv === 'number') {
      cmp = av - bv;
    } else {
      cmp = String(av).localeCompare(String(bv), 'fr');
    }
    return dir === 'asc' ? cmp : -cmp;
  });
}

function sortHeader(
  label: string,
  tableId: string,
  key: string,
  activeKey: string,
  activeDir: SortDir,
  isNum: boolean
): string {
  const ariaSort = activeKey === key ? (activeDir === 'asc' ? 'ascending' : 'descending') : 'none';
  const indicator = activeKey === key ? (activeDir === 'asc' ? '↑' : '↓') : '↕';
  return `
    <th class="${isNum ? 'num' : ''}">
      <button type="button" class="sort-btn" data-table="${tableId}" data-sort="${key}" aria-sort="${ariaSort}">
        <span>${escapeHtml(label)}</span>
        <span class="sort-indicator" aria-hidden="true">${indicator}</span>
      </button>
    </th>
  `;
}

export function renderTerritoiresView(
  container: HTMLElement,
  data: AuditData,
  actions: TerritoiresActions
): void {
  const { meta, geoSummary, communesGeo } = data;
  const queryNorm = normalizeText(state.searchQuery);

  // Filter summary for the active delegation
  const activeCommunes = state.delegationId
    ? communesGeo.filter((c) => c.delegationId === state.delegationId)
    : communesGeo;
  const activeCovered = activeCommunes.filter((c) => !c.isZero).length;
  const activeZero = activeCommunes.filter((c) => c.isZero).length;
  const activeZeroPop = activeCommunes.filter((c) => c.isZero).reduce((acc, c) => acc + c.population, 0);
  const activePct = activeCommunes.length ? (activeCovered / activeCommunes.length) * 100 : 0;

  const bucketCounts = {
    zero: activeCommunes.filter((c) => c.mentions === 0).length,
    b1: activeCommunes.filter((c) => c.mentions >= 1 && c.mentions <= 2).length,
    b2: activeCommunes.filter((c) => c.mentions >= 3 && c.mentions <= 5).length,
    b3: activeCommunes.filter((c) => c.mentions >= 6 && c.mentions <= 14).length,
    b4: activeCommunes.filter((c) => c.mentions >= 15).length,
  };

  const pathsSvg = communesGeo
    .map((c) => {
      const matchesDeleg = !state.delegationId || c.delegationId === state.delegationId;
      const matchesSearch = !queryNorm || normalizeText(c.name).includes(queryNorm) || c.postalCode.startsWith(queryNorm);
      const isDimmed = !matchesDeleg || !matchesSearch;

      let fill = densityFillVar(c.mentions);
      let extraStroke = '';
      if (state.mapMode === 'zero') {
        if (c.isZero) {
          fill = 'var(--warn-tint)';
          extraStroke = 'stroke: var(--warn); stroke-width: 1.25;';
        } else {
          fill = 'var(--surface-2)';
        }
      }

      const classes = ['commune-path'];
      if (isDimmed) classes.push('is-dimmed');
      if (state.selectedCode === c.code) classes.push('is-selected');

      return `<path
        class="${classes.join(' ')}"
        data-code="${escapeHtml(c.code)}"
        d="${c.path}"
        fill="${fill}"
        ${extraStroke ? `style="${extraStroke}"` : ''}
        tabindex="0"
        role="button"
        aria-label="${escapeHtml(c.name)} (${escapeHtml(c.delegation)}) : ${c.isZero ? 'zone blanche, 0 article' : `${fmtInt(c.mentions)} citations`}"
      />`;
    })
    .join('');

  const legendHtml =
    state.mapMode === 'density'
      ? `
        <div class="map-legend-row"><span class="map-legend-left"><span class="map-swatch" style="background: var(--map-0);"></span>0 article (zone blanche)</span><span>${fmtInt(bucketCounts.zero)}</span></div>
        <div class="map-legend-row"><span class="map-legend-left"><span class="map-swatch" style="background: var(--map-1);"></span>1 à 2 citations</span><span>${fmtInt(bucketCounts.b1)}</span></div>
        <div class="map-legend-row"><span class="map-legend-left"><span class="map-swatch" style="background: var(--map-2);"></span>3 à 5 citations</span><span>${fmtInt(bucketCounts.b2)}</span></div>
        <div class="map-legend-row"><span class="map-legend-left"><span class="map-swatch" style="background: var(--map-3);"></span>6 à 14 citations</span><span>${fmtInt(bucketCounts.b3)}</span></div>
        <div class="map-legend-row"><span class="map-legend-left"><span class="map-swatch" style="background: var(--map-4);"></span>15 citations et plus</span><span>${fmtInt(bucketCounts.b4)}</span></div>
      `
      : `
        <div class="map-legend-row"><span class="map-legend-left"><span class="map-swatch" style="background: var(--warn-tint); border-color: var(--warn);"></span>Zone blanche (0 article)</span><span>${fmtInt(activeZero)}</span></div>
        <div class="map-legend-row"><span class="map-legend-left"><span class="map-swatch" style="background: var(--surface-2);"></span>Commune couverte (1+)</span><span>${fmtInt(activeCovered)}</span></div>
      `;

  const delegRows = sortBy(geoSummary.byDelegation, state.delegSortKey, state.delegSortDir);
  const top25Rows = sortBy(geoSummary.top25, state.topSortKey, state.topSortDir);
  const zeroRows = sortBy(geoSummary.zeroCommunes, state.zeroSortKey, state.zeroSortDir);

  const datalistOptions = communesGeo
    .map((c) => `<option value="${escapeHtml(c.name)}"></option>`)
    .join('');

  container.innerHTML = `
    <section class="view-hero">
      <div class="hero-stat-block">
        <h2 class="hero-figure">${fmtInt(meta.communesCovered)} / ${fmtInt(meta.communesTotal)}</h2>
        <p class="hero-lead">
          Communes de Loire-Atlantique citées au moins une fois sur 4 ans (<strong>${fmtPct(meta.communesCoveredPct)}</strong>). À l'inverse, <strong>${fmtInt(meta.communesZero)}</strong> communes restent sans aucun article (<strong>${fmtPct(meta.communesZeroPct)}</strong>), représentant <strong>${fmtInt(meta.zeroPopulation)}</strong> habitants.
        </p>
        <p class="inline-source-note">
          Populations communales : INSEE, populations de référence 2023 en vigueur au 1er janvier 2026 via geo.api.gouv.fr (${fmtInt(meta.totalPopulation)} habitants au total) · <a href="#methodologie">Méthodologie et sources</a>
        </p>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <div class="section-heading">
          <h3 class="section-title">Carte des 207 communes de Loire-Atlantique</h3>
          <p class="section-subtitle">Survolez une commune pour lire ses indicateurs ; cliquez pour ouvrir le détail de ses articles dans le panneau latéral.</p>
        </div>
        <div class="segmented" role="group" aria-label="Mode d'affichage de la carte">
          <button type="button" class="segmented-btn" data-map-mode="density" aria-pressed="${state.mapMode === 'density'}">Toutes les communes (densité)</button>
          <button type="button" class="segmented-btn" data-map-mode="zero" aria-pressed="${state.mapMode === 'zero'}">Zones blanches (${fmtInt(meta.communesZero)})</button>
        </div>
      </div>

      <div class="map-shell">
        <div class="map-toolbar">
          <div class="chip-row" role="group" aria-label="Filtrer par délégation">
            <button type="button" class="chip" data-deleg-chip="" aria-pressed="${state.delegationId === ''}">Toutes les délégations</button>
            ${geoSummary.byDelegation
              .map(
                (d) =>
                  `<button type="button" class="chip" data-deleg-chip="${escapeHtml(d.id)}" aria-pressed="${state.delegationId === d.id}">${escapeHtml(d.label)}</button>`
              )
              .join('')}
          </div>
          <div class="map-search-wrap">
            <label for="map-commune-search" class="sr-only">Rechercher une commune sur la carte</label>
            <input
              id="map-commune-search"
              type="search"
              class="field-input"
              list="communes-datalist"
              placeholder="Localiser une commune…"
              value="${escapeHtml(state.searchQuery)}"
            />
            <datalist id="communes-datalist">${datalistOptions}</datalist>
          </div>
        </div>

        <div class="map-grid">
          <div class="map-stage">
            <svg class="communes-svg" viewBox="92 68 784 674" role="img" aria-label="Carte choroplèthe des 207 communes de Loire-Atlantique">
              ${pathsSvg}
            </svg>
          </div>

          <aside class="map-aside">
            <div class="map-legend-block">
              <h4 class="map-legend-title">${state.mapMode === 'density' ? 'Volume de citations sur 4 ans' : 'Mise en avant des zones blanches'}</h4>
              <div class="map-legend-items">${legendHtml}</div>
            </div>

            <div class="map-summary-list">
              <div class="map-summary-item">
                <span class="map-summary-label">Périmètre affiché</span>
                <span class="map-summary-val">${
                  state.delegationId
                    ? escapeHtml(geoSummary.byDelegation.find((d) => d.id === state.delegationId)?.label ?? '')
                    : 'Tout le 44'
                }</span>
              </div>
              <div class="map-summary-item">
                <span class="map-summary-label">Communes couvertes</span>
                <span class="map-summary-val">${fmtInt(activeCovered)} / ${fmtInt(activeCommunes.length)} (${fmtPct(activePct)})</span>
              </div>
              <div class="map-summary-item">
                <span class="map-summary-label">Zones blanches</span>
                <span class="map-summary-val">${fmtInt(activeZero)}</span>
              </div>
              <div class="map-summary-item">
                <span class="map-summary-label">Habitants sans article</span>
                <span class="map-summary-val">${fmtInt(activeZeroPop)}</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <div class="section-heading">
          <h3 class="section-title">Répartition par délégation</h3>
          <p class="section-subtitle">Couverture territoriale, zones blanches et volume d'articles sur les 6 délégations départementales. Cliquez sur une ligne pour filtrer la carte.</p>
        </div>
      </div>
      <div class="table-shell">
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                ${sortHeader('Délégation', 'deleg', 'label', state.delegSortKey, state.delegSortDir, false)}
                ${sortHeader('Communes', 'deleg', 'communesTotal', state.delegSortKey, state.delegSortDir, true)}
                ${sortHeader('Couvertes', 'deleg', 'communesCovered', state.delegSortKey, state.delegSortDir, true)}
                ${sortHeader('Zones blanches', 'deleg', 'communesZero', state.delegSortKey, state.delegSortDir, true)}
                ${sortHeader('Couverture', 'deleg', 'coveragePct', state.delegSortKey, state.delegSortDir, true)}
                ${sortHeader('Pop. zone blanche', 'deleg', 'zeroPop', state.delegSortKey, state.delegSortDir, true)}
                ${sortHeader('Articles citant', 'deleg', 'articlesMentioning', state.delegSortKey, state.delegSortDir, true)}
                ${sortHeader('Sujet principal', 'deleg', 'articlesPrimary', state.delegSortKey, state.delegSortDir, true)}
              </tr>
            </thead>
            <tbody>
              ${delegRows
                .map(
                  (d) => `
                <tr class="is-clickable ${state.delegationId === d.id ? 'is-selected' : ''}" data-deleg-row="${escapeHtml(d.id)}" tabindex="0">
                  <td class="cell-primary">${escapeHtml(d.label)}</td>
                  <td class="num">${fmtInt(d.communesTotal)}</td>
                  <td class="num">${fmtInt(d.communesCovered)}</td>
                  <td class="num">${d.communesZero > 0 ? `<span class="badge badge-warn">${fmtInt(d.communesZero)}</span>` : fmtInt(0)}</td>
                  <td class="num">${fmtPct(d.coveragePct)}</td>
                  <td class="num">${fmtInt(d.zeroPop)}</td>
                  <td class="num">${fmtInt(d.articlesMentioning)}</td>
                  <td class="num">${fmtInt(d.articlesPrimary)}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="grid-2">
        <div>
          <div class="section-header">
            <div class="section-heading">
              <h3 class="section-title">Top 25 des communes les plus citées</h3>
              <p class="section-subtitle">Cliquez sur une commune pour consulter la liste de ses articles.</p>
            </div>
          </div>
          <div class="table-shell">
            <div class="table-scroll">
              <table class="data-table">
                <thead>
                  <tr>
                    ${sortHeader('Commune', 'top', 'name', state.topSortKey, state.topSortDir, false)}
                    ${sortHeader('Délégation', 'top', 'delegation', state.topSortKey, state.topSortDir, false)}
                    ${sortHeader('Citations', 'top', 'mentions', state.topSortKey, state.topSortDir, true)}
                    ${sortHeader('Sujet principal', 'top', 'primary', state.topSortKey, state.topSortDir, true)}
                    ${sortHeader('Population', 'top', 'population', state.topSortKey, state.topSortDir, true)}
                  </tr>
                </thead>
                <tbody>
                  ${top25Rows
                    .map(
                      (c) => `
                    <tr class="is-clickable" data-open-commune="${escapeHtml(c.code)}" tabindex="0">
                      <td class="cell-primary">${escapeHtml(c.name)}</td>
                      <td>${escapeHtml(c.delegation)}</td>
                      <td class="num cell-primary">${fmtInt(c.mentions)}</td>
                      <td class="num">${fmtInt(c.primary)}</td>
                      <td class="num">${fmtInt(c.population)}</td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div>
          <div class="section-header">
            <div class="section-heading">
              <h3 class="section-title">Les ${fmtInt(meta.communesZero)} zones blanches</h3>
              <p class="section-subtitle">Communes sans aucune citation sur les 20 numéros (${fmtInt(meta.zeroPopulation)} habitants).</p>
            </div>
          </div>
          <div class="table-shell">
            <div class="table-scroll">
              <table class="data-table">
                <thead>
                  <tr>
                    ${sortHeader('Commune', 'zero', 'name', state.zeroSortKey, state.zeroSortDir, false)}
                    ${sortHeader('Délégation', 'zero', 'delegation', state.zeroSortKey, state.zeroSortDir, false)}
                    ${sortHeader('Population', 'zero', 'population', state.zeroSortKey, state.zeroSortDir, true)}
                  </tr>
                </thead>
                <tbody>
                  ${zeroRows
                    .map(
                      (c) => `
                    <tr class="is-clickable" data-open-commune="${escapeHtml(c.code)}" tabindex="0">
                      <td class="cell-primary">${escapeHtml(c.name)}</td>
                      <td>${escapeHtml(c.delegation)}</td>
                      <td class="num cell-primary">${fmtInt(c.population)}</td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;

  // Bind map mode segmented toggle
  container.querySelectorAll<HTMLButtonElement>('[data-map-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.mapMode as MapMode;
      if (next !== state.mapMode) {
        state.mapMode = next;
        renderTerritoiresView(container, data, actions);
      }
    });
  });

  // Bind delegation chips
  container.querySelectorAll<HTMLButtonElement>('[data-deleg-chip]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.delegationId = btn.dataset.delegChip ?? '';
      renderTerritoiresView(container, data, actions);
    });
  });

  // Bind delegation table rows
  container.querySelectorAll<HTMLTableRowElement>('[data-deleg-row]').forEach((row) => {
    const toggle = () => {
      const id = row.dataset.delegRow ?? '';
      state.delegationId = state.delegationId === id ? '' : id;
      renderTerritoiresView(container, data, actions);
    };
    row.addEventListener('click', toggle);
    row.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        toggle();
      }
    });
  });

  // Bind commune search input
  const searchInput = container.querySelector<HTMLInputElement>('#map-commune-search');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      state.searchQuery = searchInput.value;
      const q = normalizeText(state.searchQuery);
      const exact = communesGeo.find((c) => normalizeText(c.name) === q);
      container.querySelectorAll<SVGPathElement>('.commune-path').forEach((pathEl) => {
        const c = communesGeo.find((item) => item.code === pathEl.dataset.code);
        if (!c) return;
        const matchesDeleg = !state.delegationId || c.delegationId === state.delegationId;
        const matchesQ = !q || normalizeText(c.name).includes(q) || c.postalCode.startsWith(q);
        pathEl.classList.toggle('is-dimmed', !matchesDeleg || !matchesQ);
      });
      if (exact) {
        state.selectedCode = exact.code;
        actions.openSheet({ kind: 'commune', code: exact.code });
      }
    });
    searchInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        const q = normalizeText(searchInput.value);
        const match = communesGeo.find((c) => normalizeText(c.name).includes(q));
        if (match) {
          state.selectedCode = match.code;
          actions.openSheet({ kind: 'commune', code: match.code });
        }
      }
    });
  }

  // Bind SVG commune paths (hover tooltip + click Sheet)
  const tooltip = getTooltip();
  const byCode = new Map(communesGeo.map((c) => [c.code, c]));

  container.querySelectorAll<SVGPathElement>('.commune-path').forEach((pathEl) => {
    const code = pathEl.dataset.code ?? '';
    const c = byCode.get(code);
    if (!c) return;

    const tipHtml = `
      <div class="tooltip-title">${escapeHtml(c.name)}</div>
      <div class="tooltip-meta">${escapeHtml(c.delegation)} · ${escapeHtml(c.postalCode)}</div>
      <div class="tooltip-grid">
        <span class="tooltip-key">Population</span><span class="tooltip-val">${fmtInt(c.population)} hab.</span>
        <span class="tooltip-key">Citations (4 ans)</span><span class="tooltip-val">${c.isZero ? '0 (zone blanche)' : fmtInt(c.mentions)}</span>
        <span class="tooltip-key">Sujet principal</span><span class="tooltip-val">${fmtInt(c.primary)}</span>
      </div>
    `;

    pathEl.addEventListener('mouseenter', (ev) => tooltip.show(tipHtml, ev.clientX, ev.clientY));
    pathEl.addEventListener('mousemove', (ev) => tooltip.move(ev.clientX, ev.clientY));
    pathEl.addEventListener('mouseleave', () => tooltip.hide());
    pathEl.addEventListener('click', () => {
      tooltip.hide();
      state.selectedCode = c.code;
      container.querySelectorAll<SVGPathElement>('.commune-path.is-selected').forEach((p) => p.classList.remove('is-selected'));
      pathEl.classList.add('is-selected');
      actions.openSheet({ kind: 'commune', code: c.code });
    });
    pathEl.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        state.selectedCode = c.code;
        actions.openSheet({ kind: 'commune', code: c.code });
      }
    });
  });

  // Bind Top 25 & Zones blanches table rows
  container.querySelectorAll<HTMLTableRowElement>('[data-open-commune]').forEach((row) => {
    const open = () => {
      const code = row.dataset.openCommune ?? '';
      if (!code) return;
      state.selectedCode = code;
      actions.openSheet({ kind: 'commune', code });
    };
    row.addEventListener('click', open);
    row.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        open();
      }
    });
  });

  // Bind table sorting
  container.querySelectorAll<HTMLButtonElement>('.sort-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const table = btn.dataset.table;
      const key = btn.dataset.sort ?? '';
      if (table === 'deleg') {
        const k = key as keyof DelegationSummary;
        state.delegSortDir = state.delegSortKey === k && state.delegSortDir === 'desc' ? 'asc' : 'desc';
        state.delegSortKey = k;
      } else if (table === 'top') {
        const k = key as keyof TopCommune;
        state.topSortDir = state.topSortKey === k && state.topSortDir === 'desc' ? 'asc' : 'desc';
        state.topSortKey = k;
      } else if (table === 'zero') {
        const k = key as keyof ZeroCommune;
        state.zeroSortDir = state.zeroSortKey === k && state.zeroSortDir === 'desc' ? 'asc' : 'desc';
        state.zeroSortKey = k;
      }
      renderTerritoiresView(container, data, actions);
    });
  });
}
