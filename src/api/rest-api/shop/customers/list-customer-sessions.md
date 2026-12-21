---
outline: false
examples:
  - id: list-customer-sessions
    title: List the Signed-in Customer's Active Sessions
    description: Every live session of the signed-in customer, newest app session first. The session the access token belongs to is marked with isCurrent.
    request: |
      curl -X GET "http://localhost/api/shop/customer/sessions" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <accessToken>"
    response: |
      HTTP/1.1 200 OK

      [
        {
          "id": 41,
          "source": "api",
          "name": "iPhone 15",
          "clientType": "mobile",
          "ipAddress": "203.0.113.5",
          "userAgent": "Shop/1.0",
          "lastIpAddress": "203.0.113.5",
          "lastUserAgent": "Shop/1.0",
          "lastUsedAt": "2026-10-23T10:00:00+00:00",
          "lastChannel": "rest",
          "refreshExpiresAt": "2026-11-22T10:00:00+00:00",
          "expiresAt": "2027-01-21T10:00:00+00:00",
          "isCurrent": true,
          "createdAt": "2026-10-23T10:00:00+00:00",
          "message": null
        }
      ]
    commonErrors:
      - error: 401 Unauthorized
        cause: unauthenticated — no Authorization header, a token that does not verify, a session that was revoked or has passed one of its lifetimes, an inactive customer, or a session belonging to another channel than the request resolves to
        solution: Refresh the access token, or log in again when the refresh token no longer works.
      - error: 401 Unauthorized
        cause: access_token_expired — the access token verified but is past its expiry
        solution: Exchange the refresh token at POST /api/shop/customer/refresh and retry with the new access token.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive
        solution: Send a valid X-STOREFRONT-KEY for this channel.
  - id: list-customer-sessions-with-web
    title: Sessions including a storefront web login
    description: The same call on a store that keeps its web sessions in the database — the login made on the storefront site is appended after the app sessions, with a negative id and no name.
    request: |
      curl -X GET "http://localhost/api/shop/customer/sessions" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <accessToken>"
    response: |
      HTTP/1.1 200 OK

      [
        {
          "id": 41,
          "source": "api",
          "name": "iPhone 15",
          "clientType": "mobile",
          "ipAddress": "203.0.113.5",
          "userAgent": "Shop/1.0",
          "lastIpAddress": "203.0.113.5",
          "lastUserAgent": "Shop/1.0",
          "lastUsedAt": "2026-10-23T10:00:00+00:00",
          "lastChannel": "rest",
          "refreshExpiresAt": "2026-11-22T10:00:00+00:00",
          "expiresAt": "2027-01-21T10:00:00+00:00",
          "isCurrent": true,
          "createdAt": "2026-10-23T10:00:00+00:00",
          "message": null
        },
        {
          "id": -1830027441,
          "source": "web",
          "name": null,
          "clientType": "web",
          "ipAddress": "198.51.100.17",
          "userAgent": "Mozilla/5.0",
          "lastIpAddress": "198.51.100.17",
          "lastUserAgent": "Mozilla/5.0",
          "lastUsedAt": "2026-10-23T09:41:00+00:00",
          "lastChannel": null,
          "refreshExpiresAt": null,
          "expiresAt": "2026-10-23T11:41:00+00:00",
          "isCurrent": false,
          "createdAt": null,
          "message": null
        }
      ]
    commonErrors:
      - error: 401 Unauthorized
        cause: unauthenticated — the access token is missing, does not verify, or its session has ended
        solution: Log in again and store the new token pair.

---

# List the Signed-in Customer's Active Sessions

Returns every live session the signed-in customer holds, with the address and user agent each was last used from. This is what a "where you are signed in" screen in an account area reads: one row per device, the current one marked, and an id to pass to [Revoke One of My Sessions](/api/rest-api/shop/customers/revoke-customer-session).

