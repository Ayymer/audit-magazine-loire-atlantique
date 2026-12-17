import type { EditorialArticle, GeoArticle, IssueLinks } from '../types';
import { placementLabel } from './format';

function csvCell(value: string | number | boolean): string {
  const s = String(value ?? '');
  if (/[",\r\n]/.test(s)) {
    return `"${s.replaceAll('"', '""')}"`;
  }
  return s;
}

export function buildCsv(headers: string[], rows: (string | number | boolean)[][]): string {
  const lines = [
    headers.map(csvCell).join(','),
    ...rows.map((row) => row.map(csvCell).join(',')),
  ];
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportGeoArticlesCsv(articles: GeoArticle[], filename: string): void {
  const headers = [
    'Numéro',
    'Parution',
    'Rubrique',
    'Titre',
    'Portée géographique',
    'Commune principale',
    'Code INSEE',
    'Toutes les communes citées',
    'Nb communes',
    'Multi-communes',
    'Délégation(s)',
    'Placement carte',
    'PDF officiel',
    'Calaméo',
  ];
  const rows = articles.map((a) => [
    a.issue,
    a.parution,
    a.rubrique,
    a.title,
    a.scope,
    a.primaryCode ? a.primaryCommune : '',
    a.primaryCode,
    a.communes.join(', '),
    a.communeCount,
    a.multi ? 'Oui' : 'Non',
    a.delegations.join(', '),
    placementLabel(a.scopeId, a.communeCount),
    a.pdfUrl,
    a.calameoUrl,
  ]);
  triggerCsvDownload(filename, buildCsv(headers, rows));
}

export function exportEditorialArticlesCsv(
  articles: EditorialArticle[],
  issueLinks: Map<string, IssueLinks>,
  filename: string
): void {
  const headers = [
    'Numéro',
    'Parution',
    'Pages',
    'Nb pages',
    'Rubrique',
    'Format',
    'Thématique',
    'Titre',
    'Résumé',
    'PDF officiel',
    'Calaméo',
  ];
  const rows = articles.map((a) => {
    const links = issueLinks.get(a.issue);
    return [
      a.issue,
      a.parution,
      a.pages,
      a.nbPages,
      a.rubrique,
      a.format,
      a.theme,
      a.title,
      a.summary,
      links?.pdfUrl ?? '',
      links?.calameoUrl ?? '',
    ];
  });
  triggerCsvDownload(filename, buildCsv(headers, rows));
}
