---
outline: false
apiType: rest
examples:
  - id: admin-authenticated-request
    title: Read My Account
    description: Every Admin REST call carries the admin Bearer token. This example reads the authenticated admin's own account, which also reports which kind of token the request used.
    query: |
      curl -X GET "https://your-domain.com/api/admin/account" \
        -H "Accept: application/json" \
        -H "Authorization: Bearer <accessToken>"
    variables: |
      {}
    response: |
      {
        "id": "1",
        "name": "Example Admin",
        "email": "admin@example.com",
        "image": null,
        "status": "1",
        "roleId": 1,
        "roleName": "Administrator",
        "tokenKind": "session",
        "tokenId": 12,
        "tokenExpiresAt": "2026-10-21T10:15:00+05:30",
        "success": true,
        "message": null
      }
    commonErrors:
      - error: Unauthenticated
        cause: The bearer token is missing or invalid, its session was revoked, or its admin is inactive
        solution: Log in again with POST /api/admin/auth/login and send the new accessToken
      - error: Access token expired
        cause: The access token passed its expiry — the response carries error access_token_expired
        solution: Exchange the refresh token at POST /api/admin/auth/refresh, then retry the request once
      - error: Forbidden
        cause: The admin's role lacks a permission the operation checks, or an API token was used from a domain it is not bound to
        solution: Grant the matching ACL key to the admin's role, or call from the token's bound domain
---

# Admin Authentication

The Admin REST API authenticates every request with `Authorization: Bearer <token>`, and there are
two kinds of token: a short-lived **access token** that an app gets by signing an admin in, and a
long-lived **API token** that a server integration is issued out of band. This page covers how to
obtain each, how to keep a session alive, how permissions are decided, and what every failure looks
like.

