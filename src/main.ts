import './styles/lime.css';
import type { AuditData, EditorialFilters, GeoFilters, IssueLinks, ViewId } from './types';
import { escapeHtml, fmtInt, fmtPages, ICONS } from './utils/format';
import { getTooltip } from './components/tooltip';
import { SheetController } from './components/sheet';
import { renderSyntheseView } from './views/synthese';
import { renderTerritoiresView } from './views/territoires';
import { renderFormatsView } from './views/formats';
import { renderMethodologieView } from './views/methodologie';
import {
  exportActiveBaseCsv,
  renderBaseView,
  setBaseEditorialFilters,
  setBaseGeoFilters,
} from './views/base';

const THEME_STORAGE_KEY = 'audit-la-theme';
const VALID_VIEWS: ViewId[] = ['synthese', 'territoires', 'formats', 'base', 'methodologie'];

function parseHashView(): ViewId {
  const raw = window.location.hash.replace(/^#/, '').trim().toLowerCase();
  if (VALID_VIEWS.includes(raw as ViewId)) {
    return raw as ViewId;
  }
  return 'synthese';
}

function isDarkTheme(): boolean {
  return document.documentElement.getAttribute('data-theme') === 'dark';
}

function setTheme(dark: boolean): void {
  if (dark) {
    document.documentElement.setAttribute('data-theme', 'dark');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#0e0e0c');
  } else {
    document.documentElement.removeAttribute('data-theme');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#ffffff');
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, dark ? 'dark' : 'light');
  } catch {
    // ignore storage restriction
  }
}

function buildIssueLinks(data: AuditData): Map<string, IssueLinks> {
  const map = new Map<string, IssueLinks>();
  for (const a of data.geoArticles) {
    if (!map.has(a.issue) && (a.pdfUrl || a.calameoUrl)) {
      map.set(a.issue, { pdfUrl: a.pdfUrl, calameoUrl: a.calameoUrl });
    }
  }
  return map;
}

