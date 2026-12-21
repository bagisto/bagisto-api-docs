---
outline: false
apiType: rest
---

# Customers

The Customer menu is the shopper's account surface — everything tied to a registered customer: signing up and in, managing the profile and saved addresses, and reading their order history, invoices, downloadable products and reviews.

## Authentication

Registration, login and forgot-password are reached with the storefront key alone. Everything else here acts on a specific customer's data and requires that customer to be authenticated — log in to obtain an `accessToken`, then send it as `Authorization: Bearer <accessToken>` on every account request. A customer can only ever see and act on their own data.

The access token lasts 15 minutes by default. When a request answers `401` with `access_token_expired`, exchange the refresh token at `POST /api/shop/customer/refresh`, store the new pair and retry. A refresh token works once; presenting a used one ends the whole session.

## How a client uses this

A typical flow is: **register** (or **login**) to obtain a token pair, **verify the token** when resuming a session, manage the **profile** and **addresses**, and read back **orders**, **invoices**, **downloadable products** and **reviews**. Logout ends the current session; forgot/change password handle credential recovery and rotation.

## Operations in this menu

### Registration & session

| Operation | Method & Path | Description |
|-----------|---------------|-------------|
| [Register a New Customer](/api/rest-api/shop/customers/customer-registration) | `POST /api/shop/customers` | Create a new customer account. |
| [Log In with Email and Password](/api/rest-api/shop/customers/customer-login) | `POST /api/shop/customer/login` | Authenticate and receive an access and refresh token. |
| [Log In with a Social Account](/api/rest-api/shop/customers/social-login) | `POST /api/shop/customer/social-login` | Sign in with a Google, Facebook or LinkedIn token. |
| [Verify Customer Bearer Token](/api/rest-api/shop/customers/customer-verify-token) | `POST /api/shop/customer/verify-token` | Check that a customer token is still valid. |
| [Log Out of the Current Session](/api/rest-api/shop/customers/customer-logout) | `POST /api/shop/customer/logout` | End the current session. |
| [Request a Password Reset Link](/api/rest-api/shop/customers/forgot-password) | `POST /api/shop/customer/forgot-password` | Send a password-reset email. |
| [Change the Customer Password](/api/rest-api/shop/customers/change-password) | `PUT /api/shop/customer/profile` | Change the customer's password. |
| [Reset Customer Password Using Token](/api/rest-api/shop/customers/reset-password) | `POST /api/shop/customer/reset-password` | Set a new password with the emailed token. |
| [Resend Customer Verification Email](/api/rest-api/shop/customers/resend-verification-email) | `POST /api/shop/customer/verification-email` | Send the account-verification email again. |
| [Verify Customer Account with Email Token](/api/rest-api/shop/customers/verify-account) | `POST /api/shop/customer/verify-account` | Confirm the account with the emailed token. |

### Profile

| Operation | Method & Path | Description |
|-----------|---------------|-------------|
| [Get the Customer Profile](/api/rest-api/shop/customers/get-customer-profile) | `GET /api/shop/customer/profile` | Read the authenticated customer's profile. |
| [Update the Customer Profile](/api/rest-api/shop/customers/update-customer-profile) | `PUT /api/shop/customer/profile` | Update profile details. |
| [Delete the Customer Account](/api/rest-api/shop/customers/delete-customer-profile) | `DELETE /api/shop/customer/profile` | Delete the customer account. |

### Addresses

| Operation | Method & Path | Description |
|-----------|---------------|-------------|
| [Get All Customer Addresses](/api/rest-api/shop/customers/get-customer-addresses) | `GET /api/shop/customer-addresses` | List the customer's saved addresses. |
| [Create a Customer Address](/api/rest-api/shop/customers/create-customer-address) | `POST /api/shop/customer-addresses` | Add a new address. |
| [Update a Customer Address](/api/rest-api/shop/customers/update-customer-address) | `PUT /api/shop/customer-addresses/{id}` | Edit an address. |
| [Delete a Customer Address](/api/rest-api/shop/customers/delete-customer-address) | `DELETE /api/shop/customer-addresses/{id}` | Remove an address. |

### Orders

| Operation | Method & Path | Description |
|-----------|---------------|-------------|
| [List the Customer's Orders](/api/rest-api/shop/customer-orders/get-customer-orders) | `GET /api/shop/customer-orders` | List the customer's orders. |
| [Get an Order of the Customer](/api/rest-api/shop/customer-orders/get-customer-order) | `GET /api/shop/customer-orders/{id}` | A single order with its detail. |

### Invoices

| Operation | Method & Path | Description |
|-----------|---------------|-------------|
| [List Invoices for the Authenticated Customer](/api/rest-api/shop/customer-invoices/get-customer-invoices) | `GET /api/shop/customer-invoices` | List the customer's invoices. |
| [Get an Invoice of the Customer](/api/rest-api/shop/customer-invoices/get-customer-invoice) | `GET /api/shop/customer-invoices/{id}` | A single invoice. |
| [Download Invoice PDF](/api/rest-api/shop/customer-invoices/download-customer-invoice-pdf) | `GET /api/shop/customer-invoices/{id}/pdf` | Download the invoice as a PDF. |

### Downloadable products

| Operation | Method & Path | Description |
|-----------|---------------|-------------|
| [List the Customer's Downloadable Products](/api/rest-api/shop/customer-downloadable-products/get-customer-downloadable-products) | `GET /api/shop/customer-downloadable-products` | List the customer's purchased downloads. |
| [Get a Downloadable-Product Purchase](/api/rest-api/shop/customer-downloadable-products/get-customer-downloadable-product) | `GET /api/shop/customer-downloadable-products/{id}` | A single downloadable purchase. |

### Reviews

| Operation | Method & Path | Description |
|-----------|---------------|-------------|
| [List Reviews Submitted by the Authenticated Customer](/api/rest-api/shop/customer-reviews/get-customer-reviews) | `GET /api/shop/customer-reviews` | List the reviews the customer has written. |
| [Get One of the Customer's Reviews](/api/rest-api/shop/customer-reviews/get-customer-review) | `GET /api/shop/customer-reviews/{id}` | A single review by the customer. |

### Sessions

| Operation | Method & Path | Description |
|-----------|---------------|-------------|
| [Refresh the Access Token](/api/rest-api/shop/customers/refresh-token) | `POST /api/shop/customer/refresh` | Exchange the refresh token for a new token pair. |
| [List the Signed-in Customer's Active Sessions](/api/rest-api/shop/customers/list-customer-sessions) | `GET /api/shop/customer/sessions` | List the customer's own active sessions. |
| [Revoke One of My Sessions](/api/rest-api/shop/customers/revoke-customer-session) | `DELETE /api/shop/customer/sessions/{id}` | End one of the customer's own sessions. |
| [Log Out of Every Session](/api/rest-api/shop/customers/logout-all-sessions) | `POST /api/shop/customer/logout-all` | End every session of the customer. |

Registration, login, social login, forgot-password, reset-password, account verification and the verification email need only the storefront key; every other Customer endpoint requires a customer access token — see [Authentication](/api/rest-api/authentication).
