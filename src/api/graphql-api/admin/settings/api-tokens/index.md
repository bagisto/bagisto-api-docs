---
outline: false
---

# API Tokens

An **API token** is a long-lived credential a server integration presents instead of signing in. It belongs to an admin user and carries that admin's role, so an ERP, a warehouse job or a reporting script acts with exactly the permissions of the account it was issued for. This menu mirrors the admin **Settings → API → API Tokens** screen.

## A token is never created through the API

The schema exposes **reading and revoking only**. A token is created in the admin panel, or on the console with:

```bash
php artisan bagisto-api:api-token:create
```

The token string itself is shown once, at creation, and is never returned again by any operation — the API hands back only `tokenPreview`, the last characters, so a person can recognise which token a row is.

## Who sees which tokens

| Role holds | Sees |
|---|---|
| `settings.api.tokens` | Only the caller's own tokens |
| `settings.api.tokens` and `settings.api.tokens.manage_others` | Every admin's tokens |

`manage_others` gates writing as well as reading: without it, revoking another admin's token is refused with a permission error (`403` over REST).

## Field meanings

| Field | Type | Meaning |
|-------|------|---------|
| `id` | `ID!` | Resource IRI — `/api/admin/settings/api-tokens/{id}`. |
| `_id` | `Int` | The token row id. |
| `name` | `String` | The token's label, as given at creation. |
| `tokenPreview` | `String` | The last characters of the token string. The full value is never returned. |
| `adminId` / `adminName` | `Int` / `String` | The admin the token acts as. |
| `createdByAdminId` / `createdByName` | `Int` / `String` | Who created it. Both are `null` for a token created with the console command. |
| `status` | `String` | `active`, `expired` or `revoked`. |
| `isCurrent` | `Boolean` | Whether this request was made with this token. |
| `expiresAt` | `String` | When it expires, or `null` for a token without expiry. |
| `domain` | `String` | The domain the token is bound to, or `null` when it is not bound. |
| `resolvedIps` | `Iterable` | The addresses that domain last resolved to. Opaque JSON — select it bare. |
| `resolvedAt` | `String` | When the domain was last resolved. |
| `domainMismatchCount` | `Int` | How many requests were refused for coming from another domain. |
| `lastDomainMismatchAt` | `String` | When the last such refusal happened. |
| `lastUsedAt` | `String` | When the token was last used, recorded at most once a minute. |
| `lastIpAddress` / `lastUserAgent` | `String` | Where the most recent request came from. |
| `lastChannel` | `String` | The transport of the most recent request — `rest` or `graphql`. |
| `revokedAt` / `revokedReason` / `revokedByAdminId` | `String` / `String` / `Int` | Set once the token is revoked; `null` while it is live. |
| `createdAt` | `String` | When the token was created. |
| `message` | `String` | The confirmation of a revoke. `null` on a read or a list. |

### Domain binding

A token may be bound to a domain. Each request resolves that domain and checks the caller's address against the result; a request from anywhere else is refused with `403` and `api_token_domain_mismatch`, and `domainMismatchCount` and `lastDomainMismatchAt` record it. The counter is the signal that a token has leaked, or that an integration moved host without being updated.

## Operations in this menu

| Action | Operation |
|--------|-----------|
| [List API Tokens](./list.md) | `adminApiTokens` query collection |
| [Get an API Token](./detail.md) | `adminApiToken(id:)` query |
| [Revoke an API Token](./delete.md) | `deleteAdminApiToken` mutation |

Reading needs the `settings.api.tokens` permission; revoking needs `settings.api.tokens.delete`. Both need an admin Bearer token — see [Authentication](/api/graphql-api/admin/authentication).
