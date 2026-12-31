---
outline: false
examples:
  - id: revoke-api-token
    title: Revoke an API Token
    description: Revoke a token so its next request is refused. The answer carries no body.
    request: |
      curl -X DELETE "https://your-domain.com/api/admin/settings/api-tokens/4" \
        -H "Authorization: Bearer <token>" \
        -H "Accept: application/json"
    response: |
      HTTP/1.1 204 No Content
    commonErrors:
      - error: 401 Unauthorized
        cause: unauthenticated, access_token_expired, api_token_expired or api_token_revoked — the bearer token is missing, invalid, expired or revoked, or its admin is inactive
        solution: Refresh the access token and retry, or replace a revoked or expired API token.
      - error: 403 Forbidden
        cause: The admin's role does not hold settings.api.tokens.delete
        solution: Grant settings.api.tokens.delete to the role — settings.api.tokens on its own only reads.
      - error: 403 Forbidden
        cause: The token belongs to another admin and the caller lacks settings.api.tokens.manage_others
        solution: Grant settings.api.tokens.manage_others, or act on the caller's own tokens.
      - error: 404 Not Found
        cause: No token has this id
        solution: Check the id against the list.
      - error: 409 Conflict
        cause: The token is already revoked
        solution: Treat it as done — the token is not working either way. Read the token to see when and by whom it was revoked.
---

# Revoke an API Token

Revokes an API token. The integration using it stops working: its **next** request is answered with `401` and `api_token_revoked`, whatever the token's expiry date says.

Revoking is the only way to retire a token, and it cannot be undone. There is no reactivate operation and no way to recover the string, so an integration that still needs access needs a **new** token created in the admin panel or with the console command.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/settings/api-tokens/{id}` | DELETE |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | integer | Yes | The API token id. Digits only — the route matches nothing else. |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Authorization` | Yes | `Bearer <token>` — a login access token or an API token. |
| `Accept` | No | `application/json` |

There is no request body.

## Response

`204 No Content`, with an empty body. The revoked token is not echoed back; read it with [Get an API Token](/api/rest-api/admin/settings/api-tokens/detail) if you want the `revokedAt`, `revokedReason` and `revokedByAdminId` the revoke wrote.

## What Revoking Does

- The token row is **kept**, with `status` now `revoked`, `revokedAt` set, `revokedReason` `revoked_by_admin` and `revokedByAdminId` naming the admin who made the call. It keeps appearing in the list, which is deliberate: the row is the audit trail.
- The revocation is recorded in *Settings → API Audit* along with the admin who performed it.
- **A request already in flight is not interrupted.** The revoked check runs when a request authenticates, so a request that has already got past that point finishes normally; the refusal starts with the next one.
- Nothing else of the admin's is touched. Their other API tokens keep working, and their login sessions are unaffected — those are ended through [Revoke Every Session of an Admin User](/api/rest-api/admin/settings/users/revoke-sessions).

Revoking an API token takes effect against the stored record, not against the token's contents, so there is no cached copy to wait out and no need to rotate the signing key.

## Permission

`settings.api.tokens.delete`, and `settings.api.tokens.manage_others` as well for a token belonging to another admin.

`settings.api.tokens` on its own grants the list and the read, not the revoke — a role with the parent key alone is refused with `403` here. Without `manage_others`, revoking another admin's token is also refused with `403`.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `204` | — | The token was revoked. |
| `401` | `unauthenticated` | The bearer token is missing or invalid, its session was revoked, or its admin is inactive. |
| `401` | `access_token_expired` | The access token expired — refresh it and retry. |
| `401` | `api_token_expired` / `api_token_revoked` | The API token used to make this call expired or was revoked. |
| `403` | *(problem document)* | The role lacks `settings.api.tokens.delete`. |
| `404` | *(problem document)* | No API token has this id. |
| `403` | *(problem document)* | The token belongs to another admin and the role lacks `settings.api.tokens.manage_others`. |
| `409` | *(problem document)* | The API token is already revoked. |

The `409` is a problem document whose `title` reads `Bad Request` while `status` and `type` carry the real code:

```json
{
  "type": "/errors/409",
  "title": "Bad Request",
  "status": 409,
  "detail": "The API token is already revoked."
}
```

Branch on `status`, not on `title`. A `409` is safe to treat as success for most callers — the token is not working in either case — but it does tell you something: the token had already been revoked, possibly automatically, by a password change on the admin it acts as.

## Related Resources

- [API Tokens](/api/rest-api/admin/settings/api-tokens/) — how a token is created, and why a replacement cannot be made through the API
- [List API Tokens](/api/rest-api/admin/settings/api-tokens/list) — find the id, and confirm the new status afterwards
- [Get an API Token](/api/rest-api/admin/settings/api-tokens/detail) — read back who revoked it and when
- [Update My Account](/api/rest-api/admin/profile/update-account) — a password change can revoke an admin's API tokens in bulk
- [Admin Authentication](/api/rest-api/admin/authentication) — what a client sees once its token is revoked
