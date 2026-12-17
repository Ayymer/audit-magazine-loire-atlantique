import type { ScopeId } from '../types';

const INT_FMT = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const DEC1_FMT = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const DEC_OPT_FMT = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 1 });

export function fmtInt(n: number): string {
  return INT_FMT.format(Math.round(n));
}

export function fmtPct(n: number): string {
  return `${DEC1_FMT.format(n)} %`;
}

export function fmtPages(n: number): string {
  return DEC_OPT_FMT.format(n);
}

export function fmtPagesFixed(n: number): string {
  return DEC1_FMT.format(n);
}

export function escapeHtml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function normalizeText(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function scopeColorVar(scopeId: ScopeId): string {
  switch (scopeId) {
    case 'commune-unique':
      return 'var(--fg)';
    case 'multi-communes':
      return 'var(--accent-line)';
    case 'delegation':
      return 'var(--warn)';
    case 'departemental':
      return 'var(--control)';
  }
}

export function scopeBadgeClass(scopeId: ScopeId): string {
  switch (scopeId) {
    case 'commune-unique':
      return 'badge-neutral';
    case 'multi-communes':
      return 'badge-olive';
    case 'delegation':
      return 'badge-warn';
    case 'departemental':
      return 'badge-neutral';
  }
}

export function densityFillVar(mentions: number): string {
  if (mentions === 0) return 'var(--map-0)';
  if (mentions <= 2) return 'var(--map-1)';
  if (mentions <= 5) return 'var(--map-2)';
  if (mentions <= 14) return 'var(--map-3)';
  return 'var(--map-4)';
}

export function placementLabel(scopeId: ScopeId, communeCount: number): string {
  switch (scopeId) {
    case 'commune-unique':
      return 'Épinglé sur 1 commune';
    case 'multi-communes':
      return `Ancre principale + ${fmtInt(communeCount)} polygones liés`;
    case 'delegation':
      return 'Zone de délégation';
    case 'departemental':
      return 'Base en ligne (Tout le 44)';
  }
}

/* Minimal inline SVG icons (16x16, 1.5px stroke, currentColor) */
export const ICONS = {
  external: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6.5 3.5H3.5V12.5H12.5V9.5M9.5 3.5H12.5V6.5M12.5 3.5L7 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  download: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 2.5V10M8 10L5 7M8 10L11 7M3 12.5H13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  sun: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="3" stroke="currentColor" stroke-width="1.5"/><path d="M8 1.75V3M8 13V14.25M1.75 8H3M13 8H14.25M3.6 3.6L4.5 4.5M11.5 11.5L12.4 12.4M12.4 3.6L11.5 4.5M4.5 11.5L3.6 12.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  moon: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M13.2 9.8A5.5 5.5 0 0 1 6.2 2.8a5.5 5.5 0 1 0 7 7Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`,
  close: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 4L12 12M12 4L4 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  arrowRight: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8H12.5M12.5 8L8.5 4M12.5 8L8.5 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};
