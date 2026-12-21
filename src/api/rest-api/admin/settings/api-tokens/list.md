---
outline: false
examples:
  - id: list-api-tokens
    title: List API Tokens
    description: A page of API tokens, newest first, with revoked and expired ones included.
    request: |
      curl -X GET "https://your-domain.com/api/admin/settings/api-tokens?per_page=10" \
        -H "Authorization: Bearer <token>" \
        -H "Accept: application/json"
    response: |
      HTTP/1.1 200 OK

      {
        "data": [
          {
            "id": 4,
            "adminId": 3,
            "adminName": "ERP Integration",
            "createdByAdminId": 1,
            "createdByName": "Example Admin",
            "name": "ERP sync",
            "tokenPreview": "x2Qk9fLw",
            "domain": "erp.example.com",
            "resolvedIps": ["203.0.113.20"],
            "resolvedAt": "2026-10-21T10:05:00+05:30",
            "domainMismatchCount": 0,
            "lastDomainMismatchAt": null,
            "expiresAt": "2027-10-21T23:59:59+05:30",
            "lastUsedAt": "2026-10-21T10:05:00+05:30",
            "lastIpAddress": "203.0.113.20",
            "lastUserAgent": "ExampleErp/2.1",
            "lastChannel": "rest",
            "revokedAt": null,
            "revokedReason": null,
            "revokedByAdminId": null,
            "status": "active",
            "isCurrent": false,
            "createdAt": "2026-10-21T10:00:00+05:30",
            "message": null
          }
        ],
        "meta": {
          "currentPage": 1,
          "perPage": 10,
          "lastPage": 1,
          "total": 1,
          "from": 1,
          "to": 1
        }
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: unauthenticated, access_token_expired, api_token_expired or api_token_revoked — the bearer token is missing, invalid, expired or revoked, or its admin is inactive
        solution: Refresh the access token and retry, or replace a revoked or expired API token.
      - error: 403 Forbidden
        cause: The admin's role does not hold settings.api.tokens
        solution: Grant settings.api.tokens to the role.
  - id: list-api-tokens-revoked
    title: List API Tokens — Revoked Only
    description: Narrow the list to revoked tokens. Revoked rows keep their audit fields, so you can see when and by whom.
    request: |
      curl -X GET "https://your-domain.com/api/admin/settings/api-tokens?status=revoked&per_page=10" \
        -H "Authorization: Bearer <token>" \
        -H "Accept: application/json"
    response: |
      HTTP/1.1 200 OK

      {
        "data": [
          {
            "id": 4,
            "adminId": 3,
            "adminName": "ERP Integration",
            "createdByAdminId": 1,
            "createdByName": "Example Admin",
            "name": "ERP sync",
            "tokenPreview": "x2Qk9fLw",
            "domain": "erp.example.com",
            "resolvedIps": ["203.0.113.20"],
            "resolvedAt": "2026-10-21T10:05:00+05:30",
            "domainMismatchCount": 0,
            "lastDomainMismatchAt": null,
            "expiresAt": "2027-10-21T23:59:59+05:30",
            "lastUsedAt": "2026-10-21T10:05:00+05:30",
            "lastIpAddress": "203.0.113.20",
            "lastUserAgent": "ExampleErp/2.1",
            "lastChannel": "rest",
            "revokedAt": "2026-10-21T11:00:00+05:30",
            "revokedReason": "revoked_by_admin",
            "revokedByAdminId": 1,
            "status": "revoked",
            "isCurrent": false,
            "createdAt": "2026-10-21T10:00:00+05:30",
            "message": null
          }
        ],
        "meta": {
          "currentPage": 1,
          "perPage": 10,
          "lastPage": 1,
          "total": 1,
          "from": 1,
          "to": 1
        }
      }
---

# List API Tokens

The API tokens server integrations authenticate with, newest first, in the `{ data, meta }` envelope. Revoked and expired tokens stay in the list for the audit trail, so filter on `status` when you only want the live ones.

The token string itself is never returned — only `tokenPreview`, its last eight characters. See [API Tokens](/api/rest-api/admin/settings/api-tokens/) for where a token is created and why the API cannot create one.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/settings/api-tokens` | GET |

## Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `page` | integer | Page number, 1-based. Default `1`. |
| `per_page` | integer | Items per page. Default `10`, maximum `50`. |
| `admin_id` | integer | Only the tokens that act as this admin. |
| `status` | string | One of `active`, `expired` or `revoked`. |
| `domain` | string | Only the tokens bound to this domain, for example `erp.example.com`. |

An unusable value is **ignored rather than rejected**: a `status` outside the three, or an `admin_id` of `0` or less, drops the filter and the unfiltered list comes back. A `domain` is reduced to its host first, so `https://erp.example.com/webhook` matches the token bound to `erp.example.com`.

`admin_id` only has an effect for a caller holding `settings.api.tokens.manage_others`. Without that key the list is pinned to the caller's own tokens whatever is asked for.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Authorization` | Yes | `Bearer <token>` — a login access token or an API token. |
| `Accept` | No | `application/json` |

## Response Fields

The envelope is `{ "data": [ ... ], "meta": { ... } }`, with `meta` carrying `currentPage`, `perPage`, `lastPage`, `total`, `from` and `to`. Null values are not stripped, so every field below is present on every row.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | The token id — the `{id}` the detail and revoke operations take. |
| `adminId` | integer | The admin the token acts as, whose role decides what it may do. |
| `adminName` | string | That admin's name. |
| `createdByAdminId` | integer | The admin who created the token, or `null` when the console command created it. |
| `createdByName` | string | That admin's name, or `null`. |
| `name` | string | The token name, chosen at creation and editable in the panel. |
| `tokenPreview` | string | The **last eight characters** of the token string. Never the token itself. |
| `domain` | string | The host the token is bound to. |
| `resolvedIps` | array | The addresses that domain last resolved to, used by the `dns` binding mode. |
| `resolvedAt` | string | When the domain was last resolved, ISO-8601. |
| `domainMismatchCount` | integer | How many requests were refused for coming from another domain. |
| `lastDomainMismatchAt` | string | When that last happened, or `null`. |
| `expiresAt` | string | When the token stops working, or `null` for a token without expiry. |
| `lastUsedAt` | string | When the token last authenticated a request, recorded at most once a minute. |
| `lastIpAddress` | string | The client address of that request. |
| `lastUserAgent` | string | Its user agent. |
| `lastChannel` | string | `rest` or `graphql`. |
| `revokedAt` | string | When the token was revoked, or `null` while it is not. |
| `revokedReason` | string | Why — `revoked_by_admin` for a revoke through the panel or this API, or the reason of an automatic revocation such as a password change. |
| `revokedByAdminId` | integer | The admin who revoked it, or `null`. |
| `status` | string | `active`, `expired` or `revoked`. |
| `isCurrent` | boolean | `true` on the one row whose token made this very request. |
| `createdAt` | string | When the token was created. |
| `message` | string | Always `null` on a list. It carries the confirmation text of a GraphQL revoke. |

`status` is derived on read, not stored: a token past `expiresAt` reports `expired` without anything having written to it, and `revoked` wins over `expired`.

## Whose Tokens Are Listed

| The caller holds | They see |
|---|---|
| `settings.api.tokens` | Their own tokens only |
| `settings.api.tokens` and `settings.api.tokens.manage_others` | Every admin's tokens, filterable with `admin_id` |

The narrowing is silent — a caller without `manage_others` gets a `200` with a shorter list, not a `403`.

## Permission

`settings.api.tokens`. A role without it is refused with `403`, read though the operation is.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `401` | `unauthenticated` | The bearer token is missing or invalid, its session was revoked, or its admin is inactive. |
| `401` | `access_token_expired` | The access token expired — refresh it and retry. |
| `401` | `api_token_expired` / `api_token_revoked` | The API token expired or was revoked. Create a new one. |
| `403` | *(problem document)* | The role lacks `settings.api.tokens`. |
| `403` | `api_token_domain_mismatch` | The API token was used from a domain it is not bound to. |

A permission refusal carries no `error` field — it is a bare problem document:

```json
{
  "type": "/errors/403",
  "title": "Forbidden",
  "status": 403,
  "detail": "You do not have permission to manage API tokens."
}
```

## Related Resources

- [API Tokens](/api/rest-api/admin/settings/api-tokens/) — how a token is created and what it can do
- [Get an API Token](/api/rest-api/admin/settings/api-tokens/detail) — one token by id
- [Revoke an API Token](/api/rest-api/admin/settings/api-tokens/revoke) — stop a token working
- [List Admin Users](/api/rest-api/admin/settings/users/list) — the admins `adminId` points at
- [Admin Authentication](/api/rest-api/admin/authentication) — the credential model behind these tokens
