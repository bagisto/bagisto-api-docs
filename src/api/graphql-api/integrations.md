# Integration Guides

Language and framework examples for the Bagisto **GraphQL** API. Every example targets the shop endpoint and carries the required headers.

- **Endpoint:** `POST https://your-domain.com/api/graphql`
- **Required on every request:** `Content-Type: application/json` and `X-STOREFRONT-KEY: <your key>`.
- **Customer operations** additionally send `Authorization: Bearer <accessToken>`. See [Authentication](/api/graphql-api/authentication).

Four shapes are worth knowing before you copy an example:

- **The product list is a connection.** `products(first: N)` selects through `edges { node { … } }`, and pages with `after: <endCursor>` — see [Pagination](/api/graphql-api/pagination). It accepts `channel` and `locale` arguments, or you can set them once per request with the `X-Channel` / `X-Locale` headers.
- **`customerProfile` returns the customer's fields directly** — there is no `customer { … }` wrapper to select through, and it takes no arguments: the profile is the one the bearer token belongs to.
- **`product(id:)` takes an `ID`, not an `Int`.** Declare the variable `$id: ID!`; an `Int!` variable is rejected before the query runs.
- **A mutation answers under the resource key of its name,** not under the operation name: `createCustomerSession` answers under `customerSession`, `createCart` under `cart`. Select **result fields**, not `id` — see [Identifiers](/api/graphql-api/identifiers).

Sign-in is `createCustomerSession`, and it returns **two** credentials:

| Field | What it is | Lifetime |
|---|---|---|
| `accessToken` | the bearer token every customer operation sends | 15 minutes by default |
| `refreshToken` | exchanged at `refreshCustomerSession` for a new pair | 30 days by default, **single use** |

`token` repeats `accessToken` for one release — select `accessToken`. There is no long-lived
customer token any more, so every client below stores the pair and refreshes it; presenting a refresh
token twice revokes the whole session, so refresh from one place at a time.

## JavaScript / Node.js

### Using Fetch API

```javascript
const API_URL = 'https://your-domain.com/api/graphql';
const STOREFRONT_KEY = 'pk_storefront_xxxxxxxxxxxxx';

async function gql(query, variables = {}, token = null) {
  const headers = {
    'Content-Type': 'application/json',
    'X-STOREFRONT-KEY': STOREFRONT_KEY,
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(API_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
  return json.data;
}

// Public — list products
async function getProducts() {
  const query = `
    query GetProducts($first: Int!) {
      products(first: $first) {
        edges { node { id name sku } }
        pageInfo { hasNextPage endCursor }
      }
    }
  `;
  const data = await gql(query, { first: 10 });
  return data.products;
}

// Sign in — returns the access and refresh token pair
async function login(email, password) {
  const mutation = `
    mutation CreateCustomerSession($email: String!, $password: String!) {
      createCustomerSession(input: { email: $email, password: $password }) {
        customerSession {
          accessToken
          expiresIn
          refreshToken
          refreshTokenExpiresAt
          success
          message
        }
      }
    }
  `;
  const data = await gql(mutation, { email, password });
  return data.createCustomerSession.customerSession;
}

// Authenticated — customer profile
async function getCustomerProfile(accessToken) {
  const query = `
    query GetCustomerProfile {
      customerProfile {
        _id
        firstName
        lastName
        email
        phone
      }
    }
  `;
  const data = await gql(query, {}, accessToken);
  return data.customerProfile;
}
```

### Refreshing the Access Token

A refresh token is single use, so two concurrent refreshes present the same token twice and the
server revokes the session. Funnel every refresh through one promise:

```javascript
let accessToken = null;
let accessTokenExpiresAt = 0;
let refreshToken = null;
let refreshInFlight = null;

const REFRESH = `
  mutation RefreshCustomerSession($refreshToken: String!) {
    refreshCustomerSession(input: { refreshToken: $refreshToken }) {
      customerSession {
        accessToken
        expiresIn
        refreshToken
        refreshTokenExpiresAt
      }
    }
  }
