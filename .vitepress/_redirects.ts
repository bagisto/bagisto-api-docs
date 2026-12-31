export const redirects = {
    '/api/rest-api/shop/customers/reset-password': '/api/rest-api/shop/customers/change-password',
    '/api/rest-api/shop/checkout/set-shipping-address': '/api/rest-api/shop/checkout/set-billing-address',
    '/api/rest-api/admin/customers/impersonate/': '/api/rest-api/admin/customers/api-sessions/',
    '/api/rest-api/admin/customers/impersonate/create': '/api/rest-api/admin/customers/api-sessions/',
    '/api/graphql-api/admin/customers/impersonate/': '/api/graphql-api/admin/customers/api-sessions/',
    '/api/graphql-api/admin/customers/impersonate/create': '/api/graphql-api/admin/customers/api-sessions/',
    '/api/recipes/': '/api/workflows/',
    '/api/recipes/build-a-storefront': '/api/workflows/shop/build-a-storefront',
    '/api/recipes/build-an-admin-dashboard': '/api/workflows/admin/build-an-admin-dashboard',
    '/api/recipes/admin-create-order-flow': '/api/workflows/admin/create-order-flow',
}

export function makeRedirectHtml(to: string) {
    return `<!DOCTYPE html>
<html>
  <head>
    <meta http-equiv="refresh" content="0; url=${to}" />
    <link rel="canonical" href="${to}" />
    <script>window.location.replace("${to}");</script>
  </head>
  <body>
    <p>Redirecting to <a href="${to}">${to}</a>…</p>
  </body>
</html>`
}