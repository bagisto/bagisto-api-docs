---
outline: false
apiType: rest
---

# Admin Profile

The Admin Profile menu is the signed-in admin's **own** account — reading the profile the Bearer token belongs to, and changing that account's name, email or password. It mirrors the panel's **My Account** screen.

## The token selects the record

Neither endpoint takes an id: the token on the request decides whose account is read or written, so there is no way to reach another admin here. Managing other admins is a different menu — see [Admin Users](/api/rest-api/admin/settings/users/list) under Settings.

Reading the profile also answers "which token am I holding": `tokenKind`, `tokenId` and `tokenExpiresAt` describe the credential that authenticated the call, which makes the read a cheap liveness check.

## Reading works with any admin token, writing does not

A read accepts either credential — a login access token or an API token. The update accepts only the access token of a **login session**; called with an API token it answers `403 access_token_required`. `current_password` is required on every update, including one that changes nothing but the name, and a password change revokes the account's other sessions, reporting how many in `revokedSessions` and `revokedApiTokens`.

## Endpoints in this menu

| Action | Endpoint |
|--------|----------|
| [Get My Account](/api/rest-api/admin/profile/get-profile) | `GET /api/admin/account` |
| [Update My Account](/api/rest-api/admin/profile/update-account) | `PUT /api/admin/account` |

Neither endpoint sits behind a permission gate — an admin Bearer token is enough, with the session-token restriction above on the update. See [Authentication](/api/rest-api/admin/authentication).
