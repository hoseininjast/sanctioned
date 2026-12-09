import type { Status } from './types';

export interface StatusMeta {
  color: string;
  badgeText: string;
  /** i18n message key for the label. */
  labelKey: string;
  descKey: string;
}

export const STATUS_META: Record<Status, StatusMeta> = {
  works: { color: '#16a34a', badgeText: '✓', labelKey: 'statusWorks', descKey: 'statusWorksDesc' },
  partial: { color: '#d97706', badgeText: '~', labelKey: 'statusPartial', descKey: 'statusPartialDesc' },
  blocked: { color: '#dc2626', badgeText: '✕', labelKey: 'statusBlocked', descKey: 'statusBlockedDesc' },
  vpn: { color: '#7c3aed', badgeText: 'VPN', labelKey: 'statusVpn', descKey: 'statusVpnDesc' },
  unknown: { color: '#6b7280', badgeText: '', labelKey: 'statusUnknown', descKey: 'statusUnknownDesc' },
};

export const STATUSES = Object.keys(STATUS_META) as Status[];

/** Color used when the optional heuristic thinks the page is a block page. */
export const DETECTED_COLOR = '#ea580c';
