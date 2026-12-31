---
outline: false
examples:
  - id: unsubscribe-newsletter
    title: Unsubscribe Using a Newsletter Token
    description: Remove the newsletter subscription that the opaque token from an unsubscribe link belongs to.
    query: |
      mutation unsubscribeNewsletterSubscription($input: unsubscribeNewsletterSubscriptionInput!) {
        unsubscribeNewsletterSubscription(input: $input) {
          newsletterSubscription {
            success
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "token": "7f3b1c9d2e5a4f8b6c0d1e2f3a4b5c6d"
        }
      }
    response: |
      {
        "data": {
          "unsubscribeNewsletterSubscription": {
            "newsletterSubscription": {
              "success": true,
              "message": "You have successfully unsubscribed to our newsletter."
            }
          }
        }
      }
    commonErrors:
      - error: The token field is required.
        cause: No token was sent in the input, or it was null
        solution: Read the token out of the unsubscribe link in the newsletter email and send it

  - id: unsubscribe-newsletter-unknown-token
    title: Unsubscribe with an Unknown Token
    description: A token that matches no subscriber reports the same success, so the mutation cannot be used to test addresses.
    query: |
      mutation unsubscribeNewsletterSubscription($input: unsubscribeNewsletterSubscriptionInput!) {
        unsubscribeNewsletterSubscription(input: $input) {
          newsletterSubscription {
            success
            message
          }
          clientMutationId
        }
      }
    variables: |
      {
        "input": {
          "token": "a0000000000000000000000000000000",
          "clientMutationId": "unsubscribe-001"
        }
      }
    response: |
      {
        "data": {
          "unsubscribeNewsletterSubscription": {
            "newsletterSubscription": {
              "success": true,
              "message": "You have successfully unsubscribed to our newsletter."
            },
            "clientMutationId": "unsubscribe-001"
          }
        }
      }
---

# Unsubscribe Using a Newsletter Token

## About

The `unsubscribeNewsletterSubscription` mutation deletes the newsletter subscription that an opaque token belongs to. The token is the one carried by the unsubscribe link in a newsletter email — the client reads it out of the link and sends it here, which is what lets an unsubscribe page work without asking the recipient to log in or retype their address.

**An unknown token reports the same generic success** as a real one. Nothing in the answer distinguishes "the subscription was removed" from "no subscription matched", so the mutation cannot be used to find out whether an address is on the list.

The subscription record is deleted outright rather than flagged, so unsubscribing and subscribing again creates a fresh row with a new token.

## Authentication

This mutation needs only the storefront key — no customer token:

```
X-STOREFRONT-KEY: <storefrontKey>
```

The token itself stands in for the subscriber's identity, which is why an unsubscribe page reached from an email needs no login. See the [Authentication](/api/graphql-api/authentication) page.

## Input Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `token` | `String` | ✅ Yes | The opaque unsubscribe token from the newsletter email, at most 255 characters. |
| `clientMutationId` | `String` | ❌ No | Client-side identifier echoed back in the payload. |

`token` is declared nullable in the schema but is **required in practice** — the mutation validates it and fails when it is missing, so treat it as mandatory.

## Possible Returns

The payload key is `newsletterSubscription`.

| Field | Type | Description |
|-------|------|-------------|
| `newsletterSubscription.id` | `ID!` | IRI identifier of the result. |
| `newsletterSubscription.success` | `Boolean!` | Always `true` when the mutation completes, whether or not a subscription matched. |
| `newsletterSubscription.message` | `String!` | Confirmation text — "You have successfully unsubscribed to our newsletter." |
| `clientMutationId` | `String` | The identifier sent in the input, echoed back. |

## Error Handling

### Missing Token

```json
{
  "errors": [
    {
      "message": "The token field is required.",
      "path": ["unsubscribeNewsletterSubscription"]
    }
  ]
}
```

A token longer than 255 characters is rejected the same way, with the validator's length message.

## Related Resources

- [Create Newsletter Subscription](/api/graphql-api/shop/mutations/create-newsletter) — subscribe an email address to the newsletter
- [Newsletter Overview](/api/graphql-api/shop/newsletter/) — how newsletter subscriptions work on a channel
