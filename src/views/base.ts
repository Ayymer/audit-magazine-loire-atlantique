import type {
  AuditData,
  EditorialArticle,
  EditorialFilters,
  GeoArticle,
  GeoFilters,
  IssueLinks,
  SheetPayload,
  SortDir,
} from '../types';
import { escapeHtml, fmtInt, fmtPages, fmtPagesFixed, ICONS, normalizeText, scopeBadgeClass } from '../utils/format';
import { exportEditorialArticlesCsv, exportGeoArticlesCsv } from '../utils/csv';

export type DatasetMode = 'geo' | 'editorial';

export interface BaseActions {
  openSheet: (payload: SheetPayload) => void;
}

type GeoSortKey = 'issueNumber' | 'rubrique' | 'title' | 'scope' | 'primaryCommune' | 'communeCount';
type EditorialSortKey = 'issueNumber' | 'pages' | 'nbPages' | 'rubrique' | 'format' | 'theme' | 'title';

interface BaseState {
  dataset: DatasetMode;
  geoFilters: GeoFilters;
  editorialFilters: EditorialFilters;
  geoSortKey: GeoSortKey;
  geoSortDir: SortDir;
  edSortKey: EditorialSortKey;
  edSortDir: SortDir;
  page: number;
}

const PAGE_SIZE = 50;

const defaultGeoFilters = (): GeoFilters => ({
  q: '',
  issue: '',
  rubrique: '',
  scopeId: '',
  multiOnly: false,
  delegationId: '',
  communeCode: '',
});

const defaultEditorialFilters = (): EditorialFilters => ({
  q: '',
  issue: '',
  rubrique: '',
  format: '',
  theme: '',
});

const state: BaseState = {
  dataset: 'geo',
  geoFilters: defaultGeoFilters(),
  editorialFilters: defaultEditorialFilters(),
  geoSortKey: 'issueNumber',
  geoSortDir: 'desc',
  edSortKey: 'issueNumber',
  edSortDir: 'desc',
  page: 1,
};

export function setBaseGeoFilters(partial: Partial<GeoFilters>): void {
  state.dataset = 'geo';
  state.geoFilters = { ...defaultGeoFilters(), ...partial };
  state.page = 1;
}

export function setBaseEditorialFilters(partial: Partial<EditorialFilters>): void {
  state.dataset = 'editorial';
  state.editorialFilters = { ...defaultEditorialFilters(), ...partial };
  state.page = 1;
}

function filterGeo(articles: GeoArticle[], f: GeoFilters): GeoArticle[] {
  const qNorm = normalizeText(f.q);
  return articles.filter((a) => {
    if (f.issue && a.issue !== f.issue) return false;
    if (f.rubrique && a.rubrique !== f.rubrique) return false;
    if (f.scopeId && a.scopeId !== f.scopeId) return false;
    if (f.multiOnly && !a.multi) return false;
    if (f.delegationId && !a.delegationIds.includes(f.delegationId)) return false;
    if (f.communeCode && !a.communeCodes.includes(f.communeCode)) return false;
    if (qNorm) {
      const hay = normalizeText(
        `${a.title} ${a.excerpt} ${a.rubrique} ${a.issue} ${a.communes.join(' ')} ${a.delegations.join(' ')}`
      );
      if (!hay.includes(qNorm)) return false;
    }
    return true;
  });
}

function filterEditorial(
  articles: EditorialArticle[],
  f: EditorialFilters
): { item: EditorialArticle; originalIndex: number }[] {
  const qNorm = normalizeText(f.q);
  const out: { item: EditorialArticle; originalIndex: number }[] = [];
  for (let i = 0; i < articles.length; i++) {
    const a = articles[i];
    if (f.issue && a.issue !== f.issue) continue;
    if (f.rubrique && a.rubrique !== f.rubrique) continue;
    if (f.format && a.format !== f.format) continue;
    if (f.theme && a.theme !== f.theme) continue;
    if (qNorm) {
      const hay = normalizeText(`${a.title} ${a.summary} ${a.rubrique} ${a.theme} ${a.format} ${a.issue}`);
      if (!hay.includes(qNorm)) continue;
    }
    out.push({ item: a, originalIndex: i });
  }
  return out;
}

