---
outline: false
examples:
  - id: get-api-token
    title: Get an API Token
    description: One API token by id, with where it was last used from and the addresses its domain last resolved to.
    request: |
      curl -X GET "https://your-domain.com/api/admin/settings/api-tokens/4" \
        -H "Authorization: Bearer <token>" \
        -H "Accept: application/json"
    response: |
      HTTP/1.1 200 OK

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
    commonErrors:
      - error: 401 Unauthorized
        cause: unauthenticated, access_token_expired, api_token_expired or api_token_revoked — the bearer token is missing, invalid, expired or revoked, or its admin is inactive
        solution: Refresh the access token and retry, or replace a revoked or expired API token.
      - error: 403 Forbidden
        cause: The admin's role does not hold settings.api.tokens
        solution: Grant settings.api.tokens to the role.
      - error: 403 Forbidden
        cause: The token belongs to another admin and the caller lacks settings.api.tokens.manage_others
        solution: Grant settings.api.tokens.manage_others, or act on the caller's own tokens.
      - error: 404 Not Found
        cause: No token has this id
        solution: Check the id against the list.
---

# Get an API Token

One API token by id — the same fields the list returns, for a single row. It is the call to make when you have a token id from the list or from an audit entry and want its binding and its last use in one place.

The response is a flat object, not wrapped in the `{ data, meta }` envelope. The token string is not part of it; only `tokenPreview`, its last eight characters, is kept at all.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/settings/api-tokens/{id}` | GET |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | integer | Yes | The API token id. Digits only — the route matches nothing else. |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Authorization` | Yes | `Bearer <token>` — a login access token or an API token. |
| `Accept` | No | `application/json` |

## Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | The token id. |
| `adminId` | integer | The admin the token acts as, whose role decides what it may do. |
| `adminName` | string | That admin's name. |
| `createdByAdminId` | integer | The admin who created the token, or `null` when the console command created it. |
| `createdByName` | string | That admin's name, or `null`. |
| `name` | string | The token name. |
| `tokenPreview` | string | The last eight characters of the token string. |
| `domain` | string | The host the token is bound to. |
| `resolvedIps` | array | The addresses that domain last resolved to. |
| `resolvedAt` | string | When the domain was last resolved, ISO-8601. |
| `domainMismatchCount` | integer | How many requests were refused for coming from another domain. |
| `lastDomainMismatchAt` | string | When that last happened, or `null`. |
| `expiresAt` | string | When the token stops working, or `null` for a token without expiry. |
| `lastUsedAt` | string | When the token last authenticated a request, recorded at most once a minute. |
| `lastIpAddress` | string | The client address of that request. |
| `lastUserAgent` | string | Its user agent. |
| `lastChannel` | string | `rest` or `graphql`. |
| `revokedAt` | string | When the token was revoked, or `null` while it is not. |
| `revokedReason` | string | Why it was revoked, or `null`. |
| `revokedByAdminId` | integer | The admin who revoked it, or `null`. |
| `status` | string | `active`, `expired` or `revoked`, derived on read. |
| `isCurrent` | boolean | `true` when this very request was made with this token. |
| `createdAt` | string | When the token was created. |
| `message` | string | Always `null` here. |

Null values are not stripped, so every key above is on every answer.

## Diagnosing a Domain Mismatch

Four fields answer the commonest support question about an integration that suddenly fails with `403 api_token_domain_mismatch`:

- `domain` is what the token is bound to, normalised to a bare host.
- `resolvedIps` and `resolvedAt` are the addresses that host last resolved to, which is what the default `dns` binding mode compares the caller's address against. A stale `resolvedAt` beside a changed DNS record explains a mismatch on its own.
- `domainMismatchCount` and `lastDomainMismatchAt` say whether refusals are happening at all, and when the last one was.

A domain is fixed at creation and cannot be changed, so a moved integration needs a new token rather than an edit.

## Permission

`settings.api.tokens`, and `settings.api.tokens.manage_others` as well for a token belonging to another admin.

Without `manage_others`, reading another admin's token is refused with `403`. An id that does not exist answers `404`.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `401` | `unauthenticated` | The bearer token is missing or invalid, its session was revoked, or its admin is inactive. |
| `401` | `access_token_expired` | The access token expired — refresh it and retry. |
| `401` | `api_token_expired` / `api_token_revoked` | The API token expired or was revoked. |
| `403` | *(problem document)* | The role lacks `settings.api.tokens`. |
| `404` | *(problem document)* | No API token the caller may see has this id. |

```json
{
  "type": "/errors/404",
  "title": "Not Found",
  "status": 404,
  "detail": "API token not found."
}
```

## Related Resources

- [API Tokens](/api/rest-api/admin/settings/api-tokens/) — how a token is created and what it can do
- [List API Tokens](/api/rest-api/admin/settings/api-tokens/list) — find the id this call takes
- [Revoke an API Token](/api/rest-api/admin/settings/api-tokens/revoke) — stop this token working
- [Get an Admin User](/api/rest-api/admin/settings/users/detail) — the admin behind `adminId`
- [Admin Authentication](/api/rest-api/admin/authentication) — domain binding and the authentication errors