`;

function storeSession(session) {
  accessToken = session.accessToken;
  accessTokenExpiresAt = Date.now() + session.expiresIn * 1000;
  refreshToken = session.refreshToken;
}

async function getAccessToken() {
  if (accessToken && Date.now() < accessTokenExpiresAt - 30_000) {
    return accessToken;
  }

  refreshInFlight ??= gql(REFRESH, { refreshToken })
    .then(({ refreshCustomerSession }) => {
      storeSession(refreshCustomerSession.customerSession);
      return accessToken;
    })
    .finally(() => {
      refreshInFlight = null;
    });

  return refreshInFlight;
}
```

`refreshCustomerSession` needs the storefront key only — no bearer token. If it fails with
`refresh_token_invalid`, discard both tokens and sign the customer in again rather than retrying.

### Using Apollo Client (React)

```bash
npm install @apollo/client graphql
```

```javascript
import { ApolloClient, InMemoryCache, HttpLink, gql } from '@apollo/client';

const client = new ApolloClient({
  link: new HttpLink({
    uri: 'https://your-domain.com/api/graphql',
    headers: {
      'X-STOREFRONT-KEY': 'pk_storefront_xxxxxxxxxxxxx',
      // add after login:
      // Authorization: `Bearer ${token}`,
    },
  }),
  cache: new InMemoryCache(),
});

const PRODUCTS_QUERY = gql`
  query GetProducts($first: Int!) {
    products(first: $first) {
      edges { node { id name sku } }
      pageInfo { hasNextPage endCursor }
    }
  }
`;

const { data } = await client.query({ query: PRODUCTS_QUERY, variables: { first: 20 } });
```

### Using graphql-request

```bash
npm install graphql-request
```

```javascript
import { GraphQLClient, gql } from 'graphql-request';

const client = new GraphQLClient('https://your-domain.com/api/graphql', {
  headers: {
    'X-STOREFRONT-KEY': 'pk_storefront_xxxxxxxxxxxxx',
    // Authorization: `Bearer ${token}`,  // customer operations
  },
});

const query = gql`
  query GetProduct($id: ID!) {
    product(id: $id) { id _id name sku }
  }
`;

const data = await client.request(query, { id: '1' });
```

### Next.js

```typescript
// lib/graphql.ts
export async function gql(query: string, variables = {}, token?: string) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-STOREFRONT-KEY': process.env.STOREFRONT_KEY!,
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch('https://your-domain.com/api/graphql', {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
  return json.data;
}
```

## Python

### Using requests

```python
import requests

API_URL = "https://your-domain.com/api/graphql"
STOREFRONT_KEY = "pk_storefront_xxxxxxxxxxxxx"

def gql(query, variables=None, token=None):
    headers = {
        "Content-Type": "application/json",
        "X-STOREFRONT-KEY": STOREFRONT_KEY,
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"

    res = requests.post(API_URL, json={"query": query, "variables": variables or {}}, headers=headers)
    body = res.json()
    if body.get("errors"):
        raise Exception(body["errors"][0]["message"])
    return body["data"]

def get_products():
    query = """
    query GetProducts($first: Int!) {
      products(first: $first) {
        edges { node { id name sku } }
        pageInfo { hasNextPage endCursor }
      }
    }
    """
    return gql(query, {"first": 10})["products"]

def login(email, password):
    mutation = """
    mutation CreateCustomerSession($email: String!, $password: String!) {
      createCustomerSession(input: { email: $email, password: $password }) {
        customerSession {
          accessToken
          expiresIn
          refreshToken
          refreshTokenExpiresAt
          success
          message
        }
      }
    }
    """
    data = gql(mutation, {"email": email, "password": password})
    return data["createCustomerSession"]["customerSession"]

def refresh(refresh_token):
    mutation = """
    mutation RefreshCustomerSession($refreshToken: String!) {
      refreshCustomerSession(input: { refreshToken: $refreshToken }) {
        customerSession { accessToken expiresIn refreshToken refreshTokenExpiresAt }
      }
    }
    """
    data = gql(mutation, {"refreshToken": refresh_token})
    return data["refreshCustomerSession"]["customerSession"]

def get_customer_profile(access_token):
    query = """
    query GetCustomerProfile {
      customerProfile { _id firstName lastName email phone }
    }
    """
    return gql(query, token=access_token)["customerProfile"]
```

