import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const overridePath = resolve(__dirname, '../src/environments/environment.override.json');

const normalizeUrl = (value) => value.replace(/\/+$/, '');
const normalizePrefix = (value) => {
  const trimmed = value.replace(/\/+$/, '');
  if (!trimmed) {
    return '';
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
};

const envApiHost = process.env.API_HOST?.trim();
const envApiPrefix = process.env.API_PREFIX?.trim();
const envKeycloakUrl = process.env.KEYCLOAK_URL?.trim();
const envKeycloakRealm = process.env.KEYCLOAK_REALM?.trim();
const envKeycloakClientId = process.env.KEYCLOAK_CLIENT_ID?.trim();

const overrides = {};

if (envApiHost) {
  overrides.apiHost = normalizeUrl(envApiHost);
}
if (envApiPrefix !== undefined && envApiPrefix !== '') {
  overrides.apiPrefix = normalizePrefix(envApiPrefix);
}
if (envKeycloakUrl) {
  overrides.keycloakUrl = normalizeUrl(envKeycloakUrl);
}
if (envKeycloakRealm) {
  overrides.keycloakRealm = envKeycloakRealm;
}
if (envKeycloakClientId) {
  overrides.keycloakClientId = envKeycloakClientId;
}

const nextContent = `${JSON.stringify(overrides, null, 2)}\n`;
const currentContent = existsSync(overridePath) ? readFileSync(overridePath, 'utf-8') : null;

if (Object.keys(overrides).length === 0) {
  if (currentContent !== '{}\n') {
    writeFileSync(overridePath, '{}\n', 'utf-8');
  }
  console.log('[config] No build env overrides set. Using Angular environment defaults.');
  process.exit(0);
}

writeFileSync(overridePath, nextContent, 'utf-8');
console.log(
  `[config] Wrote environment overrides to src/environments/environment.override.json: ${Object.keys(overrides).join(', ')}`,
);
