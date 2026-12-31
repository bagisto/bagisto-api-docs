---
outline: false
examples:
  - id: revoke-customer-session
    title: Revoke One of My Sessions
    description: End one live app session of the signed-in customer by its id. The answer carries no body.
    request: |
      curl -X DELETE "http://localhost/api/shop/customer/sessions/41" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <accessToken>"
    response: |
      HTTP/1.1 204 No Content
    commonErrors:
      - error: 401 Unauthorized
        cause: unauthenticated or access_token_expired — the access token is missing, does not verify, has expired, or its own session has ended
        solution: Refresh the access token and retry, or log in again when the refresh token no longer works.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive
        solution: Send a valid X-STOREFRONT-KEY for this channel.
      - error: 404 Not Found
        cause: No live session has that id — it was already revoked or has passed a lifetime, it never existed, or it is the negative id of a storefront web session
        solution: Re-read GET /api/shop/customer/sessions and pass an id from that answer.
      - error: 403 Forbidden
        cause: The record belongs to another customer
        solution: Use an id from this customer's own list

---

# Revoke One of My Sessions

Ends one live session of the signed-in customer. This is the per-device half of session management: a shopper who loses a phone signs that phone out from another device, leaving the rest of their sessions alone. Its access token and its refresh token both stop working.

Pass an id from [List the Signed-in Customer's Active Sessions](/api/rest-api/shop/customers/list-customer-sessions). A customer can only ever end their own sessions — an id belonging to someone else answers `403`.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/customer/sessions/{id}` | DELETE |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | integer | Yes | The session id, as `GET /api/shop/customer/sessions` returns it. |

The route matches digits only. A value that is not a whole positive number — the negative id of a web session included — does not reach this operation at all.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | `Bearer <accessToken>` of the customer the session belongs to |
| `Accept` | No | `application/json` |
| `X-Channel` | No | Channel code. An access token authenticates only on the channel its own session was started on, so a different channel answers `401` before the revoke is attempted. |

There is no request body on this call.

## Response

`204 No Content`, with an **empty body**. There is nothing to parse: treat the status alone as the result, and do not expect the ended session back. The GraphQL `deleteCustomerSession` mutation does return the ended session and a message; the REST operation deliberately does not.

## What Revoking Ends

Revoking marks the session ended with the reason `revoked_by_customer` and, from that moment:

- **Its access token stops authenticating immediately, not at expiry.** Every authenticated request re-reads the session from the database and refuses a token whose session is no longer live, so the next call made with that token answers `401 unauthenticated` even though the token itself has not expired and its signature still verifies.
- **Its refresh token can no longer be exchanged.** [Refresh the Access Token](/api/rest-api/shop/customers/refresh-token) answers `401 refresh_token_invalid`, and the pair cannot be revived — the shopper must log in again on that device.
- **The session leaves the list.** `GET /api/shop/customer/sessions` no longer returns it, which also makes the call effectively single-use: revoking the same id twice answers `404` the second time.
- **Nothing else about the account changes.** The cart, wishlist, compare list and saved addresses are untouched, and any device token registered for push notifications is left as it is — unlike [Log Out of the Current Session](/api/rest-api/shop/customers/customer-logout), which clears it.

## Revoking the Session You Are Using

The id of the current session is a valid id here: the entry with `isCurrent: true` can be revoked like any other, and doing so logs this client out. Because the check above runs on every request, the access token in hand is dead as soon as the `204` comes back — the client's own next call answers `401`.

Treat a `204` on the current session as a logout: clear the stored access and refresh tokens and send the shopper to the login screen. [Log Out of the Current Session](/api/rest-api/shop/customers/customer-logout) is the clearer call for that intent, and [Log Out of Every Session](/api/rest-api/shop/customers/logout-all-sessions) for signing out everywhere at once.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `401` | `unauthenticated` | The access token is missing, does not verify, or its own session has ended. |
| `401` | `access_token_expired` | The token verified but is past its expiry. Refresh and retry. |
| `403` | `invalid_key` | The storefront key is invalid or inactive. |
| `404` | — | No live session of the signed-in customer has this id. |

A `404` is returned as a problem document rather than the `{message, error}` shape the authentication failures use:

```json
{
  "type": "/errors/404",
  "title": "Not Found",
  "status": 404,
  "detail": "Session not found."
}
```

The operation declares no `500`. A `404` covers three different situations — a session already revoked, one that has passed a lifetime, and an id that never existed — and it does not distinguish between them, so re-read the list rather than inferring which it was. Another customer's session answers `403`.

## Related Resources

- [List the Signed-in Customer's Active Sessions](/api/rest-api/shop/customers/list-customer-sessions) — where the id comes from
- [Log Out of Every Session](/api/rest-api/shop/customers/logout-all-sessions) — end every session in one call
- [Log Out of the Current Session](/api/rest-api/shop/customers/customer-logout) — end only this one
- [Refresh the Access Token](/api/rest-api/shop/customers/refresh-token) — the refresh a revoke puts a stop to
