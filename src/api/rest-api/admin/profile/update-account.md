---
outline: false
examples:
  - id: update-account
    title: Update My Account
    description: Change the signed-in admin's name and email. The current password is required even when the password itself is not changing.
    request: |
      curl -X PUT "https://your-domain.com/api/admin/account" \
        -H "Authorization: Bearer <accessToken>" \
        -H "Content-Type: application/json" \
        -H "Accept: application/json" \
        -d '{
          "name": "Example Admin",
          "email": "admin@example.com",
          "current_password": "admin123"
        }'
    response: |
      HTTP/1.1 200 OK

      {
        "id": 1,
        "name": "Example Admin",
        "email": "admin@example.com",
        "image": null,
        "roleId": 1,
        "roleName": "Administrator",
        "passwordChanged": false,
        "revokedSessions": 0,
        "revokedApiTokens": 0,
        "success": true,
        "message": "Account updated successfully"
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: unauthenticated or access_token_expired — the access token is missing, invalid, expired, or its session was revoked
        solution: Refresh the access token, or log in again, then retry.
      - error: 403 Forbidden
        cause: access_token_required — the request carried an API token
        solution: Call this with the access token of a login session; an API token cannot update an account.
      - error: 422 Unprocessable Content
        cause: invalid_current_password, a missing name or current_password, an email another admin already uses, or a password that does not match its confirmation
        solution: Send the correct current_password and a valid body; read detail for the first failing message.
  - id: update-account-password
    title: Update My Account — Change the Password
    description: Send password and password_confirmation to change the password. The answer reports what the change revoked.
    request: |
      curl -X PUT "https://your-domain.com/api/admin/account" \
        -H "Authorization: Bearer <accessToken>" \
        -H "Content-Type: application/json" \
        -H "Accept: application/json" \
        -d '{
          "name": "Example Admin",
          "email": "admin@example.com",
          "password": "new-secret",
          "password_confirmation": "new-secret",
          "current_password": "admin123"
        }'
    response: |
      HTTP/1.1 200 OK

      {
        "id": 1,
        "name": "Example Admin",
        "email": "admin@example.com",
        "image": null,
        "roleId": 1,
        "roleName": "Administrator",
        "passwordChanged": true,
        "revokedSessions": 2,
        "revokedApiTokens": 0,
        "success": true,
        "message": "Account updated successfully"
      }
    commonErrors:
      - error: 422 invalid_current_password
        cause: The current_password sent does not match the stored password
        solution: Ask the admin for their current password again. Nothing is written when this check fails.
      - error: 422 Unprocessable Content
        cause: password is shorter than six characters, or password_confirmation does not match it
        solution: Send a password of at least six characters and repeat it exactly in password_confirmation.
---

# Update My Account

Updates the signed-in admin's own name, email address and password — the same write the admin panel's **My Account** screen performs. The token on the request selects the record, so there is no id in the path and no way to edit another admin here.

Two things set this call apart from the rest of the admin API. It needs the access token of a **login session**: called with an API token it answers `403 access_token_required`. And `current_password` is required on **every** call, including one that changes nothing but the name.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/account` | PUT |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Authorization` | Yes | `Bearer <accessToken>` — the access token of a login session, not an API token. |
| `Content-Type` | Yes | `application/json` |
| `Accept` | No | `application/json` |

## Request Body

