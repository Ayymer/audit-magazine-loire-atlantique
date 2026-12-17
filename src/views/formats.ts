import type { AuditData, EditorialFilters, EditorialMetricRow, SortDir } from '../types';
import { escapeHtml, fmtInt, fmtPages, fmtPagesFixed, fmtPct } from '../utils/format';

export interface FormatsActions {
  openBaseEditorial: (filters: Partial<EditorialFilters>) => void;
}

type MetricMode = 'pages' | 'count';

interface JoinedRubrique {
  label: string;
  count: number;
  pages: number;
  pagePct: number;
  countPct: number;
  length: string;
  role: string;
}

interface FormatsState {
  formatMode: MetricMode;
  themeMode: MetricMode;
  rubSortKey: keyof JoinedRubrique;
  rubSortDir: SortDir;
}

const state: FormatsState = {
  formatMode: 'pages',
  themeMode: 'pages',
  rubSortKey: 'pages',
  rubSortDir: 'desc',
};

function sortRubriques(rows: JoinedRubrique[], key: keyof JoinedRubrique, dir: SortDir): JoinedRubrique[] {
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

function renderHorizontalBars(
  rows: EditorialMetricRow[],
  mode: MetricMode,
  dataAttr: string,
  fillVar: string
): string {
  const sorted = [...rows].sort((a, b) =>
    mode === 'pages' ? b.pages - a.pages || b.count - a.count : b.count - a.count || b.pages - a.pages
  );
  const maxVal = Math.max(...sorted.map((r) => (mode === 'pages' ? r.pagePct : r.count)), 1);

  return sorted
    .map((r) => {
      const value = mode === 'pages' ? r.pagePct : r.count;
      const w = (value / maxVal) * 240;
      const primary = mode === 'pages' ? fmtPct(r.pagePct) : fmtInt(r.count);
      const secondary = mode === 'pages' ? `${fmtPages(r.pages)} p.` : fmtPct(r.countPct);
      return `
        <button type="button" class="ranked-row" ${dataAttr}="${escapeHtml(r.label)}">
          <span class="ranked-label" title="${escapeHtml(r.label)}">${escapeHtml(r.label)}</span>
          <svg class="ranked-bar-svg" viewBox="0 0 240 14" preserveAspectRatio="none" aria-hidden="true">
            <rect x="0" y="3" width="240" height="8" rx="4" fill="var(--surface-3)" />
            <rect x="0" y="3" width="${w.toFixed(1)}" height="8" rx="4" fill="${fillVar}" />
          </svg>
          <span class="ranked-metric-primary">${primary}</span>
          <span class="ranked-metric-secondary">${secondary}</span>
        </button>
      `;
    })
    .join('');
}

function sortHeader(label: string, key: keyof JoinedRubrique, isNum: boolean): string {
  const ariaSort = state.rubSortKey === key ? (state.rubSortDir === 'asc' ? 'ascending' : 'descending') : 'none';
  const indicator = state.rubSortKey === key ? (state.rubSortDir === 'asc' ? '↑' : '↓') : '↕';
  return `
    <th class="${isNum ? 'num' : ''}">
      <button type="button" class="sort-btn" data-rub-sort="${key}" aria-sort="${ariaSort}">
        <span>${escapeHtml(label)}</span>
        <span class="sort-indicator" aria-hidden="true">${indicator}</span>
      </button>
    </th>
  `;
}

export function renderFormatsView(
  container: HTMLElement,
  data: AuditData,
  actions: FormatsActions
): void {
  const { meta, editorialSummary } = data;
  const longFormat = editorialSummary.byFormat.find((f) => f.label === 'Long');
  const pagesPerIssue = meta.totalPages / meta.issueCount;

  // Filter typologies to exclude stray non-rubrique links
  const cleanTypologies = new Map(
    editorialSummary.typologies
      .filter((t) => t.role && !t.length.startsWith('http'))
      .map((t) => [t.rubrique, t])
  );

  const joinedRubriques: JoinedRubrique[] = editorialSummary.byRubrique.map((r) => {
    const typo = cleanTypologies.get(r.label);
    return {
      ...r,
      length: typo?.length ?? '',
      role: typo?.role ?? '',
    };
  });

  const sortedRubriques = sortRubriques(joinedRubriques, state.rubSortKey, state.rubSortDir);
  const sortedFormatTable = [...editorialSummary.byFormat].sort((a, b) =>
    state.formatMode === 'pages' ? b.pages - a.pages : b.count - a.count
  );

  container.innerHTML = `
    <section class="view-hero">
      <div class="hero-stat-block">
        <h2 class="hero-figure">${fmtPagesFixed(meta.totalPages)} pages</h2>
        <p class="hero-lead">
          Analysées sur <strong>${fmtInt(meta.issueCount)}</strong> numéros de <strong>${fmtInt(pagesPerIssue)}</strong> pages, soit <strong>${fmtInt(meta.editorialEntryCount)}</strong> entrées éditoriales (incluant couvertures, sommaires, autopromos et jeux photo), dont <strong>${fmtPct(longFormat?.pagePct ?? 46.5)}</strong> de la pagination consacrée aux formats longs.
        </p>
      </div>
      <div class="hero-inline-facts">
        <span class="hero-fact"><span class="hero-fact-val">${fmtInt(editorialSummary.byFormat.length)}</span> formats</span>
        <span class="hero-fact-sep" aria-hidden="true"></span>
        <span class="hero-fact"><span class="hero-fact-val">${fmtInt(editorialSummary.byRubrique.length)}</span> rubriques et typologies</span>
        <span class="hero-fact-sep" aria-hidden="true"></span>
        <span class="hero-fact"><span class="hero-fact-val">${fmtInt(editorialSummary.byTheme.length)}</span> thématiques éditoriales</span>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <div class="section-heading">
          <h3 class="section-title">Répartition par format</h3>
          <p class="section-subtitle">Poids des 6 formats en part de pagination et en nombre d'entrées. Cliquez sur un format pour filtrer la base éditoriale.</p>
        </div>
        <div class="segmented" role="group" aria-label="Métrique des formats">
          <button type="button" class="segmented-btn" data-format-mode="pages" aria-pressed="${state.formatMode === 'pages'}">Part des pages (%)</button>
          <button type="button" class="segmented-btn" data-format-mode="count" aria-pressed="${state.formatMode === 'count'}">Nombre d'entrées</button>
        </div>
      </div>

      <div class="grid-asymmetric">
        <div class="panel">
          <div class="ranked-list">
            ${renderHorizontalBars(editorialSummary.byFormat, state.formatMode, 'data-open-format', 'var(--fg)')}
          </div>
        </div>

        <div class="table-shell">
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Format</th>
                  <th class="num">Entrées</th>
                  <th class="num">Part entrées</th>
                  <th class="num">Pages</th>
                  <th class="num">Part pages</th>
                </tr>
              </thead>
              <tbody>
                ${sortedFormatTable
                  .map(
                    (f) => `
                  <tr class="is-clickable" data-open-format="${escapeHtml(f.label)}" tabindex="0">
                    <td class="cell-primary">${escapeHtml(f.label)}</td>
                    <td class="num">${fmtInt(f.count)}</td>
                    <td class="num">${fmtPct(f.countPct)}</td>
                    <td class="num cell-primary">${fmtPages(f.pages)}</td>
                    <td class="num">${fmtPct(f.pagePct)}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <div class="section-heading">
          <h3 class="section-title">Thématiques éditoriales (${fmtInt(editorialSummary.byTheme.length)} sujets)</h3>
          <p class="section-subtitle">Répartition des 960 pages par grande thématique traitée. Cliquez sur un sujet pour l'explorer dans la base éditoriale.</p>
        </div>
        <div class="segmented" role="group" aria-label="Métrique des thématiques">
          <button type="button" class="segmented-btn" data-theme-mode="pages" aria-pressed="${state.themeMode === 'pages'}">Pages cumulées</button>
          <button type="button" class="segmented-btn" data-theme-mode="count" aria-pressed="${state.themeMode === 'count'}">Nombre d'articles</button>
        </div>
      </div>

      <div class="panel">
        <div class="ranked-list">
          ${renderHorizontalBars(editorialSummary.byTheme, state.themeMode, 'data-open-theme', 'var(--accent-line)')}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-header">
        <div class="section-heading">
          <h3 class="section-title">Poids des ${fmtInt(editorialSummary.byRubrique.length)} rubriques et référentiel des typologies</h3>
          <p class="section-subtitle">Volume d'entrées, pagination cumulée, calibrage type et fonction éditoriale de chaque rubrique. Cliquez sur une ligne pour consulter ses entrées.</p>
        </div>
      </div>

      <div class="table-shell">
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                ${sortHeader('Rubrique', 'label', false)}
                ${sortHeader('Entrées', 'count', true)}
                ${sortHeader('Pages', 'pages', true)}
                ${sortHeader('Part pagination', 'pagePct', true)}
                <th>Longueur type</th>
                <th>Rôle éditorial</th>
              </tr>
            </thead>
            <tbody>
              ${sortedRubriques
                .map(
                  (r) => `
                <tr class="is-clickable" data-open-rubrique="${escapeHtml(r.label)}" tabindex="0">
                  <td class="cell-primary">${escapeHtml(r.label)}</td>
                  <td class="num">${fmtInt(r.count)}</td>
                  <td class="num cell-primary">${fmtPages(r.pages)}</td>
                  <td class="num">${fmtPct(r.pagePct)}</td>
                  <td><span class="badge badge-neutral">${escapeHtml(r.length)}</span></td>
                  <td>${escapeHtml(r.role)}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `;

  // Bind segmented toggles
  container.querySelectorAll<HTMLButtonElement>('[data-format-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.formatMode as MetricMode;
      if (next !== state.formatMode) {
        state.formatMode = next;
        renderFormatsView(container, data, actions);
      }
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-theme-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.themeMode as MetricMode;
      if (next !== state.themeMode) {
        state.themeMode = next;
        renderFormatsView(container, data, actions);
      }
    });
  });

  // Bind click-through to Base éditoriale
  container.querySelectorAll<HTMLElement>('[data-open-format]').forEach((el) => {
    const open = () => actions.openBaseEditorial({ format: el.dataset.openFormat ?? '' });
    el.addEventListener('click', open);
    el.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        open();
      }
    });
  });

  container.querySelectorAll<HTMLElement>('[data-open-theme]').forEach((el) => {
    el.addEventListener('click', () => {
      actions.openBaseEditorial({ theme: el.dataset.openTheme ?? '' });
    });
  });

  container.querySelectorAll<HTMLTableRowElement>('[data-open-rubrique]').forEach((row) => {
    const open = () => actions.openBaseEditorial({ rubrique: row.dataset.openRubrique ?? '' });
    row.addEventListener('click', open);
    row.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        open();
      }
    });
  });

  // Bind table sorting
  container.querySelectorAll<HTMLButtonElement>('[data-rub-sort]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.rubSort as keyof JoinedRubrique;
      state.rubSortDir = state.rubSortKey === key && state.rubSortDir === 'desc' ? 'asc' : 'desc';
      state.rubSortKey = key;
      renderFormatsView(container, data, actions);
    });
  });
}
