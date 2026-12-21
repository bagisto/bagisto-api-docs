---
outline: false
examples:
  - id: verify-account
    title: Verify Customer Account with Email Token
    description: Redeem the token from the registration verification email and mark the account verified. Takes the storefront key only — no Authorization header.
    request: |
      curl -X POST "http://localhost/api/shop/customer/verify-account" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -d '{
          "token": "nR7yQ2hV1pK8sD4fL0gA6tB3..."
        }'
    response: |
      HTTP/1.1 201 Created

      {
        "success": true,
        "message": "Your account has been verified, try to login now."
      }
    commonErrors:
      - error: '201 Created with "success": false'
        cause: No account holds that token — it was never issued, or it has already been redeemed, or a newer verification email replaced it
        solution: Request a fresh email with POST /api/shop/customer/verification-email and redeem the newest link. Read the success flag, not the status code.
      - error: 401 Unauthorized
        cause: missing_key — the X-STOREFRONT-KEY header was not sent
        solution: Send the storefront key on the request.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid X-STOREFRONT-KEY for this channel.
      - error: 422 Unprocessable Content
        cause: The body is not a valid VerifyAccount payload
        solution: Post the token as JSON under the key token.

---

# Verify Customer Account with Email Token

Marks a customer account as verified by redeeming the token from the verification email sent at sign-up. While the store's **email verification** setting is switched on, a new account is created with `isVerified` of `0` and [login](/api/rest-api/shop/customers/customer-login) refuses it with `403` and an `error` of `account_unverified` until this call succeeds.

A client reaches this endpoint when it handles the verification link itself — a native app deep-linking the emailed URL, or a headless storefront rendering its own confirmation page. A shopper who simply opens the link in a browser is served the store's own verification page and needs no API call.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/customer/verify-account` | POST |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | `application/json` |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Accept` | No | `application/json` |

The operation also declares the optional `X-Locale`, `X-Channel` and `X-Currency` headers, but none of them changes the answer: the account is found by its token alone, with no channel scoping.

## Request Body

```json
{
  "token": "nR7yQ2hV1pK8sD4fL0gA6tB3..."
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `token` | string | Yes | The 64-character verification token from the email |

Nothing else is read from the body. The email address is not part of the request — the token identifies the account on its own, which is why it must be treated as a credential and never logged or put in a query string.

## Response Fields

`201 Created`, with two fields. Null values are not stripped, so both are present on every answer.

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | `true` when the account was verified, `false` when the token matched no account |
| `message` | string | `Your account has been verified, try to login now.` on success; `We cannot verify your mail account.` on a rejection |

**Read `success`, not the status code.** A token that matches nothing answers `201 Created` with `success` of `false`; the declared statuses cover transport and payload problems, not a refused verification. The generated example in the specification shows `Your account has been verified successfully.`; the message the code actually returns is the one in the table above.

**No token pair comes back.** Verifying is not signing in — send the shopper to [Log In with Email and Password](/api/rest-api/shop/customers/customer-login) afterwards, which is exactly what the success message says.

On success the account is also tidied up the way the storefront does it: any past guest orders placed with the same email address are attached to the account, so the shopper's order history is complete from the first login. When the store's registration notification email is switched on, the welcome mail is queued at this point rather than at sign-up.

## The Verification Token

The token is the 64-character random value written to the account at sign-up, or by [Resend Customer Verification Email](/api/rest-api/shop/customers/resend-verification-email). The email links to the storefront's own page:

```
https://yourstore.com/verify-account/{token}
```

A client that intercepts that link takes the last path segment and posts it here.

| Property | Value |
|----------|-------|
| Issued by | Registration with email verification switched on, or the resend-verification-email endpoint |
| Reuse | **Single-use** — it is cleared from the account the moment verification succeeds |
| Replacement | Asking for another verification email issues a new token, and the previous link stops working |
| Lifetime | None is stored against it: the token stays usable until it is redeemed or replaced |

## When the Account Is Already Verified

A redeemed token is erased, so a second attempt with the same link answers `success: false` and `We cannot verify your mail account.` — the identical answer to a token that never existed. **The response cannot tell the two apart**, which matters for clients that may process the same deep link twice.

Resolve it by what the shopper can do next rather than by the message:

1. Try [logging in](/api/rest-api/shop/customers/customer-login) with the credentials the shopper holds. A verified account signs in normally, so a duplicate redemption ends up in the right place.
2. A `403` with `error` of `account_unverified` means the account is genuinely still unverified and the token was stale. Ask for a fresh mail with [Resend Customer Verification Email](/api/rest-api/shop/customers/resend-verification-email).
3. Show a single neutral message — "this link is no longer valid, we have sent you a new one" — rather than reporting a failure that may mean the account is already in good order.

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
  "message": "Invalid or inactive shop API key",
  "error": "invalid_key"
}
```

A missing or empty `token` is not among them: it is reported as `201 Created` with `success` of `false` and the validation message in `message`.

## Related Resources

- [Register a New Customer](/api/rest-api/shop/customers/customer-registration) — the call that creates the unverified account and sends the first email
- [Resend Customer Verification Email](/api/rest-api/shop/customers/resend-verification-email) — issue a fresh token when the link is stale or lost
- [Log In with Email and Password](/api/rest-api/shop/customers/customer-login) — sign in once the account is verified
- [Verify Customer Bearer Token](/api/rest-api/shop/customers/customer-verify-token) — a different check entirely: whether an access token still resolves
