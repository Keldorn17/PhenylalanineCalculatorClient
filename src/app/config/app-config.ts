import { environment } from '../../environments/environment';
import envOverrides from '../../environments/environment.override.json';

export interface AppConfig {
  apiHost: string;
  apiPrefix: string;
  keycloakUrl: string;
  keycloakRealm: string;
  keycloakClientId: string;
}

function normalizeUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

function normalizePrefix(prefix: string): string {
  const trimmed = prefix.trim().replace(/\/+$/, '');
  if (!trimmed) {
    return '';
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

const overrides = envOverrides as Partial<AppConfig>;

export const APP_CONFIG: Readonly<AppConfig> = {
  apiHost: normalizeUrl(overrides.apiHost ?? environment.apiHost),
  apiPrefix: normalizePrefix(overrides.apiPrefix ?? environment.apiPrefix),
  keycloakUrl: normalizeUrl(overrides.keycloakUrl ?? environment.keycloakUrl),
  keycloakRealm: (overrides.keycloakRealm ?? environment.keycloakRealm).trim(),
  keycloakClientId: (overrides.keycloakClientId ?? environment.keycloakClientId).trim(),
};

export function getApiBaseUrl(config: Readonly<AppConfig> = APP_CONFIG): string {
  return `${config.apiHost}${config.apiPrefix}`;
}

export function getKeycloakAuthority(config: Readonly<AppConfig> = APP_CONFIG): string {
  return `${config.keycloakUrl}/realms/${config.keycloakRealm}`;
}

export function getKeycloakAccountConsoleUrl(
  referrerUri?: string,
  config: Readonly<AppConfig> = APP_CONFIG,
): string {
  const baseUrl = `${getKeycloakAuthority(config)}/account`;
  const params = new URLSearchParams({ referrer: config.keycloakClientId });
  if (referrerUri) {
    params.set('referrer_uri', referrerUri);
  }
  return `${baseUrl}?${params.toString()}`;
}
