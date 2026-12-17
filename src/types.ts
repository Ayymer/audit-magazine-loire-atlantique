export interface AuditMeta {
  title: string;
  period: string;
  issueRange: string;
  issueCount: number;
  geoArticleCount: number;
  geolocalizedCount: number;
  geolocalizedPct: number;
  multiCommuneCount: number;
  multiCommunePct: number;
  maxMultiArticle: {
    issue: string;
    title: string;
    count: number;
  };
  editorialEntryCount: number;
  totalPages: number;
  communesTotal: number;
  communesCovered: number;
  communesCoveredPct: number;
  communesZero: number;
  communesZeroPct: number;
  zeroPopulation: number;
  mapPrototypeUrl: string;
  totalPopulation: number;
  populationSource: string;
  macroWorkbookUrl: string;
}

export type ScopeId = 'commune-unique' | 'multi-communes' | 'delegation' | 'departemental';

export interface ScopeSummary {
  id: ScopeId;
  label: string;
  count: number;
  pct: number;
  mapMode: string;
}

export interface MultiBucket {
  label: string;
  count: number;
  pctMulti: number;
  pctAll: number;
}

export interface IssueGeoSummary {
  issue: string;
  issueNumber: number;
  parution: string;
  total: number;
  unique: number;
  multi: number;
  delegation: number;
  departemental: number;
  geolocCount: number;
  geolocPct: number;
  source: string;
}

export interface RubriqueGeoSummary {
  rubrique: string;
  total: number;
  geoloc: number;
  geolocPct: number;
  unique: number;
  multi: number;
  delegation: number;
  departemental: number;
}

export interface DelegationSummary {
  id: string;
  label: string;
  communesTotal: number;
  communesCovered: number;
  communesZero: number;
  coveragePct: number;
  articlesMentioning: number;
  articlesPrimary: number;
  zeroPop: number;
}

export interface TopCommune {
  code: string;
  name: string;
  delegation: string;
  mentions: number;
  primary: number;
  population: number;
}

export interface ZeroCommune {
  code: string;
  name: string;
  delegation: string;
  population: number;
}

export interface EditorialMetricRow {
  label: string;
  count: number;
  pages: number;
  pagePct: number;
  countPct: number;
}

export interface EditorialIssueSummary {
  issue: string;
  issueNumber: number;
  parution: string;
  count: number;
  pages: number;
}

export interface TypologyRow {
  rubrique: string;
  length: string;
  role: string;
}

export interface CommuneGeo {
  code: string;
  name: string;
  postalCode: string;
  population: number;
  delegationId: string;
  delegation: string;
  cx: number;
  cy: number;
  path: string;
  mentions: number;
  primary: number;
  isZero: boolean;
}

export interface GeoArticle {
  id: string;
  issue: string;
  issueNumber: number;
  parution: string;
  rubrique: string;
  title: string;
  excerpt: string;
  scopeId: ScopeId;
  scope: string;
  primaryCommune: string;
  primaryCode: string;
  communes: string[];
  communeCodes: string[];
  communeCount: number;
  multi: boolean;
  delegations: string[];
  delegationIds: string[];
  pdfUrl: string;
  calameoUrl: string;
}

export interface EditorialArticle {
  issue: string;
  issueNumber: number;
  parution: string;
  pages: string;
  nbPages: number;
  rubrique: string;
  format: string;
  title: string;
  summary: string;
  theme: string;
}

export interface SourceDataset {
  id: string;
  category: string;
  name: string;
  producer: string;
  coverage: string;
  url: string;
}

export interface SourceIssue {
  issue: string;
  issueNumber: number;
  parution: string;
  title: string;
  extractionSource: string;
  geoArticles: number;
  editorialEntries: number;
  pages: number;
  pageUrl: string;
  pdfUrl: string;
  daisyZipUrl: string;
  calameoUrl: string;
}

export interface AuditSources {
  datasets: SourceDataset[];
  issues: SourceIssue[];
  ambiguousCommunes: string[];
}

export interface AuditData {
  meta: AuditMeta;
  geoSummary: {
    scopes: ScopeSummary[];
    multiBuckets: MultiBucket[];
    byIssue: IssueGeoSummary[];
    byRubrique: RubriqueGeoSummary[];
    byDelegation: DelegationSummary[];
    top25: TopCommune[];
    zeroCommunes: ZeroCommune[];
  };
  editorialSummary: {
    byFormat: EditorialMetricRow[];
    byRubrique: EditorialMetricRow[];
    byTheme: EditorialMetricRow[];
    byIssue: EditorialIssueSummary[];
    typologies: TypologyRow[];
  };
  communesGeo: CommuneGeo[];
  geoArticles: GeoArticle[];
  editorialArticles: EditorialArticle[];
  sources: AuditSources;
}

export type ViewId = 'synthese' | 'territoires' | 'formats' | 'base' | 'methodologie';

export type SortDir = 'asc' | 'desc';

export interface GeoFilters {
  q: string;
  issue: string;
  rubrique: string;
  scopeId: string;
  multiOnly: boolean;
  delegationId: string;
  communeCode: string;
}

export interface EditorialFilters {
  q: string;
  issue: string;
  rubrique: string;
  format: string;
  theme: string;
}

export type SheetPayload =
  | { kind: 'commune'; code: string }
  | { kind: 'geo-article'; id: string }
  | { kind: 'editorial-article'; index: number };

export interface IssueLinks {
  pdfUrl: string;
  calameoUrl: string;
}
