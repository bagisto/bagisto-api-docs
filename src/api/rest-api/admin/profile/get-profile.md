---
outline: false
apiType: rest
examples:
  - id: admin-get-profile
    title: Get My Account
    description: Returns the profile of the currently authenticated admin, with the kind of token sent, its session or API token id, and when that token expires.
    query: |
      curl -X GET "https://your-domain.com/api/admin/account" \
        -H "Accept: application/json" \
        -H "Authorization: Bearer <id>|<token>"
    variables: |
      {}
    response: |
      {
        "id": "1",
        "name": "Example Admin",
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
    commonErrors:
      - error: Unauthenticated (401)
        cause: Missing, malformed, expired, or revoked Bearer token, or a client IP outside the token's allowlist
        solution: Send a valid admin Bearer token (Integration token) in the Authorization header. See the Authentication page.
---

# Get My Account

Returns the profile of the admin who owns the Bearer token on the request. Use it to confirm a token is live and to learn who it belongs to — the account name and email to show in a header, the role that governs everything else the token can do, and which token answered the call.

## Endpoint

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/admin/account` | GET | Return the authenticated admin's profile |

The endpoint takes **no path or query parameters**. The token alone selects the record, so there is no way to read another admin's profile here — use the [Settings → Users](/api/rest-api/admin/settings/users/list) endpoints for that.

## Response Fields

The response is a **single JSON object**. Earlier releases answered with an array holding exactly one object, so read the fields directly now rather than from `[0]`.

| Field | Type | Description |
|-------|------|-------------|
| `id` | String | The admin id, as a string. |
| `name` | String | Admin's display name. |
| `email` | String | Admin's login email. |
| `image` | String | Storage path of the avatar, or `null` when none is set. |
| `status` | String | `"1"` when the account is active, `"0"` when disabled. |
| `roleId` | Integer | Id of the assigned role, or `null` when the admin has no role. |
| `roleName` | String | Name of the assigned role, or `null` when the admin has no role. |
| `tokenKind` | String | `"session"` for a login access token, `"api_token"` for an API token. |
| `tokenId` | Integer | Id of the session or of the API token the request authenticated with. |
| `tokenExpiresAt` | String | When that token expires, or `null` for an API token issued without an expiry. |
| `success` | Boolean | Always `true`. Present for shape parity across the admin payloads. |
| `message` | String | Always `null`. Present for shape parity across the admin payloads. |

Three of these behave differently from how they look:

- **`id` and `status` are strings, not numbers.** `status` is `"1"` / `"0"` — compare against the string, or cast before testing, since a bare truthiness check treats `"0"` as true in most languages.
- **`roleId` is an integer** while `id` beside it is a string. The two are not interchangeable types.
- **`success` and `message` are constants**, not a result signal. A successful call is HTTP `200`; a failed one never reaches this body. Never branch on them.

## Token Fields

`tokenKind`, `tokenId` and `tokenExpiresAt` describe the credential that answered the call, not the account. They are what tells a client whether it holds a short-lived login session or a long-lived API token, and when that credential has to be refreshed or replaced.

## Role Fields

`roleId` and `roleName` name the role, but they do not tell you what the token may do — a token can be narrowed below its owner's role. To gate UI, call [Get Admin Permissions](/api/rest-api/admin/navigation/permissions) instead, which returns the effective permission set after that narrowing.

## Errors

An unauthenticated request is rejected before the endpoint runs. A missing, malformed, expired, or revoked token returns HTTP `401`:

```json
{
  "message": "Unauthenticated.",
  "error": "unauthenticated"
}
```

No permission check applies — any valid token can read its own profile, whatever its permission mode.

## Write Counterparts

Two calls act on the same account: `PUT /api/admin/account` updates the signed-in admin's own name, email and password, and [Delete My Account](/api/rest-api/admin/settings/users/delete-self) removes the account altogether. The update call needs a login session access token rather than an API token. To edit **another** admin, use the [Settings → Users](/api/rest-api/admin/settings/users/update) endpoints, which act on any admin by id and are permission-gated.
