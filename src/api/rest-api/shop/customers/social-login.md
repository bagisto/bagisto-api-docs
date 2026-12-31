---
outline: false
examples:
  - id: social-login-google
    title: Social Login with Google
    description: Sign in (or sign up) with a Google ID token obtained from Google Identity Services (web) or the Google SDK (mobile).
    request: |
      POST /api/shop/customer/social-login
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxx

      {
        "provider": "google",
        "idToken": "eyJhbGciOiJSUzI1NiIsImtpZCI6…"
      }
    response: |
      HTTP/1.1 201 Created

      {
        "id": 1782,
        "_id": 1782,
        "tokenType": "Bearer",
        "accessToken": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9...",
        "expiresIn": 900,
        "accessTokenExpiresAt": "2026-10-23T10:15:00+00:00",
        "refreshToken": "88|7c1f4e2a9b...",
        "refreshTokenExpiresAt": "2026-11-22T10:00:00+00:00",
        "session": { "id": 41, "name": null, "clientType": null, "expiresAt": "2027-01-21T10:00:00+00:00" },
        "token": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9...",
        "firstName": "Nadia",
        "lastName": "Rahman",
        "email": "nadia@example.com",
        "phone": null,
        "isNewCustomer": true,
        "success": true,
        "message": "Signed in successfully.",
        "code": null
      }
  - id: social-login-facebook
    title: Social Login with Facebook
    description: Sign in with a Facebook access token obtained from the Facebook Login SDK.
    request: |
      POST /api/shop/customer/social-login
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxx

      {
        "provider": "facebook",
        "accessToken": "EAAJZC…"
      }
    response: |
      HTTP/1.1 201 Created

      {
        "id": 1783,
        "_id": 1783,
        "tokenType": "Bearer",
        "accessToken": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9...",
        "expiresIn": 900,
        "accessTokenExpiresAt": "2026-10-23T10:15:00+00:00",
        "refreshToken": "88|7c1f4e2a9b...",
        "refreshTokenExpiresAt": "2026-11-22T10:00:00+00:00",
        "session": { "id": 41, "name": null, "clientType": null, "expiresAt": "2027-01-21T10:00:00+00:00" },
        "token": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9...",
        "firstName": "Omar",
        "lastName": "Ali",
        "email": "omar@example.com",
        "phone": null,
        "isNewCustomer": false,
        "success": true,
        "message": "Signed in successfully.",
        "code": null
      }
  - id: social-login-linkedin
    title: Social Login with LinkedIn
    description: Sign in with a LinkedIn access token.
    request: |
      POST /api/shop/customer/social-login
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxx

      {
        "provider": "linkedin",
        "accessToken": "AQV8…"
      }
    response: |
      HTTP/1.1 201 Created

      {
        "id": 1784,
        "_id": 1784,
        "tokenType": "Bearer",
        "accessToken": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9...",
        "expiresIn": 900,
        "accessTokenExpiresAt": "2026-10-23T10:15:00+00:00",
        "refreshToken": "88|7c1f4e2a9b...",
        "refreshTokenExpiresAt": "2026-11-22T10:00:00+00:00",
        "session": { "id": 41, "name": null, "clientType": null, "expiresAt": "2027-01-21T10:00:00+00:00" },
        "token": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9...",
        "firstName": "Chen",
        "lastName": "Wei",
        "email": "chen@example.com",
        "phone": null,
        "isNewCustomer": true,
        "success": true,
        "message": "Signed in successfully.",
        "code": null
      }
  - id: social-login-invalid
    title: Invalid Token
    description: The provider rejected the token. Obtain a fresh one and retry.
    request: |
      POST /api/shop/customer/social-login
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxx

      {
        "provider": "google",
        "idToken": "expired-or-tampered-token"
      }
    response: |
      {
        "id": null,
        "_id": null,
        "accessToken": null,
        "refreshToken": null,
        "token": null,
        "firstName": null,
        "lastName": null,
        "email": null,
        "phone": null,
        "isNewCustomer": null,
        "success": false,
        "message": "The social login token is invalid or expired. Please try again.",
        "code": "SOCIAL_TOKEN_INVALID"
      }
---

# Log In with a Social Account

Sign a customer in — or sign them up on first sight — with a token their app or browser already holds. The client obtains the token from the provider itself (Google Identity Services or the Google SDK, the Facebook Login SDK, or LinkedIn), so there is no browser redirect; the token is verified server-side and a Bearer `token` is returned, which is used exactly like the `accessToken` returned by [Log In with Email and Password](/api/rest-api/shop/customers/customer-login).

