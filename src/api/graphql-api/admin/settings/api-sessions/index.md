---
outline: false
---

# API Sessions

An **API session** is what an admin login creates. Signing in through [`createAdminApiSession`](/api/graphql-api/admin/authentication) returns an access token and a refresh token, and the session is the record behind that pair: which device it was started from, where its access tokens have been used since, and when it expires. This menu mirrors the admin **Settings → API → API Sessions** screen.

## A session is not an API token

| | Session | [API token](/api/graphql-api/admin/settings/api-tokens/) |
|---|---|---|
| Created by | An admin signing in | The admin panel, or `php artisan bagisto-api:api-token:create` |
| Belongs to | The person who signed in | An admin account, used by an integration |
| Lifetime | Short access token, refreshed with a refresh token | Long-lived; may have no expiry at all |
| Ended by | Logging out, revoking it, a password change, or expiry | Revoking it |
| Permission | `settings.api.sessions` | `settings.api.tokens` |

Operations that act on *the caller's own* sessions — listing them, revoking one, logging out — refuse an API token outright with `403` and `access_token_required`. They belong to a person who is signed in.

## Field meanings

Admin sessions resolve the same field set wherever they are listed.

| Field | Type | Meaning |
|-------|------|---------|
| `_id` | `Int` | The session row id. |
| `id` | `ID!` | The Relay node id. Both collections here are exposed as collections only, with no single-record route, so this is a generated IRI that points nowhere — hand it back to the API if you must, but address records by `_id`. See [Identifiers](/api/graphql-api/identifiers#when-id-is-not-an-address-you-can-fetch). |
| `adminId` / `adminName` | `Int` / `String` | The admin the session belongs to. |
| `name` | `String` | The device label the client sent at login, such as `iPhone`. |
| `clientType` | `String` | `web`, `mobile`, `pos`, `desktop` or `other`. |
| `ipAddress` / `userAgent` | `String` | Where the session was started from. |
| `lastIpAddress` / `lastUserAgent` | `String` | Where the most recent request came from. |
| `lastUsedAt` | `String` | When the session was last used, recorded at most once a minute. |
| `lastChannel` | `String` | The transport of the most recent request — `rest` or `graphql`. |
| `refreshExpiresAt` | `String` | When the current refresh token expires unless the session is refreshed. |
| `expiresAt` | `String` | When the session reaches its absolute lifetime. |
| `status` | `String` | `active`, `expired` or `revoked`. |
| `isCurrent` | `Boolean` | Whether the request was made with this session's access token. |
| `revokedAt` / `revokedReason` | `String` | Set once the session ends; `null` while it is live. |
| `createdAt` | `String` | When the admin signed in. |
| `message` | `String` | The confirmation of a revoke. `null` on a read or a list. |

Show the **last-used** columns rather than the created-at ones. A session that has not been used in a month is the one worth asking about.

### Why a session ended

`revokedReason` is one of a fixed set, and it is the fastest way to explain a logout to someone who did not expect it.

| Reason | What happened |
|---|---|
| `logout` | The session logged itself out. |
| `logout_all` | The admin ended every session of theirs. |
| `refresh_token_reuse` | A refresh token was presented twice, so the whole session was revoked as suspected theft. |
| `password_change` | The admin changed their password with *Revoke Sessions on Password Change* on. |
| `password_reset` | The password was reset through the forgotten-password flow. |
| `deactivated` | The admin account was deactivated. |
| `revoked_by_admin` | Another admin revoked it. |

## Operations in this menu

| Action | Operation |
|--------|-----------|
| [List Every Active Admin API Session](./list.md) | `adminApiSessions` query collection |
| [List Another Admin User's Active Sessions](./user-sessions.md) | `adminSettingsUserSessions(admin_id:)` query collection |
| [Revoke Every Session of an Admin User](./user-sessions-revoke.md) | `revokeSessionsAdminSettingsUser` mutation |

The caller's **own** sessions are managed elsewhere, because they need no permission beyond being signed in:

| Action | Operation |
|--------|-----------|
| [Revoke One of My Sessions](/api/graphql-api/admin/profile/session-revoke) | `deleteAdminSession` mutation |
| [Log Out of the Current Session](/api/graphql-api/admin/profile/logout) | `deleteCurrentAdminApiSession` mutation |
| [Log Out of Every Session](/api/graphql-api/admin/profile/logout-all) | `deleteAllAdminApiSession` mutation |

Reading needs the `settings.api.sessions` permission; revoking another admin's sessions needs `settings.api.sessions.delete`. Both need an admin Bearer token — see [Authentication](/api/graphql-api/admin/authentication).
