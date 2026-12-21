---
outline: false
examples:
  - id: revoke-admin-user-sessions
    title: Revoke Every Session of an Admin User
    description: End every live login session of one admin user. The answer is the admin user, with the count in message.
    request: |
      curl -X DELETE "https://your-domain.com/api/admin/settings/users/5/sessions" \
        -H "Authorization: Bearer <token>" \
        -H "Accept: application/json"
    response: |
      HTTP/1.1 200 OK

      {
        "id": 5,
        "name": "John Doe",
        "email": "john@example.com",
        "roleId": 1,
        "roleName": "Administrator",
        "status": 1,
        "image": null,
        "imageUrl": null,
        "createdAt": "2026-05-25T08:15:00+00:00",
        "updatedAt": "2026-05-25T08:20:00+00:00",
        "message": "Sessions revoked: 3."
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: unauthenticated, access_token_expired, api_token_expired or api_token_revoked — the bearer token is missing, invalid, expired or revoked, or its admin is inactive
        solution: Refresh the access token and retry, or replace a revoked or expired API token.
      - error: 403 Forbidden
        cause: The admin's role does not hold settings.api.sessions.delete
        solution: Grant settings.api.sessions.delete to the role — settings.api.sessions on its own only reads.
      - error: 404 Not Found
        cause: No admin user has this id
        solution: Check the id against GET /api/admin/settings/users. An admin with no live session answers 200 with a count of zero, not 404.
---

# Revoke Every Session of an Admin User

Ends every live login session of one admin user at once. Their access tokens stop authenticating and their refresh tokens stop exchanging immediately, so every app that person is signed in to is logged out on its next request.

This is the administrator's lever for a lost laptop, a shared password or a handover, and it is **all or nothing**: there is no operation that ends a single session of another admin.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/settings/users/{id}/sessions` | DELETE |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | integer | Yes | The admin user id. Digits only — the route matches nothing else. |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Authorization` | Yes | `Bearer <token>` — a login access token or an API token. |
| `Accept` | No | `application/json` |

There is no request body.

## Response Fields

Unusually for a `DELETE`, the answer is `200 OK` with a body rather than `204`: the admin user whose sessions were ended, with the count in `message`. Null values are not stripped, so every key below is present.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | The admin user id. |
| `name` | string | Their name. |
| `email` | string | Their login email. |
| `roleId` | integer | Id of the assigned role, or `null`. |
| `roleName` | string | Name of the assigned role, or `null`. |
| `status` | integer | `1` for an active account, `0` for a deactivated one. |
| `image` | string | The stored avatar path, or `null`. |
| `imageUrl` | string | Its public URL, or `null`. |
| `createdAt` | string | When the account was created, ISO-8601. |
| `updatedAt` | string | When it was last updated. |
| `message` | string | The confirmation, naming how many sessions were revoked — `Sessions revoked: 3.` |

The count is only in the prose of `message`; there is no numeric field beside it. A client that needs the number has to parse the message, which is translated, so prefer treating a `200` as success and re-reading [the session list](/api/rest-api/admin/settings/users/sessions) when the exact figure matters.

The account itself is untouched — this does not deactivate the admin or change anything about the user record. `status` is reported, not changed.

## What Is Revoked, and What Is Not

| Credential | Effect |
|---|---|
| Every live login session of the admin | Revoked. Its access token stops authenticating and its refresh token stops exchanging. |
| Sessions already revoked | Left as they are, with their original revoke reason and time. |
| The admin's **API tokens** | **Not affected.** A server integration acting as this admin keeps working. |
| Other admins' sessions | Not affected. |

To revoke an API token as well, call [Revoke an API Token](/api/rest-api/admin/settings/api-tokens/revoke) for each one — or change the admin's password with *Revoke API Tokens on Password Change* on, which revokes them in bulk.

The revocation is recorded in *Settings → API Audit*, naming the admin who performed it and the count.

Two details worth knowing before a client reads too much into the number:

- **Calling this with your own id signs you out too.** Nothing is held back for the session making the request, unlike a password change through [Update My Account](/api/rest-api/admin/profile/update-account), which deliberately keeps the current session alive. The call still answers `200`; the very next request with that access token answers `401 unauthenticated`.
- **The count can exceed the rows the list showed.** It counts every session that was not already revoked, which includes sessions already past their absolute lifetime or their refresh deadline — sessions the list leaves out because they can no longer authenticate anything.

An admin with nothing live to revoke answers `200` with a count of zero, so the call is safe to repeat.

## Permission

`settings.api.sessions.delete`.

`settings.api.sessions` on its own grants the two session lists, not this — a role with the parent key alone is refused with `403`. The key is store-wide and compares no roles, so a role holding it can sign out **any** admin user, including one with a more privileged role than the caller's. Grant it only to roles meant to administer accounts.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `200` | — | Sessions revoked; `message` says how many. |
| `401` | `unauthenticated` | The bearer token is missing or invalid, its session was revoked, or its admin is inactive. |
| `401` | `access_token_expired` | The access token expired — refresh it and retry. |
| `401` | `api_token_expired` / `api_token_revoked` | The API token expired or was revoked. |
| `403` | *(problem document)* | The role lacks `settings.api.sessions.delete`. |
| `404` | *(problem document)* | No admin user has this id. |

A permission refusal and a missing admin are both bare problem documents, with no `error` field to branch on:

```json
{
  "type": "/errors/404",
  "title": "Not Found",
  "status": 404,
  "detail": "Admin user not found."
}
```

## Related Resources

- [List Another Admin User's Active Sessions](/api/rest-api/admin/settings/users/sessions) — see what this call will end
- [List Every Active Admin API Session](/api/rest-api/admin/settings/api-sessions) — the store-wide view
- [Revoke an API Token](/api/rest-api/admin/settings/api-tokens/revoke) — the credential this call leaves alone
- [Update an Admin User](/api/rest-api/admin/settings/users/update) — deactivating an admin ends their sessions as well
- [Admin Authentication](/api/rest-api/admin/authentication) — what a signed-out client sees, and how it recovers