function sortGeo(rows: GeoArticle[], key: GeoSortKey, dir: SortDir): GeoArticle[] {
  return [...rows].sort((a, b) => {
    let cmp = 0;
    if (key === 'issueNumber' || key === 'communeCount') {
      cmp = a[key] - b[key];
    } else {
      cmp = a[key].localeCompare(b[key], 'fr');
    }
    return dir === 'asc' ? cmp : -cmp;
  });
}

function sortEditorial(
  rows: { item: EditorialArticle; originalIndex: number }[],
  key: EditorialSortKey,
  dir: SortDir
): { item: EditorialArticle; originalIndex: number }[] {
  return [...rows].sort((a, b) => {
    let cmp = 0;
    if (key === 'issueNumber' || key === 'nbPages') {
      cmp = a.item[key] - b.item[key];
    } else {
      cmp = a.item[key].localeCompare(b.item[key], 'fr');
    }
    return dir === 'asc' ? cmp : -cmp;
  });
}

export function exportActiveBaseCsv(data: AuditData, issueLinks: Map<string, IssueLinks>): void {
  if (state.dataset === 'geo') {
    const rows = sortGeo(filterGeo(data.geoArticles, state.geoFilters), state.geoSortKey, state.geoSortDir);
    exportGeoArticlesCsv(rows, `audit-magazine-44-geolocalisation-${rows.length}.csv`);
  } else {
    const rows = sortEditorial(
      filterEditorial(data.editorialArticles, state.editorialFilters),
      state.edSortKey,
      state.edSortDir
    ).map((r) => r.item);
    exportEditorialArticlesCsv(rows, issueLinks, `audit-magazine-44-editorial-${rows.length}.csv`);
  }
}

function hasActiveGeoFilters(f: GeoFilters): boolean {
  return Boolean(f.q || f.issue || f.rubrique || f.scopeId || f.multiOnly || f.delegationId || f.communeCode);
}

function hasActiveEditorialFilters(f: EditorialFilters): boolean {
  return Boolean(f.q || f.issue || f.rubrique || f.format || f.theme);
}

function renderPagination(currentPage: number, totalPages: number, totalItems: number): string {
  const start = totalItems === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const end = Math.min(totalItems, currentPage * PAGE_SIZE);

  const pageNums: (number | 'dots')[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pageNums.push(i);
  } else {
    pageNums.push(1);
    if (currentPage > 3) pageNums.push('dots');
    const from = Math.max(2, currentPage - 1);
    const to = Math.min(totalPages - 1, currentPage + 1);
    for (let i = from; i <= to; i++) pageNums.push(i);
    if (currentPage < totalPages - 2) pageNums.push('dots');
    pageNums.push(totalPages);
  }

  return `
    <div class="pagination">
      <span>Affichage ${fmtInt(start)}–${fmtInt(end)} sur ${fmtInt(totalItems)}</span>
      <div class="pagination-controls">
        <button type="button" class="page-btn" data-page="${currentPage - 1}" ${currentPage <= 1 ? 'disabled' : ''}>Précédent</button>
        ${pageNums
          .map((p) =>
            p === 'dots'
              ? '<span style="padding: 0 4px;">…</span>'
              : `<button type="button" class="page-btn" data-page="${p}" ${p === currentPage ? 'aria-current="page"' : ''}>${p}</button>`
          )
          .join('')}
        <button type="button" class="page-btn" data-page="${currentPage + 1}" ${currentPage >= totalPages ? 'disabled' : ''}>Suivant</button>
      </div>
    </div>
  `;
}

