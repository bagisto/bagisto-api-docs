---
outline: false
examples:
  - id: resend-customer-verification
    title: Resend the Verification Email
    description: Issue a fresh verification token and send the verification email again.
    query: |
      mutation ResendCustomerVerification($input: resendCustomerVerificationInput!) {
        resendCustomerVerification(input: $input) {
          customerVerification {
            success
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "email": "jane@example.com"
        }
      }
    response: |
      {
        "data": {
          "resendCustomerVerification": {
            "customerVerification": {
              "success": true,
              "message": "Verification email sent"
            }
          }
        }
      }
    commonErrors:
      - error: Validation failed
        cause: The email is missing or is not a valid email address
        solution: Send a syntactically valid address; the answer carries the validation message
      - error: Too many attempts
        cause: More than six resend requests in a minute from this IP address
        solution: Wait the number of seconds the message names, then try again

  - id: resend-customer-verification-unknown-email
    title: Resend to an Address That Is Not Registered
    description: An unregistered address gets the same answer as a registered one, so the API cannot be used to discover accounts.
    query: |
      mutation ResendCustomerVerification($input: resendCustomerVerificationInput!) {
        resendCustomerVerification(input: $input) {
          customerVerification {
            success
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "email": "nobody@example.com"
        }
      }
    response: |
      {
        "data": {
          "resendCustomerVerification": {
            "customerVerification": {
              "success": true,
              "message": "Verification email sent"
            }
          }
        }
      }
---

# Resend Customer Verification Email

## About

The `resendCustomerVerification` mutation issues a fresh email-verification token for a customer account and sends the verification email again. It is the call behind a "resend the link" button on a "check your inbox" screen, and the way out of a registration whose first email was lost.

**The answer is the same whether or not the address exists**, so the mutation cannot be used to discover which addresses are registered. A client cannot tell a real account from an unknown one, and should not try to.

Issuing a new token invalidates the previous one — only the most recent link in the customer's inbox works.

## Authentication

This mutation needs the storefront key only. No bearer token: a customer who cannot verify their email cannot log in, so there is no token to send.

```
X-STOREFRONT-KEY: <storefrontKey>
```

## Arguments

Every argument is a field of `resendCustomerVerificationInput`, passed under `input`.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `email` | `String!` | ✅ Yes | The email address of the customer account. |
| `clientMutationId` | `String` | No | Echoed back unchanged, for clients that correlate mutations. |

## Possible Returns

The payload answers under **`customerVerification`**, of type `resendCustomerVerificationPayloadData`.

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier of the resend result. |
| `success` | `Boolean` | `true` when the email was queued, or when the address is not registered. |
| `message` | `String` | `Verification email sent`, a validation message, or `Error! Problem in sending verification email, please try again later.` |

## Error Handling

Most failures are reported **inside the payload** rather than in `errors[]`: `success` comes back `false` with the reason in `message`, and the call still returns HTTP 200.

### Invalid Email Address

```json
{
  "data": {
    "resendCustomerVerification": {
      "customerVerification": {
        "success": false,
        "message": "The email field must be a valid email address."
      }
    }
  }
}
```

### Mail Could Not Be Sent

```json
{
  "data": {
    "resendCustomerVerification": {
      "customerVerification": {
        "success": false,
        "message": "Error! Problem in sending verification email, please try again later."
      }
    }
  }
}
```

### Rate Limit Reached

```json
{
  "errors": [
    {
      "message": "Too many attempts. Please try again in 42 seconds.",
      "path": ["resendCustomerVerification"]
    }
  ]
}
```

## Use Cases

- A "resend the link" button on a post-registration screen
- Recovering a registration whose verification email never arrived
- Re-sending after a customer corrected a typo and registered again

## Notes

- **Rate limited to six requests a minute per IP address**, matching the storefront's own resend route. Over the limit the call fails with *Too many attempts*, naming the seconds to wait.
- **Check `success`, not just the absence of errors.** A validation failure or a mail failure comes back as `success: false` with HTTP 200.
- **A registration notification may follow verification.** Where the store has the registration email switched on, verifying the account also queues that message.

## Related Resources

- [Verify Customer Account with Email Token](/api/graphql-api/shop/mutations/confirm-customer-verification) — what the emailed link calls
- [Customer Registration](/api/graphql-api/shop/mutations/customer-registration) — where the first verification email comes from
- [Customer Login](/api/graphql-api/shop/mutations/customer-login) — refused until the account is verified
- [Authentication](/api/graphql-api/authentication) — the storefront key and the token pair