Guard `refresh` with a lock if more than one thread or worker can call it — the refresh token is
single use, and presenting it twice revokes the session.

### Using gql

```bash
pip install "gql[requests]"
```

```python
from gql import Client, gql as parse
from gql.transport.requests import RequestsHTTPTransport

transport = RequestsHTTPTransport(
    url="https://your-domain.com/api/graphql",
    headers={"X-STOREFRONT-KEY": "pk_storefront_xxxxxxxxxxxxx"},
)
client = Client(transport=transport, fetch_schema_from_transport=False)

query = parse("""
    query GetProducts($first: Int!) {
      products(first: $first) { edges { node { id name sku } } }
    }
""")

print(client.execute(query, variable_values={"first": 10}))
```

## PHP

### Using cURL

```php
<?php

class BagistoGraphQL
{
    private string $url;
    private string $storefrontKey;
    private ?string $token;

    public function __construct(string $url, string $storefrontKey, ?string $token = null)
    {
        $this->url = $url;
        $this->storefrontKey = $storefrontKey;
        $this->token = $token;
    }

    public function query(string $query, array $variables = []): array
    {
        $headers = [
            'Content-Type: application/json',
            'X-STOREFRONT-KEY: ' . $this->storefrontKey,
        ];
        if ($this->token) {
            $headers[] = 'Authorization: Bearer ' . $this->token;
        }

        $ch = curl_init($this->url);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode(['query' => $query, 'variables' => $variables]));
        curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

        $body = json_decode(curl_exec($ch), true);
        curl_close($ch);

        if (! empty($body['errors'])) {
            throw new Exception($body['errors'][0]['message']);
        }
        return $body['data'];
    }

    public function getProducts(): array
    {
        return $this->query('
            query { products(first: 10) { edges { node { id name sku } } } }
        ')['products'];
    }
}

$client = new BagistoGraphQL('https://your-domain.com/api/graphql', 'pk_storefront_xxxxxxxxxxxxx');
print_r($client->getProducts());
```

### Using Laravel HTTP Client

```php
<?php

use Illuminate\Support\Facades\Http;

class BagistoService
{
    private string $url = 'https://your-domain.com/api/graphql';
    private string $key = 'pk_storefront_xxxxxxxxxxxxx';

    private function gql(string $query, array $variables = [], ?string $token = null): array
    {
        $request = Http::withHeaders(['X-STOREFRONT-KEY' => $this->key]);
        if ($token) {
            $request = $request->withToken($token);
        }

        $body = $request->post($this->url, ['query' => $query, 'variables' => $variables])->json();
        if (! empty($body['errors'])) {
            throw new Exception($body['errors'][0]['message']);
        }
        return $body['data'];
    }

    public function getProducts(): array
    {
        return $this->gql('query { products(first: 20) { edges { node { id name sku } } } }')['products'];
    }

    /**
     * Sign a customer in and return the access and refresh token pair.
     */
    public function login(string $email, string $password): array
    {
        $data = $this->gql('
            mutation CreateCustomerSession($email: String!, $password: String!) {
                createCustomerSession(input: { email: $email, password: $password }) {
                    customerSession { accessToken expiresIn refreshToken refreshTokenExpiresAt }
                }
            }
        ', ['email' => $email, 'password' => $password]);

        return $data['createCustomerSession']['customerSession'];
    }

    /**
     * Exchange a refresh token for a new pair; the old one is spent by this call.
     */
    public function refresh(string $refreshToken): array
    {
        $data = $this->gql('
            mutation RefreshCustomerSession($refreshToken: String!) {
                refreshCustomerSession(input: { refreshToken: $refreshToken }) {
                    customerSession { accessToken expiresIn refreshToken refreshTokenExpiresAt }
                }
            }
        ', ['refreshToken' => $refreshToken]);

        return $data['refreshCustomerSession']['customerSession'];
    }

    /**
     * The signed-in customer's own orders.
     */
    public function getCustomerOrders(string $accessToken): array
    {
        return $this->gql('
            query GetCustomerOrders { customerOrders(first: 20) { edges { node { _id incrementId status grandTotal } } } }
        ', [], $accessToken)['customerOrders'];
    }
}
```

