---
outline: false
apiType: rest
examples:
  - id: rest
    title: Delete My Account
    query: |
      curl -X DELETE "https://your-domain.com/api/admin/account" \
        -H "Authorization: Bearer <token>" \
        -H "Content-Type: application/json" \
        -d '{ "password": "current-password" }'
    response: |
      { "success": true, "message": "Your admin account has been deleted." }
---

# Delete My Account

Deletes the **authenticated** admin's own account after re-confirming their password — the API equivalent of the "delete my account" action on the admin profile.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/account` | DELETE |

The account is the one that owns the calling token, so the path carries no id. Earlier releases exposed this as a `POST` to a self-delete route under Settings → Users; it is now the `DELETE` method on the account resource, beside [Get My Account](/api/rest-api/admin/profile/get-profile) and `PUT /api/admin/account`.

- Requires the caller's current `password` in the body. A missing or incorrect password returns `422`.
- Refuses to delete the **last remaining** admin (`400`).
- Answers `200` with `success` and `message`.
- This is distinct from [Delete User](./delete) (`DELETE /api/admin/settings/users/{id}`), which deletes **another** admin and always refuses self-deletion.
- Deleting the account also invalidates the token that owns it.

No additional permission is required beyond authentication — the password confirmation is the gate.
