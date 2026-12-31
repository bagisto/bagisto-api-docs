---
outline: false
examples:
  - id: admin-authenticated-query
    title: Read My Account
    description: Every Admin GraphQL request carries the admin Bearer token. This example reads the authenticated admin's own account, which also reports which kind of token the request used, and selects every field the query returns.
    query: |
      query AdminAccount {
        adminAccount {
          id
          _id
          name
          email
          image
          status
          roleId
          roleName
          tokenKind
          tokenId
          tokenExpiresAt
          success
          message
        }
      }
    variables: |
      {}
    response: |
      {
        "data": {
          "adminAccount": {
            "id": "/api/admin/accounts/4",
            "_id": "4",
            "name": "Admin User",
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
        }
      }
---

# Admin Authentication

The Admin GraphQL API authenticates every request with `Authorization: Bearer <token>`, and the
schema carries the whole sign-in flow as root fields: logging in, finishing a two-factor challenge,
refreshing, logging out, listing and revoking sessions, resetting a password, and reading or
updating the signed-in admin's own account. This page covers each of them, how permissions are
decided, and what a failure looks like.

The credential model is the same on both surfaces, so the REST page is the fuller reference for the
token lifetimes, the configuration fields, API token domain binding and the audit trail:
[Admin Authentication (REST)](/api/rest-api/admin/authentication).

::: warning Integration tokens are gone
The `<id>|<secret>` tokens from *Settings → Integration* no longer exist. Their screens, permission
modes, per-token abilities, IP allowlist, notification emails and
revoke links were removed, and the upgrade drops their table. Every client has to move to an access
token from a login, or to an API token issued in *Settings → API Tokens*.
:::

## The Admin GraphQL Endpoint

```
POST /api/admin/graphql
Authorization: Bearer <accessToken>
Content-Type: application/json
```

Admin GraphQL has its **own** endpoint, separate from the storefront's (`POST /api/graphql`). It
authenticates with the Bearer token only — the storefront key is not used here, and an admin token
is refused on the storefront endpoint because the two have different token audiences. An
interactive editor ships with the package; see the
[GraphQL Playground Guide](/api/graphql-api/playground).

## The Two Credentials

| | Access token | API token |
|---|---|---|
| For | an app a person signs in to — web, mobile, POS, desktop | a server integration — ERP, PIM, warehouse |
| Obtained with | `createAdminApiSession`, plus `verifyTwoFactorAdminApiSession` after a two-factor challenge | *Settings → API Tokens*, or `php artisan bagisto-api:api-token:create` — **never through the API** |
| Lifetime | 15 minutes by default | until its expiry date, or no expiry |
| Renewed with | a refresh token, 30 days by default, through `refreshAdminApiSession` | nothing — create a new token |
| Bound to | a **session** with an absolute lifetime, 90 days by default | one **domain** |

Both are ES256-signed JWTs and neither carries a permission. A client may read `exp` to schedule a
refresh and must not trust a token's contents for anything else.

## Permissions Come From the Role

Every operation is allowed or refused by the **role** of the admin the token belongs to, using the
same ACL keys as the admin panel, read fresh on every request. A role change, or deactivating the
admin, applies on the next request for sessions and API tokens alike — so a valid token can still be
refused on an operation its role does not grant.

A refused operation returns HTTP `200` with the failure in the GraphQL `errors[]` array and `null`
in `data` for that field:

```json
{
  "errors": [
    {
      "message": "You do not have permission to view this sales resource.",
      "path": ["adminInvoices"]
    }
  ],
  "data": {
    "adminInvoices": null
  }
}
```

Read operations check the permission too. In earlier releases most of them only checked that a token
was valid; each one now needs the ACL key of the matching admin screen. Review every custom role
before upgrading.

## Logging In

```graphql
mutation CreateAdminApiSession {
  createAdminApiSession(
    input: {
      email: "admin@example.com"
      password: "admin123"
      deviceName: "iPhone"
      clientType: "mobile"
    }
  ) {
    adminApiSession {
      tokenType
      accessToken
      expiresIn
      accessTokenExpiresAt
      refreshToken
      refreshTokenExpiresAt
      session
      admin
      permissions
      twoFactorRequired
      challengeToken
      challengeTokenExpiresAt
      message
    }
  }
}
```

The payload key is `adminApiSession`. `session`, `admin` and `permissions` are `Iterable`, so select
them as plain fields with no subselection — the whole object comes back as JSON.

```json
{
  "data": {
    "createAdminApiSession": {
      "adminApiSession": {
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
    }
  }
}
```

Send `accessToken` as the bearer on every subsequent request and keep `refreshToken` in secure
storage. `createAdminApiSession` itself needs no token, as do
`verifyTwoFactorAdminApiSession`, `refreshAdminApiSession`, `requestResetAdminPassword` and
`resetAdminPassword` — so a client can always sign in again.

When the admin has two-factor authentication enabled, every token field comes back null,
`twoFactorRequired` is `true`, and `challengeToken` is single-use and valid for five minutes.
Exchange it with exactly one of `code` or `backupCode`:

```graphql
mutation VerifyTwoFactorAdminApiSession {
  verifyTwoFactorAdminApiSession(
    input: { challengeToken: "41|9b1e7c...", code: "123456" }
  ) {
    adminApiSession {
      tokenType
      accessToken
      expiresIn
      accessTokenExpiresAt
      refreshToken
      refreshTokenExpiresAt
      session
      admin
      permissions
    }
  }
}
```

## Refreshing the Access Token

```graphql
mutation RefreshAdminApiSession {
  refreshAdminApiSession(input: { refreshToken: "77|3f9c0d..." }) {
    adminApiSession {
      tokenType
      accessToken
      expiresIn
      accessTokenExpiresAt
      refreshToken
      refreshTokenExpiresAt
      session
      admin
      permissions
    }
  }
}
```

The answer is a **new pair** in the same session; store both, because the refresh token you sent
stops working. Refresh ahead of `accessTokenExpiresAt`, or when a request is refused with
`access_token_expired`, and retry that request once.

**A refresh token works once.** Presenting a used one is treated as theft: the whole session is
revoked and the next refresh is refused with `refresh_token_invalid`. Two refreshes sent in parallel
with the same token count as reuse, so let only one refresh run at a time.

## Logging Out and Managing Sessions

| What it does | Mutation or query | Payload key and shape |
|---|---|---|
| End this session | `deleteCurrentAdminApiSession(input: {})` | `adminApiSession { id success message }` |
| End every session of this admin | `deleteAllAdminApiSession(input: {})` | `adminApiSession { id success message revoked }` |
| List my live sessions | `adminSessions(first: 10)` | a connection of `AdminSession` nodes; `isCurrent` marks the session of the token sent |
| Revoke one of my sessions | `deleteAdminSession(input: { id: "12" })` | `adminSession` — the full `AdminSession` |

```graphql
query AdminSessions {
  adminSessions(first: 10) {
    edges {
      node {
        _id
        name
        clientType
        isCurrent
        lastUsedAt
        lastIpAddress
        lastChannel
        expiresAt
      }
    }
  }
}
```

`deleteAdminSession` with another admin's session id is refused as not authorized (`403` over REST); an id that no live session carries answers not found (`404`).
These operations, and `updateAdminAccount` below, belong to a person who is signed in: called with
an API token they are refused with `access_token_required`.

An administrator manages *other* admins' sessions with `adminApiSessions`,
`adminSettingsUserSessions(admin_id: 5)` and `revokeSessionsAdminSettingsUser(input: { id: "5" })`.

## The Account Operations

| What it does | Operation | Payload key |
|---|---|---|
| Read the signed-in admin, and which token the request used | `adminAccount` | — (a query) |
| Update name, email or password | `updateAdminAccount(input:)` | `adminAccount` |
| Delete the signed-in admin | `deleteAdminAccount(input: { password })` | `adminAccount` — only `{ id }` |

`adminAccount` is the query in the interactive example on this page. Its `tokenKind` (`session` or
`api_token`), `tokenId` and `tokenExpiresAt` are how a client learns which credential it holds;
`tokenExpiresAt` is null for an API token without expiry. Note that `_id` is a `String` on this
type, and that `id` is an IRI ending `…/accounts/{id}`, which is not a route you can fetch — see
[Identifiers](/api/graphql-api/identifiers).

```graphql
mutation UpdateAdminAccount {
  updateAdminAccount(
    input: {
      name: "Example Admin"
      currentPassword: "admin123"
      password: "new-secret"
      passwordConfirmation: "new-secret"
    }
  ) {
    adminAccount {
      _id
      name
      email
      roleId
      roleName
      passwordChanged
      revokedSessions
      revokedApiTokens
      success
      message
    }
  }
}
```

`name` and `currentPassword` are always required; `email` and `password` are optional. A wrong
current password is refused with `invalid_current_password`. `passwordChanged`, `revokedSessions`
and `revokedApiTokens` report what the change did: a password change keeps the session that made the
request and, with *Revoke Sessions on Password Change* on (the default), ends the admin's other
sessions, and with *Revoke API Tokens on Password Change* on, revokes their API tokens too.

## Resetting a Forgotten Password

```graphql
mutation RequestResetAdminPassword {
  requestResetAdminPassword(input: { email: "admin@example.com" }) {
    adminPassword { success message }
  }
}
```

```graphql
mutation ResetAdminPassword {
  resetAdminPassword(
    input: {
      token: "a1b2c3d4e5..."
      email: "admin@example.com"
      password: "NewPassword123!"
      passwordConfirmation: "NewPassword123!"
    }
  ) {
    adminPassword { success message }
  }
}
```

Both answer under `adminPassword`, and both are public. The request answers the same way whether or
not the address belongs to an admin, and each allows five requests a minute per client address by
default. A successful reset revokes every API session of the admin, and every API token too when
*Revoke API Tokens on Password Change* is on.

## API Tokens Through GraphQL

An API token is created only in the admin panel or on the console, never through the API. The schema
exposes reading and revoking: `adminApiTokens`, `adminApiToken(id:)` and
`deleteAdminApiToken(input: { id: ... })`. Without `settings.api.tokens.manage_others` an admin sees
only their own, and the token string is never returned.

## Errors

Authentication is settled by the transport before the GraphQL layer runs, so a refused bearer comes
back as a plain JSON body with an HTTP status — not as a GraphQL `errors[]` array. The same body
also carries `errors[0].extensions.code` on this endpoint.

```json
{ "message": "The access token has expired. Refresh it to continue.", "error": "access_token_expired" }
```

| Status | Code | Meaning | What to do |
|---|---|---|---|
| `401` | `access_token_expired` | The access token passed its expiry | Refresh, then retry the request once |
| `401` | `unauthenticated` | A missing, forged or unknown token, a revoked session, or a deactivated admin | Log in again |
| `401` | `refresh_token_invalid` | The refresh token is expired, used or revoked, or the session ended | Log in again |
| `401` | `invalid_credentials` | Wrong email or password | Ask for the credentials again |
| `401` | `api_token_expired` / `api_token_revoked` | The API token expired or was revoked | Create a new API token |
| `401` | `invalid_two_factor_code` / `two_factor_challenge_invalid` | Wrong code, or a used, expired or revoked challenge | Retry the code, or start the login again |
| `403` | `account_inactive` | The admin is deactivated | Have the account reactivated |
| `403` | `access_token_required` | A session operation was called with an API token | Use a login access token |
| `403` | `api_token_domain_mismatch` | The API token was used from a domain it is not bound to | Call from the bound domain |
| `429` | `too_many_login_attempts` / `too_many_password_requests` / `rate_limit_exceeded` | Too many failed logins, password requests, or requests | Wait for `Retry-After` seconds |

Once a request is authenticated, every other failure arrives the GraphQL way:

| Condition | Result |
|---|---|
| The role lacks a permission the operation checks | HTTP `200`, the failure in `errors[]`, `null` in `data` for that field |
| A malformed query or an unknown field | HTTP `200` with a validation entry in `errors[]` |
| A query over `max_query_complexity` (400) or `max_query_depth` (20) | HTTP `200` with the limit named in `errors[]` |

## Examples

Use the interactive example on the right to see an authenticated request in GraphQL, cURL, Node.js,
React, and PHP.