async function boot(): Promise<void> {
  const appEl = document.getElementById('app');
  if (!appEl) return;

  let data: AuditData;
  try {
    const dataUrl = `${import.meta.env.BASE_URL}data/audit-data.json`;
    const res = await fetch(dataUrl);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    data = (await res.json()) as AuditData;
  } catch (err) {
    appEl.innerHTML = `
      <div class="error-panel" role="alert">
        Impossible de charger les données de l'observatoire (${escapeHtml(String(err))}).
      </div>
    `;
    return;
  }

  const issueLinks = buildIssueLinks(data);
  const { meta } = data;
  let activeView: ViewId = parseHashView();

  const navigate = (view: ViewId, scrollTop = true) => {
    getTooltip().hide();
    activeView = view;
    if (window.location.hash !== `#${view}`) {
      history.pushState(null, '', `#${view}`);
    }
    updateActiveTab();
    renderCurrentView();
    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const openBaseGeo = (filters: Partial<GeoFilters>) => {
    setBaseGeoFilters(filters);
    navigate('base');
  };

  const openBaseEditorial = (filters: Partial<EditorialFilters>) => {
    setBaseEditorialFilters(filters);
    navigate('base');
  };

  const sheet = new SheetController(data, issueLinks, { openBaseGeo });

  // Render shell
  appEl.innerHTML = `
    <header class="site-header" id="site-header">
      <div class="header-inner">
        <div class="header-top">
          <div class="brand">
            <h1 class="brand-title">${escapeHtml(meta.title)}</h1>
            <span class="brand-meta">${fmtInt(meta.issueCount)} numéros · ${escapeHtml(meta.issueRange)} · ${escapeHtml(meta.period)}</span>
          </div>

          <div class="header-actions">
            <button type="button" class="btn btn-secondary btn-icon" id="theme-toggle-btn" aria-label="Basculer le thème clair ou sombre" title="Changer de thème">
              ${isDarkTheme() ? ICONS.sun : ICONS.moon}
            </button>
            <button type="button" class="btn btn-secondary" id="header-export-btn">
              ${ICONS.download} Exporter CSV
            </button>
            <a
              class="btn btn-accent"
              href="${escapeHtml(meta.mapPrototypeUrl)}"
              target="_blank"
              rel="noopener noreferrer"
            >
              Ouvrir la carte prototype ${ICONS.external}
            </a>
          </div>
        </div>

        <nav class="tabs-nav" aria-label="Vues de l'observatoire">
          <a href="#synthese" class="tab-link" data-view="synthese">Synthèse</a>
          <a href="#territoires" class="tab-link" data-view="territoires">Territoires <span class="tab-count">${fmtInt(meta.communesTotal)}</span></a>
          <a href="#formats" class="tab-link" data-view="formats">Formats et typologies <span class="tab-count">${fmtPages(meta.totalPages)} p.</span></a>
          <a href="#base" class="tab-link" data-view="base">Base complète <span class="tab-count">${fmtInt(meta.geoArticleCount)}</span></a>
          <a href="#methodologie" class="tab-link" data-view="methodologie">Méthodologie et sources</a>
        </nav>
      </div>
    </header>

    <main class="main-content" id="view-root"></main>

    <footer class="site-footer">
      <div class="footer-inner">
        <p class="footer-note">
          Projet académique indépendant (EDNA · Media Design Lab) — site non officiel du Département de Loire-Atlantique. Audit éditorial et territorial du magazine <em>Loire-Atlantique</em> (${escapeHtml(meta.issueRange)}, ${escapeHtml(meta.period)}) : ${fmtInt(meta.geoArticleCount)} articles analysés et ${fmtInt(meta.editorialEntryCount)} entrées sur ${fmtPages(meta.totalPages)} pages.
        </p>
        <div class="footer-links">
          <a class="footer-link" href="#methodologie" data-nav-view="methodologie">Méthodologie &amp; mentions légales</a>
          <a class="footer-link" href="https://github.com/Ayymer/observatoire-magazine-loire-atlantique" target="_blank" rel="noopener noreferrer">Code source (GitHub · MIT)</a>
          <a class="footer-link" href="https://ayymer.github.io/carte-magazine-loire-atlantique/" target="_blank" rel="noopener noreferrer">Prototype carte</a>
        </div>
        <p class="footer-credits">
          Réalisation, audit et développement : <a class="footer-link" href="https://aymericfremont.com" target="_blank" rel="noopener noreferrer">Aymeric Fremont</a> · Cadre pédagogique : <a class="footer-link" href="https://www.lecolededesign.com/" target="_blank" rel="noopener noreferrer">EDNA</a> · <a class="footer-link" href="https://design.how/systems/lime" target="_blank" rel="noopener noreferrer">Design system Lime</a> · Contenus du magazine <em>Loire-Atlantique</em> : droits réservés au Département de Loire-Atlantique.
        </p>
      </div>
    </footer>
  `;

  const headerEl = document.getElementById('site-header');
  const viewRoot = document.getElementById('view-root');
  const themeBtn = document.getElementById('theme-toggle-btn');
  const exportBtn = document.getElementById('header-export-btn');

  // Sticky header border on scroll
  const syncHeaderScroll = () => {
    headerEl?.classList.toggle('is-scrolled', window.scrollY > 4);
  };
  window.addEventListener('scroll', syncHeaderScroll, { passive: true });
  syncHeaderScroll();

  // Theme toggle
  const syncThemeBtn = () => {
    if (!themeBtn) return;
    const dark = isDarkTheme();
    themeBtn.innerHTML = dark ? ICONS.sun : ICONS.moon;
    themeBtn.setAttribute('aria-label', dark ? 'Passer en mode clair' : 'Passer en mode sombre');
    themeBtn.setAttribute('title', dark ? 'Mode clair' : 'Mode sombre');
  };
  syncThemeBtn();
  themeBtn?.addEventListener('click', () => {
    setTheme(!isDarkTheme());
    syncThemeBtn();
  });

  // Header CSV export
  exportBtn?.addEventListener('click', () => {
    exportActiveBaseCsv(data, issueLinks);
  });

  // Tab navigation
  const updateActiveTab = () => {
    document.querySelectorAll<HTMLAnchorElement>('.tab-link').forEach((link) => {
      if (link.dataset.view === activeView) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  document.querySelectorAll<HTMLAnchorElement>('.tab-link, [data-nav-view]').forEach((link) => {
    link.addEventListener('click', (ev) => {
      ev.preventDefault();
      const target = (link.dataset.view ?? link.dataset.navView) as ViewId;
      if (VALID_VIEWS.includes(target)) {
        navigate(target);
      }
    });
  });

  window.addEventListener('hashchange', () => {
    const next = parseHashView();
    if (next !== activeView) {
      activeView = next;
      updateActiveTab();
      renderCurrentView();
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  });

  const renderCurrentView = () => {
    if (!viewRoot) return;
    getTooltip().hide();
    switch (activeView) {
      case 'synthese':
        renderSyntheseView(viewRoot, data, {
          openBaseGeo,
          openBaseEditorial,
          navigateView: navigate,
          openSheet: (payload) => sheet.open(payload),
        });
        break;
      case 'territoires':
        renderTerritoiresView(viewRoot, data, {
          openSheet: (payload) => sheet.open(payload),
          openBaseGeo,
        });
        break;
      case 'formats':
        renderFormatsView(viewRoot, data, {
          openBaseEditorial,
        });
        break;
      case 'base':
        renderBaseView(viewRoot, data, issueLinks, {
          openSheet: (payload) => sheet.open(payload),
        });
        break;
      case 'methodologie':
        renderMethodologieView(viewRoot, data);
        break;
    }
  };

  updateActiveTab();
  renderCurrentView();
}

void boot();
