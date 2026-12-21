---
outline: false
examples:
  - id: logout-all-sessions
    title: Log Out of Every Session
    description: End every session the signed-in customer holds, this one included, and report how many were ended.
    request: |
      curl -X POST "http://localhost/api/shop/customer/logout-all" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <accessToken>" \
        -d '{}'
    response: |
      HTTP/1.1 200 OK

      {
        "success": true,
        "message": "You have been logged out of every session.",
        "revoked": 3
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: unauthenticated — the access token is missing, does not verify, or its session has already ended, which is what a second call with the same token answers
        solution: Discard the token pair and send the shopper to the login screen; the sessions are already gone.
      - error: 401 Unauthorized
        cause: access_token_expired — the access token verified but is past its expiry
        solution: Exchange the refresh token at POST /api/shop/customer/refresh, then call this endpoint with the new access token.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive
        solution: Send a valid X-STOREFRONT-KEY for this channel.

---

# Log Out of Every Session

Ends every session the signed-in customer holds, on every device, including the one the request is made on. Every access token and every refresh token of that customer stops working at once, and `revoked` reports how many sessions were ended.

This is the call behind a "sign out everywhere" button, and the right response to a suspected compromise: one request, no need for the client to hold a token for each device. Where ending a single device is the intent, use [Revoke One of My Sessions](/api/rest-api/shop/customers/revoke-customer-session) instead.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/customer/logout-all` | POST |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | `application/json` |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | `Bearer <accessToken>` of the customer whose sessions are ended |
| `Accept` | No | `application/json` |
| `X-Channel` | No | Channel code. An access token authenticates only on the channel its own session was started on, so a different channel answers `401`. The sessions ended are **not** limited to one channel: every live session of the customer goes, whichever channel it was started on. |

## Request Body

```json
{}
```

The body is optional and the operation declares no fields. Post an empty object — nothing in the body changes what the call does.

The resource accepts a `deviceToken` field for symmetry with logout, but this operation ignores it: unlike [Log Out of the Current Session](/api/rest-api/shop/customers/customer-logout), it does not clear the customer's stored device token and dispatches no device-token event. Clear a push registration explicitly if the flow needs it gone.

## Response Fields

`200 OK` — not `201`, even though this is a POST.

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | `true` when the sessions were ended. The call does not return `success: false`; a failure arrives as an error status instead. |
| `message` | string | A translated confirmation, `You have been logged out of every session.` in English. |
| `revoked` | integer | How many sessions were ended. At least `1`, since the current session is always among them. |

Null values are not stripped from this resource, so all three keys are present on every answer.

`revoked` counts the sessions that were still live when the call arrived. Sessions already ended — by an earlier logout, a password change or an administrator — are not counted again, so the number is usually smaller than the number of devices the shopper has ever signed in on, and will not match the length of an older copy of `GET /api/shop/customer/sessions`.

## What It Ends, and What It Does Not

Ends, with the reason `logout_all`:

- **Every session created through this API**, whatever device or client type started it, on every channel.
- **Every access token of those sessions, immediately.** Each authenticated request re-reads its session and refuses a token whose session is no longer live, so an unexpired access token on another device answers `401 unauthenticated` on its very next call rather than working until it expires.
- **Every refresh token of those sessions.** [Refresh the Access Token](/api/rest-api/shop/customers/refresh-token) answers `401 refresh_token_invalid` on each of them, so no device can recover a session — each has to log in again.

Does not end:

- **Storefront web sessions.** The call revokes the API's own sessions; a login made on the storefront site in a browser is not among them, and an entry with `source: "web"` in [the session list](/api/rest-api/shop/customers/list-customer-sessions) can still be there afterwards. The operation's own description in the specification says "every session", which is true of every session this API issues; it does not reach the framework's session store.
- **The customer's data.** Cart, wishlist, compare list, saved addresses and order history are untouched and are all still there at the next login.
- **The device token.** See the note under Request Body.

## `logout-all` Compared With `logout`

| | `POST /customer/logout` | `POST /customer/logout-all` |
|---|---|---|
| Sessions ended | Only the one the request is made on | Every session of the customer, this one included |
| Other devices | Keep working | Signed out, immediately |
| Device token | Cleared | Left alone |
| Answer | `{success, message}` | `{success, message, revoked}` |
| Reason recorded | `logout` | `logout_all` |

Logging out on a phone with `logout` does not sign the shopper out on their laptop; `logout-all` is the call that does. See [Log Out of the Current Session](/api/rest-api/shop/customers/customer-logout) for the single-session call.

Either way, discard the stored token pair client-side even if the call fails — a session the server has already ended answers `401` here, and the shopper still expects to be signed out.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `200` | — | Every session ended. |
| `400` | — | Invalid input. |
| `401` | `unauthenticated` | The access token is missing, does not verify, or its session has already ended — which is what a repeated call with the same token answers. |
| `401` | `access_token_expired` | The token verified but is past its expiry. Refresh first, then call this. |
| `403` | `invalid_key` | The storefront key is invalid or inactive. |
| `422` | — | Validation error. |

```json
{
  "message": "Invalid or expired token",
  "error": "unauthenticated"
}
```

The `400` and `422` are the framework's generic declarations for a POST that takes a body. This operation validates nothing — the body has no fields and is not read — so neither is expected in practice; a client should still handle them rather than assume the only failures are the authentication ones. The operation declares no `500`.

Because the call ends the current session too, **the token used to make it is dead by the time the `200` is read**. Calling it twice answers `401 unauthenticated` on the second attempt, which is the success path, not a failure: treat it as *already signed out everywhere*.

## Related Resources

- [Log Out of the Current Session](/api/rest-api/shop/customers/customer-logout) — end only the session the request is made on
- [Revoke One of My Sessions](/api/rest-api/shop/customers/revoke-customer-session) — end one named session
- [List the Signed-in Customer's Active Sessions](/api/rest-api/shop/customers/list-customer-sessions) — the sessions this call ends
- [Refresh the Access Token](/api/rest-api/shop/customers/refresh-token) — the refresh every ended session loses
- [Change the Customer Password](/api/rest-api/shop/customers/change-password) — ends the other sessions on its own by default
