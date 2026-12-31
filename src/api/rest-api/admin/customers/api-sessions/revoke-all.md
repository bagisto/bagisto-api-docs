---
outline: false
apiType: rest
examples:
  - id: admin-customer-api-sessions-revoke-all
    title: End Every Storefront Session of a Customer
    description: Ends every live storefront session the customer holds. Unlike the single-session revoke, this one answers 200 with a body carrying how many sessions were ended.
    request: |
      curl -X DELETE "https://your-domain.com/api/admin/customers/1529/api-sessions" \
        -H "Authorization: Bearer <token>" \
        -H "Accept: application/json"
    response: |
      HTTP/1.1 200 OK

      {
        "customerId": 1529,
        "revoked": 2,
        "message": "Sessions revoked: 2."
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: The bearer token is missing or invalid, its admin session was revoked, or the access token has expired
        solution: Refresh the admin access token, or sign in again.
      - error: 403 Forbidden
        cause: The role lacks customers.api_sessions.delete
        solution: Grant the revoke permission to the admin's role — read access alone is not enough.
      - error: 404 Not Found
        cause: No customer has this id
        solution: Check the customer_id against GET /api/admin/customers.
---

# End Every Storefront Session of a Customer

Ends every live storefront session the customer holds, on every device. Each session's access token and refresh token stop working at once, and the customer has to log in again everywhere. This is the call to make after a suspected account compromise, or when a shopper asks to be signed out of a device they no longer have.

The `{customer_id}` in the path is a **customer id**, not a session id. To end a single device's session, use [Revoke a Customer Session](/api/rest-api/admin/customers/api-sessions/revoke) with the session id instead.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/customers/{customer_id}/api-sessions` | DELETE |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `customer_id` | integer | Yes | Customer ID. Digits only — the route accepts no other shape. |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Authorization` | Yes | `Bearer <token>` — an admin access token or an admin API token |
| `Accept` | No | `application/json` |

There is no request body.

## Response Fields

`200 OK` — **not** the `204` its single-session sibling answers with, and with a body.

| Field | Type | Description |
|-------|------|-------------|
| `customerId` | integer | The customer whose sessions were ended. |
| `revoked` | integer | How many live sessions were ended by this call. |
| `message` | string | The translated confirmation, `Sessions revoked: :count.` in English. |

## How It Differs from the Single Revoke

The two revoke operations are not interchangeable — they differ in what the path names, in the success status and in whether anything comes back:

| | [Revoke a Customer Session](/api/rest-api/admin/customers/api-sessions/revoke) | This operation |
|---|---|---|
| Path parameter | A session id | A customer id |
| Success status | `204 No Content` | `200 OK` |
| Response body | None | `{ customerId, revoked, message }` |
| `404` when | No live session has this id | No customer has this id |

A client that branches on the status code has to handle both.

## Counting and Repeats

`revoked` counts the sessions that **were live at the time of the call** and have just been ended; sessions already revoked or past one of their lifetimes are not counted again. A customer who holds no live session therefore answers `200` with `"revoked": 0` — not a `404`, which is reserved for a customer id that does not exist. Calling twice in a row is safe and the second call reports `0`.

Each ended session is stored with the revoke reason `revoked_by_admin`, and the call is written to the admin API audit log together with the admin who performed it and the number of sessions ended.

## Permission

`customers.api_sessions.delete`

The same key the single-session revoke needs, and a separate one from the `customers.api_sessions` the listings need.

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `200` | Every live session was ended. `revoked` is how many. |
| `401` | The bearer token is missing or invalid, its session was revoked or its admin is inactive (`unauthenticated`), the access token expired (`access_token_expired` — refresh and retry), or the API token expired or was revoked (`api_token_expired`, `api_token_revoked`). |
| `403` | The role lacks `customers.api_sessions.delete`, or the API token is being used from a domain it is not allowed from (`api_token_domain_mismatch`). |
| `404` | No customer has this id. |

## Related Resources

- [API Sessions](/api/rest-api/admin/customers/api-sessions/) — what a session holds and when it stops being live
- [Revoke a Customer Session](/api/rest-api/admin/customers/api-sessions/revoke) — end one device's session instead
- [List a Customer's Active Storefront Sessions](/api/rest-api/admin/customers/api-sessions/customer-sessions) — see what this call is about to end
- [Customer Detail](/api/rest-api/admin/customers/main/detail) — the customer record these sessions belong to
- [Log In with Email and Password](/api/rest-api/shop/customers/customer-login) — the call the shopper has to make again afterwards
