# PhenylalanineCalculatorClient

Angular 22 frontend for **PheSimple**, authenticating via **Keycloak OIDC (Authorization Code Flow with PKCE `S256`)** and communicating with `PhenylalanineCalculatorApi` v2 using Bearer tokens.

## Local Development

Only local development defaults are committed in `src/environments/environment.ts`. Deployment-specific values are supplied at build time via environment variables (processed by `scripts/set-config.mjs` during `prebuild`):

| Setting            | Local Default (`environment.ts`) | Build Env Var        | Example Deployment Value   |
| :----------------- | :------------------------------- | :------------------- | :------------------------- |
| API Base URL       | `http://localhost:8080`          | `API_HOST`           | `https://api.example.com`  |
| API Prefix         | `/api/v1`                        | `API_PREFIX`         | `/api/v1`                  |
| Keycloak URL       | `http://localhost:8081`          | `KEYCLOAK_URL`       | `https://auth.example.com` |
| Keycloak Realm     | `phe-dev`                        | `KEYCLOAK_REALM`     | `phe`                      |
| Keycloak Client ID | `phe-frontend`                   | `KEYCLOAK_CLIENT_ID` | `phe-frontend`             |

Start the local dev server:

```bash
npm start
```

Open `http://localhost:4200/`. Clicking **Sign In** redirects to `http://localhost:8081/realms/phe-dev` (local dev credentials: `devuser` / `devpass`). Clicking **Get Started** redirects to Keycloak's registration page (`prompt=create`). `/terms-and-privacy` remains publicly accessible without authentication.

## Keycloak Client Configuration (`phe-frontend`)

`phe-frontend` is a **public** OIDC client (no client secret) with **PKCE `S256` required** and standard discovery at `<KEYCLOAK_URL>/realms/<REALM>/.well-known/openid-configuration`.

| Keycloak Setting                | Local (`phe-dev`)               | Deployed Environment                                            |
| :------------------------------ | :------------------------------ | :-------------------------------------------------------------- |
| Client Authentication           | `Off` (Public)                  | `Off` (Public)                                                  |
| Standard Flow                   | `On`                            | `On`                                                            |
| Direct Access Grants            | `Off`                           | `Off`                                                           |
| PKCE Code Challenge Method      | `S256`                          | `S256`                                                          |
| Root URL / Home URL             | `http://localhost:4200`         | `https://app.example.com`                                       |
| Valid Redirect URIs             | `http://localhost:4200/*`       | `https://app.example.com/*` _(plus any preview domain if used)_ |
| Valid Post Logout Redirect URIs | `http://localhost:4200/*` _(+)_ | `https://app.example.com/*` _(+)_                               |
| Web Origins                     | `http://localhost:4200` _(+)_   | `https://app.example.com` _(+)_                                 |

> Setting **Web Origins** to `+` allows CORS requests from all configured Valid Redirect URIs (required for OIDC discovery, PKCE token exchange, refresh token renewal, and token revocation).

## Building & Deployment

```bash
npm run build
```

`npm run build` executes `scripts/set-config.mjs` (`prebuild`), which writes any provided `API_HOST`, `API_PREFIX`, `KEYCLOAK_URL`, `KEYCLOAK_REALM`, and `KEYCLOAK_CLIENT_ID` build environment variables into `src/environments/environment.override.json` before `ng build` compiles the app. Configure these variables in your hosting provider's build environment (e.g., Cloudflare Pages **Settings → Environment variables**).

## Testing & Linting

```bash
npm test
npm run lint
```