One endpoint both signs in and signs up, so the app never has to check first whether the email exists:

- A known provider account signs in.
- A known email links the provider to that account and signs in.
- Neither creates the account, links it, and signs in — `isNewCustomer` is `true`.

Accounts created this way have no password; a customer who wants one sets it through [Request a Password Reset Link](/api/rest-api/shop/customers/forgot-password).

## Endpoint

```
POST /api/shop/customer/social-login
```

## Supported Providers

| `provider` | Token field | Where the client gets it |
|------------|-------------|--------------------------|
| `google` | `idToken` (preferred) or `accessToken` | Google Identity Services (web) or the Google SDK (mobile) |
| `facebook` | `accessToken` | Facebook Login SDK (web or mobile) |
| `linkedin` | `accessToken` | LinkedIn OAuth |

A provider must be enabled and configured under **Configure → Customer → Settings → Social Login** in the admin panel.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | application/json |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key. No Bearer token is needed to call this endpoint. |

## Request Body

```json
{
  "provider": "google",
  "idToken": "eyJhbGciOiJSUzI1NiIsImtpZCI6…"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `provider` | string | Yes | One of `google`, `facebook`, `linkedin`. |
| `idToken` | string | Conditional | Google ID token. Use for `google`. |
| `accessToken` | string | Conditional | OAuth access token. Use for `facebook` and `linkedin`, or for `google` when you hold an access token instead of an ID token. |
| `deviceToken` | string | No | FCM device token to register push in the same call. Applies only when the Bagisto Push Notification package is installed. |

Send `idToken` for Google, or `accessToken` for Facebook and LinkedIn — one token is enough.

## Response Fields (201 Created)

The response is flat — the token is at the top level. Field names are camelCase.

| Field | Type | Description |
|-------|------|-------------|
| `id` / `_id` | integer | Customer ID. |
| `accessToken` | string | **The authentication credential**, a JWT valid for 15 minutes by default. Send it as `Authorization: Bearer <accessToken>`. |
| `refreshToken` | string | Exchanged once at `POST /api/shop/customer/refresh` for a new token pair. Valid for 30 days by default. |
| `expiresIn` | integer | Seconds until the access token expires. |
| `session` | object | The login session: `id`, `name`, `clientType`, `expiresAt`. |
| `token` | string | A copy of `accessToken` kept for clients of the older flow. It will be removed, so read `accessToken`. |
| `firstName` | string | Customer first name. |
| `lastName` | string | Customer last name. |
| `email` | string | Customer email. |
| `phone` | string | Customer phone, or `null` if unset. |
| `isNewCustomer` | boolean | `true` when this call created the account, `false` when it signed an existing one in. |
| `success` | boolean | Whether sign-in succeeded. |
| `message` | string | Human-readable result. |
| `code` | string | A stable machine-readable error code on failure, `null` on success. See below. |

## Error Codes

Every failure returns `success: false`, a translated `message`, and a stable `code`.

| `code` | Meaning |
|--------|---------|
| `SOCIAL_TOKEN_REQUIRED` | No `idToken` / `accessToken` was sent. |
| `SOCIAL_TOKEN_INVALID` | The provider rejected the token — obtain a fresh one and retry. |
| `SOCIAL_TOKEN_AUDIENCE` | The Google token was issued for a different app. A configuration mismatch, not retryable. |
| `SOCIAL_EMAIL_REQUIRED` | The provider shared no email address. Use email sign-up instead. |
| `ACCOUNT_INACTIVE` | The matched account is not activated. |
| `PROVIDER_NOT_SUPPORTED` | The `provider` value is not one of the supported providers. |
| `PROVIDER_DISABLED` | The provider is not enabled in the admin panel. |

## Token Usage

Send the returned `token` on customer-scoped requests:

```bash
Authorization: Bearer <accessToken>
```

## Related Resources

- [Log In with Email and Password](/api/rest-api/shop/customers/customer-login) — email and password sign-in, which returns an access and refresh token pair.
- [Request a Password Reset Link](/api/rest-api/shop/customers/forgot-password) — set a password on a social account.
- [Get the Customer Profile](/api/rest-api/shop/customers/get-customer-profile) — read the authenticated customer's account details.