::: warning Integration tokens are gone
The `<id>|<secret>` tokens from *Settings → Integration* no longer exist. Their screens, permission
modes (`all`, `custom`, `same_as_web`), per-token abilities, IP allowlist, notification emails and
revoke links were removed, and the upgrade drops their table. Only their hash was stored, so they
cannot be converted — every client has to move to one of the two credentials below.
See [Migrating From an Integration Token](#migrating-from-an-integration-token).

The `<id>|<secret>` **shape** has not gone away, so do not read it as a sign of an old token: refresh
tokens and two-factor challenge tokens still use it. What changed is that it is no longer a bearer.
:::

## The Two Credentials

| | Access token | API token |
|---|---|---|
| For | an app a person signs in to — web, mobile, POS, desktop | a server integration — ERP, PIM, warehouse |
| Obtained with | `POST /api/admin/auth/login`, plus `POST /api/admin/auth/two-factor` when the admin has a second factor | *Settings → API Tokens*, or `php artisan bagisto-api:api-token:create` — **never through the API** |
| Lifetime | 15 minutes by default (configurable, 5–60) | until its expiry date, or no expiry |
| Renewed with | a refresh token, 30 days by default, at `POST /api/admin/auth/refresh` | nothing — create a new token |
| Bound to | a **session**, which ends at its absolute lifetime (90 days by default) however often it is refreshed | one **domain** |
| OpenAPI security scheme | `adminAccessToken` | `adminApiToken` |

Both are ES256-signed JWTs, and neither carries a permission, a name or an email. A client may read
`exp` to schedule a refresh and must not trust a token's contents for anything else. Because the
issuer is the store's `APP_URL`, changing `APP_URL` invalidates every token already issued.

The `/api/admin/*` routes do **not** use the storefront key. That header belongs to the Shop API.

## Permissions Come From the Role

Every request is allowed or refused by the **role** of the admin user the token belongs to, using
the same ACL keys as the admin panel, read fresh on every request. A role change, or deactivating
the admin, applies on the next request for sessions and API tokens alike — so a perfectly valid
token can still answer `403` on an operation its role does not grant.

Read endpoints check the permission too. In earlier releases most of them only checked that a token
was valid; each one now needs the ACL key of the matching admin screen, such as `catalog.products`,
`sales.orders.view` or `settings.channels`. The check also **fails closed**: a resource with no
entry in the permission map is refused with `403` for everyone, an all-access admin included, rather
than being open to any signed-in admin. Review every custom role before upgrading.

An authorization refusal is the one failure that carries no machine-readable code — it is a bare
problem document, with no `error` field and no `extensions.code`. Do not treat it as one of the
guard's coded refusals below.

The login answer lists the role's keys in `permissions` (`["*"]` for an all-access role) so an app
can hide what the admin cannot do, and `GET /api/admin/permissions` returns them again later.
Hiding a control is presentation only — the server checks every request.

## Logging In

```bash
curl -X POST "https://your-domain.com/api/admin/auth/login" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"email":"admin@example.com","password":"admin123","device_name":"iPhone","client_type":"mobile"}'
```

`email` and `password` are required. `device_name` labels the session in the session list, and
`client_type` is one of `web`, `mobile`, `pos`, `desktop` or `other`.

A `200` carries the token pair and the signed-in admin:

```json
{
  "tokenType": "Bearer",
  "accessToken": "eyJhbGciOiJFUzI1NiIsImtpZCI6Ii4uLiIsInR5cCI6IkpXVCJ9.eyJ...",
  "expiresIn": 900,
  "accessTokenExpiresAt": "2026-10-21T10:15:00+05:30",
  "refreshToken": "77|3f9c0d...",
  "refreshTokenExpiresAt": "2026-11-20T10:00:00+05:30",
  "session": { "id": 12, "name": "iPhone", "clientType": "mobile", "expiresAt": "2027-01-19T10:00:00+05:30" },
  "admin": { "id": 3, "name": "Example Admin", "email": "admin@example.com", "role": { "id": 1, "name": "Administrator", "permissionType": "all" } },
  "permissions": ["*"],
  "twoFactorRequired": false,
  "challengeToken": null,
  "challengeTokenExpiresAt": null,
  "message": null
}
```

Send `accessToken` as the bearer on every subsequent request and keep `refreshToken` in secure
storage. A refused login is an HTTP error, not a `200` with a flag: `401 invalid_credentials` (the
message is the same whether or not the email exists), `403 account_inactive`, or
`429 too_many_login_attempts` after five failed attempts for the same email and address in a minute.

## Finishing a Two-Factor Login

When the admin has two-factor authentication enabled, the login answers **`202`** instead: every
token field is null, `twoFactorRequired` is `true`, and `challengeToken` is single-use and valid for
five minutes.

```bash
curl -X POST "https://your-domain.com/api/admin/auth/two-factor" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"challenge_token":"41|9b1e7c...","code":"123456"}'
```

Send exactly one of `code` (the six-digit authenticator code) or `backup_code`. A success returns
the same token pair as a login without a second factor. A wrong code answers
`401 invalid_two_factor_code` and the challenge can be retried; the fifth wrong code revokes it, and
`401 two_factor_challenge_invalid` means the challenge is used, expired or revoked — start the login
again.

## Refreshing the Access Token

```bash
curl -X POST "https://your-domain.com/api/admin/auth/refresh" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"refresh_token":"77|3f9c0d..."}'
```

The answer is a **new pair** in the same session; store both, because the refresh token you sent
stops working. Refresh ahead of `accessTokenExpiresAt`, or when a request answers
`401 access_token_expired`, and retry that request once.

**A refresh token works once.** Presenting a used one is treated as theft: the whole session is
revoked and the next refresh answers `401 refresh_token_invalid`. Two refreshes sent in parallel
with the same token count as reuse, so let only one refresh run at a time and queue the requests
waiting on it. On `401 refresh_token_invalid` — expired, used, revoked, the session ended or
reached its absolute lifetime, or the admin was deactivated — log in again.

## Logging Out and Managing Sessions

| What it does | Call | Answer |
|---|---|---|
| End this session | `POST /api/admin/auth/logout` | `{ "success": true, "message": "..." }` |
| End every session of this admin | `POST /api/admin/auth/logout-all` | `revoked` is how many ended, the current one included |
| List my live sessions | `GET /api/admin/auth/sessions` | `{ data, meta }`; `isCurrent` marks the session of the token sent |
| Revoke one of my sessions | `DELETE /api/admin/auth/sessions/{id}` | `204`; an id that is not one of the caller's live sessions answers `404` |

`GET /api/admin/auth/sessions` takes `page`, `per_page` and `client_type`, and each session reports
where it was last used from — `ipAddress`, `userAgent`, `lastIpAddress`, `lastUserAgent`,
`lastUsedAt` and `lastChannel` (`rest` or `graphql`).

Logout and logout-all take no body, so a bare `curl -X POST` works:

```bash
curl -X POST "https://your-domain.com/api/admin/auth/logout" \
  -H "Authorization: Bearer <accessToken>" \
  -H "Accept: application/json"
```

These four operations, and `PUT /api/admin/account`, belong to a person who is signed in. Called
with an API token they answer `403 access_token_required`.

An administrator manages *other* admins' sessions through
`GET /api/admin/settings/api-sessions`, `GET /api/admin/settings/users/{id}/sessions` and
`DELETE /api/admin/settings/users/{id}/sessions`.

## The Account Operations

| What it does | Call |
|---|---|
| Read the signed-in admin, and which token the request used | `GET /api/admin/account` |
| Update name, email or password | `PUT /api/admin/account` |
| Delete the signed-in admin | `DELETE /api/admin/account` |

`GET /api/admin/account` returns a **single object**, and its `tokenKind` (`session` or
`api_token`), `tokenId` and `tokenExpiresAt` are how a client learns which credential it is holding;
`tokenExpiresAt` is null for an API token without expiry. The interactive example on this page shows
the full body.

`PUT /api/admin/account` always requires `current_password`, together with `name`; `email` and
`password` are optional. A wrong current password answers `422 invalid_current_password`. The
answer carries `passwordChanged`, `revokedSessions` and `revokedApiTokens`: a password change keeps
the session that made the request and, with *Revoke Sessions on Password Change* on (the default),
ends the admin's other sessions, and with *Revoke API Tokens on Password Change* on, revokes their
API tokens too.

`DELETE /api/admin/account` re-confirms the password in the body and is refused with `400` when this
is the last remaining admin.

## Resetting a Forgotten Password

`POST /api/admin/auth/forgot-password` takes `{ "email": "..." }` and sends core's admin reset
email. It answers `200` the same way whether or not the address belongs to an admin.
`POST /api/admin/auth/reset-password` takes `token` from the emailed link, `email`, `password` and
`password_confirmation`; a token that matches no live reset request answers
`422 password_reset_token_invalid`. Both are public, and both allow five requests a minute per
client address by default (`429 too_many_password_requests`).

A successful reset **revokes every API session** of the admin whatever the configuration, and every
API token too when *Revoke API Tokens on Password Change* is on. Log in again afterwards.

## API Tokens for Server Integrations

An API token acts as one admin user, with that admin's role permissions, and is meant for a machine.
There is no login and no refresh.

1. Create a dedicated admin user for the integration, with a role holding only what it needs.
2. Create the token in *Settings → API Tokens → Create*, choosing that admin, a name, the **domain**
   the integration calls from, and an expiry date or — after a confirmation — no expiry:

   ```bash
   php artisan bagisto-api:api-token:create --admin=erp@example.com --name=ERP --domain=erp.example.com --expires=2027-12-31
   ```

3. Copy the token: it is shown **once**, and afterwards only its last eight characters
   (`tokenPreview`) are kept. Put it in the integration's secret store.
4. Send it as `Authorization: Bearer <api token>`.

```bash
curl "https://your-domain.com/api/admin/orders" \
  -H "Authorization: Bearer $BAGISTO_API_TOKEN" \
  -H "Accept: application/json"
```

**Domain binding** is checked before any permission. In `dns` mode (the default) the client address
must be one the token's domain resolves to; in `origin` mode the `Origin` header, or the `Referer`
when there is none, must name the domain. A request from elsewhere answers
`403 api_token_domain_mismatch`, which is counted on the token and recorded in the audit.

::: warning Trusted proxies
`dns` mode trusts the client address Laravel reports, and Bagisto trusts every proxy by default, so
that address comes from `X-Forwarded-For`. On a server reachable without passing through your proxy
or load balancer, a caller can forge the header and pass the domain check. Restrict the trusted
proxies at the edge, or make the application reachable only through them.
:::

Tokens can be listed, read and revoked through the API, but never created:
`GET /api/admin/settings/api-tokens`, `GET /api/admin/settings/api-tokens/{id}` and
`DELETE /api/admin/settings/api-tokens/{id}`. Without
`settings.api.tokens.manage_others` an admin sees only their own. The token string is never
returned by the API.

On `401 api_token_expired` or `api_token_revoked`, create a new token and replace the old one.

## Errors

A request refused **before the operation runs** gets a short body with a machine-readable code
beside the translated message:

```json
{ "message": "The access token has expired. Refresh it to continue.", "error": "access_token_expired" }
```

| Status | `error` | Meaning | What to do |
|---|---|---|---|
| `401` | `access_token_expired` | The access token passed its expiry | Refresh, then retry the request once |
| `401` | `unauthenticated` | A missing, forged or unknown token, a revoked session, or a deactivated admin | Log in again |
| `401` | `refresh_token_invalid` | The refresh token is expired, used or revoked, or the session ended | Log in again |
| `401` | `invalid_credentials` | Wrong email or password | Ask for the credentials again |
| `401` | `api_token_expired` / `api_token_revoked` | The API token expired or was revoked | Create a new API token |
| `403` | `account_inactive` | The admin is deactivated | Have the account reactivated |
| `403` | `access_token_required` | A session operation was called with an API token | Use a login access token |
| `403` | `api_token_domain_mismatch` | The API token was used from a domain it is not bound to | Call from the bound domain, or rebind the token |
| `403` | *(problem document)* | The role lacks a permission the operation checks | Grant the matching ACL key to the role |
| `422` | `invalid_current_password` / `password_reset_token_invalid` | The current password is wrong, or the reset token does not match | Ask again, or request a new reset link |
| `429` | `too_many_login_attempts` / `too_many_password_requests` / `rate_limit_exceeded` | Too many failed logins, password requests, or requests | Wait for `Retry-After` seconds |

An authorization failure carries a problem-details body instead:

```json
{
  "type": "/errors/403",
  "title": "Forbidden",
  "status": 403,
  "detail": "You do not have permission to view this sales resource."
}
```

## Rate Limits

Requests are counted per minute, with the caps set under *Configuration → API → Admin
Authentication*:

| Counted per | Field | Default |
|---|---|---|
| Signed-in admin | Requests per Minute per Signed-in Admin | 60 |
| API token | Requests per Minute per API Token | 60 |
| Client address, for requests without a valid token | Requests per Minute without a Token, per IP Address | 60 (range 10–1000) |

The third is the one login, refresh, forgot-password and reset-password are counted against, since
those carry no token. The login and password operations also have their own tighter limits —
five failed logins per email and address a minute, and five password requests per address a minute.

Over the limit, a request answers `429` with `rate_limit_exceeded` and a `Retry-After` header. The
same screen sets the token lifetimes, the login lockout, the two-factor challenge lifetime, the
password-request limit, the domain binding mode and how long ended sessions and audit history are
kept.

Every login, failed login, lockout, refresh, refresh-token reuse, logout and token revocation is
recorded under *Settings → API Audit*.

## Migrating From an Integration Token

| Client | Move to |
|---|---|
| An app a person signs in to | `POST /api/admin/auth/login`, sending `accessToken` as the bearer and renewing it at `POST /api/admin/auth/refresh` |
| A server integration | A new API token from *Settings → API Tokens*, bound to the domain the integration calls from |

Roles that held `integration.history` or `integration.history.delete` need `settings.api.audit` and
`settings.api.audit.delete`; roles that managed Integration tokens need `settings.api.tokens` and
its children, plus `settings.api.sessions` and `settings.api.sessions.delete` to see and revoke
login sessions. Managing customers' storefront sessions needs `customers.api_sessions` and
`customers.api_sessions.delete`. The Postman environment
replaces `adminToken` with `adminEmail`, `adminPassword`, `adminAccessToken`, `adminRefreshToken`,
`adminAccessTokenExpiresAt` and `adminApiToken`, so import it again.

## Examples

Use the interactive example on the right to see an authenticated request in cURL, Node.js, React,
and PHP.
