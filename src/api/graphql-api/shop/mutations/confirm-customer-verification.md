---
outline: false
examples:
  - id: confirm-customer-verification
    title: Verify an Account
    description: Verify a new customer account with the token from its verification email.
    query: |
      mutation ConfirmCustomerVerification($input: confirmCustomerVerificationInput!) {
        confirmCustomerVerification(input: $input) {
          customerVerification {
            success
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "token": "0vCrB3kqcD1yYm8bN7pLq4Wj2sT6uXz9aHfE5gRdK8iJ3lMnOpQwSxYvZtUbAc1e"
        }
      }
    response: |
      {
        "data": {
          "confirmCustomerVerification": {
            "customerVerification": {
              "success": true,
              "message": "Your account has been verified, try to login now."
            }
          }
        }
      }
    commonErrors:
      - error: Verification failed
        cause: The token does not match any account — it was already used, or a newer link replaced it
        solution: Ask for a fresh link with `resendCustomerVerification` and use the newest email
      - error: Validation failed
        cause: The token is missing or empty
        solution: Send the full token from the `token` query parameter of the emailed link

  - id: confirm-customer-verification-failed
    title: Verify with a Token That No Longer Matches
    description: A used or superseded token is reported inside the payload, not as a GraphQL error.
    query: |
      mutation ConfirmCustomerVerification($input: confirmCustomerVerificationInput!) {
        confirmCustomerVerification(input: $input) {
          customerVerification {
            success
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "token": "already-used-token"
        }
      }
    response: |
      {
        "data": {
          "confirmCustomerVerification": {
            "customerVerification": {
              "success": false,
              "message": "We cannot verify your mail account."
            }
          }
        }
      }
---

# Verify Customer Account with Email Token

## About

The `confirmCustomerVerification` mutation verifies a customer account with the token from its verification email. A headless client handles the emailed link itself: take the `token` query parameter out of the URL the customer opened, send it here, and show the result.

On success the account is marked verified and its token is cleared, so the same link cannot be used twice. Until this has run, [`createCustomerSession`](/api/graphql-api/shop/mutations/customer-login) refuses the login with *"Please verify your email address before logging in."*

Where the store has the registration email switched on, verifying also queues the welcome message.

## Authentication

This mutation needs the storefront key only. No bearer token — an unverified customer has no session yet.

```
X-STOREFRONT-KEY: <storefrontKey>
```

## Arguments

Every argument is a field of `confirmCustomerVerificationInput`, passed under `input`.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `token` | `String!` | ✅ Yes | The token from the verification email — the `token` query parameter of the emailed link. |
| `clientMutationId` | `String` | No | Echoed back unchanged, for clients that correlate mutations. |

## Possible Returns

The payload answers under **`customerVerification`**, of type `confirmCustomerVerificationPayloadData`.

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier of the verification result. |
| `success` | `Boolean` | `true` when the account was verified. |
| `message` | `String` | `Your account has been verified, try to login now.`, `We cannot verify your mail account.`, or a validation message. |

## Error Handling

Failures are reported **inside the payload** rather than in `errors[]`: `success` comes back `false` with the reason in `message`, and the call still returns HTTP 200. Branch on `success`, not on the presence of `errors`.

### Token Does Not Match

```json
{
  "data": {
    "confirmCustomerVerification": {
      "customerVerification": {
        "success": false,
        "message": "We cannot verify your mail account."
      }
    }
  }
}
```

### Token Missing

```json
{
  "data": {
    "confirmCustomerVerification": {
      "customerVerification": {
        "success": false,
        "message": "The token field is required."
      }
    }
  }
}
```

## Use Cases

- Handle the verification link in a mobile app's deep link or a custom web storefront route
- Show a "your account is ready, sign in" screen after verification
- Offer a resend button when the token no longer matches

## Notes

- **One link at a time.** Asking for a new verification email replaces the token, which makes every earlier link stop working. Always use the newest email.
- **No distinction between used and unknown.** A token that was already consumed and a token that never existed give the same message.
- **Verification gates login, not registration.** The account exists from registration; only signing in waits on this call.

## Related Resources

- [Resend Customer Verification Email](/api/graphql-api/shop/mutations/resend-customer-verification) — issue a fresh token and link
- [Customer Registration](/api/graphql-api/shop/mutations/customer-registration) — where the first token is issued
- [Customer Login](/api/graphql-api/shop/mutations/customer-login) — what verification unblocks
- [Verify Customer Bearer Token](/api/graphql-api/shop/mutations/customer-verify-token) — a different operation: it checks a session, not an email
