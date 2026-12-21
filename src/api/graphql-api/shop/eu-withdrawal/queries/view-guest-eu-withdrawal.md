---
outline: false
examples:
  - id: view-guest-eu-withdrawal
    title: Read a Guest Withdrawal Confirmation
    description: Retrieve the confirmation receipt of a guest withdrawal, proving ownership with its uuid and the order email.
    query: |
      query guestEuWithdrawalConfirmation($uuid: String!, $email: String!) {
        guestEuWithdrawalConfirmation(uuid: $uuid, email: $email) {
          uuid
          orderIncrementId
          status
          receivedAt
        }
      }
    variables: |
      {
        "uuid": "a1c2e3f4-6b7c-4d8e-9a0b-1c2d3e4f5a6b",
        "email": "guest@example.com"
      }
    response: |
      {
        "data": {
          "guestEuWithdrawalConfirmation": {
            "uuid": "a1c2e3f4-6b7c-4d8e-9a0b-1c2d3e4f5a6b",
            "orderIncrementId": "1000123",
            "status": "received",
            "receivedAt": "2026-07-20T09:30:00+00:00"
          }
        }
      }
    commonErrors:
      - error: Withdrawal declaration not found.
        cause: The uuid is unknown, the declaration was not filed as a guest, the email does not match the order, EU withdrawal is switched off on the order's channel, or too many lookups were made
        solution: Check the uuid and the email match the guest order exactly, and confirm EU withdrawal is enabled for that order's channel
      - error: The uuid field must be a valid UUID.
        cause: The uuid argument is not a UUID, or the email argument is not a valid address
        solution: Send the uuid exactly as the filing mutation returned it, and the email used on the guest order
---

# Read a Guest Withdrawal Confirmation

## About

The `guestEuWithdrawalConfirmation` query returns the confirmation receipt of a withdrawal declaration filed on a **guest** order. It is what a "view my withdrawal" link in the confirmation email resolves to: the shopper has no account, so the declaration's `uuid` together with the email used on the order stands in for a login.

Both arguments must line up. The uuid must belong to a declaration filed as a guest, and the email must match the order behind it — compared case-insensitively, and in constant time so that a near-miss cannot be measured.

## Authentication

This query needs only the storefront key — no customer token:

```
X-STOREFRONT-KEY: <storefrontKey>
```

The uuid and email pair is the ownership proof. See the [Authentication](/api/graphql-api/authentication) page.

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `uuid` | `String!` | ✅ Yes | The declaration's uuid, as [File a Guest EU Withdrawal](/api/graphql-api/shop/eu-withdrawal/mutations/create-guest-eu-withdrawal) returned it. Must be a valid UUID. |
| `email` | `String!` | ✅ Yes | The email address used on the guest order. Must be a valid address, at most 191 characters. |

An argument that fails these format rules is reported as a validation error rather than as a not-found, so a malformed uuid is told apart from a wrong one — but a *well-formed* uuid that does not resolve is not.

## Possible Returns

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier of the confirmation. |
| `uuid` | `String` | Stable public identifier of the declaration. |
| `orderIncrementId` | `String` | Human-readable order number of the guest order. |
| `status` | `String` | Declaration status: `received`, `declined`, `refunded`. |
| `receivedAt` | `String` | ISO 8601 timestamp of when the declaration was received. |

This is a **receipt**, not the full declaration. The reason text, the confirmation-email timestamp and the decline and refund fields are not part of it — a guest sees only that the store holds the notice, under which order number, and in which state.

## Error Handling

### One Message for Every Failure

```json
{
  "errors": [
    {
      "message": "Withdrawal declaration not found.",
      "path": ["guestEuWithdrawalConfirmation"]
    }
  ]
}
```

The same message is returned when the uuid is unknown, when the declaration was filed by a logged-in customer rather than a guest, when the email does not match the order, and when EU withdrawal is switched off on the channel the order belongs to — see the [overview](/api/graphql-api/shop/eu-withdrawal/) for how that setting hides records. Nothing in the answer says which of those it was.

### Rate Limited

Lookups are limited to **5 a minute per IP address and uuid**, which keeps the pair from being brute-forced. Once the limit is reached, further calls return the same not-found message until the minute is out, so a client that retries in a loop sees a genuine confirmation turn into a not-found.

### Malformed Arguments

```json
{
  "errors": [
    {
      "message": "The uuid field must be a valid UUID.",
      "path": ["guestEuWithdrawalConfirmation"]
    }
  ]
}
```

## Related Resources

- [File a Guest EU Withdrawal](/api/graphql-api/shop/eu-withdrawal/mutations/create-guest-eu-withdrawal) — files the declaration and returns the uuid this query takes
- [View an EU Withdrawal](/api/graphql-api/shop/eu-withdrawal/queries/view-eu-withdrawal) — the authenticated equivalent, with the full declaration
- [EU Withdrawal Overview](/api/graphql-api/shop/eu-withdrawal/) — the feature flag, the lifecycle and the guest flow
