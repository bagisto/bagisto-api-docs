---
outline: false
examples:
  - id: resend-verification-email
    title: Resend Customer Verification Email
    description: Issue a fresh verification token and send the verification email again. Takes an email address only — no token and no Authorization header.
    request: |
      curl -X POST "http://localhost/api/shop/customer/verification-email" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -d '{
          "email": "john@example.com"
        }'
    response: |
      HTTP/1.1 201 Created

      {
        "success": true,
        "message": "Verification email sent"
      }
    commonErrors:
      - error: '201 Created with "success": false'
        cause: The email field is missing or is not a valid address — the validation message is returned in message
        solution: Send one valid email address under the key email. Read the success flag, not the status code.
      - error: 401 Unauthorized
        cause: missing_key — the X-STOREFRONT-KEY header was not sent
        solution: Send the storefront key on the request.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid X-STOREFRONT-KEY for this channel.
      - error: 422 Unprocessable Content
        cause: The body is not a valid ResendVerificationEmail payload
        solution: Post the address as JSON under the key email.

  - id: resend-verification-email-unknown-address
    title: An Address That Is Not Registered
    description: An unregistered address gets exactly the same answer and no mail, so the endpoint cannot be used to discover accounts.
    request: |
      curl -X POST "http://localhost/api/shop/customer/verification-email" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -d '{
          "email": "nobody@example.com"
        }'
    response: |
      HTTP/1.1 201 Created

      {
        "success": true,
        "message": "Verification email sent"
      }
    commonErrors:
      - error: 429 Too Many Requests
        cause: More than six requests from this IP address in a minute. The wait is named in the message, not in a Retry-After header
        solution: Wait the number of seconds the message gives before asking again.

---

# Resend Customer Verification Email

Issues a fresh email verification token for an address and sends the verification email again. A client calls it when a shopper never received the sign-up email, let the link go stale, or hits `403` with an `error` of `account_unverified` at [login](/api/rest-api/shop/customers/customer-login).

The call needs **only an email address** — no verification token, and no customer token, since an unverified customer cannot sign in to prove who they are. The storefront key is the only credential.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/customer/verification-email` | POST |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | `application/json` |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Accept` | No | `application/json` |

`X-Locale`, `X-Channel` and `X-Currency` are declared on the operation. None of them selects the account: the lookup is by email address alone, without channel scoping, so the first account holding that address is the one the mail goes to.

## Request Body

```json
{
  "email": "john@example.com"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `email` | string | Yes | The address to send the verification email to. Must be a valid email address |

## Response Fields

`201 Created`, with two fields. Null values are not stripped, so both are present on every answer.

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | `true` when the request was accepted |
| `message` | string | `Verification email sent` |

**Read `success`, not the status code.** A missing or malformed address answers `201 Created` with `success` of `false` and the validation message in `message`; so does a mail server that refuses the message, with `Error! Problem in sending verification email, please try again later.` The declared statuses cover transport and payload problems, not a refused request.

The mail is **queued**, not sent inline, so a `success` of `true` means the message was handed to the queue. A store without a running queue worker accepts the call and delivers nothing.

## An Unknown Address Is Not Revealed

A valid address that belongs to no account gets the same `201`, the same `success: true` and the same `Verification email sent` message as a registered one — and no mail is sent. Nothing in the response distinguishes the two cases, so the endpoint cannot be used to enumerate registered addresses. Show one neutral confirmation whatever comes back; a "we don't know that address" message in your own client gives away what the API deliberately withholds.

The address is not checked for being verified already, either. A request for an account that is verified replaces its token and sends the mail; redeeming that link again is harmless.

## Rate Limit

Requests are limited to **six per minute per client IP address**, counted across every address asked for, not per email. The allowance is consumed before the body is validated, so a malformed request still counts against it.

Beyond the allowance the call answers `429` with the wait in the body:

```json
{
  "type": "/errors/429",
  "title": "Bad Request",
  "status": 429,
  "detail": "Too many attempts. Please try again in 37 seconds."
}
```

There is **no `Retry-After` header** on this response — the seconds are in `detail` only. The `title` of `Bad Request` is the exception's fixed label and carries no meaning here; read `status`.

This `429` is not among the statuses the operation's specification declares; it comes from the rate limiter in the processor. Handle it in any client that lets a shopper press "resend" more than once.

## Token Rotation

Each accepted request writes a **new 64-character token** over whatever the account held, which means the previous verification link stops working the moment a new mail goes out. Two consequences for a client:

1. **Always redeem the newest mail.** A shopper who presses resend twice and then opens the first message gets a rejected verification at [Verify Customer Account with Email Token](/api/rest-api/shop/customers/verify-account).
2. **Do not resend automatically behind the shopper's back.** A background retry invalidates the link they are about to click.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `400` | — | Invalid input. |
| `401` | `missing_key` | The `X-STOREFRONT-KEY` header is missing. |
| `403` | `invalid_key` | The storefront key is invalid or inactive, or not allowed from this IP address. |
| `422` | — | Validation Error — the body is not a valid payload for this resource. |

```json
{
  "message": "X-STOREFRONT-KEY header is required",
  "error": "missing_key",
  "header_name": "X-STOREFRONT-KEY",
  "key_type": "shop"
}
```

The `429` described under **Rate Limit** is raised by the processor and is not declared alongside these.

## Related Resources

- [Verify Customer Account with Email Token](/api/rest-api/shop/customers/verify-account) — redeem the token this call mails
- [Register a New Customer](/api/rest-api/shop/customers/customer-registration) — the sign-up that sends the first verification email
- [Log In with Email and Password](/api/rest-api/shop/customers/customer-login) — the call that answers `account_unverified` until the account is verified
- [Request a Password Reset Link](/api/rest-api/shop/customers/forgot-password) — the equivalent flow for a forgotten password
