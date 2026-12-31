# Setup and Configuration

Install the Bagisto API package on an existing Bagisto store and confirm it answers. This page covers the install, what the installer changes in your application, and the handful of things to set afterwards. If the API is already running and you want to make your first call, go to [Authentication](./authentication).

This is **API v3.0.0-beta1**, which supports **Bagisto v2.5.0, v2.5.1, v2.5.2 and v2.5.3**. An older store has to be upgraded to one of those versions first.

## Requirements

| | |
|---|---|
| **Bagisto** | **v2.5.0, v2.5.1, v2.5.2 or v2.5.3** ([Bagisto installation guide](https://devdocs.bagisto.com/getting-started/installation)) |
| **PHP** | **8.4** or newer |
| **Composer** | 2.0 or newer |

Everything else the API needs — API Platform and the Symfony components it runs on — is declared by the package, so Composer resolves it for you. There is no separate API Platform install step.

### Supported Bagisto versions

The API has the same operations and fields on all four Bagisto versions. A few behaviours follow the Bagisto version underneath:

| Behaviour | v2.5.0 | v2.5.1 | v2.5.2 | v2.5.3 |
|---|---|---|---|---|
| Buy now | Replaces the basket | Separate cart | Separate cart | Separate cart |
| `storeConfig.addressAllowedCountries` | `[]` | `[]` | The channel's list | The channel's list |
| Purchased download limit counts | The order's invoiced quantity | The order item's | The order item's | The order item's |
| Image search uploads are stored in | `product-search/` | Dated folders in `search-images/` | Dated folders in `search-images/` | Dated folders in `search-images/` |

**Buy now on v2.5.0 works differently.** Bagisto v2.5.0 has no separate buy-now cart. The API deactivates the shopper's basket and puts the product in a new cart, so the basket is not kept for later. A guest receives a new `cartToken` in the response and has to use it from then on. On v2.5.1 and later the basket stays active, a guest receives a second `cartToken` for the buy-now checkout, and the original token still opens the basket.

Three more points apply across versions:

- A product attribute with the code `family` is left out of the product's serialized attributes on every version.
- The storefront and admin APIs answer `422` when an address's street lines taken together, or its name, company, email, city, state, country, postcode or phone, are longer than 255 characters. Bagisto v2.5.0's own admin panel does not check these lengths, so on v2.5.0 the admin API is stricter than the panel.
- The admin configuration schema endpoints (`/api/admin/configuration`, `/api/admin/configuration/slugs` and `/api/admin/configuration/menu`) report the configuration tree of the installed Bagisto, so slugs and fields differ between versions. A slug that only a newer version has answers `404` on an older one: `about.system_health` does so on v2.5.0 and v2.5.1. Read the slugs from the store you are connected to instead of hard-coding them.

## Install

Two commands, from the root of the store:

```bash
composer require bagisto/bagisto-api:3.0.0-beta1

php artisan bagisto-api-platform:install
```

`3.0.0-beta1` is a pre-release, so name the version. A plain `composer require bagisto/bagisto-api` does not install a pre-release when the store's `minimum-stability` is `stable`.

The API answers as soon as the installer finishes. No cache command is needed afterwards — the installer clears and re-warms the caches itself.

Upgrading from the 2.4 line rather than installing fresh? Read [`UPGRADE.md`](https://github.com/bagisto/bagisto-api/blob/main/UPGRADE.md) in the package first. The admin credential model and most endpoint paths changed, and 2.4 clients stop working at the upgrade.

### Upgrading From the 2.4 Line

The full list of changes is in [`UPGRADE.md`](https://github.com/bagisto/bagisto-api/blob/main/UPGRADE.md). Three things need action on a store that already ran the 2.4 API:

1. **Every signed-in customer has to log in again.** Customers no longer use Sanctum tokens. The installer's migration deletes the customers' rows from `personal_access_tokens`, so each customer receives an `accessToken` and a `refreshToken` on the next login. See [Authentication](/api/authentication).
2. **Admin credentials change.** Integration tokens stop working at the upgrade. An app a person signs in to uses `POST /api/admin/auth/login`. A server integration uses an API token from **Settings → API Tokens**. See [Admin Authentication](/api/rest-api/admin/authentication).
3. **Review every custom admin role.** Most admin read endpoints used to check only that a token was valid. They now need the same permission as the matching admin screen, and roles that held `integration.*` permissions need `settings.api.audit`, `settings.api.tokens` and `settings.api.sessions` instead.

Files an admin attached to an RMA message through the API before the upgrade were saved on the public disk under `rma-conversation/`. They keep working: `GET /api/admin/rma/messages/{id}/attachment` reads the private disk first and falls back to the default one. New uploads go to the private disk under `rmas/{rma id}/conversations/{message id}/`. To stop serving the old files publicly, move the folder to the private disk in a maintenance window:

```bash
mkdir -p storage/app/private
mv storage/app/public/rma-conversation storage/app/private/
```

The stored paths stay valid, so no database change is needed. On a store whose disks are not local, such as S3, copy the `rma-conversation/` prefix to the private disk and delete the public copies.

### What the Installer Does

Worth knowing, because the installer writes to your application as well as to its own package:

- **Publishes** the configuration (`config/api-platform.php`, `config/graphql-auth.php`, `config/storefront.php`), the admin assets and the GraphQL playground assets. An existing `config/api-platform.php` is **overwritten** — keep a copy if you have customised it.
- **Registers the API Platform providers** in `bootstrap/app.php`, and adds the package's own service provider to `bootstrap/providers.php` only when Composer package discovery has not already registered it.
- **Makes core's `packages/Webkul/Core/src/Eloquent/TranslatableModel.php` abstract**, which the API's resource metadata requires.
- **Runs the migrations** (`php artisan migrate --force`), creating the storefront key, cart token, admin session, admin API token and customer session tables.
- **Creates a storefront key** and writes the `STOREFRONT_*` settings to `.env` (see below).
- **Creates the ES256 key pair** that signs admin and customer tokens, under `storage/app/private/bagisto-api/jwt/`.
- **Clears and re-caches** the configuration and routes (`optimize:clear`, then `optimize`).

It is safe to re-run on a store that already has the API; it skips what is already in place.

::: warning More than one application server
The JWT key pair is created per server. Every node has to sign with the *same* pair, or a token issued by one node fails on another. Supply the keys through the environment instead — see [Authentication → Signing Keys](./authentication#signing-keys).
:::

### Environment Values the Installer Writes

```dotenv
STOREFRONT_DEFAULT_RATE_LIMIT=100
STOREFRONT_CACHE_TTL=60
STOREFRONT_KEY_PREFIX=storefront_key_
STOREFRONT_PLAYGROUND_KEY=pk_storefront_xxxxxxxxxxxxx
API_PLAYGROUND_AUTO_INJECT_STOREFRONT_KEY=false
```

`STOREFRONT_PLAYGROUND_KEY` holds the key the installer generated — the one to paste into Postman or a first `curl`. Leave `API_PLAYGROUND_AUTO_INJECT_STOREFRONT_KEY` off on anything publicly reachable: switching it on makes the playground send that key for every visitor, which publishes it.

After changing any of these, run `php artisan optimize` again so the cached configuration picks them up.

## After Installing

### Run the Scheduler

The package registers its own maintenance commands — pruning expired refresh tokens, ended sessions, audit history and abandoned uploads — but Laravel's scheduler has to be running for any of them to fire. If the store does not already have the cron entry:

```
* * * * * cd /path/to/bagisto && php artisan schedule:run >> /dev/null 2>&1
```

The maintenance commands the scheduler runs:

| Command | Runs | What it deletes |
|---------|------|-----------------|
| `bagisto-api:prune-admin-tokens` | Hourly | Expired admin refresh tokens and two-factor challenges, long-ended admin sessions, and signing keys nothing uses any more |
| `bagisto-api:prune-customer-tokens` | Hourly | Expired customer refresh tokens and long-ended customer sessions |
| `bagisto-api:prune-audits` | Daily | Admin API audit rows older than the retention set under **Configuration → API → Admin Authentication** |
| `bagisto-api:prune-cart-uploads` | Every two hours | Abandoned customizable-option file uploads |

You can run any of them by hand. Without the scheduler, expired refresh tokens, ended sessions and audit rows are never deleted.

To rebuild only the API Platform metadata cache after an endpoint change, run `php artisan bagisto-api-platform:warm-cache`. `bagisto-api-platform:optimize` does this as part of a full deploy.

### Run a Queue Worker for Request Logs

API request logging is on and **asynchronous** by default, dispatching to the `api-logs` queue. Without a worker consuming that queue, no request log is written. Either run one, or turn the async hand-off off:

```dotenv
API_LOG_ASYNC=false
```

### Create Your Credentials

| Credential | How to get one |
|---|---|
| **Storefront key** — every storefront request | `php artisan bagisto-api:generate-key --name="Web Storefront"`, or use the one the installer wrote to `.env`. See [Storefront Key Management](./storefront-api-key-management-guide). |
| **Admin access token** — an app someone signs in to | Sign in with the admin login endpoint; see [Authentication](./authentication#_3-admin-apis). |
| **Admin API token** — a server integration | *Settings → API Tokens* in the admin panel, or `php artisan bagisto-api:api-token:create --admin=<id\|email> --name=ERP --domain=erp.example.com`. |

Full detail on all of them: [Authentication](./authentication).

## Access Points

| What | URL |
|---|---|
| API landing page | `https://your-domain.com/api` |
| REST reference, storefront (Swagger UI) | `https://your-domain.com/api/shop` |
| REST reference, admin (Swagger UI) | `https://your-domain.com/api/admin` |
| OpenAPI document, storefront | `https://your-domain.com/api/shop/docs` |
| OpenAPI document, admin | `https://your-domain.com/api/admin/docs` |
| GraphQL endpoint, storefront | `POST https://your-domain.com/api/graphql` |
| GraphQL endpoint, admin | `POST https://your-domain.com/api/admin/graphql` |
| GraphQL playground, storefront | `https://your-domain.com/api/graphiql` |
| GraphQL playground, admin | `https://your-domain.com/api/admin/graphiql` |

Two asymmetries catch people out. The **storefront** playground sits at `/api/graphiql`, not under `/api/shop`. And the `…/docs` URLs return the raw OpenAPI document for tooling; the browsable reference is `/api/shop` and `/api/admin` themselves.

A live copy of all of these runs at [api-demo.bagisto.com](https://api-demo.bagisto.com/api).

## Verify the Install

```bash
curl -X GET "https://your-domain.com/api/shop/products?per_page=1" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx"
```

A `200` with a product array means the routes, the storefront key and the database are all wired. A `401` with `missing_key` means the route is live but the header did not arrive. A `404` means the routes are not registered — see below.

## Exporting the Schema

To hand the API to Postman, a code generator or a mock server without calling a live store:

```bash
php artisan bagisto-api-platform:export-schema
```

It writes `openapi-shop.json`, `openapi-admin.json`, `shop.graphql`, `admin.graphql` and the two GraphQL operation indexes into the package's `schema/generated/`. Add `--path=<dir>` to write elsewhere, or `--transport=rest|graphql` to limit it to one transport.

Ready-made Postman collections ship with the package under `collections/`, and are published to the [Bagisto workspace](https://www.postman.com/bagisto-apis/bagistoapi).

## Troubleshooting

### 404 on Every Endpoint

The routes are not registered. In order:

```bash
composer dump-autoload
php artisan optimize:clear
php artisan bagisto-api-platform:optimize
```

Then confirm the API Platform providers are present in `bootstrap/app.php` — the installer adds a `->withProviders([...])` call listing `ApiPlatformProvider`, `ApiPlatformDeferredProvider` and `ApiPlatformEventProvider` — and that `APP_URL` in `.env` matches the domain you are calling.

### Provider Not Found

**Error:** `Class 'Webkul\BagistoApi\Providers\BagistoApiServiceProvider' not found`

```bash
composer dump-autoload
php artisan optimize:clear
```

If the package sits in `packages/Webkul/BagistoApi/` rather than in `vendor/`, the PSR-4 root `Webkul\BagistoApi\` has to point at that directory in the application's own `composer.json`.

### 429 Too Many Requests

Limits are **per credential**, not one global setting:

- **Storefront key** — each key carries its own per-minute limit, counted per key *and* per client IP. Set it when generating the key (default 100/min, maximum 5000):
  ```bash
  php artisan bagisto-api:generate-key --name="High-Traffic App" --rate-limit=1000
  ```
  See [Storefront Key Management](./storefront-api-key-management-guide) and [Rate Limiting](./rate-limiting).
- **Admin API** — per admin for sign-in sessions, per token for API tokens, under *Configuration → API → Admin Authentication*.
- **Customer API** — under *Configuration → API → Customer Authentication*.

Because a storefront key's limit is also counted per client IP, configure the application's trusted proxies; otherwise every request appears to come from the load balancer and shares one bucket.

### CORS Errors in the Browser

1. Check the allowed origins in `config/cors.php`.
2. Confirm `supports_credentials` matches how your client sends the token.
3. Remember a CORS failure is a *browser* verdict — the same request succeeding from `curl` tells you nothing about it.

### Slow Whole-Spec Pages

If the REST reference pages or GraphQL introspection crawl, check `APP_DEBUG`. With debug on, resource metadata is rebuilt per request and those pages rebuild every resource on each load. Set `APP_DEBUG=false` and run `php artisan bagisto-api-platform:optimize`.

## Keeping It Fast

Run this after every deploy, package update, or change to an endpoint. It clears the stale caches, rebuilds the config and route caches, and pre-warms the API Platform metadata cache:

```bash
php artisan bagisto-api-platform:optimize
```

It fails loudly when the route cache could not be written, so a broken deploy does not quietly fall back to rebuilding routes on every request. To clear the metadata cache alone, use `php artisan bagisto-api-platform:clear-cache`.

## What's Next?

- 🔐 [Authentication](./authentication) — the credentials each surface needs
- 🔗 [REST API Guide](./rest-api/introduction) — the REST surface
- ⚡ [GraphQL API Guide](./graphql-api/introduction) — the GraphQL surface
- 🔑 [Storefront Key Management](./storefront-api-key-management-guide) — generate, rotate and revoke keys
- 🧭 [Workflows](./workflows/) — ordered call sequences for real tasks