function sortHeader(label: string, key: string, activeKey: string, activeDir: SortDir, isNum: boolean): string {
  const ariaSort = activeKey === key ? (activeDir === 'asc' ? 'ascending' : 'descending') : 'none';
  const indicator = activeKey === key ? (activeDir === 'asc' ? '↑' : '↓') : '↕';
  return `
    <th class="${isNum ? 'num' : ''}">
      <button type="button" class="sort-btn" data-base-sort="${key}" aria-sort="${ariaSort}">
        <span>${escapeHtml(label)}</span>
        <span class="sort-indicator" aria-hidden="true">${indicator}</span>
      </button>
    </th>
  `;
}

export function renderBaseView(
  container: HTMLElement,
  data: AuditData,
  issueLinks: Map<string, IssueLinks>,
  actions: BaseActions
): void {
  const { meta, geoSummary, editorialSummary, communesGeo } = data;
  const issuesDesc = [...geoSummary.byIssue].sort((a, b) => b.issueNumber - a.issueNumber);

  const isGeo = state.dataset === 'geo';

  const filteredGeo = isGeo ? sortGeo(filterGeo(data.geoArticles, state.geoFilters), state.geoSortKey, state.geoSortDir) : [];
  const filteredEd = !isGeo
    ? sortEditorial(filterEditorial(data.editorialArticles, state.editorialFilters), state.edSortKey, state.edSortDir)
    : [];

  const totalCount = isGeo ? filteredGeo.length : filteredEd.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  if (state.page > totalPages) state.page = totalPages;
  const sliceStart = (state.page - 1) * PAGE_SIZE;

  const filteredEdPages = !isGeo ? filteredEd.reduce((acc, r) => acc + r.item.nbPages, 0) : 0;
  const activeFilters = isGeo ? hasActiveGeoFilters(state.geoFilters) : hasActiveEditorialFilters(state.editorialFilters);

  const coveredCommunes = [...communesGeo]
    .filter((c) => !c.isZero)
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));

  const filtersHtml = isGeo
    ? `
      <div class="filters-bar">
        <div class="field-group field-group-wide">
          <label class="field-label" for="geo-q">Recherche texte</label>
          <input id="geo-q" class="field-input" type="search" placeholder="Titre, extrait, commune, rubrique…" value="${escapeHtml(state.geoFilters.q)}" />
        </div>
        <div class="field-group">
          <label class="field-label" for="geo-issue">Numéro</label>
          <select id="geo-issue" class="field-select">
            <option value="">Tous les numéros (20)</option>
            ${issuesDesc
              .map(
                (i) =>
                  `<option value="${escapeHtml(i.issue)}" ${state.geoFilters.issue === i.issue ? 'selected' : ''}>${escapeHtml(i.issue)} (${escapeHtml(i.parution)})</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="field-group">
          <label class="field-label" for="geo-rubrique">Rubrique</label>
          <select id="geo-rubrique" class="field-select">
            <option value="">Toutes (${geoSummary.byRubrique.length})</option>
            ${geoSummary.byRubrique
              .map(
                (r) =>
                  `<option value="${escapeHtml(r.rubrique)}" ${state.geoFilters.rubrique === r.rubrique ? 'selected' : ''}>${escapeHtml(r.rubrique)} (${fmtInt(r.total)})</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="field-group">
          <label class="field-label" for="geo-scope">Portée géographique</label>
          <select id="geo-scope" class="field-select">
            <option value="">Toutes les portées</option>
            ${geoSummary.scopes
              .map(
                (s) =>
                  `<option value="${escapeHtml(s.id)}" ${state.geoFilters.scopeId === s.id ? 'selected' : ''}>${escapeHtml(s.label)} (${fmtInt(s.count)})</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="field-group">
          <label class="field-label" for="geo-multi">Multi-communes</label>
          <select id="geo-multi" class="field-select">
            <option value="all" ${!state.geoFilters.multiOnly ? 'selected' : ''}>Tous les articles</option>
            <option value="only" ${state.geoFilters.multiOnly ? 'selected' : ''}>Multi-communes uniquement (${fmtInt(meta.multiCommuneCount)})</option>
          </select>
        </div>
        <div class="field-group">
          <label class="field-label" for="geo-deleg">Délégation</label>
          <select id="geo-deleg" class="field-select">
            <option value="">Toutes (${geoSummary.byDelegation.length})</option>
            ${geoSummary.byDelegation
              .map(
                (d) =>
                  `<option value="${escapeHtml(d.id)}" ${state.geoFilters.delegationId === d.id ? 'selected' : ''}>${escapeHtml(d.label)}</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="field-group">
          <label class="field-label" for="geo-commune">Commune</label>
          <select id="geo-commune" class="field-select">
            <option value="">Toutes (${coveredCommunes.length} couvertes)</option>
            ${coveredCommunes
              .map(
                (c) =>
                  `<option value="${escapeHtml(c.code)}" ${state.geoFilters.communeCode === c.code ? 'selected' : ''}>${escapeHtml(c.name)} (${fmtInt(c.mentions)})</option>`
              )
              .join('')}
          </select>
        </div>
      </div>
    `
    : `
      <div class="filters-bar">
        <div class="field-group field-group-wide">
          <label class="field-label" for="ed-q">Recherche texte</label>
          <input id="ed-q" class="field-input" type="search" placeholder="Titre, résumé, rubrique, thématique…" value="${escapeHtml(state.editorialFilters.q)}" />
        </div>
        <div class="field-group">
          <label class="field-label" for="ed-issue">Numéro</label>
          <select id="ed-issue" class="field-select">
            <option value="">Tous les numéros (20)</option>
            ${issuesDesc
              .map(
                (i) =>
                  `<option value="${escapeHtml(i.issue)}" ${state.editorialFilters.issue === i.issue ? 'selected' : ''}>${escapeHtml(i.issue)} (${escapeHtml(i.parution)})</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="field-group">
          <label class="field-label" for="ed-rubrique">Rubrique / typologie</label>
          <select id="ed-rubrique" class="field-select">
            <option value="">Toutes (${editorialSummary.byRubrique.length})</option>
            ${editorialSummary.byRubrique
              .map(
                (r) =>
                  `<option value="${escapeHtml(r.label)}" ${state.editorialFilters.rubrique === r.label ? 'selected' : ''}>${escapeHtml(r.label)} (${fmtInt(r.count)})</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="field-group">
          <label class="field-label" for="ed-format">Format</label>
          <select id="ed-format" class="field-select">
            <option value="">Tous (${editorialSummary.byFormat.length})</option>
            ${editorialSummary.byFormat
              .map(
                (f) =>
                  `<option value="${escapeHtml(f.label)}" ${state.editorialFilters.format === f.label ? 'selected' : ''}>${escapeHtml(f.label)} (${fmtInt(f.count)})</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="field-group">
          <label class="field-label" for="ed-theme">Thématique</label>
          <select id="ed-theme" class="field-select">
            <option value="">Toutes (${editorialSummary.byTheme.length})</option>
            ${editorialSummary.byTheme
              .map(
                (t) =>
                  `<option value="${escapeHtml(t.label)}" ${state.editorialFilters.theme === t.label ? 'selected' : ''}>${escapeHtml(t.label)} (${fmtInt(t.count)})</option>`
              )
              .join('')}
          </select>
        </div>
      </div>
    `;

  const tableHtml = isGeo
    ? `
      <table class="data-table">
        <thead>
          <tr>
            ${sortHeader('Numéro', 'issueNumber', state.geoSortKey, state.geoSortDir, false)}
            ${sortHeader('Rubrique', 'rubrique', state.geoSortKey, state.geoSortDir, false)}
            ${sortHeader('Titre', 'title', state.geoSortKey, state.geoSortDir, false)}
            ${sortHeader('Portée', 'scope', state.geoSortKey, state.geoSortDir, false)}
            ${sortHeader('Commune principale', 'primaryCommune', state.geoSortKey, state.geoSortDir, false)}
            ${sortHeader('Communes', 'communeCount', state.geoSortKey, state.geoSortDir, true)}
          </tr>
        </thead>
        <tbody>
          ${
            filteredGeo.length === 0
              ? `<tr><td colspan="6" class="empty-state">Aucun article ne correspond aux filtres sélectionnés.</td></tr>`
              : filteredGeo
                  .slice(sliceStart, sliceStart + PAGE_SIZE)
                  .map(
                    (a) => `
                  <tr class="is-clickable" data-geo-id="${escapeHtml(a.id)}" tabindex="0">
                    <td class="num">
                      <span class="cell-primary">${escapeHtml(a.issue)}</span>
                      <span class="cell-secondary">${escapeHtml(a.parution)}</span>
                    </td>
                    <td>${escapeHtml(a.rubrique)}</td>
                    <td>
                      <span class="cell-primary cell-clamp">${escapeHtml(a.title)}</span>
                    </td>
                    <td><span class="badge ${scopeBadgeClass(a.scopeId)}">${escapeHtml(a.scope)}</span></td>
                    <td>${escapeHtml(a.primaryCommune)}</td>
                    <td class="num cell-primary">${fmtInt(a.communeCount)}</td>
                  </tr>
                `
                  )
                  .join('')
          }
        </tbody>
      </table>
    `
    : `
      <table class="data-table">
        <thead>
          <tr>
            ${sortHeader('Numéro', 'issueNumber', state.edSortKey, state.edSortDir, false)}
            ${sortHeader('Pages', 'pages', state.edSortKey, state.edSortDir, false)}
            ${sortHeader('Nb p.', 'nbPages', state.edSortKey, state.edSortDir, true)}
            ${sortHeader('Rubrique', 'rubrique', state.edSortKey, state.edSortDir, false)}
            ${sortHeader('Format', 'format', state.edSortKey, state.edSortDir, false)}
            ${sortHeader('Thématique', 'theme', state.edSortKey, state.edSortDir, false)}
            ${sortHeader('Titre', 'title', state.edSortKey, state.edSortDir, false)}
          </tr>
        </thead>
        <tbody>
          ${
            filteredEd.length === 0
              ? `<tr><td colspan="7" class="empty-state">Aucune entrée éditoriale ne correspond aux filtres sélectionnés.</td></tr>`
              : filteredEd
                  .slice(sliceStart, sliceStart + PAGE_SIZE)
                  .map(
                    ({ item: a, originalIndex }) => `
                  <tr class="is-clickable" data-ed-index="${originalIndex}" tabindex="0">
                    <td class="num">
                      <span class="cell-primary">${escapeHtml(a.issue)}</span>
                      <span class="cell-secondary">${escapeHtml(a.parution)}</span>
                    </td>
                    <td class="num">${escapeHtml(a.pages)}</td>
                    <td class="num cell-primary">${fmtPages(a.nbPages)}</td>
                    <td>${escapeHtml(a.rubrique)}</td>
                    <td><span class="badge badge-neutral">${escapeHtml(a.format)}</span></td>
                    <td>${escapeHtml(a.theme)}</td>
                    <td><span class="cell-primary cell-clamp">${escapeHtml(a.title)}</span></td>
                  </tr>
                `
                  )
                  .join('')
          }
        </tbody>
      </table>
    `;

  container.innerHTML = `
    <section class="view-hero">
      <div class="hero-top">
        <div class="hero-stat-block">
          <h2 class="hero-figure">${isGeo ? `${fmtInt(meta.geoArticleCount)} articles` : `${fmtInt(meta.editorialEntryCount)} entrées`}</h2>
          <p class="hero-lead">
            ${
              isGeo
                ? `Base complète de géolocalisation en texte intégral sur <strong>${fmtInt(meta.issueCount)}</strong> numéros (${escapeHtml(meta.issueRange)}). Filtrez, triez, ouvrez la fiche détaillée avec liens PDF et Calaméo, ou exportez votre sélection en CSV.`
                : `Base éditoriale complète couvrant exactement <strong>${fmtPagesFixed(meta.totalPages)}</strong> pages sur <strong>${fmtInt(meta.issueCount)}</strong> numéros. Chaque ligne correspond à un module paginé, classé par format, rubrique et thématique.`
            }
          </p>
        </div>

        <div class="segmented" role="group" aria-label="Choix de la base de données">
          <button type="button" class="segmented-btn" data-dataset="geo" aria-pressed="${isGeo}">Base géolocalisation (${fmtInt(meta.geoArticleCount)})</button>
          <button type="button" class="segmented-btn" data-dataset="editorial" aria-pressed="${!isGeo}">Base éditoriale (${fmtInt(meta.editorialEntryCount)})</button>
        </div>
      </div>
    </section>

    <section class="section">
      ${filtersHtml}

      <div class="table-toolbar">
        <div class="results-summary">
          <strong>${fmtInt(totalCount)}</strong> ${
            isGeo
              ? `article${totalCount > 1 ? 's' : ''} sur ${fmtInt(meta.geoArticleCount)}`
              : `entrée${totalCount > 1 ? 's' : ''} sur ${fmtInt(meta.editorialEntryCount)} · <strong>${fmtPages(filteredEdPages)}</strong> pages`
          }
        </div>
        <div class="toolbar-actions">
          ${
            activeFilters
              ? `<button type="button" class="btn btn-outline btn-sm" id="reset-filters-btn">Réinitialiser les filtres</button>`
              : ''
          }
          <button type="button" class="btn btn-secondary btn-sm" id="export-selection-btn">
            ${ICONS.download} Exporter la sélection (CSV)
          </button>
        </div>
      </div>

      <div class="table-shell">
        <div class="table-scroll">${tableHtml}</div>
        ${renderPagination(state.page, totalPages, totalCount)}
      </div>
    </section>
  `;

  // Bind dataset segmented switch
  container.querySelectorAll<HTMLButtonElement>('[data-dataset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.dataset as DatasetMode;
      if (next !== state.dataset) {
        state.dataset = next;
        state.page = 1;
        renderBaseView(container, data, issueLinks, actions);
      }
    });
  });

  // Bind filters
  const rerender = () => renderBaseView(container, data, issueLinks, actions);

  if (isGeo) {
    const qInput = container.querySelector<HTMLInputElement>('#geo-q');
    if (qInput) {
      let timer: number | undefined;
      qInput.addEventListener('input', () => {
        state.geoFilters.q = qInput.value;
        state.page = 1;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          const caret = qInput.selectionStart ?? qInput.value.length;
          rerender();
          const fresh = container.querySelector<HTMLInputElement>('#geo-q');
          if (fresh) {
            fresh.focus();
            fresh.setSelectionRange(caret, caret);
          }
        }, 120);
      });
    }
    container.querySelector<HTMLSelectElement>('#geo-issue')?.addEventListener('change', (ev) => {
      state.geoFilters.issue = (ev.target as HTMLSelectElement).value;
      state.page = 1;
      rerender();
    });
    container.querySelector<HTMLSelectElement>('#geo-rubrique')?.addEventListener('change', (ev) => {
      state.geoFilters.rubrique = (ev.target as HTMLSelectElement).value;
      state.page = 1;
      rerender();
    });
    container.querySelector<HTMLSelectElement>('#geo-scope')?.addEventListener('change', (ev) => {
      state.geoFilters.scopeId = (ev.target as HTMLSelectElement).value;
      state.page = 1;
      rerender();
    });
    container.querySelector<HTMLSelectElement>('#geo-multi')?.addEventListener('change', (ev) => {
      state.geoFilters.multiOnly = (ev.target as HTMLSelectElement).value === 'only';
      state.page = 1;
      rerender();
    });
    container.querySelector<HTMLSelectElement>('#geo-deleg')?.addEventListener('change', (ev) => {
      state.geoFilters.delegationId = (ev.target as HTMLSelectElement).value;
      state.page = 1;
      rerender();
    });
    container.querySelector<HTMLSelectElement>('#geo-commune')?.addEventListener('change', (ev) => {
      state.geoFilters.communeCode = (ev.target as HTMLSelectElement).value;
      state.page = 1;
      rerender();
    });
  } else {
    const qInput = container.querySelector<HTMLInputElement>('#ed-q');
    if (qInput) {
      let timer: number | undefined;
      qInput.addEventListener('input', () => {
        state.editorialFilters.q = qInput.value;
        state.page = 1;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          const caret = qInput.selectionStart ?? qInput.value.length;
          rerender();
          const fresh = container.querySelector<HTMLInputElement>('#ed-q');
          if (fresh) {
            fresh.focus();
            fresh.setSelectionRange(caret, caret);
          }
        }, 120);
      });
    }
    container.querySelector<HTMLSelectElement>('#ed-issue')?.addEventListener('change', (ev) => {
      state.editorialFilters.issue = (ev.target as HTMLSelectElement).value;
      state.page = 1;
      rerender();
    });
    container.querySelector<HTMLSelectElement>('#ed-rubrique')?.addEventListener('change', (ev) => {
      state.editorialFilters.rubrique = (ev.target as HTMLSelectElement).value;
      state.page = 1;
      rerender();
    });
    container.querySelector<HTMLSelectElement>('#ed-format')?.addEventListener('change', (ev) => {
      state.editorialFilters.format = (ev.target as HTMLSelectElement).value;
      state.page = 1;
      rerender();
    });
    container.querySelector<HTMLSelectElement>('#ed-theme')?.addEventListener('change', (ev) => {
      state.editorialFilters.theme = (ev.target as HTMLSelectElement).value;
      state.page = 1;
      rerender();
    });
  }

  // Reset & Export
  container.querySelector<HTMLButtonElement>('#reset-filters-btn')?.addEventListener('click', () => {
    if (isGeo) {
      state.geoFilters = defaultGeoFilters();
    } else {
      state.editorialFilters = defaultEditorialFilters();
    }
    state.page = 1;
    rerender();
  });

  container.querySelector<HTMLButtonElement>('#export-selection-btn')?.addEventListener('click', () => {
    exportActiveBaseCsv(data, issueLinks);
  });

  // Sort headers
  container.querySelectorAll<HTMLButtonElement>('[data-base-sort]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.baseSort ?? '';
      if (isGeo) {
        const k = key as GeoSortKey;
        state.geoSortDir = state.geoSortKey === k && state.geoSortDir === 'desc' ? 'asc' : 'desc';
        state.geoSortKey = k;
      } else {
        const k = key as EditorialSortKey;
        state.edSortDir = state.edSortKey === k && state.edSortDir === 'desc' ? 'asc' : 'desc';
        state.edSortKey = k;
      }
      state.page = 1;
      rerender();
    });
  });

  // Pagination
  container.querySelectorAll<HTMLButtonElement>('[data-page]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = Number(btn.dataset.page);
      if (Number.isFinite(p) && p >= 1 && p <= totalPages) {
        state.page = p;
        rerender();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  });

  // Row click -> Sheet
  container.querySelectorAll<HTMLTableRowElement>('[data-geo-id]').forEach((row) => {
    const open = () => actions.openSheet({ kind: 'geo-article', id: row.dataset.geoId ?? '' });
    row.addEventListener('click', open);
    row.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        open();
      }
    });
  });

  container.querySelectorAll<HTMLTableRowElement>('[data-ed-index]').forEach((row) => {
    const open = () => actions.openSheet({ kind: 'editorial-article', index: Number(row.dataset.edIndex) });
    row.addEventListener('click', open);
    row.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        open();
      }
    });
  });
}