```json
{
  "name": "Example Admin",
  "email": "admin@example.com",
  "password": "new-secret",
  "password_confirmation": "new-secret",
  "current_password": "admin123"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | Yes | The display name, at most 255 characters. Required on every call, so send the current value when it is not changing. |
| `email` | string | No | The login email, at most 255 characters and not in use by another admin. Left unchanged when omitted. |
| `password` | string | No | The new password, at least six characters. Omit it to keep the current one. |
| `password_confirmation` | string | With `password` | The new password again. It must match `password` exactly. |
| `current_password` | string | Yes | The password the admin is signing in with today, at least six characters. |

These are the only writable fields. The avatar is not among them — `image` comes back in the answer but cannot be set here.

The keys are snake_case. The camelCase forms (`passwordConfirmation`, `currentPassword`) are accepted too, which is why the operation's own description in the OpenAPI document names `currentPassword`; the request schema documents the snake_case keys, so prefer those.

`current_password` is checked against the stored hash after the body validates. A wrong one answers `422` with `invalid_current_password` and nothing is written.

## Response Fields

`200 OK` with a single object — the stored account, plus what a password change revoked. No field is stripped when it is null, so every key below is on every answer.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | The admin id. An integer here, where [Get My Account](/api/rest-api/admin/profile/get-profile) returns it as a string. |
| `name` | string | The stored name after the update. |
| `email` | string | The stored email after the update. |
| `image` | string | The stored avatar path, or `null`. Read-only on this call. |
| `roleId` | integer | Id of the assigned role, or `null` when the admin has none. |
| `roleName` | string | Name of the assigned role, or `null` when the admin has none. |
| `passwordChanged` | boolean | `true` only when a `password` was sent and written. |
| `revokedSessions` | integer | How many **other** login sessions the password change ended. `0` when the password did not change. |
| `revokedApiTokens` | integer | How many of the admin's API tokens the password change revoked. `0` when the password did not change. |
| `success` | boolean | Always `true`. A failure is an HTTP error, never a `200` with `false`. |
| `message` | string | The confirmation message, translated. |

## What a Password Change Revokes

A password change is the one update with side effects, and the two counters report them:

| Credential | What happens | Governed by |
|---|---|---|
| The session that made the request | Stays signed in. Its id is held back from the revocation. | Nothing — always preserved. |
| The admin's other login sessions | Revoked, so their access and refresh tokens stop working at once. | *Revoke Sessions on Password Change*, on by default. |
| The admin's API tokens | Revoked. Each answers `401 api_token_revoked` on its next request. | *Revoke API Tokens on Password Change*, **off** by default. |
| Pending two-factor challenges of the admin | Revoked whatever the configuration. | Nothing — always revoked. |

Both settings live under *Configuration → API → Admin Authentication*, so read `revokedSessions` and `revokedApiTokens` from the answer rather than assuming either default. The same revocation runs whenever an admin's password changes from any screen, not only through this call.

**Changing the email revokes nothing.** Tokens identify the admin by id, and only a password change or a deactivation triggers the revocation, so every session and API token keeps working across an email change.

## Permission

No ACL key is checked. The operation only ever writes the caller's own account, so holding a valid login-session access token is the whole authorization. What it does check is the *kind* of credential: an API token is refused with `403 access_token_required`.

To edit **another** admin, use [Update an Admin User](/api/rest-api/admin/settings/users/update), which takes an id and is gated on `settings.users.edit`.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `400` | — | Invalid input. |
| `401` | `unauthenticated` / `access_token_expired` | The access token is missing or invalid, its session was revoked, or it expired. |
| `403` | `access_token_required` | The request carried an API token. This action needs a login session. |
| `404` | — | Not found. |
| `422` | `invalid_current_password` | The current password is wrong. |
| `422` | — | Validation failed — a missing `name` or `current_password`, an email another admin uses, or a confirmation that does not match. |

`401`, `403` and `422` are the three the operation's own code raises; `400` and `404` are the generic entries the framework declares for a `PUT` and carry no `error` code.

A wrong current password answers with both shapes at once — the problem document and the machine-readable code:

```json
{
  "type": "/errors/422",
  "title": "Unprocessable Content",
  "status": 422,
  "detail": "The current password you entered is incorrect.",
  "message": "The current password you entered is incorrect.",
  "error": "invalid_current_password"
}
```

A plain validation failure is the problem document alone, with the first failing message in `detail` and no `error` to branch on:

```json
{
  "type": "/errors/422",
  "title": "Bad Request",
  "status": 422,
  "detail": "The current password field is required."
}
```

## Related Resources

- [Get My Account](/api/rest-api/admin/profile/get-profile) — read the same account, and which credential answered the call
- [Delete My Account](/api/rest-api/admin/settings/users/delete-self) — remove the signed-in admin
- [List My Active Sessions](/api/rest-api/admin/auth/list-sessions) — the sessions a password change ends
- [List API Tokens](/api/rest-api/admin/settings/api-tokens/list) — the tokens it can revoke along with them
- [Update an Admin User](/api/rest-api/admin/settings/users/update) — edit another admin by id
- [Admin Authentication](/api/rest-api/admin/authentication) — the full admin token model
