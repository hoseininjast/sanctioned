import { REPO_URL } from './config';
import type { Service } from './types';

export type ReportKind = 'wrong-status' | 'new-site' | 'block-page';

export interface ReportInput {
  kind: ReportKind;
  /** Hostname of the current page. Only the hostname is sent, never the full URL. */
  hostname: string;
  service?: Service | null;
  /** Pattern the heuristic matched, for block-page reports. */
  detectedPattern?: string;
  extensionVersion?: string;
}

const TEMPLATE: Record<ReportKind, string> = {
  'wrong-status': 'wrong-status.yml',
  'new-site': 'new-service.yml',
  'block-page': 'wrong-status.yml',
};

/**
 * Build a prefilled GitHub "new issue" URL. The user sees the issue form and
 * decides whether to submit it; nothing is sent automatically.
 */
export function buildIssueUrl(input: ReportInput): string {
  const { kind, hostname, service } = input;
  const params = new URLSearchParams();
  params.set('template', TEMPLATE[kind]);

  if (kind === 'new-site') {
    params.set('title', `[new] ${hostname}`);
    params.set('labels', 'data,new-service');
    params.set('domain', hostname);
    const details: string[] = [];
    if (input.detectedPattern) details.push(`Block page detected by the extension heuristic (pattern: "${input.detectedPattern}").`);
    if (input.extensionVersion) details.push(`Extension version: ${input.extensionVersion}`);
    if (details.length) params.set('context', details.join('\n'));
  } else {
    const name = service ? `${service.name} (${service.domain})` : hostname;
    params.set('title', `[status] ${name}`);
    params.set('labels', kind === 'block-page' ? 'data,wrong-status,block-page' : 'data,wrong-status');
    params.set('domain', service?.domain ?? hostname);
    if (service) params.set('current_status', service.status);
    const details: string[] = [];
    if (hostname !== service?.domain) details.push(`Visited hostname: ${hostname}`);
    if (input.detectedPattern) details.push(`Block page detected by the extension heuristic (pattern: "${input.detectedPattern}").`);
    if (input.extensionVersion) details.push(`Extension version: ${input.extensionVersion}`);
    if (details.length) params.set('context', details.join('\n'));
  }
  return `${REPO_URL}/issues/new?${params.toString()}`;
}

/** Only allow plain https links from data into the UI. */
export function safeHttpsUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}
