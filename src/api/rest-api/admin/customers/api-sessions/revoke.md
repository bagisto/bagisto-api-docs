---
outline: false
apiType: rest
examples:
  - id: admin-customer-api-session-revoke
    title: Revoke a Customer Session
    description: Ends one live storefront session. Answers 204 with no body — the id in the path is the session id, not the customer id.
    request: |
      curl -X DELETE "https://your-domain.com/api/admin/customers/api-sessions/41" \
        -H "Authorization: Bearer <token>" \
        -H "Accept: application/json"
    response: |
      HTTP/1.1 204 No Content
    commonErrors:
      - error: 401 Unauthorized
        cause: The bearer token is missing or invalid, its admin session was revoked, or the access token has expired
        solution: Refresh the admin access token, or sign in again.
      - error: 403 Forbidden
        cause: The role lacks customers.api_sessions.delete
        solution: Grant the revoke permission to the admin's role — read access alone is not enough.
      - error: 404 Not Found
        cause: No live customer session has this id — it is unknown, or it was already revoked or has passed one of its lifetimes
        solution: Re-read the listing; a session that no longer appears there has already ended and needs no revoke.
---

# Revoke a Customer Session

Ends one live storefront session of a customer. The device stops being authenticated on its next call and cannot refresh its way back in: **the session's access token and its refresh token both stop working at once**. The shopper has to log in again on that device; their other sessions are untouched.

The `{id}` in the path is a **session id** — the `id` of a row from [List Every Active Storefront Customer Session](/api/rest-api/admin/customers/api-sessions/list) or [a customer's own listing](/api/rest-api/admin/customers/api-sessions/customer-sessions) — not a customer id. To end every session a customer holds, use [End Every Storefront Session of a Customer](/api/rest-api/admin/customers/api-sessions/revoke-all), which takes the customer id and answers differently.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/customers/api-sessions/{id}` | DELETE |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | integer | Yes | Session ID. Digits only — the route accepts no other shape. |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Authorization` | Yes | `Bearer <token>` — an admin access token or an admin API token |
| `Accept` | No | `application/json` |

There is no request body.

## Response

`204 No Content`, **with no body**. Nothing is returned about the session that was ended, so read it from the listing first if you need to report which device was signed out.

## What the Revoke Records

The session is stored with `revokedAt` set to the moment of the call and `revokedReason` set to `revoked_by_admin`, which distinguishes it from a session the customer ended themselves, one ended by a password change or reset, and one dropped by the per-customer session limit. The revoke is also written to the admin API audit log together with the admin who performed it.

The row itself is kept for a configurable number of days after it ends and is then pruned. It is no longer *live* from the moment of the revoke, so it disappears from both listings immediately and a second revoke of the same id answers `404`.

## Permission

`customers.api_sessions.delete`

This is a separate key from the `customers.api_sessions` that the listings need: a role may read sessions without being able to end them.

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `204` | Session ended. No body. |
| `401` | The bearer token is missing or invalid, its session was revoked or its admin is inactive (`unauthenticated`), the access token expired (`access_token_expired` — refresh and retry), or the API token expired or was revoked (`api_token_expired`, `api_token_revoked`). |
| `403` | The role lacks `customers.api_sessions.delete`, or the API token is being used from a domain it is not allowed from (`api_token_domain_mismatch`). |
| `404` | No **live** customer session has this id. An unknown id, an already-revoked session and one past either of its lifetimes all answer the same way. |

```json
{
  "type": "/errors/404",
  "title": "Not Found",
  "status": 404,
  "detail": "Session not found."
}
```

Treat the `404` as idempotence rather than as a failure: it means the session is already not live, which is the state the call was trying to reach.

## Related Resources

- [API Sessions](/api/rest-api/admin/customers/api-sessions/) — what a session holds and when it stops being live
- [List Every Active Storefront Customer Session](/api/rest-api/admin/customers/api-sessions/list) — where the session id comes from
- [List a Customer's Active Storefront Sessions](/api/rest-api/admin/customers/api-sessions/customer-sessions) — the same ids, scoped to one customer
- [End Every Storefront Session of a Customer](/api/rest-api/admin/customers/api-sessions/revoke-all) — the customer-wide revoke, which answers `200` with a count
- [Refresh the Access Token](/api/rest-api/shop/customers/refresh-token) — the storefront call a revoked session can no longer make