## Ruby

### Using Net::HTTP

```ruby
require 'net/http'
require 'json'
require 'uri'

class BagistoClient
  def initialize(url, storefront_key, token = nil)
    @uri = URI(url)
    @storefront_key = storefront_key
    @token = token
  end

  def query(query_string, variables = {})
    http = Net::HTTP.new(@uri.host, @uri.port)
    http.use_ssl = @uri.scheme == 'https'

    request = Net::HTTP::Post.new(@uri.path)
    request['Content-Type'] = 'application/json'
    request['X-STOREFRONT-KEY'] = @storefront_key
    request['Authorization'] = "Bearer #{@token}" if @token
    request.body = { query: query_string, variables: variables }.to_json

    body = JSON.parse(http.request(request).body)
    raise body['errors'][0]['message'] if body['errors']
    body['data']
  end

  def get_products
    query('query { products(first: 10) { edges { node { id name sku } } } }')['products']
  end

  def login(email, password)
    data = query(
      'mutation CreateCustomerSession($email: String!, $password: String!) {
         createCustomerSession(input: { email: $email, password: $password }) {
           customerSession { accessToken expiresIn refreshToken refreshTokenExpiresAt }
         }
       }',
      { email: email, password: password }
    )
    data['createCustomerSession']['customerSession']
  end

  def refresh(refresh_token)
    data = query(
      'mutation RefreshCustomerSession($refreshToken: String!) {
         refreshCustomerSession(input: { refreshToken: $refreshToken }) {
           customerSession { accessToken expiresIn refreshToken refreshTokenExpiresAt }
         }
       }',
      { refreshToken: refresh_token }
    )
    data['refreshCustomerSession']['customerSession']
  end
end

client = BagistoClient.new('https://your-domain.com/api/graphql', 'pk_storefront_xxxxxxxxxxxxx')
puts client.get_products
```

## Go

```go
package main

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
)

const (
	apiURL        = "https://your-domain.com/api/graphql"
	storefrontKey = "pk_storefront_xxxxxxxxxxxxx"
)

func gql(query string, variables map[string]interface{}, token string) (map[string]interface{}, error) {
	payload, _ := json.Marshal(map[string]interface{}{"query": query, "variables": variables})

	req, _ := http.NewRequest("POST", apiURL, bytes.NewReader(payload))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-STOREFRONT-KEY", storefrontKey)
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(resp.Body)
	var out struct {
		Data   map[string]interface{}   `json:"data"`
		Errors []struct{ Message string } `json:"errors"`
	}
	json.Unmarshal(body, &out)
	if len(out.Errors) > 0 {
		return nil, errors.New(out.Errors[0].Message)
	}
	return out.Data, nil
}

func main() {
	data, err := gql(`query { products(first: 10) { edges { node { id name sku } } } }`, nil, "")
	if err != nil {
		fmt.Println("Error:", err)
		return
	}
	fmt.Println(data["products"])
}
```

## Java

### Using OkHttp

