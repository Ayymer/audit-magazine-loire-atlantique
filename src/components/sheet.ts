import type { AuditData, GeoFilters, IssueLinks, SheetPayload } from '../types';
import { escapeHtml, fmtInt, fmtPages, ICONS, placementLabel, scopeBadgeClass } from '../utils/format';

export interface SheetCallbacks {
  openBaseGeo: (filters: Partial<GeoFilters>) => void;
}

export class SheetController {
  private scrim: HTMLDivElement;
  private drawer: HTMLElement;
  private data: AuditData;
  private issueLinks: Map<string, IssueLinks>;
  private callbacks: SheetCallbacks;
  private previousFocus: HTMLElement | null = null;
  private historyStack: SheetPayload[] = [];
  private current: SheetPayload | null = null;

  constructor(data: AuditData, issueLinks: Map<string, IssueLinks>, callbacks: SheetCallbacks) {
    this.data = data;
    this.issueLinks = issueLinks;
    this.callbacks = callbacks;

    this.scrim = document.createElement('div');
    this.scrim.className = 'sheet-scrim';
    this.scrim.addEventListener('click', () => this.close());

    this.drawer = document.createElement('aside');
    this.drawer.className = 'sheet-drawer';
    this.drawer.setAttribute('role', 'dialog');
    this.drawer.setAttribute('aria-modal', 'true');
    this.drawer.setAttribute('aria-hidden', 'true');

    document.body.appendChild(this.scrim);
    document.body.appendChild(this.drawer);

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && this.current) {
        this.close();
      }
    });
  }

  open(payload: SheetPayload, pushHistory = false): void {
    if (!this.current) {
      this.previousFocus = document.activeElement as HTMLElement | null;
      this.historyStack = [];
    } else if (pushHistory) {
      this.historyStack.push(this.current);
    } else {
      this.historyStack = [];
    }
    this.current = payload;
    this.render(payload);

    this.scrim.classList.add('is-open');
    this.drawer.classList.add('is-open');
    this.drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    const closeBtn = this.drawer.querySelector<HTMLButtonElement>('#sheet-close-btn');
    closeBtn?.focus();
  }

  close(): void {
    this.current = null;
    this.historyStack = [];
    this.scrim.classList.remove('is-open');
    this.drawer.classList.remove('is-open');
    this.drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    this.previousFocus?.focus();
    this.previousFocus = null;
  }

  private render(payload: SheetPayload): void {
    if (payload.kind === 'commune') {
      this.renderCommune(payload.code);
    } else if (payload.kind === 'geo-article') {
      this.renderGeoArticle(payload.id);
    } else {
      this.renderEditorialArticle(payload.index);
    }
  }

  private renderHeader(title: string, subtitle: string): string {
    const hasBack = this.historyStack.length > 0;
    return `
      <div class="sheet-header">
        <div class="sheet-title-wrap">
          ${
            hasBack
              ? `<button type="button" class="btn btn-outline btn-sm" id="sheet-back-btn" style="margin-bottom: 10px;">← Retour</button>`
              : ''
          }
          <h3 class="sheet-title">${escapeHtml(title)}</h3>
          <p class="sheet-subtitle">${escapeHtml(subtitle)}</p>
        </div>
        <button type="button" class="btn btn-secondary btn-icon" id="sheet-close-btn" aria-label="Fermer le panneau">
          ${ICONS.close}
        </button>
      </div>
    `;
  }

  private bindCommonButtons(): void {
    this.drawer.querySelector<HTMLButtonElement>('#sheet-close-btn')?.addEventListener('click', () => this.close());
    this.drawer.querySelector<HTMLButtonElement>('#sheet-back-btn')?.addEventListener('click', () => {
      const prev = this.historyStack.pop();
      if (prev) {
        this.current = prev;
        this.render(prev);
      }
    });
  }

  private renderCommune(code: string): void {
    const commune = this.data.communesGeo.find((c) => c.code === code);
    if (!commune) {
      this.close();
      return;
    }

    const articles = this.data.geoArticles
      .filter((a) => a.communeCodes.includes(commune.code))
      .sort((a, b) => b.issueNumber - a.issueNumber);

    const statusBadge = commune.isZero
      ? `<span class="badge badge-warn">Zone blanche · aucune mention détectée</span>`
      : `<span class="badge badge-olive">${fmtInt(commune.mentions)} citation${commune.mentions > 1 ? 's' : ''}</span>`;

    this.drawer.innerHTML = `
      ${this.renderHeader(commune.name, `Délégation ${commune.delegation} · CP ${commune.postalCode} · INSEE ${commune.code}`)}
      <div class="sheet-body">
        <div>${statusBadge}</div>

        <dl class="sheet-kv">
          <dt>Population</dt>
          <dd>${fmtInt(commune.population)} habitants</dd>
          <dt>Délégation</dt>
          <dd>${escapeHtml(commune.delegation)}</dd>
          <dt>Articles citant la commune</dt>
          <dd>${fmtInt(commune.mentions)}</dd>
          <dt>Articles avec cette commune comme ancre principale</dt>
          <dd>${fmtInt(commune.primary)}</dd>
        </dl>

        ${
          commune.isZero
            ? `
          <div class="sheet-section">
            <h4 class="sheet-section-label">Aucune mention détectée (20 numéros)</h4>
            <p class="sheet-excerpt">
              ${escapeHtml(commune.name)} fait partie des ${fmtInt(this.data.meta.communesZero)} communes de Loire-Atlantique sans mention détectée entre le n° 176 (novembre 2022) et le n° 195 (décembre 2026).
            </p>
          </div>
        `
            : `
          <div class="sheet-section">
            <h4 class="sheet-section-label">Articles citant ${escapeHtml(commune.name)} (${fmtInt(articles.length)})</h4>
            <div class="sheet-article-list">
              ${articles
                .map(
                  (a) => `
                <button type="button" class="sheet-article-item" data-sheet-article="${escapeHtml(a.id)}">
                  <span class="sheet-article-meta">
                    <span>${escapeHtml(a.issue)} · ${escapeHtml(a.parution)} · ${escapeHtml(a.rubrique)}</span>
                    ${a.primaryCode === commune.code ? `<span class="badge badge-olive">Ancre principale</span>` : ''}
                  </span>
                  <span class="sheet-article-title">${escapeHtml(a.title)}</span>
                </button>
              `
                )
                .join('')}
            </div>
          </div>
        `
        }
      </div>
      <div class="sheet-footer">
        ${
          commune.isZero
            ? `<button type="button" class="btn btn-ink" id="sheet-filter-deleg">Explorer la délégation ${escapeHtml(commune.delegation)} ${ICONS.arrowRight}</button>`
            : `<button type="button" class="btn btn-ink" id="sheet-filter-commune">Filtrer dans la base complète ${ICONS.arrowRight}</button>`
        }
      </div>
    `;

    this.bindCommonButtons();

    this.drawer.querySelectorAll<HTMLButtonElement>('[data-sheet-article]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.sheetArticle ?? '';
        if (id) this.open({ kind: 'geo-article', id }, true);
      });
    });

    this.drawer.querySelector<HTMLButtonElement>('#sheet-filter-commune')?.addEventListener('click', () => {
      this.close();
      this.callbacks.openBaseGeo({ communeCode: commune.code });
    });

    this.drawer.querySelector<HTMLButtonElement>('#sheet-filter-deleg')?.addEventListener('click', () => {
      this.close();
      this.callbacks.openBaseGeo({ delegationId: commune.delegationId });
    });
  }

  private renderGeoArticle(id: string): void {
    const article = this.data.geoArticles.find((a) => a.id === id);
    if (!article) {
      this.close();
      return;
    }

    const communesHtml =
      article.communeCodes.length > 0
        ? `
          <div class="chip-row">
            ${article.communeCodes
              .map((code, i) => {
                const name = article.communes[i] ?? code;
                const isPrimary = code === article.primaryCode;
                return `<button type="button" class="chip" data-filter-commune="${escapeHtml(code)}" aria-pressed="${isPrimary}">${escapeHtml(name)}${isPrimary ? ' (principale)' : ''}</button>`;
              })
              .join('')}
          </div>
        `
        : `<p class="sheet-excerpt">Aucune commune spécifique citée (portée ${escapeHtml(article.scope.toLowerCase())}).</p>`;

    this.drawer.innerHTML = `
      ${this.renderHeader(article.title, `${article.issue} · ${article.parution} · ${article.rubrique}`)}
      <div class="sheet-body">
        <div class="chip-row">
          <span class="badge ${scopeBadgeClass(article.scopeId)}">${escapeHtml(article.scope)}</span>
          ${article.multi ? `<span class="badge badge-olive">${fmtInt(article.communeCount)} communes</span>` : ''}
        </div>

        ${
          article.excerpt
            ? `
          <div class="sheet-section">
            <h4 class="sheet-section-label">Extrait</h4>
            <p class="sheet-excerpt">${escapeHtml(article.excerpt)}</p>
          </div>
        `
            : ''
        }

        <dl class="sheet-kv">
          <dt>Placement carte</dt>
          <dd>${escapeHtml(placementLabel(article.scopeId, article.communeCount))}</dd>
          <dt>Commune principale</dt>
          <dd>${escapeHtml(article.primaryCommune)}</dd>
          <dt>Délégation(s)</dt>
          <dd>${article.delegations.length ? escapeHtml(article.delegations.join(', ')) : 'Tout le 44'}</dd>
        </dl>

        <div class="sheet-section">
          <h4 class="sheet-section-label">Communes citées (${fmtInt(article.communeCount)})</h4>
          ${communesHtml}
        </div>
      </div>
      <div class="sheet-footer">
        ${
          article.pdfUrl
            ? `<a class="btn btn-ink" href="${escapeHtml(article.pdfUrl)}" target="_blank" rel="noopener noreferrer">PDF officiel ${ICONS.external}</a>`
            : ''
        }
        ${
          article.calameoUrl
            ? `<a class="btn btn-secondary" href="${escapeHtml(article.calameoUrl)}" target="_blank" rel="noopener noreferrer">Lire sur Calaméo ${ICONS.external}</a>`
            : ''
        }
      </div>
    `;

    this.bindCommonButtons();

    this.drawer.querySelectorAll<HTMLButtonElement>('[data-filter-commune]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const code = btn.dataset.filterCommune ?? '';
        if (code) {
          this.close();
          this.callbacks.openBaseGeo({ communeCode: code });
        }
      });
    });
  }

  private renderEditorialArticle(index: number): void {
    const article = this.data.editorialArticles[index];
    if (!article) {
      this.close();
      return;
    }

    const links = this.issueLinks.get(article.issue);

    this.drawer.innerHTML = `
      ${this.renderHeader(article.title, `${article.issue} · ${article.parution} · ${article.pages}`)}
      <div class="sheet-body">
        <div class="chip-row">
          <span class="badge badge-neutral">${escapeHtml(article.format)}</span>
          <span class="badge badge-olive">${escapeHtml(article.theme)}</span>
        </div>

        ${
          article.summary
            ? `
          <div class="sheet-section">
            <h4 class="sheet-section-label">Résumé éditorial</h4>
            <p class="sheet-excerpt">${escapeHtml(article.summary)}</p>
          </div>
        `
            : ''
        }

        <dl class="sheet-kv">
          <dt>Numéro</dt>
          <dd>${escapeHtml(article.issue)} (${escapeHtml(article.parution)})</dd>
          <dt>Pagination</dt>
          <dd>${escapeHtml(article.pages)} (${fmtPages(article.nbPages)} p.)</dd>
          <dt>Rubrique / typologie</dt>
          <dd>${escapeHtml(article.rubrique)}</dd>
          <dt>Format</dt>
          <dd>${escapeHtml(article.format)}</dd>
          <dt>Thématique</dt>
          <dd>${escapeHtml(article.theme)}</dd>
        </dl>
      </div>
      <div class="sheet-footer">
        ${
          links?.pdfUrl
            ? `<a class="btn btn-ink" href="${escapeHtml(links.pdfUrl)}" target="_blank" rel="noopener noreferrer">PDF officiel ${ICONS.external}</a>`
            : ''
        }
        ${
          links?.calameoUrl
            ? `<a class="btn btn-secondary" href="${escapeHtml(links.calameoUrl)}" target="_blank" rel="noopener noreferrer">Lire sur Calaméo ${ICONS.external}</a>`
            : ''
        }
      </div>
    `;

    this.bindCommonButtons();
  }
}
