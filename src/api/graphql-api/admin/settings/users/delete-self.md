---
outline: false
examples:
  - id: gql
    title: Delete My Account
    query: |
      mutation DeleteAdminAccount($input: deleteAdminAccountInput!) {
        deleteAdminAccount(input: $input) {
          adminAccount {
            id
          }
        }
      }
    variables: |
      {
        "input": {
          "password": "current-password"
        }
      }
    response: |
      {
        "data": {
          "deleteAdminAccount": {
            "adminAccount": {
              "id": "/api/admin/accounts/42"
            }
          }
        }
      }
---

# Delete My Account

Deletes the **authenticated** admin's own account after re-confirming their password.

- Requires the caller's current `password`. A missing or incorrect password returns an `errors` entry and the account is left intact.
- Refuses to delete the **last remaining** admin.
- Deleting the account **invalidates the Bearer token** that owns it — subsequent requests with that token are unauthenticated.
- Distinct from [Delete User](./delete), which removes another admin and always refuses self-deletion.

No additional permission is required beyond authentication — the password confirmation is the gate.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `deleteAdminAccount(input:)` | Mutation | Delete your own admin account |

## Payload

The payload answers under **`adminAccount`**, and `deleteAdminAccountPayloadData` declares a single field — `id`, the IRI of the account that was removed. There is no `success` or `message` to select; a failure arrives as an `errors` entry instead. The REST counterpart, `DELETE /api/admin/account`, still answers `200` with `success` and `message`.

The response above is illustrative. Running this mutation permanently deletes your account and invalidates your token, so it is not executed against the live API in these docs.