A session is live when it has not been revoked, has not reached its absolute lifetime, and has not sat unused past its refresh lifetime. Sessions ended by a logout, by a password change, or by an administrator are not listed.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/customer/sessions` | GET |

The response is a plain JSON array. This collection is not paginated and declares no query parameters, so there is no `page`, `limit`, filter or sort to send — every live session comes back in one answer.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | `Bearer <accessToken>` of the customer whose sessions are listed |
| `Accept` | No | `application/json` |
| `X-Channel` | No | Channel code. **It changes the answer:** an access token only authenticates on the channel its session was started on, so sending a channel other than that one makes the call answer `401 unauthenticated` rather than returning a shorter list. |
| `X-Locale` | No | Locale code. No field of this response is translated, so it makes no difference here. |
| `X-Currency` | No | Currency code. This response carries no money, so it makes no difference here. |

## Response Fields

`200 OK`, with one object per session. Null values are not stripped from this resource, so every key below is present on every entry.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | The session id. Positive for an app session; **negative for a storefront web session**, which is a derived value and not a database id. |
| `source` | string | `api` for a session started through this API, `web` for a login on the storefront site. |
| `name` | string \| null | The device name given at login. Always `null` for a web session, and `null` for an app login that sent none. |
| `clientType` | string | `web`, `mobile`, `pos`, `desktop` or `other`. A client type the API does not recognise is stored as `other`. |
| `ipAddress` | string \| null | The address the session was started from. |
| `userAgent` | string \| null | The user agent the session was started with. |
| `lastIpAddress` | string \| null | The address the session was last used from. |
| `lastUserAgent` | string \| null | The user agent the session was last used with. |
| `lastUsedAt` | string \| null | When the session was last used, ISO-8601. Written at most once a minute unless the client address changed, so it can trail the present by up to a minute. |
| `lastChannel` | string \| null | The transport the session was last used over: `rest` or `graphql`. Always `null` for a web session. |
| `refreshExpiresAt` | string \| null | When the session's current refresh token expires unless it is refreshed. Always `null` for a web session. |
| `expiresAt` | string \| null | When the session reaches its absolute lifetime. |
| `isCurrent` | boolean | `true` on the one session the access token sent belongs to. |
| `createdAt` | string \| null | When the session was started, ISO-8601. Always `null` for a web session. |
| `message` | string \| null | `null` on every entry of this list. The field exists because the same resource carries the message of a revoke on the GraphQL mutation. |

## App Sessions and Web Sessions

The list concatenates two kinds of session, and they do not behave alike.

| | `source: "api"` | `source: "web"` |
|---|---|---|
| Started by | A login, registration or social login through this API | A login on the storefront site |
| Stored in | The API's own session table | The framework's session store |
| `id` | The real, positive session id | A negative number derived from the web session id |
| Revocable at `DELETE /api/shop/customer/sessions/{id}` | Yes | No |
| `isCurrent` | `true` on the session of the access token sent | Always `false` |
| `name`, `lastChannel`, `refreshExpiresAt`, `createdAt` | Populated | Always `null` |
| `expiresAt` | The session's own absolute lifetime | `lastUsedAt` plus the store's session lifetime in minutes |

Web sessions are **listed only**. Their negative id cannot reach the revoke route at all — it accepts digits only — so a shopper who wants to end a storefront browser session has to log out in that browser. See [Revoke One of My Sessions](/api/rest-api/shop/customers/revoke-customer-session).

Web sessions appear only when the store keeps them somewhere they can be read back for one customer: the session driver is `database` and the storefront's default guard is the customer guard. On any other configuration the list holds app sessions alone, which is the usual case for a headless storefront.

## Ordering

App sessions come first, newest first by id; the web sessions follow, most recently used first. The order is a concatenation, not a single sort, so a web session used a minute ago still appears below an app session started a month ago. Sort client-side on `lastUsedAt` if the screen should show genuine recency.

## Session Lifetimes

| Setting | Default | What it governs |
|---------|---------|-----------------|
| Access token | 15 minutes | How long a session's access token authenticates a request. |
| Refresh token | 30 days | `refreshExpiresAt`. A session left unused past it can no longer be refreshed and drops off this list. |
| Session lifetime | 90 days | `expiresAt`, the absolute ceiling however often the session is refreshed. |
| Sessions per customer | 0 | 0 means no limit, so this list can grow without bound. Where a store sets a limit, a new login ends the oldest session. |

The defaults come from the package configuration and can be overridden in the admin panel, so present `expiresAt` and `refreshExpiresAt` from the response rather than computing them. [Refresh the Access Token](/api/rest-api/shop/customers/refresh-token) describes how refreshing moves `refreshExpiresAt` forward while leaving `expiresAt` where it is.

A password change ends the customer's other sessions by default, so this list can shrink without the client doing anything. Re-read it rather than caching it across an account update.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `401` | `unauthenticated` | The access token is missing, does not verify, or its session has ended — revoked, past a lifetime, an inactive customer, or a session belonging to another channel than the request resolves to. |
| `401` | `access_token_expired` | The token verified but is past its expiry. Refresh and retry. |
| `403` | `invalid_key` | The storefront key is invalid or inactive. |

```json
{
  "message": "Invalid or expired token",
  "error": "unauthenticated"
}
```

The operation declares no `404` and no `500`. An authenticated customer with no live session cannot occur here — listing requires a live session — so the shortest answer this call gives is a one-entry array.

## Related Resources

- [Revoke One of My Sessions](/api/rest-api/shop/customers/revoke-customer-session) — end one of the app sessions in this list
- [Log Out of Every Session](/api/rest-api/shop/customers/logout-all-sessions) — end all of them at once
- [Log Out of the Current Session](/api/rest-api/shop/customers/customer-logout) — end only the session the request is made on
- [Refresh the Access Token](/api/rest-api/shop/customers/refresh-token) — how a session is kept alive
- [Log In with Email and Password](/api/rest-api/shop/customers/customer-login) — where a session starts
