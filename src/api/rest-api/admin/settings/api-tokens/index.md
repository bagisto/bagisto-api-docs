---
outline: false
---

# API Tokens

An API token is the credential a **server integration** authenticates with — an ERP, a PIM, a warehouse or an accounting system. It acts as one admin user, carries exactly that admin's role permissions, works only from the domain it is bound to, and has no login and no refresh: it is sent as `Authorization: Bearer <api token>` until it expires or is revoked.

These endpoints are the read-and-revoke side of *Settings → API Tokens*. A token cannot be created through the API.

## Operations

| Endpoint | Method | Purpose |
|----------|--------|---------|
| [`/api/admin/settings/api-tokens`](/api/rest-api/admin/settings/api-tokens/list) | GET | List API tokens, newest first |
| [`/api/admin/settings/api-tokens/{id}`](/api/rest-api/admin/settings/api-tokens/detail) | GET | One token, with where it was last used from |
| [`/api/admin/settings/api-tokens/{id}`](/api/rest-api/admin/settings/api-tokens/revoke) | DELETE | Revoke a token |

## Where a Token Comes From

**There is no create operation in the API.** Tokens are issued out of band, in one of two places:

- *Settings → API Tokens → Create* in the admin panel, which asks for the admin the token acts as, a name, the domain the integration calls from, and either an expiry date or — behind a confirmation, and only when *Allow API Tokens Without Expiry* is on — no expiry at all.
- The console command, which prints the token once:

  ```bash
  php artisan bagisto-api:api-token:create --admin=erp@example.com --name=ERP --domain=erp.example.com --expires=2027-12-31
  ```

The token string is shown **once**, on the screen that follows its creation or in the command's output. Only its last eight characters are stored afterwards, as `tokenPreview`, and no endpoint and no screen will show the string again. A lost token cannot be recovered: revoke it and create a new one.

A token's name can be changed in the panel. Its domain and its expiry never change.

## What the API Returns

Every operation here returns the token's **metadata**, never its value:

- `tokenPreview` is the last eight characters of the string, enough to recognise a token in a list and useless as a credential.
- `status` is `active`, `expired` or `revoked`, derived on read from `revoked_at` and `expires_at`.
- `lastUsedAt`, `lastIpAddress`, `lastUserAgent` and `lastChannel` record the latest request the token made. `lastUsedAt` is written at most once a minute, so it is a recency signal rather than a request log.
- `domain`, `resolvedIps`, `resolvedAt`, `domainMismatchCount` and `lastDomainMismatchAt` describe the domain binding and how often a request was refused for coming from somewhere else.

There are **no abilities or scopes on a token.** What it may do is decided on every request by the role of the admin it acts as, so narrowing an integration means giving its admin user a narrower role — not editing the token.

## Permissions

| ACL key | What it allows |
|---------|----------------|
| `settings.api.tokens` | List and read tokens |
| `settings.api.tokens.delete` | Revoke a token |
| `settings.api.tokens.manage_others` | See and revoke the tokens of **other** admins; without it, an admin sees only their own |
| `settings.api.tokens.create` | Create a token — panel and console only, as there is no create operation |

`settings.api.tokens.manage_others` shapes the answers rather than refusing them. Without it, the list is silently narrowed to the caller's own tokens, and another admin's token answers `404` on both the read and the revoke.

## Related Resources

- [List API Tokens](/api/rest-api/admin/settings/api-tokens/list)
- [Get an API Token](/api/rest-api/admin/settings/api-tokens/detail)
- [Revoke an API Token](/api/rest-api/admin/settings/api-tokens/revoke)
- [List Every Active Admin API Session](/api/rest-api/admin/settings/api-sessions) — the other credential, for people rather than servers
- [Admin Authentication](/api/rest-api/admin/authentication) — domain binding, rate limits and every authentication error