```java
import okhttp3.*;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import java.util.Map;

public class BagistoGraphQLClient {
    private final String apiUrl;
    private final String storefrontKey;
    private final String token;
    private final OkHttpClient client = new OkHttpClient();
    private final Gson gson = new Gson();

    public BagistoGraphQLClient(String apiUrl, String storefrontKey, String token) {
        this.apiUrl = apiUrl;
        this.storefrontKey = storefrontKey;
        this.token = token;
    }

    public String query(String graphqlQuery, Map<String, Object> variables) throws Exception {
        JsonObject payload = new JsonObject();
        payload.addProperty("query", graphqlQuery);
        payload.add("variables", gson.toJsonTree(variables));

        Request.Builder builder = new Request.Builder()
            .url(apiUrl)
            .post(RequestBody.create(payload.toString(), MediaType.parse("application/json")))
            .addHeader("Content-Type", "application/json")
            .addHeader("X-STOREFRONT-KEY", storefrontKey);

        if (token != null && !token.isEmpty()) {
            builder.addHeader("Authorization", "Bearer " + token);
        }

        try (Response response = client.newCall(builder.build()).execute()) {
            return response.body().string();
        }
    }

    public static void main(String[] args) throws Exception {
        BagistoGraphQLClient client = new BagistoGraphQLClient(
            "https://your-domain.com/api/graphql",
            "pk_storefront_xxxxxxxxxxxxx",
            null
        );
        System.out.println(client.query(
            "query { products(first: 10) { edges { node { id name sku } } } }", Map.of()));
    }
}
```

## cURL

```bash
# Public — list products
curl -X POST https://your-domain.com/api/graphql \
  -H "Content-Type: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx" \
  -d '{"query":"query { products(first: 10) { edges { node { id name sku } } } }"}'

# Sign in — returns the access and refresh token pair
curl -X POST https://your-domain.com/api/graphql \
  -H "Content-Type: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx" \
  -d '{"query":"mutation CreateCustomerSession { createCustomerSession(input: { email: \"user@example.com\", password: \"password\" }) { customerSession { accessToken expiresIn refreshToken } } }"}'

# Authenticated — customer profile
curl -X POST https://your-domain.com/api/graphql \
  -H "Content-Type: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{"query":"query GetCustomerProfile { customerProfile { _id firstName lastName email } }"}'

# Refresh — storefront key only, no bearer token
curl -X POST https://your-domain.com/api/graphql \
  -H "Content-Type: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx" \
  -d '{"query":"mutation RefreshCustomerSession { refreshCustomerSession(input: { refreshToken: \"88|7c1f4e2a9b...\" }) { customerSession { accessToken expiresIn refreshToken } } }"}'
```

## Best Practices

- **Always send `X-STOREFRONT-KEY`.** Every shop GraphQL operation needs it except introspection; without it the request is rejected before the query runs.
- **Check `errors[]` first.** GraphQL returns HTTP `200` for most failures — the reason is in the top-level `errors` array with `data` null. Branch on `extensions.code`, not on the message text. See [Status Codes](/api/errors).
- **Send `accessToken` as the Bearer, and refresh it.** It lasts 15 minutes by default. On `access_token_expired`, call `refreshCustomerSession` once — **single-flight** — and retry; on `refresh_token_invalid`, sign the customer in again.
- **A refused sign-in is an HTTP error**, not a `success: false` body: `401 invalid_credentials`, `403 account_inactive`, `403 account_unverified` or `429 too_many_login_attempts`. Social sign-in is the exception and still answers `201` with `success: false`.
- **Registration may not sign the customer in.** With email verification switched on, the registration response carries a null token and a message asking the customer to verify, so do not assume a usable token straight after registering.
- **Paginate with cursors.** Page forward with `first` + `after: <endCursor>` until `pageInfo.hasNextPage` is `false`, and remember that an over-large `first` is silently reduced. See [Pagination](/api/graphql-api/pagination).
- **Select result fields on action mutations,** never `id` — see [Identifiers](/api/graphql-api/identifiers).
- **Rate limiting.** 100 requests a minute per key and client IP by default. Back off using `Retry-After` on a `429`. See [Rate Limiting](/api/rate-limiting).

## Related Documentation

- [Integration Guides (REST)](/api/rest-api/integrations) — the same languages against `/api/shop/*`
- [Introduction](/api/graphql-api/introduction) — endpoints, headers and limits
- [Authentication](/api/graphql-api/authentication)
- [Best Practices](/api/graphql-api/best-practices)
- [Status Codes](/api/errors)
- [Pagination](/api/graphql-api/pagination)
- [Identifiers (`id` vs `_id`)](/api/graphql-api/identifiers)
