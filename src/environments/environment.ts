import { AppConfig } from '../app/config/app-config';

export const environment: AppConfig = {
  apiHost: 'http://localhost:8080',
  apiPrefix: '/api/v1',
  keycloakUrl: 'http://localhost:8081',
  keycloakRealm: 'phe-dev',
  keycloakClientId: 'phe-frontend',
};
