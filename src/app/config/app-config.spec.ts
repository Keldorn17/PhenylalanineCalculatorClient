import { describe, it, expect } from 'vitest';
import {
  AppConfig,
  getApiBaseUrl,
  getKeycloakAccountConsoleUrl,
  getKeycloakAuthority,
} from './app-config';

describe('app-config helpers', () => {
  const localConfig: AppConfig = {
    apiHost: 'http://localhost:8080',
    apiPrefix: '/api/v1',
    keycloakUrl: 'http://localhost:8081',
    keycloakRealm: 'phe-dev',
    keycloakClientId: 'phe-frontend',
  };

  it('builds API base URL', () => {
    expect(getApiBaseUrl(localConfig)).toBe('http://localhost:8080/api/v1');
  });

  it('builds Keycloak OIDC authority URL', () => {
    expect(getKeycloakAuthority(localConfig)).toBe('http://localhost:8081/realms/phe-dev');
  });

  it('builds Keycloak Account Console URL with referrer and referrer_uri', () => {
    const url = getKeycloakAccountConsoleUrl('http://localhost:4200/foods', localConfig);
    expect(url).toBe(
      'http://localhost:8081/realms/phe-dev/account?referrer=phe-frontend&referrer_uri=http%3A%2F%2Flocalhost%3A4200%2Ffoods',
    );
  });

  it('builds Keycloak Account Console URL without referrer_uri when omitted', () => {
    const url = getKeycloakAccountConsoleUrl(undefined, localConfig);
    expect(url).toBe('http://localhost:8081/realms/phe-dev/account?referrer=phe-frontend');
  });
});
