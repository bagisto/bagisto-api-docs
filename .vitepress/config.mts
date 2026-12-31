import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'
import { redirects, makeRedirectHtml } from './_redirects'
// @ts-ignore
import fs from 'fs'
// @ts-ignore
import path from 'path'
import { loadEnv } from 'vite'

export default defineConfig(({ command, mode }) => {
  // Load env variables
  const env = loadEnv(mode, process.cwd(), '')

  return withMermaid({
  mermaid: {
    flowchart: { htmlLabels: false, useMaxWidth: false },
  },
  ignoreDeadLinks: true,
  lang: 'en-US',
  title: "Bagisto",
  description: "Bagisto Developer Documentation",
  
  vite: {
    server: {
      host: '0.0.0.0'
    },
    resolve: {
      alias: [
        {
          // Override VitePress's sidebar item to lift the depth-5 nesting cap
          // (deep menus like Marketing > Promotions > Catalog Rules > items).
          // Matches the relative `./VPSidebarItem.vue` import in VPSidebar.vue.
          find: /^.*\/VPSidebarItem\.vue$/,
          replacement: path.resolve(process.cwd(), '.vitepress/theme/components/VPSidebarItem.vue')
        }
      ]
    },
    define: {
      'import.meta.env.VITE_REST_API_URL': JSON.stringify(env.VITE_REST_API_URL),
      'import.meta.env.VITE_GRAPHQL_API_URL': JSON.stringify(env.VITE_GRAPHQL_API_URL)
    }
  },

  srcDir: './src',

  themeConfig: {
    siteTitle: false,

    logo: {
      light: '/logo.png',
      dark: '/logo-dark.png',
    },

    nav: [
      { text: 'Dev Docs', link: 'https://devdocs.bagisto.com/' },
      { text: 'User Guide', link: 'https://docs.bagisto.com/' },
      { text: 'Extensions', link: 'https://bagisto.com/en/extensions/' },
      { text: 'Community Forum', link: 'https://forums.bagisto.com/' },
      { text: 'Contact Us', link: 'https://bagisto.com/en/contacts/' }
    ],

    editLink: {
      pattern: 'https://github.com/bagisto/bagisto-api-docs/edit/master/src/:path',
      text: 'Help us improve this page on Github.'
    },

    lastUpdated: {
      text: 'Last Updated',
      formatOptions: {
        dateStyle: 'full'
      }
    },

    sidebar: [
          {
            text: 'Getting Started',
            collapsed: false,
            items: [
              { text: 'Introduction', link: '/api/introduction' },
              { text: 'Setup and Configuration', link: '/api/setup' },
              { text: 'API Authentication Guide', link: '/api/authentication' },
              { text: 'Storefront API Key Management Guide', link: '/api/storefront-api-key-management-guide' },
            ],
          },
          {
            text: 'Core Concepts',
            collapsed: false,
            items: [
              { text: 'Rate Limiting', link: '/api/rate-limiting' },
              { text: 'Status Codes', link: '/api/errors' },
              { text: 'Pagination', link: '/api/pagination' },
              { text: 'Sorting', link: '/api/sorting' },
              { text: 'Integration Guides', link: '/api/integrations' },
              { text: 'Testing & Debugging', link: '/api/testing-debugging' },
            ],
          },
          {
            text: 'Build with AI',
            collapsed: true,
            items: [
              { text: 'Build with AI', link: '/api/build-with-ai/' },
              { text: 'Agent Skills', link: '/api/build-with-ai/agent-skills' },
              { text: 'MCP Server', link: '/api/build-with-ai/mcp-server' },
            ],
          },
          {
            text: 'For Developers',
            collapsed: true,
            items: [
              { text: 'For Developers', link: '/api/for-developers/' },
              { text: 'Register Your Package', link: '/api/for-developers/register-your-package' },
              { text: 'Build an Endpoint', link: '/api/for-developers/build-an-endpoint' },
              { text: 'Write Endpoints', link: '/api/for-developers/write-endpoints' },
              { text: 'Conventions', link: '/api/for-developers/conventions' },
              { text: 'Test & Ship', link: '/api/for-developers/test-and-ship' },
            ],
          },
          {
            text: 'Workflows',
            collapsed: true,
            items: [
              { text: 'Workflows', link: '/api/workflows/' },
              {
                text: 'Shop',
                collapsed: true,
                link: '/api/workflows/shop/',
                items: [
                  { text: 'Shop Workflows', link: '/api/workflows/shop/' },
                  { text: 'Build a Storefront', link: '/api/workflows/shop/build-a-storefront' },
                  { text: 'Browse & Filter Catalog (Shop)', link: '/api/workflows/shop/browse-and-filter-catalog' },
                  { text: 'Cart Workflow (Shop)', link: '/api/workflows/shop/cart' },
                  { text: 'Checkout Workflow (Shop)', link: '/api/workflows/shop/checkout' },
                  { text: 'Customer Account (Shop)', link: '/api/workflows/shop/customer-account' },
                  { text: 'Returns / RMA (Shop)', link: '/api/workflows/shop/returns-rma' },
                  { text: 'EU Withdrawal (Shop)', link: '/api/workflows/shop/eu-withdrawal' },
                  { text: 'GDPR Requests (Shop)', link: '/api/workflows/shop/gdpr' },
                ],
              },
              {
                text: 'Admin',
                collapsed: true,
                link: '/api/workflows/admin/',
                items: [
                  { text: 'Admin Workflows', link: '/api/workflows/admin/' },
                  { text: 'Build an Admin Dashboard', link: '/api/workflows/admin/build-an-admin-dashboard' },
                  { text: 'Admin Create-Order Flow', link: '/api/workflows/admin/create-order-flow' },
                  { text: 'Product Management (Admin)', link: '/api/workflows/admin/product-management' },
                  { text: 'Order Fulfillment Actions (Admin)', link: '/api/workflows/admin/order-fulfillment-actions' },
                  { text: 'Customers — Sessions and GDPR (Admin)', link: '/api/workflows/admin/customers' },
                  { text: 'Returns / RMA (Admin)', link: '/api/workflows/admin/returns-rma' },
                  { text: 'EU Withdrawal (Admin)', link: '/api/workflows/admin/eu-withdrawal' },
                  { text: 'Marketing (Admin)', link: '/api/workflows/admin/marketing' },
                  { text: 'Configuration (Admin)', link: '/api/workflows/admin/configuration' },
                ],
              },
              {
                text: 'Customization',
                collapsed: true,
                link: '/api/workflows/customization/',
                items: [
                  { text: 'Customization', link: '/api/workflows/customization/' },
                  { text: 'Folder Structure', link: '/api/workflows/customization/folder-structure' },
                  { text: 'Testing', link: '/api/workflows/customization/testing' },
                ],
              },
            ],
          },
          {
            text: 'GraphQL API',
            collapsed: true,
            items: [
              { text: 'GraphQL API Introduction', link: '/api/graphql-api/introduction' },
              { text: 'Authentication (GraphQL)', link: '/api/graphql-api/authentication' },
              {
                text: 'Shop API',
                collapsed: true,
                items: [
                      { text: 'Shop API Reference', link: '/api/graphql-api/shop-api' },
                      {
                        text: 'Locales',
                        collapsed: true,
                        link: '/api/graphql-api/shop/locales/',
                        items: [     
                           {
                            text: 'Queries',
                            collapsed: true,
                            items: [               
                              { text: 'List Store Locales', link: '/api/graphql-api/shop/locales/queries/locales' },
                              { text: 'Get a Locale by ID', link: '/api/graphql-api/shop/locales/queries/single-locale' }
                            ]
                          }
                        ]
                      },                      
                      {
                        text: 'Category',
                        collapsed: true,
                        link: '/api/graphql-api/shop/category/',
                        items: [
                          {
                            text: 'Queries',
                            collapsed: true,
                            items: [
                              { text: 'Get Hierarchical Category Tree Structure', link: '/api/graphql-api/shop/queries/tree-categories' },  
                              { text: 'List Active Categories with Optional Parent Filtering', link: '/api/graphql-api/shop/queries/categories' },
                              { text: 'Get a Single Active Category', link: '/api/graphql-api/shop/queries/get-category' },
                            ]
                          } 
                        ]
                      },
                      {
                        text: 'URL Resolver',
                        collapsed: true,
                        link: '/api/graphql-api/shop/queries/get-url-resolver',
                        items: [
                          { text: 'Resolve a Storefront URL', link: '/api/graphql-api/shop/queries/get-url-resolver' }
                        ]
                      },
                      {
                        text: 'Store Configuration',
                        collapsed: true,
                        link: '/api/graphql-api/shop/store-config/',
                        items: [
                          { text: 'Get the Public Store Settings of the Current Channel', link: '/api/graphql-api/shop/store-config/' }
                        ]
                      },
                      {
                        text: 'Theme',
                        collapsed: true,
                        link: '/api/graphql-api/shop/theme/',
                        items: [
                          { text: 'Get the Active Theme of the Current Channel', link: '/api/graphql-api/shop/theme/' }
                        ]
                      },
                      {
                        text: 'Sections',
                        collapsed: true,
                        link: '/api/graphql-api/shop/sections/',
                        items: [
                          { text: 'List Storefront Sections', link: '/api/graphql-api/shop/sections/list' },
                          { text: 'Get a Storefront Section by ID', link: '/api/graphql-api/shop/sections/detail' }
                        ]
                      },
                      {
                        text: 'CMS Pages',
                        collapsed: true,
                        link: '/api/graphql-api/shop/cms-pages/',
                        items: [
                          {
                            text: 'Queries',
                            collapsed: true,
                            items: [
                              { text: 'List CMS Pages', link: '/api/graphql-api/shop/queries/get-pages' },
                              { text: 'Get a CMS Page by ID or URL Key', link: '/api/graphql-api/shop/queries/get-page' },
                              { text: 'List CMS Page Translations', link: '/api/graphql-api/shop/queries/get-page-translations' },
                              { text: 'Get a Single CMS Page Translation by ID', link: '/api/graphql-api/shop/queries/get-page-translation' },
                            ]
                          }
                        ]
                      },
                      {
                        text: 'Product',
                        collapsed: true,
                        link: '/api/graphql-api/shop/product/',
                        items: [
                          {
                            text: 'Queries',
                            collapsed: true,
                            items: [
                              { text: 'List Products with Search, Filters, Sorting and Pagination', link: '/api/graphql-api/shop/queries/get-products' },
                              { text: 'Search Products with Filters and Sorting', link: '/api/graphql-api/shop/queries/search-products' },
                              { text: 'List the Filterable Attributes of a Category', link: '/api/graphql-api/shop/queries/get-category-attribute-filters' },
                              { text: 'Get a Single Product by ID', link: '/api/graphql-api/shop/queries/get-product' },
                              { text: 'Get Available Booking Slots for a Product on a Specific Date', link: '/api/graphql-api/shop/queries/get-booking-slots' },
                              { text: 'List Bundle Options', link: '/api/graphql-api/shop/queries/get-product-bundle-options' },
                              { text: 'Get a Bundle Option', link: '/api/graphql-api/shop/queries/get-product-bundle-option' },
                              { text: 'List Bundle Option Products', link: '/api/graphql-api/shop/queries/get-product-bundle-option-products' },
                              { text: 'Get a Single Bundle Option Product', link: '/api/graphql-api/shop/queries/get-product-bundle-option-product' },
                              { text: 'List Downloadable Links', link: '/api/graphql-api/shop/queries/get-product-downloadable-links' },
                              { text: 'Get a Single Downloadable Link', link: '/api/graphql-api/shop/queries/get-product-downloadable-link' },
                              { text: 'List Downloadable Samples', link: '/api/graphql-api/shop/queries/get-product-downloadable-samples' },
                              { text: 'Get a Single Downloadable Sample', link: '/api/graphql-api/shop/queries/get-product-downloadable-sample' },
                              { text: 'List Grouped-Product Members', link: '/api/graphql-api/shop/queries/get-product-grouped-products' },
                              { text: 'Get a Grouped-Product Member', link: '/api/graphql-api/shop/queries/get-product-grouped-product' },
                              { text: 'List Product Images', link: '/api/graphql-api/shop/queries/get-product-images' },
                              { text: 'List Product Videos', link: '/api/graphql-api/shop/queries/get-product-videos' },
                              { text: 'Download a Product File or Image Attribute', link: '/api/graphql-api/shop/queries/get-product-attribute-file' },
                              { text: 'Get the Redirect of a Search Term', link: '/api/graphql-api/shop/queries/get-search-redirect' },
                            ]
                          },
                          {
                            text: 'Mutations',
                            collapsed: true,
                            items: [
                              { text: 'Search Products by Image', link: '/api/graphql-api/shop/mutations/create-image-search' },
                            ]
                          }
                        ]
                      },
                      {
                        text: 'Product Review',
                        collapsed: true,
                        link: '/api/graphql-api/shop/product-review/',
                        items: [
                          {
                            text: 'Queries',
                            collapsed: true,
                            items: [
                              { text: 'List Reviews for a Product', link: '/api/graphql-api/shop/queries/get-product-reviews' },
                              { text: 'Get a Single Product Review by ID', link: '/api/graphql-api/shop/queries/get-product-review' },
                              { text: 'Translate an Approved Product Review', link: '/api/graphql-api/shop/queries/get-product-review-translation' },
                            ]
                          },
                          {
                            text: 'Mutations',
                            collapsed: true,
                            items: [
                              { text: 'Create a Product Review', link: '/api/graphql-api/shop/mutations/create-product-review' },
                              { text: 'Update an Existing Product Review', link: '/api/graphql-api/shop/mutations/update-product-review' },
                              { text: 'Delete a Product Review', link: '/api/graphql-api/shop/mutations/delete-product-review' },

                            ]
                          }
                        ]
                      },
                      {
                        text: 'Attribute',
                        collapsed: true,
                        link: '/api/graphql-api/shop/attribute/',
                        items: [
                          { text: 'Work with Attribute Options', link: '/api/graphql-api/shop/attribute-options' },
                          {
                            text: 'Queries',
                            collapsed: true,
                            items: [
                              { text: 'List All Attributes', link: '/api/graphql-api/shop/queries/get-attributes' },
                              { text: 'Get a Single Attribute by ID', link: '/api/graphql-api/shop/queries/get-attribute' },
                              { text: 'List All Attribute Options', link: '/api/graphql-api/shop/queries/get-attribute-options' },
                              { text: 'List Attribute Translations', link: '/api/graphql-api/shop/queries/get-attribute-translations' },
                              { text: 'Get an Attribute Translation', link: '/api/graphql-api/shop/queries/get-attribute-translation' },
                            ]
                          }
                        ]
                      },
                      {
                        text: 'Channel',
                        collapsed: true,
                        link: '/api/graphql-api/shop/channel/',
                        items: [
                          {
                            text: 'Queries',
                            collapsed: true,
                            items: [
                              { text: 'List Channels', link: '/api/graphql-api/shop/queries/get-channels' },
                              { text: 'Get a Channel by ID', link: '/api/graphql-api/shop/queries/get-channel' },
                              { text: 'Get the Default Channel', link: '/api/graphql-api/shop/queries/get-default-channel' },
                            ]
                          }
                        ]
                      },
                      {
                        text: 'Currency',
                        collapsed: true,
                        link: '/api/graphql-api/shop/currency/',
                        items: [
                          {
                            text: 'Queries',
                            collapsed: true,
                            items: [
                              { text: 'List Currencies', link: '/api/graphql-api/shop/queries/get-currencies' },
                              { text: 'Get a Currency by ID', link: '/api/graphql-api/shop/queries/get-currency' },
                            ]
                          }
                        ]
                      },
                      { 
                        text: 'Country',
                        collapsed: true,
                        link: '/api/graphql-api/shop/country/',
                        items: [                    
                          { text: 'Get a Country by ID', link: '/api/graphql-api/shop/queries/get-country' },
                          { text: 'List Countries', link: '/api/graphql-api/shop/queries/get-countries' },
                          { text: 'List All Country States', link: '/api/graphql-api/shop/queries/get-country-states' },
                          { text: 'Get a Country State by ID', link: '/api/graphql-api/shop/queries/get-country-state' }
                        ]
                      },  
                      {
                        text: 'Customer',
                        collapsed: true,
                        link: '/api/graphql-api/shop/customer/',
                        items: [
                          {
                            text: 'Queries',
                            collapsed: true,
                            items: [
                              { text: 'Get the Customer Profile', link: '/api/graphql-api/shop/queries/get-customer-profile' },
                              { text: 'List the Customer\'s Orders', link: '/api/graphql-api/shop/queries/get-customer-orders' },
                              { text: 'Get an Order of the Customer', link: '/api/graphql-api/shop/queries/get-customer-order' },
                              { text: 'List Shipments for the Authenticated Customer', link: '/api/graphql-api/shop/queries/get-customer-order-shipments' },
                              { text: 'Get a Shipment of the Customer', link: '/api/graphql-api/shop/queries/get-customer-order-shipment' },
                              { text: 'List the Customer\'s Shipped Items', link: '/api/graphql-api/shop/queries/get-customer-order-shipment-items' },
                              { text: 'Get a Shipped Item of the Customer', link: '/api/graphql-api/shop/queries/get-customer-order-shipment-item' },
                              { text: 'List Invoices for the Authenticated Customer', link: '/api/graphql-api/shop/queries/get-customer-invoices' },
                              { text: 'Get an Invoice of the Customer', link: '/api/graphql-api/shop/queries/get-customer-invoice' },
                              { text: 'Download Invoice PDF', link: '/api/graphql-api/shop/queries/download-invoice' },
                              { text: 'List the Customer\'s Downloadable Products', link: '/api/graphql-api/shop/queries/get-customer-downloadable-products' },
                              { text: 'Get a Downloadable-Product Purchase', link: '/api/graphql-api/shop/queries/get-customer-downloadable-product' },
                              { text: 'Download Purchased Downloadable Product', link: '/api/graphql-api/shop/queries/download-downloadable-product' },
                              { text: 'Get All Customer Addresses', link: '/api/graphql-api/shop/queries/get-customer-addresses' },
                              { text: 'List the Signed-in Customer\'s Active Sessions', link: '/api/graphql-api/shop/queries/get-customer-sessions' },
                            ]   

                          },
                          {
                            text: 'Mutations',
                            collapsed: true,
                            items: [
                              { text: 'Register a New Customer', link: '/api/graphql-api/shop/mutations/customer-registration' },
                              { text: 'Log In with Email and Password', link: '/api/graphql-api/shop/mutations/customer-login' },
                              { text: 'Log In with a Social Account', link: '/api/graphql-api/shop/mutations/social-login' },
                              { text: 'Verify Customer Bearer Token', link: '/api/graphql-api/shop/mutations/customer-verify-token' },
                              { text: 'Log Out of the Current Session', link: '/api/graphql-api/shop/mutations/customer-logout' },
                              { text: 'Revoke One of the Customer\'s Sessions', link: '/api/graphql-api/shop/mutations/delete-customer-session' },
                              { text: 'Log Out of Every Session', link: '/api/graphql-api/shop/mutations/delete-all-customer-sessions' },
                              { text: 'Resend Customer Verification Email', link: '/api/graphql-api/shop/mutations/resend-customer-verification' },
                              { text: 'Verify Customer Account with Email Token', link: '/api/graphql-api/shop/mutations/confirm-customer-verification' },
                              { text: 'Update the Customer Profile', link: '/api/graphql-api/shop/mutations/update-customer-profile' },
                              { text: 'Delete the Customer Account', link: '/api/graphql-api/shop/mutations/delete-customer-profile' },
                              { text: 'Request a Password Reset Link', link: '/api/graphql-api/shop/mutations/forgot-password' },
                              { text: 'Reset a Password', link: '/api/graphql-api/shop/mutations/reset-password' },
                              { text: 'Create a Customer Address', link: '/api/graphql-api/shop/mutations/create-customer-address' },
                              { text: 'Update a Customer Address', link: '/api/graphql-api/shop/mutations/update-customer-address' },
                              { text: 'Delete a Customer Address', link: '/api/graphql-api/shop/mutations/delete-customer-address' },
                              { text: 'Cancel an Order of the Customer', link: '/api/graphql-api/shop/mutations/cancel-customer-order' },
                              { text: 'Reorder an Order of the Customer', link: '/api/graphql-api/shop/mutations/reorder-customer-order' },
                              { text: 'List Reviews Submitted by the Authenticated Customer', link: '/api/graphql-api/shop/queries/get-customer-reviews' },
                              { text: 'Get One of the Customer\'s Reviews', link: '/api/graphql-api/shop/queries/get-customer-review' },
                              { text: 'Get the Download URL of a Purchased Product', link: '/api/graphql-api/shop/mutations/create-downloadable-product-download-link' },
                            ]
                          }
                        ]
                      },
                      {
                        text: 'GDPR Requests',
                        collapsed: true,
                        link: '/api/graphql-api/shop/gdpr-requests/',
                        items: [
                          {
                            text: 'Queries',
                            collapsed: true,
                            items: [
                              { text: 'GDPR Status', link: '/api/graphql-api/shop/gdpr-requests/queries/gdpr-status' },
                              { text: 'List GDPR Requests', link: '/api/graphql-api/shop/gdpr-requests/queries/list-gdpr-requests' },
                              { text: 'View GDPR Request', link: '/api/graphql-api/shop/gdpr-requests/queries/view-gdpr-request' },
                              { text: 'Export the Authenticated Customer Data', link: '/api/graphql-api/shop/gdpr-requests/queries/export-customer-data' },
                              { text: 'Download GDPR Data PDF', link: '/api/graphql-api/shop/gdpr-requests/queries/download-customer-data-pdf' },
                            ]
                          },
                          {
                            text: 'Mutations',
                            collapsed: true,
                            items: [
                              { text: 'Raise a GDPR Request', link: '/api/graphql-api/shop/gdpr-requests/mutations/create-gdpr-request' },
                              { text: 'Revoke a GDPR Request', link: '/api/graphql-api/shop/gdpr-requests/mutations/revoke-gdpr-request' },
                              { text: 'Delete a GDPR Request', link: '/api/graphql-api/shop/gdpr-requests/mutations/delete-gdpr-request' },
                            ]
                          }
                        ]
                      },
                      {
                        text: 'Returns (RMA)',
                        collapsed: true,
                        link: '/api/graphql-api/shop/returns/',
                        items: [
                          {
                            text: 'Queries',
                            collapsed: true,
                            items: [
                              { text: 'List Returns', link: '/api/graphql-api/shop/returns/queries/list-returns' },
                              { text: 'View Return', link: '/api/graphql-api/shop/returns/queries/view-return' },
                              { text: 'List Returnable Orders', link: '/api/graphql-api/shop/returns/queries/list-returnable-orders' },
                              { text: 'List Returnable Items', link: '/api/graphql-api/shop/returns/queries/list-returnable-items' },
                              { text: 'List Return Reasons', link: '/api/graphql-api/shop/returns/queries/list-return-reasons' },
                              { text: 'List Return Custom Fields', link: '/api/graphql-api/shop/returns/queries/list-return-custom-fields' },
                              { text: 'List Return Messages', link: '/api/graphql-api/shop/returns/queries/list-return-messages' },
                            ]
                          },
                          {
                            text: 'Mutations',
                            collapsed: true,
                            items: [
                              { text: 'Raise a Return', link: '/api/graphql-api/shop/returns/mutations/create-return' },
                              { text: 'Cancel a Return', link: '/api/graphql-api/shop/returns/mutations/cancel-return' },
                              { text: 'Reopen a Return', link: '/api/graphql-api/shop/returns/mutations/reopen-return' },
                              { text: 'Close a Return', link: '/api/graphql-api/shop/returns/mutations/close-return' },
                              { text: 'Send a Return Message', link: '/api/graphql-api/shop/returns/mutations/send-return-message' },
                            ]
                          }
                        ]
                      },
                      {
                        text: 'EU Withdrawal',
                        collapsed: true,
                        link: '/api/graphql-api/shop/eu-withdrawal/',
                        items: [
                          {
                            text: 'Queries',
                            collapsed: true,
                            items: [
                              { text: 'EU Withdrawal Status', link: '/api/graphql-api/shop/eu-withdrawal/queries/eu-withdrawal-status' },
                              { text: 'List EU Withdrawals', link: '/api/graphql-api/shop/eu-withdrawal/queries/list-eu-withdrawals' },
                              { text: 'View EU Withdrawal', link: '/api/graphql-api/shop/eu-withdrawal/queries/view-eu-withdrawal' },
                              { text: 'Read a Guest Withdrawal Confirmation', link: '/api/graphql-api/shop/eu-withdrawal/queries/view-guest-eu-withdrawal' },
                            ]
                          },
                          {
                            text: 'Mutations',
                            collapsed: true,
                            items: [
                              { text: 'File an EU Withdrawal', link: '/api/graphql-api/shop/eu-withdrawal/mutations/create-eu-withdrawal' },
                              { text: 'File a Guest EU Withdrawal', link: '/api/graphql-api/shop/eu-withdrawal/mutations/create-guest-eu-withdrawal' },
                            ]
                          }
                        ]
                      },
                      {
                        text: 'Cart',
                        collapsed: true,
                        link: '/api/graphql-api/shop/cart/',
                        items: [
                          { text: 'Shop API - Cart', link: '/api/graphql-api/shop/cart' },
                          {
                            text: 'Queries',
                            collapsed: true,
                            items: [
                              { text: 'Get the Cart', link: '/api/graphql-api/shop/queries/get-cart' },
                              { text: 'List Cross-Sell Products for the Current Cart', link: '/api/graphql-api/shop/queries/get-cart-cross-sells' },
                            ]   

                          },
                          {
                            text: 'Mutations',
                            collapsed: true,
                            items: [
                              { text: 'Create a Cart', link: '/api/graphql-api/shop/mutations/create-cart' },
                              { text: 'Add a Product to the Cart', link: '/api/graphql-api/shop/mutations/add-to-cart' },
                              { text: 'Change the Quantity of a Cart Item', link: '/api/graphql-api/shop/mutations/update-cart-item' },
                              { text: 'Remove an Item from the Cart', link: '/api/graphql-api/shop/mutations/remove-cart-item' },
                              { text: 'Merge a Guest Cart into the Customer Cart', link: '/api/graphql-api/shop/mutations/merge-cart' },
                              { text: 'Upload a File for a Customizable Option', link: '/api/graphql-api/shop/mutations/upload-customizable-file' },
                              { text: 'Apply a Coupon to the Cart', link: '/api/graphql-api/shop/mutations/apply-coupon' },
                              { text: 'Remove the Coupon from the Cart', link: '/api/graphql-api/shop/mutations/remove-coupon' },
                            ]
                          }
                        ]
                      },
                      {
                        text: 'Checkout',
                        collapsed: true,
                        link: '/api/graphql-api/shop/checkout/',
                        items: [
                          { text: 'Shop API - Checkout', link: '/api/graphql-api/shop/checkout' },
                          {
                            text: 'Queries',
                            collapsed: true,
                            items: [
                              { text: 'Get the Billing and Shipping Addresses', link: '/api/graphql-api/shop/queries/get-addresses' },
                              { text: 'Get the Available Shipping Methods', link: '/api/graphql-api/shop/queries/get-shipping-methods' },
                              { text: 'Get the Available Payment Methods', link: '/api/graphql-api/shop/queries/get-payment-methods' },
                              { text: 'Generate the Checkout Success Message for a Placed Order', link: '/api/graphql-api/shop/queries/get-checkout-message' },
                            ]
                          },
                          {
                            text: 'Mutations',
                            collapsed: true,
                            items: [
                              { text: 'Save the Billing and Shipping Addresses', link: '/api/graphql-api/shop/mutations/set-billing-address' },
                              { text: 'Select the Shipping Method', link: '/api/graphql-api/shop/mutations/set-shipping-method' },
                              { text: 'Select the Payment Method', link: '/api/graphql-api/shop/mutations/set-payment-method' },
                              { text: 'Place the Order', link: '/api/graphql-api/shop/mutations/place-order' },
                              { text: 'Start Payment for an Online Payment Method', link: '/api/graphql-api/shop/mutations/initiate-payment' },
                              { text: 'Confirm a Payment and Return Its Order', link: '/api/graphql-api/shop/mutations/confirm-payment' },
                            ]
                          }
                        ]
                      },
                      {
                        text: 'Wishlist',
                        collapsed: true,
                        link: '/api/graphql-api/shop/wishlist/',
                        items: [
                          {
                            text: 'Queries',
                            collapsed: true,
                            items: [
                              { text: 'List the Customer\'s Wishlist Items', link: '/api/graphql-api/shop/queries/get-wishlists' },
                              { text: 'Get a Wishlist Item by ID', link: '/api/graphql-api/shop/queries/get-wishlist' },
                            ]
                          },
                          {
                            text: 'Mutations',
                            collapsed: true,
                            items: [
                              { text: 'Create a Wishlist Item', link: '/api/graphql-api/shop/mutations/create-wishlist' },
                              { text: 'Toggle a Product in Wishlist', link: '/api/graphql-api/shop/mutations/toggle-wishlist' },
                              { text: 'Remove a Wishlist Item', link: '/api/graphql-api/shop/mutations/delete-wishlist' },
                              { text: 'Move a Wishlist Item to the Cart', link: '/api/graphql-api/shop/mutations/move-wishlist-to-cart' },
                              { text: 'Delete All Wishlist Items', link: '/api/graphql-api/shop/mutations/delete-all-wishlists' },
                            ]
                          }
                        ]
                      },
                      {
                        text: 'Compare',
                        collapsed: true,
                        link: '/api/graphql-api/shop/compare/',
                        items: [
                          {
                            text: 'Queries',
                            collapsed: true,
                            items: [
                              { text: 'List Compare Items', link: '/api/graphql-api/shop/queries/get-compare-items' },
                              { text: 'Get a Compare Item', link: '/api/graphql-api/shop/queries/get-compare-item' },
                              { text: 'List the Comparable Attributes', link: '/api/graphql-api/shop/queries/get-compare-attributes' },
                            ]
                          },
                          {
                            text: 'Mutations',
                            collapsed: true,
                            items: [
                              { text: 'Add a Product to Compare List', link: '/api/graphql-api/shop/mutations/create-compare-item' },
                              { text: 'Remove a Compare Item', link: '/api/graphql-api/shop/mutations/delete-compare-item' },
                              { text: 'Delete All Compare Items', link: '/api/graphql-api/shop/mutations/delete-all-compare-items' },
                            ]
                          }
                        ]
                      },
                      {
                        text: 'Contact Us',
                        collapsed: true,
                        link: '/api/graphql-api/shop/contact-us/',
                        items: [
                          {
                            text: 'Mutations',
                            collapsed: true,
                            items: [
                              { text: 'Submit a Contact Us Inquiry', link: '/api/graphql-api/shop/mutations/create-contact-us' },
                            ]
                          }
                        ]
                      },
                      {
                        text: 'Newsletter',
                        collapsed: true,
                        link: '/api/graphql-api/shop/newsletter/',
                        items: [
                          {
                            text: 'Mutations',
                            collapsed: true,
                            items: [
                              { text: 'Subscribe to the Newsletter', link: '/api/graphql-api/shop/mutations/create-newsletter' },
                              { text: 'Unsubscribe Using a Newsletter Token', link: '/api/graphql-api/shop/mutations/unsubscribe-newsletter' },
                            ]
                          }
                        ]
                      },
                ]
              },
              {
                text: 'Admin API',
                collapsed: true,
                items: [
                  { text: 'Admin API Reference', link: '/api/graphql-api/admin-api' },
                  { text: 'Admin Authentication', link: '/api/graphql-api/admin/authentication' },
                  {
                    text: 'Admin Profile',
                    collapsed: true,
                    items: [
                      { text: 'Get Admin Profile', link: '/api/graphql-api/admin/profile/get-profile' },
                      { text: 'Revoke One of My Sessions', link: '/api/graphql-api/admin/profile/session-revoke' },
                      { text: 'Log Out of the Current Session', link: '/api/graphql-api/admin/profile/logout' },
                      { text: 'Log Out of Every Session', link: '/api/graphql-api/admin/profile/logout-all' },
                    ]
                  },
                  {
                    text: 'Navigation',
                    collapsed: true,
                    items: [
                      { text: 'Get Admin Menu', link: '/api/graphql-api/admin/navigation/menu' },
                      { text: 'Get Admin Permissions', link: '/api/graphql-api/admin/navigation/permissions' },
                    ]
                  },
                  {
                    text: 'Catalog',
                    collapsed: true,
                    items: [
                      {
                        text: 'Products',
                        link: '/api/graphql-api/admin/catalog/products/',
                        collapsed: true,
                        items: [
                          { text: 'List Catalog Products (GraphQL)', link: '/api/graphql-api/admin/catalog/products' },
                          { text: 'Search Products (GraphQL)', link: '/api/graphql-api/admin/catalog/products/list' },
                          { text: 'Get a Catalog Product (GraphQL)', link: '/api/graphql-api/admin/catalog/products/products-detail' },
                          { text: 'Create a Catalog Product (GraphQL)', link: '/api/graphql-api/admin/catalog/products/create' },
                          { text: 'Update a Catalog Product (GraphQL)', link: '/api/graphql-api/admin/catalog/products/update' },
                          { text: 'Delete a Catalog Product (GraphQL)', link: '/api/graphql-api/admin/catalog/products/delete' },
                          { text: 'Copy a Catalog Product (GraphQL)', link: '/api/graphql-api/admin/catalog/products/copy' },
                          { text: 'Mass Delete Catalog Products (GraphQL)', link: '/api/graphql-api/admin/catalog/products/mass-delete' },
                          { text: 'Mass Update Catalog Product Status (GraphQL)', link: '/api/graphql-api/admin/catalog/products/mass-update-status' },
                          { text: 'Upload a Product Image (REST Only)', link: '/api/graphql-api/admin/catalog/products/images-upload' },
                          { text: 'Update a Product Image (GraphQL)', link: '/api/graphql-api/admin/catalog/products/images-update' },
                          { text: 'Reorder Product Images (GraphQL)', link: '/api/graphql-api/admin/catalog/products/images-reorder' },
                          { text: 'Delete a Product Image (GraphQL)', link: '/api/graphql-api/admin/catalog/products/images-delete' },
                          { text: 'Upload a Product Video (REST Only)', link: '/api/graphql-api/admin/catalog/products/videos-upload' },
                          { text: 'Delete a Product Video (GraphQL)', link: '/api/graphql-api/admin/catalog/products/videos-delete' },
                          { text: 'List the Inventory of a Product per Source (GraphQL)', link: '/api/graphql-api/admin/catalog/products/inventories-list' },
                          { text: 'Update a Product\'s Inventory per Source (GraphQL)', link: '/api/graphql-api/admin/catalog/products/inventories-update' },
                          { text: 'List the Customer Group Prices of a Product (GraphQL)', link: '/api/graphql-api/admin/catalog/products/customer-group-prices-list' },
                          { text: 'Add a Customer-Group Price to a Product (GraphQL)', link: '/api/graphql-api/admin/catalog/products/customer-group-prices-create' },
                          { text: 'Update a Customer-Group Price Row (GraphQL)', link: '/api/graphql-api/admin/catalog/products/customer-group-prices-update' },
                          { text: 'Delete a Customer-Group Price Row (GraphQL)', link: '/api/graphql-api/admin/catalog/products/customer-group-prices-delete' },
                        ]
                      },
                      {
                        text: 'Categories',
                        link: '/api/graphql-api/admin/catalog/categories/',
                        collapsed: true,
                        items: [
                          { text: 'List Categories (GraphQL)', link: '/api/graphql-api/admin/catalog/categories/categories-listing' },
                          { text: 'Get the Category Tree (GraphQL)', link: '/api/graphql-api/admin/catalog/categories/categories-tree' },
                          { text: 'Get a Category (GraphQL)', link: '/api/graphql-api/admin/catalog/categories/categories-detail' },
                          { text: 'Create a New Category (GraphQL)', link: '/api/graphql-api/admin/catalog/categories/categories-create' },
                          { text: 'Update a Category (GraphQL)', link: '/api/graphql-api/admin/catalog/categories/categories-update' },
                          { text: 'Delete a Category (GraphQL)', link: '/api/graphql-api/admin/catalog/categories/categories-delete' },
                          { text: 'Mass Delete Categories (GraphQL)', link: '/api/graphql-api/admin/catalog/categories/categories-mass-delete' },
                          { text: 'Mass Update Category Status (GraphQL)', link: '/api/graphql-api/admin/catalog/categories/categories-mass-update-status' },
                        ]
                      },
                      {
                        text: 'Attributes',
                        link: '/api/graphql-api/admin/catalog/attributes/',
                        collapsed: true,
                        items: [
                          { text: 'List Attributes (GraphQL)', link: '/api/graphql-api/admin/catalog/attributes/attributes-listing' },
                          { text: 'Get an Attribute (GraphQL)', link: '/api/graphql-api/admin/catalog/attributes/attributes-detail' },
                          { text: 'Create a New Attribute (GraphQL)', link: '/api/graphql-api/admin/catalog/attributes/attributes-create' },
                          { text: 'Update an Attribute (GraphQL)', link: '/api/graphql-api/admin/catalog/attributes/attributes-update' },
                          { text: 'Delete an Attribute (GraphQL)', link: '/api/graphql-api/admin/catalog/attributes/attributes-delete' },
                          { text: 'Mass Delete Attributes (GraphQL)', link: '/api/graphql-api/admin/catalog/attributes/attributes-mass-delete' },
                          { text: 'Add, Update and Delete Attribute Options (GraphQL)', link: '/api/graphql-api/admin/catalog/attributes/attribute-options' },
                        ]
                      },
                      {
                        text: 'Attribute Families',
                        link: '/api/graphql-api/admin/catalog/families/',
                        collapsed: true,
                        items: [
                          { text: 'List Attribute Families (GraphQL)', link: '/api/graphql-api/admin/catalog/families/families-listing' },
                          { text: 'Get an Attribute Family (GraphQL)', link: '/api/graphql-api/admin/catalog/families/families-detail' },
                          { text: 'Create a New Attribute Family (GraphQL)', link: '/api/graphql-api/admin/catalog/families/families-create' },
                          { text: 'Update an Attribute Family (GraphQL)', link: '/api/graphql-api/admin/catalog/families/families-update' },
                          { text: 'Delete an Attribute Family (GraphQL)', link: '/api/graphql-api/admin/catalog/families/families-delete' },
                        ]
                      }
                    ]
                  },
                  {
                    text: 'Appearance',
                    link: '/api/graphql-api/admin/appearance/',
                    collapsed: true,
                    items: [
                      {
                        text: 'Themes',
                        link: '/api/graphql-api/admin/appearance/themes/',
                        collapsed: true,
                        items: [
                          { text: 'List Themes (GraphQL)', link: '/api/graphql-api/admin/appearance/themes/list' },
                          { text: 'Get a Theme (GraphQL)', link: '/api/graphql-api/admin/appearance/themes/detail' },
                          { text: 'Preview the Impact of Activating a Theme (GraphQL)', link: '/api/graphql-api/admin/appearance/themes/impact' },
                          { text: 'Activate a Theme on Channels (GraphQL)', link: '/api/graphql-api/admin/appearance/themes/activate' },
                        ]
                      },
                      {
                        text: 'Sections',
                        link: '/api/graphql-api/admin/appearance/sections/',
                        collapsed: true,
                        items: [
                          { text: 'List the Sections of a Theme (GraphQL)', link: '/api/graphql-api/admin/appearance/sections/list' },
                          { text: 'Get a Section (GraphQL)', link: '/api/graphql-api/admin/appearance/sections/detail' },
                          { text: 'Create a Section (GraphQL)', link: '/api/graphql-api/admin/appearance/sections/create' },
                          { text: 'Update a Section (GraphQL)', link: '/api/graphql-api/admin/appearance/sections/update' },
                          { text: 'Delete a Section (GraphQL)', link: '/api/graphql-api/admin/appearance/sections/delete' },
                          { text: 'Stage Edits for a Section (GraphQL)', link: '/api/graphql-api/admin/appearance/sections/draft' },
                          { text: 'Stage the Status of a Section (GraphQL)', link: '/api/graphql-api/admin/appearance/sections/status' },
                          { text: 'Stage a New Section Order (GraphQL)', link: '/api/graphql-api/admin/appearance/sections/reorder' },
                          { text: 'Copy a Section (GraphQL)', link: '/api/graphql-api/admin/appearance/sections/duplicate' },
                          { text: 'Publish Staged Section Edits (GraphQL)', link: '/api/graphql-api/admin/appearance/sections/publish' },
                          { text: 'Discard Staged Section Edits (GraphQL)', link: '/api/graphql-api/admin/appearance/sections/discard' },
                          { text: 'Get the Editable Fields of a Section (GraphQL)', link: '/api/graphql-api/admin/appearance/sections/fields' },
                          { text: 'Preview a Theme with Staged Edits Applied (GraphQL)', link: '/api/graphql-api/admin/appearance/sections/preview' },
                        ]
                      },
                    ]
                  },
                  {
                    text: 'CMS',
                    link: '/api/graphql-api/admin/cms/pages/',
                    collapsed: true,
                    items: [
                      {
                        text: 'Queries',
                        collapsed: true,
                        items: [
                          { text: 'List CMS Pages (GraphQL)', link: '/api/graphql-api/admin/cms/pages/queries/list' },
                          { text: 'Get a CMS Page (GraphQL)', link: '/api/graphql-api/admin/cms/pages/queries/detail' },
                        ]
                      },
                      {
                        text: 'Mutations',
                        collapsed: true,
                        items: [
                          { text: 'Create a New CMS Page (GraphQL)', link: '/api/graphql-api/admin/cms/pages/mutations/create' },
                          { text: 'Update a CMS Page (GraphQL)', link: '/api/graphql-api/admin/cms/pages/mutations/update' },
                          { text: 'Delete a CMS Page (GraphQL)', link: '/api/graphql-api/admin/cms/pages/mutations/delete' },
                          { text: 'Mass Delete CMS Pages (GraphQL)', link: '/api/graphql-api/admin/cms/pages/mutations/mass-delete' },
                        ]
                      }
                    ]
                  },
                  {
                    text: 'Sales',
                    link: '/api/graphql-api/admin/sales/',
                    collapsed: true,
                    items: [
                      {
                        text: 'Orders',
                        link: '/api/graphql-api/admin/sales/orders/',
                        collapsed: true,
                        items: [
                          { text: 'List Orders', link: '/api/graphql-api/admin/sales/orders/list-orders' },
                          { text: 'Get Order Detail', link: '/api/graphql-api/admin/sales/orders/order-detail' },
                          { text: 'Reorder an Order', link: '/api/graphql-api/admin/sales/orders/reorder' },
                          { text: 'Cancel Order', link: '/api/graphql-api/admin/sales/orders/cancel' },
                          { text: 'Add Order Comment', link: '/api/graphql-api/admin/sales/orders/add-comment' },
                          { text: 'List Order Comments', link: '/api/graphql-api/admin/sales/orders/list-comments' },
                          { text: 'Create Invoice', link: '/api/graphql-api/admin/sales/orders/create-invoice' },
                          { text: 'Get Invoice', link: '/api/graphql-api/admin/sales/orders/get-invoice' },
                          { text: 'Print Invoice (PDF)', link: '/api/graphql-api/admin/sales/orders/print-invoice' },
                          { text: 'Send Duplicate Invoice', link: '/api/graphql-api/admin/sales/orders/send-duplicate-invoice' },
                          { text: 'Create Shipment', link: '/api/graphql-api/admin/sales/orders/create-shipment' },
                          { text: 'Get Shipment', link: '/api/graphql-api/admin/sales/orders/get-shipment' },
                          { text: 'Create Refund', link: '/api/graphql-api/admin/sales/orders/create-refund' },
                          { text: 'Preview Refund Totals Without Saving', link: '/api/graphql-api/admin/sales/orders/refund-preview' },
                          { text: 'Get Refund', link: '/api/graphql-api/admin/sales/orders/get-refund' },
                        ]
                      },
                      {
                        text: 'Carts',
                        collapsed: true,
                        items: [
                          { text: 'Get Cart', link: '/api/graphql-api/admin/sales/carts/get-cart' },
                          { text: 'Add Item to Cart', link: '/api/graphql-api/admin/sales/carts/add-item' },
                          { text: 'Update Cart Item Quantities', link: '/api/graphql-api/admin/sales/carts/update-items' },
                          { text: 'Remove a Cart Item', link: '/api/graphql-api/admin/sales/carts/remove-item' },
                          { text: 'Save Cart Addresses', link: '/api/graphql-api/admin/sales/carts/save-address' },
                          { text: 'Apply a Coupon', link: '/api/graphql-api/admin/sales/carts/apply-coupon' },
                          { text: 'Remove Applied Coupon', link: '/api/graphql-api/admin/sales/carts/remove-coupon' },
                          { text: 'List Shipping Methods', link: '/api/graphql-api/admin/sales/carts/list-shipping-methods' },
                          { text: 'Set Shipping Method', link: '/api/graphql-api/admin/sales/carts/set-shipping-method' },
                          { text: 'List Payment Methods', link: '/api/graphql-api/admin/sales/carts/list-payment-methods' },
                          { text: 'Set Payment Method', link: '/api/graphql-api/admin/sales/carts/set-payment-method' },
                          { text: 'Place Order', link: '/api/graphql-api/admin/sales/carts/place-order' },
                        ]
                      },
                      {
                        text: 'Invoices (Datagrid)',
                        link: '/api/graphql-api/admin/sales/invoices/',
                        collapsed: true,
                        items: [
                          { text: 'List Invoices', link: '/api/graphql-api/admin/sales/invoices/list' },
                          { text: 'Get Invoice', link: '/api/graphql-api/admin/sales/orders/get-invoice' },
                          { text: 'Print Invoice (PDF)', link: '/api/graphql-api/admin/sales/orders/print-invoice' },
                          { text: 'Send Duplicate Invoice', link: '/api/graphql-api/admin/sales/orders/send-duplicate-invoice' },
                          { text: 'Mass Update Invoice Status', link: '/api/graphql-api/admin/sales/invoices/mass-update-status' },
                        ]
                      },
                      {
                        text: 'Shipments (Datagrid)',
                        link: '/api/graphql-api/admin/sales/shipments/',
                        collapsed: true,
                        items: [
                          { text: 'List Shipments (Datagrid)', link: '/api/graphql-api/admin/sales/shipments/list' },
                          { text: 'Get Shipment', link: '/api/graphql-api/admin/sales/orders/get-shipment' },
                        ]
                      },
                      {
                        text: 'Refunds (Datagrid)',
                        link: '/api/graphql-api/admin/sales/refunds/',
                        collapsed: true,
                        items: [
                          { text: 'List Refunds (Datagrid)', link: '/api/graphql-api/admin/sales/refunds/list' },
                          { text: 'Get Refund', link: '/api/graphql-api/admin/sales/orders/get-refund' },
                        ]
                      },
                      {
                        text: 'Returns (RMA)',
                        link: '/api/graphql-api/admin/sales/returns/',
                        collapsed: true,
                        items: [
                          { text: 'List Returns (GraphQL)', link: '/api/graphql-api/admin/sales/returns/queries/list-returns' },
                          { text: 'Get One RMA Request (GraphQL)', link: '/api/graphql-api/admin/sales/returns/queries/view-return' },
                          { text: 'List the Orders a Return Can Be Opened For (GraphQL)', link: '/api/graphql-api/admin/sales/returns/queries/list-returnable-orders' },
                          { text: 'List Returnable Items (GraphQL)', link: '/api/graphql-api/admin/sales/returns/queries/list-returnable-items' },
                          { text: 'List Return Reasons (GraphQL)', link: '/api/graphql-api/admin/sales/returns/queries/list-return-reasons' },
                          { text: 'List Return Messages (GraphQL)', link: '/api/graphql-api/admin/sales/returns/queries/list-return-messages' },
                          { text: 'Create Return (GraphQL)', link: '/api/graphql-api/admin/sales/returns/mutations/create-return' },
                          { text: 'Update the Status of an RMA Request (GraphQL)', link: '/api/graphql-api/admin/sales/returns/mutations/update-status' },
                          { text: 'Reopen Return (GraphQL)', link: '/api/graphql-api/admin/sales/returns/mutations/reopen-return' },
                          { text: 'Send Return Message (GraphQL)', link: '/api/graphql-api/admin/sales/returns/mutations/send-return-message' },
                        ]
                      },
                      {
                        text: 'EU Withdrawal',
                        link: '/api/graphql-api/admin/sales/eu-withdrawal/',
                        collapsed: true,
                        items: [
                          { text: 'List EU Withdrawals', link: '/api/graphql-api/admin/sales/eu-withdrawal/queries/list-eu-withdrawals' },
                          { text: 'Get EU Withdrawal', link: '/api/graphql-api/admin/sales/eu-withdrawal/queries/view-eu-withdrawal' },
                          { text: 'Decline EU Withdrawal', link: '/api/graphql-api/admin/sales/eu-withdrawal/mutations/decline' },
                          { text: 'Mark EU Withdrawal Refunded', link: '/api/graphql-api/admin/sales/eu-withdrawal/mutations/mark-refunded' },
                          { text: 'Resend EU Withdrawal Confirmation', link: '/api/graphql-api/admin/sales/eu-withdrawal/mutations/resend-confirmation' },
                        ]
                      },
                      {
                        text: 'Transactions',
                        collapsed: true,
                        items: [
                          { text: 'List Transactions (Datagrid)', link: '/api/graphql-api/admin/sales/transactions/list' },
                          { text: 'Get a Transaction by ID', link: '/api/graphql-api/admin/sales/transactions/detail' },
                          { text: 'Create Transaction', link: '/api/graphql-api/admin/sales/transactions/create' },
                        ]
                      },
                      {
                        text: 'Bookings',
                        link: '/api/graphql-api/admin/sales/bookings/',
                        collapsed: true,
                        items: [
                          { text: 'List Bookings (Datagrid)', link: '/api/graphql-api/admin/sales/bookings/list' },
                          { text: 'Get a Booking by ID', link: '/api/graphql-api/admin/sales/bookings/detail' },
                        ]
                      }
                    ]
                  },
                  {
                    text: 'Customers',
                    link: '/api/graphql-api/admin/customers/',
                    collapsed: true,
                    items: [
                      { text: 'Customers', link: '/api/graphql-api/admin/customers/main/' },
                      { text: 'List Customers (GraphQL)', link: '/api/graphql-api/admin/customers/main/list' },
                      { text: 'Get a Customer (GraphQL)', link: '/api/graphql-api/admin/customers/main/detail' },
                      { text: 'Create a New Customer (GraphQL)', link: '/api/graphql-api/admin/customers/main/create' },
                      { text: 'Update a Customer (GraphQL)', link: '/api/graphql-api/admin/customers/main/update' },
                      { text: 'Delete a Customer (GraphQL)', link: '/api/graphql-api/admin/customers/main/delete' },
                      { text: 'Mass Delete Customers (GraphQL)', link: '/api/graphql-api/admin/customers/main/mass-delete' },
                      { text: 'Mass Update Customer Status (GraphQL)', link: '/api/graphql-api/admin/customers/main/mass-update-status' },
                      {
                        text: 'Addresses',
                        link: '/api/graphql-api/admin/customers/addresses/',
                        collapsed: true,
                        items: [
                          { text: 'Get a Customer\'s Saved Addresses (GraphQL)', link: '/api/graphql-api/admin/customers/addresses' },
                          { text: 'Get a Customer Address (GraphQL)', link: '/api/graphql-api/admin/customers/addresses/detail' },
                          { text: 'Create Address for a Customer (GraphQL)', link: '/api/graphql-api/admin/customers/addresses/create' },
                          { text: 'Update Address (GraphQL)', link: '/api/graphql-api/admin/customers/addresses/update' },
                          { text: 'Delete Address (GraphQL)', link: '/api/graphql-api/admin/customers/addresses/delete' },
                          { text: 'Set a Customer Address as the Default (GraphQL)', link: '/api/graphql-api/admin/customers/addresses/set-default' },
                        ]
                      },
                      {
                        text: 'Notes',
                        link: '/api/graphql-api/admin/customers/notes/',
                        collapsed: true,
                        items: [
                          { text: 'Add a Note to a Customer (GraphQL)', link: '/api/graphql-api/admin/customers/notes/create' },
                          { text: 'List a Customer\'s Notes (GraphQL)', link: '/api/graphql-api/admin/customers/notes/list' },
                        ]
                      },
                      {
                        text: 'Customer API Sessions',
                        link: '/api/graphql-api/admin/customers/api-sessions/',
                        collapsed: true,
                        items: [
                          { text: 'List Every Active Storefront Customer Session', link: '/api/graphql-api/admin/customers/api-sessions/list' },
                          { text: 'Revoke a Customer Session', link: '/api/graphql-api/admin/customers/api-sessions/delete' },
                          { text: 'End Every Storefront Session of a Customer', link: '/api/graphql-api/admin/customers/api-sessions/revoke-all' },
                        ]
                      },
                      {
                        text: 'Customer Groups',
                        link: '/api/graphql-api/admin/customers/groups/',
                        collapsed: true,
                        items: [
                          { text: 'List Customer Groups (GraphQL)', link: '/api/graphql-api/admin/customers/groups/list' },
                          { text: 'Get a Customer Group (GraphQL)', link: '/api/graphql-api/admin/customers/groups/detail' },
                          { text: 'Create a New Customer Group (GraphQL)', link: '/api/graphql-api/admin/customers/groups/create' },
                          { text: 'Update a Customer Group (GraphQL)', link: '/api/graphql-api/admin/customers/groups/update' },
                          { text: 'Delete a Customer Group (GraphQL)', link: '/api/graphql-api/admin/customers/groups/delete' },
                          { text: 'Mass Delete Customer Groups (GraphQL)', link: '/api/graphql-api/admin/customers/groups/mass-delete' },
                        ]
                      },
                      {
                        text: 'Reviews',
                        link: '/api/graphql-api/admin/customers/reviews/',
                        collapsed: true,
                        items: [
                          { text: 'List Customer Reviews (GraphQL)', link: '/api/graphql-api/admin/customers/reviews/list' },
                          { text: 'Get a Product Review (GraphQL)', link: '/api/graphql-api/admin/customers/reviews/detail' },
                          { text: 'Get a Product Review with Images (GraphQL)', link: '/api/graphql-api/admin/customers/reviews/review-with-images' },
                          { text: 'Update Review Status (GraphQL)', link: '/api/graphql-api/admin/customers/reviews/update' },
                          { text: 'Delete a Review (GraphQL)', link: '/api/graphql-api/admin/customers/reviews/delete' },
                          { text: 'Mass Delete Reviews (GraphQL)', link: '/api/graphql-api/admin/customers/reviews/mass-delete' },
                          { text: 'Mass Update Review Status (GraphQL)', link: '/api/graphql-api/admin/customers/reviews/mass-update-status' },
                        ]
                      },
                      {
                        text: 'GDPR Requests',
                        link: '/api/graphql-api/admin/customers/gdpr/',
                        collapsed: true,
                        items: [
                          { text: 'List GDPR Requests (GraphQL)', link: '/api/graphql-api/admin/customers/gdpr/list' },
                          { text: 'Get a GDPR Request (GraphQL)', link: '/api/graphql-api/admin/customers/gdpr/detail' },
                          { text: 'Update a GDPR Request (GraphQL)', link: '/api/graphql-api/admin/customers/gdpr/update' },
                          { text: 'Delete a GDPR Request (GraphQL)', link: '/api/graphql-api/admin/customers/gdpr/delete' },
                          { text: 'Process a GDPR Request (GraphQL)', link: '/api/graphql-api/admin/customers/gdpr/process' },
                          { text: 'Download a GDPR Data Export for a Customer (GraphQL)', link: '/api/graphql-api/admin/customers/gdpr/download-data' },
                        ]
                      },
                      {
                        text: 'Create-Order Helpers',
                        link: '/api/graphql-api/admin/customers/create-order-helpers/',
                        collapsed: true,
                        items: [
                          { text: 'Get Items in a Customer\'s Active Cart (GraphQL)', link: '/api/graphql-api/admin/customers/active-cart-items' },
                          { text: 'Get a Customer\'s Wishlist (GraphQL)', link: '/api/graphql-api/admin/customers/wishlist-items' },
                          { text: 'Get a Customer\'s Compare List (GraphQL)', link: '/api/graphql-api/admin/customers/compare-items' },
                          { text: 'Get a Customer\'s Recent Order Items (GraphQL)', link: '/api/graphql-api/admin/customers/recent-order-items' },
                          { text: 'Create an Empty Draft Cart for a Customer (GraphQL)', link: '/api/graphql-api/admin/customers/create-draft-cart' },
                        ]
                      }
                    ]
                  },
                  {
                    text: 'Settings',
                    link: '/api/graphql-api/admin/settings/',
                    collapsed: true,
                    items: [
                      {
                        text: 'Locales',
                        link: '/api/graphql-api/admin/settings/locales/',
                        collapsed: true,
                        items: [
                          { text: 'List Locales', link: '/api/graphql-api/admin/settings/locales/list' },
                          { text: 'Get a Locale', link: '/api/graphql-api/admin/settings/locales/detail' },
                          { text: 'Create Locale', link: '/api/graphql-api/admin/settings/locales/create' },
                          { text: 'Update Locale', link: '/api/graphql-api/admin/settings/locales/update' },
                          { text: 'Delete Locale', link: '/api/graphql-api/admin/settings/locales/delete' },
                          { text: 'Mass Delete Locales', link: '/api/graphql-api/admin/settings/locales/mass-delete' },
                        ]
                      },
                      {
                        text: 'Currencies',
                        link: '/api/graphql-api/admin/settings/currencies/',
                        collapsed: true,
                        items: [
                          { text: 'List Currencies', link: '/api/graphql-api/admin/settings/currencies/list' },
                          { text: 'Get a Currency', link: '/api/graphql-api/admin/settings/currencies/detail' },
                          { text: 'Create Currency', link: '/api/graphql-api/admin/settings/currencies/create' },
                          { text: 'Update Currency', link: '/api/graphql-api/admin/settings/currencies/update' },
                          { text: 'Delete Currency', link: '/api/graphql-api/admin/settings/currencies/delete' },
                          { text: 'Mass Delete Currencies', link: '/api/graphql-api/admin/settings/currencies/mass-delete' },
                        ]
                      },
                      {
                        text: 'Exchange Rates',
                        link: '/api/graphql-api/admin/settings/exchange-rates/',
                        collapsed: true,
                        items: [
                          { text: 'List Exchange Rates', link: '/api/graphql-api/admin/settings/exchange-rates/list' },
                          { text: 'Get an Exchange Rate', link: '/api/graphql-api/admin/settings/exchange-rates/detail' },
                          { text: 'Create Exchange Rate', link: '/api/graphql-api/admin/settings/exchange-rates/create' },
                          { text: 'Update Exchange Rate', link: '/api/graphql-api/admin/settings/exchange-rates/update' },
                          { text: 'Delete Exchange Rate', link: '/api/graphql-api/admin/settings/exchange-rates/delete' },
                          { text: 'Mass Delete Exchange Rates', link: '/api/graphql-api/admin/settings/exchange-rates/mass-delete' },
                          { text: 'Update Exchange Rates from the Rate Provider', link: '/api/graphql-api/admin/settings/exchange-rates/update-rates' },
                        ]
                      },
                      {
                        text: 'Inventory Sources',
                        link: '/api/graphql-api/admin/settings/inventory-sources/',
                        collapsed: true,
                        items: [
                          { text: 'List Inventory Sources', link: '/api/graphql-api/admin/settings/inventory-sources/list' },
                          { text: 'Get an Inventory Source', link: '/api/graphql-api/admin/settings/inventory-sources/detail' },
                          { text: 'Create Inventory Source', link: '/api/graphql-api/admin/settings/inventory-sources/create' },
                          { text: 'Update Inventory Source', link: '/api/graphql-api/admin/settings/inventory-sources/update' },
                          { text: 'Delete Inventory Source', link: '/api/graphql-api/admin/settings/inventory-sources/delete' },
                          { text: 'Mass Delete Inventory Sources', link: '/api/graphql-api/admin/settings/inventory-sources/mass-delete' },
                        ]
                      },
                      {
                        text: 'Channels',
                        link: '/api/graphql-api/admin/settings/channels/',
                        collapsed: true,
                        items: [
                          { text: 'List Channels', link: '/api/graphql-api/admin/settings/channels/list' },
                          { text: 'Get a Channel', link: '/api/graphql-api/admin/settings/channels/detail' },
                          { text: 'Create Channel', link: '/api/graphql-api/admin/settings/channels/create' },
                          { text: 'Update Channel', link: '/api/graphql-api/admin/settings/channels/update' },
                          { text: 'Delete Channel', link: '/api/graphql-api/admin/settings/channels/delete' },
                        ]
                      },
                      {
                        text: 'Admin Users',
                        link: '/api/graphql-api/admin/settings/users/',
                        collapsed: true,
                        items: [
                          { text: 'List Admin Users', link: '/api/graphql-api/admin/settings/users/list' },
                          { text: 'Get an Admin User', link: '/api/graphql-api/admin/settings/users/detail' },
                          { text: 'Create Admin User', link: '/api/graphql-api/admin/settings/users/create' },
                          { text: 'Update Admin User', link: '/api/graphql-api/admin/settings/users/update' },
                          { text: 'Delete Admin User', link: '/api/graphql-api/admin/settings/users/delete' },
                          { text: 'Delete My Account', link: '/api/graphql-api/admin/settings/users/delete-self' },
                        ]
                      },
                      {
                        text: 'Roles',
                        link: '/api/graphql-api/admin/settings/roles/',
                        collapsed: true,
                        items: [
                          { text: 'List Roles (GraphQL)', link: '/api/graphql-api/admin/settings/roles/list' },
                          { text: 'Get a Role (GraphQL)', link: '/api/graphql-api/admin/settings/roles/detail' },
                          { text: 'Create Role (GraphQL)', link: '/api/graphql-api/admin/settings/roles/create' },
                          { text: 'Update Role (GraphQL)', link: '/api/graphql-api/admin/settings/roles/update' },
                          { text: 'Delete Role (GraphQL)', link: '/api/graphql-api/admin/settings/roles/delete' },
                        ]
                      },
                      {
                        text: 'API Tokens',
                        link: '/api/graphql-api/admin/settings/api-tokens/',
                        collapsed: true,
                        items: [
                          { text: 'List API Tokens', link: '/api/graphql-api/admin/settings/api-tokens/list' },
                          { text: 'Get an API Token', link: '/api/graphql-api/admin/settings/api-tokens/detail' },
                          { text: 'Revoke an API Token', link: '/api/graphql-api/admin/settings/api-tokens/delete' },
                        ]
                      },
                      {
                        text: 'API Sessions',
                        link: '/api/graphql-api/admin/settings/api-sessions/',
                        collapsed: true,
                        items: [
                          { text: 'List Every Active Admin API Session', link: '/api/graphql-api/admin/settings/api-sessions/list' },
                          { text: 'List Another Admin User\'s Active Sessions', link: '/api/graphql-api/admin/settings/api-sessions/user-sessions' },
                          { text: 'Revoke Every Session of an Admin User', link: '/api/graphql-api/admin/settings/api-sessions/user-sessions-revoke' },
                        ]
                      },
                      {
                        text: 'Tax Categories',
                        link: '/api/graphql-api/admin/settings/tax-categories/',
                        collapsed: true,
                        items: [
                          { text: 'List Tax Categories', link: '/api/graphql-api/admin/settings/tax-categories/list' },
                          { text: 'Get a Tax Category', link: '/api/graphql-api/admin/settings/tax-categories/detail' },
                          { text: 'Create a Tax Category', link: '/api/graphql-api/admin/settings/tax-categories/create' },
                          { text: 'Update a Tax Category', link: '/api/graphql-api/admin/settings/tax-categories/update' },
                          { text: 'Delete a Tax Category', link: '/api/graphql-api/admin/settings/tax-categories/delete' },
                        ]
                      },
                      {
                        text: 'Tax Rates',
                        link: '/api/graphql-api/admin/settings/tax-rates/',
                        collapsed: true,
                        items: [
                          { text: 'List Tax Rates', link: '/api/graphql-api/admin/settings/tax-rates/list' },
                          { text: 'Get a Tax Rate', link: '/api/graphql-api/admin/settings/tax-rates/detail' },
                          { text: 'Create Tax Rate', link: '/api/graphql-api/admin/settings/tax-rates/create' },
                          { text: 'Update Tax Rate', link: '/api/graphql-api/admin/settings/tax-rates/update' },
                          { text: 'Delete Tax Rate', link: '/api/graphql-api/admin/settings/tax-rates/delete' },
                        ]
                      },
                      {
                        text: 'Return Reasons',
                        link: '/api/graphql-api/admin/settings/return-reasons/',
                        collapsed: true,
                        items: [
                          { text: 'List RMA Reasons', link: '/api/graphql-api/admin/settings/return-reasons/queries/list' },
                          { text: 'Get an RMA Reason', link: '/api/graphql-api/admin/settings/return-reasons/queries/get' },
                          { text: 'Create an RMA Reason', link: '/api/graphql-api/admin/settings/return-reasons/mutations/create' },
                          { text: 'Update an RMA Reason', link: '/api/graphql-api/admin/settings/return-reasons/mutations/update' },
                          { text: 'Delete an RMA Reason', link: '/api/graphql-api/admin/settings/return-reasons/mutations/delete' },
                          { text: 'Mass Delete RMA Reasons', link: '/api/graphql-api/admin/settings/return-reasons/mutations/mass-delete' },
                          { text: 'Mass Update RMA Reason Status', link: '/api/graphql-api/admin/settings/return-reasons/mutations/mass-update-status' },
                        ]
                      },
                      {
                        text: 'Return Rules',
                        link: '/api/graphql-api/admin/settings/return-rules/',
                        collapsed: true,
                        items: [
                          { text: 'List RMA Rules', link: '/api/graphql-api/admin/settings/return-rules/queries/list' },
                          { text: 'Get an RMA Rule', link: '/api/graphql-api/admin/settings/return-rules/queries/get' },
                          { text: 'Create an RMA Rule', link: '/api/graphql-api/admin/settings/return-rules/mutations/create' },
                          { text: 'Update an RMA Rule', link: '/api/graphql-api/admin/settings/return-rules/mutations/update' },
                          { text: 'Delete an RMA Rule', link: '/api/graphql-api/admin/settings/return-rules/mutations/delete' },
                          { text: 'Mass Delete RMA Rules', link: '/api/graphql-api/admin/settings/return-rules/mutations/mass-delete' },
                          { text: 'Mass Update RMA Rule Status', link: '/api/graphql-api/admin/settings/return-rules/mutations/mass-update-status' },
                        ]
                      },
                      {
                        text: 'Return Statuses',
                        link: '/api/graphql-api/admin/settings/return-statuses/',
                        collapsed: true,
                        items: [
                          { text: 'List RMA Statuses', link: '/api/graphql-api/admin/settings/return-statuses/queries/list' },
                          { text: 'Get an RMA Status', link: '/api/graphql-api/admin/settings/return-statuses/queries/get' },
                          { text: 'Create an RMA Status', link: '/api/graphql-api/admin/settings/return-statuses/mutations/create' },
                          { text: 'Update an RMA Status', link: '/api/graphql-api/admin/settings/return-statuses/mutations/update' },
                          { text: 'Delete an RMA Status', link: '/api/graphql-api/admin/settings/return-statuses/mutations/delete' },
                          { text: 'Mass Delete RMA Statuses', link: '/api/graphql-api/admin/settings/return-statuses/mutations/mass-delete' },
                          { text: 'Mass Update RMA Status Active Flag', link: '/api/graphql-api/admin/settings/return-statuses/mutations/mass-update-status' },
                        ]
                      },
                      {
                        text: 'Return Custom Fields',
                        link: '/api/graphql-api/admin/settings/return-custom-fields/',
                        collapsed: true,
                        items: [
                          { text: 'List RMA Custom Fields', link: '/api/graphql-api/admin/settings/return-custom-fields/queries/list' },
                          { text: 'Get an RMA Custom Field', link: '/api/graphql-api/admin/settings/return-custom-fields/queries/get' },
                          { text: 'Create an RMA Custom Field', link: '/api/graphql-api/admin/settings/return-custom-fields/mutations/create' },
                          { text: 'Update an RMA Custom Field', link: '/api/graphql-api/admin/settings/return-custom-fields/mutations/update' },
                          { text: 'Delete an RMA Custom Field', link: '/api/graphql-api/admin/settings/return-custom-fields/mutations/delete' },
                          { text: 'Mass Delete RMA Custom Fields', link: '/api/graphql-api/admin/settings/return-custom-fields/mutations/mass-delete' },
                          { text: 'Mass Update RMA Custom Field Status', link: '/api/graphql-api/admin/settings/return-custom-fields/mutations/mass-update-status' },
                        ]
                      },
                      {
                        text: 'Data Transfer Imports',
                        link: '/api/graphql-api/admin/settings/data-transfer-imports/overview',
                        collapsed: true,
                        items: [
                          { text: 'Data Transfer Imports', link: '/api/graphql-api/admin/settings/data-transfer-imports/overview' },
                          { text: 'List Imports (GraphQL)', link: '/api/graphql-api/admin/settings/data-transfer-imports/list' },
                          { text: 'Get an Import (GraphQL)', link: '/api/graphql-api/admin/settings/data-transfer-imports/detail' },
                          { text: 'Create Import (GraphQL)', link: '/api/graphql-api/admin/settings/data-transfer-imports/create' },
                          { text: 'Validate Import (GraphQL)', link: '/api/graphql-api/admin/settings/data-transfer-imports/validate' },
                          { text: 'Start Import (GraphQL)', link: '/api/graphql-api/admin/settings/data-transfer-imports/start' },
                          { text: 'Link Import (GraphQL)', link: '/api/graphql-api/admin/settings/data-transfer-imports/link' },
                          { text: 'Index Import (GraphQL)', link: '/api/graphql-api/admin/settings/data-transfer-imports/index' },
                          { text: 'Get the Statistics of an Import (GraphQL)', link: '/api/graphql-api/admin/settings/data-transfer-imports/stats' },
                          { text: 'Delete Import (GraphQL)', link: '/api/graphql-api/admin/settings/data-transfer-imports/delete' },
                          { text: 'Cancel Import (GraphQL)', link: '/api/graphql-api/admin/settings/data-transfer-imports/cancel' },
                        ]
                      }
                    ]
                  },
                  {
                    text: 'Dashboard',
                    link: '/api/graphql-api/admin/dashboard/',
                    collapsed: true,
                    items: [
                      { text: 'Get the Dashboard Statistics (GraphQL)', link: '/api/graphql-api/admin/dashboard/stats' },
                    ]
                  },
                  {
                    text: 'Reporting',
                    link: '/api/graphql-api/admin/reporting/',
                    collapsed: true,
                    items: [
                      { text: 'Get the Reporting Overview (GraphQL)', link: '/api/graphql-api/admin/reporting/overview' },
                      { text: 'Get the Sales Report (GraphQL)', link: '/api/graphql-api/admin/reporting/sales' },
                      { text: 'Get the Customers Report (GraphQL)', link: '/api/graphql-api/admin/reporting/customers' },
                      { text: 'Get the Products Report (GraphQL)', link: '/api/graphql-api/admin/reporting/products' },
                    ]
                  },
                  {
                    text: 'Marketing',
                    link: '/api/graphql-api/admin/marketing/',
                    collapsed: true,
                    items: [
                      {
                        text: 'Promotions',
                        link: '/api/graphql-api/admin/marketing/promotions/',
                        collapsed: true,
                        items: [
                          {
                            text: 'Catalog Rules',
                            link: '/api/graphql-api/admin/marketing/promotions/catalog-rules/',
                            collapsed: true,
                            items: [
                              { text: 'List Catalog Rules', link: '/api/graphql-api/admin/marketing/promotions/catalog-rules-list' },
                              { text: 'Get a Catalog Rule', link: '/api/graphql-api/admin/marketing/promotions/catalog-rules-detail' },
                              { text: 'Create Catalog Rule', link: '/api/graphql-api/admin/marketing/promotions/catalog-rules-create' },
                              { text: 'Update Catalog Rule', link: '/api/graphql-api/admin/marketing/promotions/catalog-rules-update' },
                              { text: 'Delete Catalog Rule', link: '/api/graphql-api/admin/marketing/promotions/catalog-rules-delete' },
                              { text: 'Mass Delete Catalog Rules', link: '/api/graphql-api/admin/marketing/promotions/catalog-rules-mass-delete' },
                            ]
                          },
                          {
                            text: 'Cart Rules',
                            link: '/api/graphql-api/admin/marketing/promotions/cart-rules/',
                            collapsed: true,
                            items: [
                              { text: 'List Cart Rules', link: '/api/graphql-api/admin/marketing/promotions/cart-rules-list' },
                              { text: 'Get a Cart Rule', link: '/api/graphql-api/admin/marketing/promotions/cart-rules-detail' },
                              { text: 'Copy Cart Rule', link: '/api/graphql-api/admin/marketing/promotions/cart-rules-copy' },
                              { text: 'Create Cart Rule', link: '/api/graphql-api/admin/marketing/promotions/cart-rules-create' },
                              { text: 'Update Cart Rule', link: '/api/graphql-api/admin/marketing/promotions/cart-rules-update' },
                              { text: 'Delete Cart Rule', link: '/api/graphql-api/admin/marketing/promotions/cart-rules-delete' },
                              { text: 'Mass Delete Cart Rules', link: '/api/graphql-api/admin/marketing/promotions/cart-rules-mass-delete' },
                            ]
                          },
                          {
                            text: 'Cart Rule Coupons',
                            link: '/api/graphql-api/admin/marketing/promotions/cart-rule-coupons/',
                            collapsed: true,
                            items: [
                              { text: 'List Cart Rule Coupons', link: '/api/graphql-api/admin/marketing/promotions/cart-rule-coupons-list' },
                              { text: 'Create Cart Rule Coupon', link: '/api/graphql-api/admin/marketing/promotions/cart-rule-coupons-create' },
                              { text: 'Generate Cart Rule Coupons', link: '/api/graphql-api/admin/marketing/promotions/cart-rule-coupons-generate' },
                              { text: 'Delete Cart Rule Coupon', link: '/api/graphql-api/admin/marketing/promotions/cart-rule-coupons-delete' },
                              { text: 'Mass Delete Cart Rule Coupons', link: '/api/graphql-api/admin/marketing/promotions/cart-rule-coupons-mass-delete' },
                            ]
                          },
                        ]
                      },
                      {
                        text: 'Communications',
                        link: '/api/graphql-api/admin/marketing/communications/',
                        collapsed: true,
                        items: [
                          {
                            text: 'Email Templates',
                            link: '/api/graphql-api/admin/marketing/communications/templates/',
                            collapsed: true,
                            items: [
                              { text: 'List Email Templates', link: '/api/graphql-api/admin/marketing/communications/templates-list' },
                              { text: 'Get an Email Template', link: '/api/graphql-api/admin/marketing/communications/templates-detail' },
                              { text: 'Create Email Template', link: '/api/graphql-api/admin/marketing/communications/templates-create' },
                              { text: 'Update Email Template', link: '/api/graphql-api/admin/marketing/communications/templates-update' },
                              { text: 'Delete Email Template', link: '/api/graphql-api/admin/marketing/communications/templates-delete' },
                            ]
                          },
                          {
                            text: 'Events',
                            link: '/api/graphql-api/admin/marketing/communications/events/',
                            collapsed: true,
                            items: [
                              { text: 'List Events', link: '/api/graphql-api/admin/marketing/communications/events-list' },
                              { text: 'Get a Marketing Event', link: '/api/graphql-api/admin/marketing/communications/events-detail' },
                              { text: 'Create Event', link: '/api/graphql-api/admin/marketing/communications/events-create' },
                              { text: 'Update Event', link: '/api/graphql-api/admin/marketing/communications/events-update' },
                              { text: 'Delete Event', link: '/api/graphql-api/admin/marketing/communications/events-delete' },
                            ]
                          },
                          {
                            text: 'Campaigns',
                            link: '/api/graphql-api/admin/marketing/communications/campaigns/',
                            collapsed: true,
                            items: [
                              { text: 'List Campaigns', link: '/api/graphql-api/admin/marketing/communications/campaigns-list' },
                              { text: 'Get a Campaign', link: '/api/graphql-api/admin/marketing/communications/campaigns-detail' },
                              { text: 'Create Campaign', link: '/api/graphql-api/admin/marketing/communications/campaigns-create' },
                              { text: 'Update Campaign', link: '/api/graphql-api/admin/marketing/communications/campaigns-update' },
                              { text: 'Delete Campaign', link: '/api/graphql-api/admin/marketing/communications/campaigns-delete' },
                              { text: 'Send Campaign', link: '/api/graphql-api/admin/marketing/communications/campaigns-send' },
                            ]
                          },
                          {
                            text: 'Newsletter Subscribers',
                            link: '/api/graphql-api/admin/marketing/communications/subscribers/',
                            collapsed: true,
                            items: [
                              { text: 'List Newsletter Subscribers', link: '/api/graphql-api/admin/marketing/communications/subscribers-list' },
                              { text: 'Get a Newsletter Subscription', link: '/api/graphql-api/admin/marketing/communications/subscribers-detail' },
                              { text: 'Toggle Subscription', link: '/api/graphql-api/admin/marketing/communications/subscribers-toggle' },
                              { text: 'Delete Subscriber', link: '/api/graphql-api/admin/marketing/communications/subscribers-delete' },
                            ]
                          },
                        ]
                      },
                      {
                        text: 'Search SEO',
                        link: '/api/graphql-api/admin/marketing/search-seo/',
                        collapsed: true,
                        items: [
                          {
                            text: 'URL Rewrites',
                            link: '/api/graphql-api/admin/marketing/search-seo/url-rewrites/',
                            collapsed: true,
                            items: [
                              { text: 'List URL Rewrites', link: '/api/graphql-api/admin/marketing/search-seo/url-rewrites-list' },
                              { text: 'Get a URL Rewrite', link: '/api/graphql-api/admin/marketing/search-seo/url-rewrites-detail' },
                              { text: 'Create URL Rewrite', link: '/api/graphql-api/admin/marketing/search-seo/url-rewrites-create' },
                              { text: 'Update URL Rewrite', link: '/api/graphql-api/admin/marketing/search-seo/url-rewrites-update' },
                              { text: 'Delete URL Rewrite', link: '/api/graphql-api/admin/marketing/search-seo/url-rewrites-delete' },
                              { text: 'Mass Delete URL Rewrites', link: '/api/graphql-api/admin/marketing/search-seo/url-rewrites-mass-delete' },
                            ]
                          },
                          {
                            text: 'Search Terms',
                            link: '/api/graphql-api/admin/marketing/search-seo/search-terms/',
                            collapsed: true,
                            items: [
                              { text: 'List Search Terms', link: '/api/graphql-api/admin/marketing/search-seo/search-terms-list' },
                              { text: 'Get a Search Term', link: '/api/graphql-api/admin/marketing/search-seo/search-terms-detail' },
                              { text: 'Create a Search Term', link: '/api/graphql-api/admin/marketing/search-seo/search-terms-create' },
                              { text: 'Update Search Term', link: '/api/graphql-api/admin/marketing/search-seo/search-terms-update' },
                              { text: 'Delete Search Term', link: '/api/graphql-api/admin/marketing/search-seo/search-terms-delete' },
                              { text: 'Mass Delete Search Terms', link: '/api/graphql-api/admin/marketing/search-seo/search-terms-mass-delete' },
                            ]
                          },
                          {
                            text: 'Search Synonyms',
                            link: '/api/graphql-api/admin/marketing/search-seo/search-synonyms/',
                            collapsed: true,
                            items: [
                              { text: 'List Search Synonyms', link: '/api/graphql-api/admin/marketing/search-seo/search-synonyms-list' },
                              { text: 'Get a Search Synonym', link: '/api/graphql-api/admin/marketing/search-seo/search-synonyms-detail' },
                              { text: 'Create Search Synonym', link: '/api/graphql-api/admin/marketing/search-seo/search-synonyms-create' },
                              { text: 'Update Search Synonym', link: '/api/graphql-api/admin/marketing/search-seo/search-synonyms-update' },
                              { text: 'Delete Search Synonym', link: '/api/graphql-api/admin/marketing/search-seo/search-synonyms-delete' },
                              { text: 'Mass Delete Search Synonyms', link: '/api/graphql-api/admin/marketing/search-seo/search-synonyms-mass-delete' },
                            ]
                          },
                          {
                            text: 'Sitemaps',
                            link: '/api/graphql-api/admin/marketing/search-seo/sitemaps/',
                            collapsed: true,
                            items: [
                              { text: 'List Sitemaps', link: '/api/graphql-api/admin/marketing/search-seo/sitemaps-list' },
                              { text: 'Get a Sitemap', link: '/api/graphql-api/admin/marketing/search-seo/sitemaps-detail' },
                              { text: 'Create Sitemap', link: '/api/graphql-api/admin/marketing/search-seo/sitemaps-create' },
                              { text: 'Update Sitemap', link: '/api/graphql-api/admin/marketing/search-seo/sitemaps-update' },
                              { text: 'Delete Sitemap', link: '/api/graphql-api/admin/marketing/search-seo/sitemaps-delete' },
                              { text: 'Generate Sitemap', link: '/api/graphql-api/admin/marketing/search-seo/sitemaps-generate' },
                            ]
                          },
                        ]
                      },
                    ]
                  },
                  {
                    text: 'Configuration',
                    collapsed: true,
                    link: '/api/graphql-api/admin/configuration/',
                    items: [
                      { text: 'Get the Configuration Menu (GraphQL)', link: '/api/graphql-api/admin/configuration/menu' },
                      { text: 'List the Configuration Slugs (GraphQL)', link: '/api/graphql-api/admin/configuration/slugs' },
                      { text: 'Get the Configuration Values of a Slug (GraphQL)', link: '/api/graphql-api/admin/configuration/values' },
                      { text: 'Update the Configuration Values of a Slug (GraphQL)', link: '/api/graphql-api/admin/configuration/update' },
                    ]
                  }
                ]
              },
              { text: 'Identifiers — `id`, `_id` and IRIs', link: '/api/graphql-api/identifiers' },
              { text: 'Interactive Playground Guide', link: '/api/graphql-api/playground' },
              { text: 'Best Practices and Testing', link: '/api/graphql-api/best-practices' },
              { text: 'Cursor Pagination', link: '/api/graphql-api/pagination' },
              { text: 'Integration Guides', link: '/api/graphql-api/integrations' },
            ]
          },
          { 
            text: 'Rest API',
            collapsed: true,
            items: [
              { text: 'REST API - Introduction', link: '/api/rest-api/introduction' },
              { text: 'Authentication (REST)', link: '/api/rest-api/authentication' },

              {
                text: 'Shop API',
                collapsed: true,
                items: [
                  { text: 'Shop API Resources', link: '/api/rest-api/shop-resources' },
                  {
                    text: 'Locales',
                    collapsed: true,
                    link: '/api/rest-api/shop/locales/',
                    items: [ 
                      { text: 'List Store Locales', link: '/api/rest-api/shop/locales/get-locales' },
                      { text: 'Get a Locale by ID', link: '/api/rest-api/shop/locales/get-single-locale' }
                    ]
                  },
                  {
                    text: 'Categories',
                    collapsed: true,
                    link: '/api/rest-api/shop/categories/',
                    items: [
                          { text: 'List Categories and Get One by ID', link: '/api/rest-api/shop/categories/get-categories' },
                          { text: 'Get Hierarchical Category Tree Structure', link: '/api/rest-api/shop/categories/get-category-tree' },
                          { text: 'List the Filterable Attributes of a Category', link: '/api/rest-api/shop/categories/get-category-attributes' },
                    ]
                  },
                  {
                    text: 'Theme',
                    collapsed: true,
                    link: '/api/rest-api/shop/theme/',
                    items: [
                          { text: 'Get the Active Theme of the Current Channel', link: '/api/rest-api/shop/theme/' },
                    ]
                  },
                  {
                    text: 'Sections',
                    collapsed: true,
                    link: '/api/rest-api/shop/sections/',
                    items: [
                          { text: 'List Storefront Sections', link: '/api/rest-api/shop/sections/list' },
                          { text: 'Get a Storefront Section by ID', link: '/api/rest-api/shop/sections/detail' },
                    ]
                  },
                  {
                    text: 'CMS Pages',
                    collapsed: true,
                    link: '/api/rest-api/shop/cms-pages/',
                    items: [
                      { text: 'List CMS Pages', link: '/api/rest-api/shop/cms-pages/list-pages' },
                      { text: 'Get a Single CMS Page by ID', link: '/api/rest-api/shop/cms-pages/get-page' },
                      { text: 'List CMS Page Translations', link: '/api/rest-api/shop/cms-pages/list-page-translations' },
                      { text: 'Get a Single CMS Page Translation by ID', link: '/api/rest-api/shop/cms-pages/get-page-translation' },
                    ]
                  },
                  {
                    text: 'Products',
                    collapsed: true,
                    link: '/api/rest-api/shop/products/',
                    items: [
                          { text: 'List Products with Search, Filters, Sorting and Pagination', link: '/api/rest-api/shop/products/get-products' },
                          { text: 'Search Products', link: '/api/rest-api/shop/products/search-product' },
                          { text: 'Get a Single Product by ID', link: '/api/rest-api/shop/products/get-product' },
                          { text: 'Get Available Booking Slots for a Product on a Specific Date', link: '/api/rest-api/shop/products/get-booking-slots' },
                          { text: 'List the Sub-Resources of a Product', link: '/api/rest-api/shop/products/product-subresources' },
                          { text: 'List the Type-Specific Sub-Resources of a Product', link: '/api/rest-api/shop/products/product-type-subresources' },
                          { text: 'Download a Product File or Image Attribute', link: '/api/rest-api/shop/products/get-product-attribute-file' },
                          { text: 'Get the Redirect of a Search Term', link: '/api/rest-api/shop/products/search-redirect' },
                    ]
                  },
                  {
                    text: 'Search',
                    collapsed: true,
                    link: '/api/rest-api/shop/search/',
                    items: [
                      { text: 'Search Products by Image', link: '/api/rest-api/shop/search/' },
                    ]
                  },
                  {
                    text: 'Product Review',
                    collapsed: true,
                    link: '/api/rest-api/shop/product-reviews/',
                    items: [
                          { text: 'List Reviews for a Product', link: '/api/rest-api/shop/product-reviews/get-product-reviews' },
                          { text: 'Get a Single Product Review by ID', link: '/api/rest-api/shop/product-reviews/get-product-review' },
                          { text: 'Create a Product Review', link: '/api/rest-api/shop/product-reviews/create-product-review' },
                          { text: 'Update an Existing Product Review', link: '/api/rest-api/shop/product-reviews/update-product-review' },
                          { text: 'Delete a Product Review', link: '/api/rest-api/shop/product-reviews/delete-product-review' },
                          { text: 'Translate an Approved Product Review', link: '/api/rest-api/shop/product-reviews/translate-product-review' },
                    ]
                  },
                  {
                    text: 'Attribute',
                    collapsed: true,
                    link: '/api/rest-api/shop/attributes/',
                    items: [
                          { text: 'List Attributes and Get One by ID', link: '/api/rest-api/shop/attributes/get-attributes' },
                          { text: 'Attribute Options', link: '/api/rest-api/shop/attributes/get-attribute-options' },
                          { text: 'Attribute Translations', link: '/api/rest-api/shop/attributes/get-attribute-translations' },
                    ]
                  },
                  {
                    text: 'Channel',
                    collapsed: true,
                    link: '/api/rest-api/shop/channels/',
                    items: [
                          { text: 'List Channels and Get One by ID', link: '/api/rest-api/shop/channels/get-channels' },
                          { text: 'Channel Translations', link: '/api/rest-api/shop/channels/get-channel-translations' },
                    ]
                  },
                  {
                    text: 'Currencies',
                    collapsed: true,
                    link: '/api/rest-api/shop/currencies/get-currencies',
                    items: [
                      { text: 'List Currencies and Get One by ID', link: '/api/rest-api/shop/currencies/get-currencies' },
                    ]
                  },
                  {
                    text: 'Store Configuration',
                    collapsed: true,
                    link: '/api/rest-api/shop/store-config/',
                    items: [
                      { text: 'Get the Public Store Settings of the Current Channel', link: '/api/rest-api/shop/store-config/' },
                    ]
                  },
                  {
                    text: 'URL Resolver',
                    collapsed: true,
                    link: '/api/rest-api/shop/url-resolver/',
                    items: [
                      { text: 'Resolve a Storefront URL', link: '/api/rest-api/shop/url-resolver/' },
                    ]
                  },
                  {
                    text: 'Country and State',
                    collapsed: true,
                    link: '/api/rest-api/shop/countries/',
                    items: [
                          { text: 'List Countries and Get One by ID', link: '/api/rest-api/shop/countries/get-countries' },
                          { text: 'Country States', link: '/api/rest-api/shop/countries/get-country-states' },
                    ]
                  },
                  {
                    text: 'Customer',
                    collapsed: true,
                    link: '/api/rest-api/shop/customers/',
                    items: [
                          { text: 'Register a New Customer', link: '/api/rest-api/shop/customers/customer-registration' },
                          { text: 'Log In with Email and Password', link: '/api/rest-api/shop/customers/customer-login' },
                          { text: 'Log In with a Social Account', link: '/api/rest-api/shop/customers/social-login' },
                          { text: 'Verify Customer Bearer Token', link: '/api/rest-api/shop/customers/customer-verify-token' },
                          { text: 'Log Out of the Current Session', link: '/api/rest-api/shop/customers/customer-logout' },
                          { text: 'Refresh the Access Token', link: '/api/rest-api/shop/customers/refresh-token' },
                          { text: 'List the Signed-in Customer\'s Active Sessions', link: '/api/rest-api/shop/customers/list-customer-sessions' },
                          { text: 'Revoke One of My Sessions', link: '/api/rest-api/shop/customers/revoke-customer-session' },
                          { text: 'Log Out of Every Session', link: '/api/rest-api/shop/customers/logout-all-sessions' },
                          { text: 'Request a Password Reset Link', link: '/api/rest-api/shop/customers/forgot-password' },
                          { text: 'Reset Customer Password Using Token', link: '/api/rest-api/shop/customers/reset-password' },
                          { text: 'Resend Customer Verification Email', link: '/api/rest-api/shop/customers/resend-verification-email' },
                          { text: 'Verify Customer Account with Email Token', link: '/api/rest-api/shop/customers/verify-account' },
                          { text: 'Change the Customer Password', link: '/api/rest-api/shop/customers/change-password' },
                          { text: 'Get All Customer Addresses', link: '/api/rest-api/shop/customers/get-customer-addresses' },
                          { text: 'Create a Customer Address', link: '/api/rest-api/shop/customers/create-customer-address' },
                          { text: 'Update a Customer Address', link: '/api/rest-api/shop/customers/update-customer-address' },
                          { text: 'Delete a Customer Address', link: '/api/rest-api/shop/customers/delete-customer-address' },
                          { text: 'Get the Customer Profile', link: '/api/rest-api/shop/customers/get-customer-profile' },
                          { text: 'Update the Customer Profile', link: '/api/rest-api/shop/customers/update-customer-profile' },
                          { text: 'Delete the Customer Account', link: '/api/rest-api/shop/customers/delete-customer-profile' },
                          { text: 'Customer Orders', link: '/api/rest-api/shop/customer-orders/' },
                          { text: 'List the Customer\'s Orders', link: '/api/rest-api/shop/customer-orders/get-customer-orders' },
                          { text: 'Get an Order of the Customer', link: '/api/rest-api/shop/customer-orders/get-customer-order' },
                          { text: 'List Shipments for the Authenticated Customer', link: '/api/rest-api/shop/customer-orders/get-customer-order-shipments' },
                          { text: 'Get a Shipment of the Customer', link: '/api/rest-api/shop/customer-orders/get-customer-order-shipment' },
                          { text: 'List the Customer\'s Shipped Items', link: '/api/rest-api/shop/customer-orders/get-customer-order-shipment-items' },
                          { text: 'Get a Shipped Item of the Customer', link: '/api/rest-api/shop/customer-orders/get-customer-order-shipment-item' },
                          { text: 'List Invoices for the Authenticated Customer', link: '/api/rest-api/shop/customer-invoices/get-customer-invoices' },
                          { text: 'Get an Invoice of the Customer', link: '/api/rest-api/shop/customer-invoices/get-customer-invoice' },
                          { text: 'Download Invoice PDF', link: '/api/rest-api/shop/customer-invoices/download-customer-invoice-pdf' },
                          { text: 'List the Customer\'s Downloadable Products', link: '/api/rest-api/shop/customer-downloadable-products/get-customer-downloadable-products' },
                          { text: 'Get a Downloadable-Product Purchase', link: '/api/rest-api/shop/customer-downloadable-products/get-customer-downloadable-product' },
                          { text: 'Download Purchased Downloadable Product', link: '/api/rest-api/shop/customer-downloadable-products/download-customer-downloadable-product' },
                          { text: 'List Reviews Submitted by the Authenticated Customer', link: '/api/rest-api/shop/customer-reviews/get-customer-reviews' },
                          { text: 'Get One of the Customer\'s Reviews', link: '/api/rest-api/shop/customer-reviews/get-customer-review' },
                    ]
                  },
                  {
                    text: 'GDPR Requests',
                    collapsed: true,
                    link: '/api/rest-api/shop/gdpr-requests/',
                    items: [
                          { text: 'Check Whether GDPR Requests Are Enabled', link: '/api/rest-api/shop/gdpr-requests/gdpr-status' },
                          { text: 'List the Customer\'s Own GDPR Data Requests', link: '/api/rest-api/shop/gdpr-requests/list-gdpr-requests' },
                          { text: 'Get One of the Customer\'s Own GDPR Data Requests', link: '/api/rest-api/shop/gdpr-requests/view-gdpr-request' },
                          { text: 'Raise a GDPR Data Request', link: '/api/rest-api/shop/gdpr-requests/create-gdpr-request' },
                          { text: 'Revoke a GDPR Data Request', link: '/api/rest-api/shop/gdpr-requests/revoke-gdpr-request' },
                          { text: 'Delete a GDPR Data Request', link: '/api/rest-api/shop/gdpr-requests/delete-gdpr-request' },
                          { text: 'Export the Authenticated Customer Data', link: '/api/rest-api/shop/gdpr-requests/export-gdpr-data' },
                          { text: 'Download GDPR Data PDF', link: '/api/rest-api/shop/gdpr-requests/download-gdpr-data-pdf' },
                    ]
                  },
                  {
                    text: 'Returns (RMA)',
                    collapsed: true,
                    link: '/api/rest-api/shop/returns/',
                    items: [
                          { text: 'List the Customer\'s Return Requests', link: '/api/rest-api/shop/returns/list-returns' },
                          { text: 'Get One of the Customer\'s Return Requests', link: '/api/rest-api/shop/returns/view-return' },
                          { text: 'Raise a Return Request', link: '/api/rest-api/shop/returns/create-return' },
                          { text: 'Cancel a Return Request', link: '/api/rest-api/shop/returns/cancel-return' },
                          { text: 'Reopen a Return Request', link: '/api/rest-api/shop/returns/reopen-return' },
                          { text: 'Close a Return Request', link: '/api/rest-api/shop/returns/close-return' },
                          { text: 'List the Orders a Return Can Still Be Raised Against', link: '/api/rest-api/shop/returns/list-returnable-orders' },
                          { text: 'List Return-Eligible Items', link: '/api/rest-api/shop/returns/list-returnable-items' },
                          { text: 'List Active Return Reasons for a Resolution Type', link: '/api/rest-api/shop/returns/list-return-reasons' },
                          { text: 'List the Active Custom Fields of the Return Form', link: '/api/rest-api/shop/returns/list-return-custom-fields' },
                          { text: 'List the Conversation Messages of a Return Request', link: '/api/rest-api/shop/returns/list-return-messages' },
                          { text: 'Send a Message on a Return Request', link: '/api/rest-api/shop/returns/send-return-message' },
                          { text: 'Show a Return Image', link: '/api/rest-api/shop/returns/get-return-image' },
                          { text: 'Download a Return Message Attachment', link: '/api/rest-api/shop/returns/get-return-message-attachment' },
                    ]
                  },
                  {
                    text: 'EU Withdrawal',
                    collapsed: true,
                    link: '/api/rest-api/shop/eu-withdrawal/',
                    items: [
                          { text: 'Check Whether EU Withdrawal Is Enabled', link: '/api/rest-api/shop/eu-withdrawal/eu-withdrawal-status' },
                          { text: 'List Withdrawal Declarations', link: '/api/rest-api/shop/eu-withdrawal/list-eu-withdrawals' },
                          { text: 'Get One of the Customer\'s Withdrawal Declarations', link: '/api/rest-api/shop/eu-withdrawal/view-eu-withdrawal' },
                          { text: 'File a Withdrawal Declaration as a Customer', link: '/api/rest-api/shop/eu-withdrawal/create-eu-withdrawal' },
                          { text: 'File a Withdrawal Declaration as a Guest', link: '/api/rest-api/shop/eu-withdrawal/create-guest-eu-withdrawal' },
                          { text: 'Read a Guest Withdrawal Confirmation', link: '/api/rest-api/shop/eu-withdrawal/read-guest-confirmation' },
                    ]
                  },
                  {
                    text: 'Cart',
                    collapsed: true,
                    link: '/api/rest-api/shop/cart/',
                    items: [
                          { text: 'Get the Cart', link: '/api/rest-api/shop/cart/get-cart' },
                          { text: 'Create a Cart', link: '/api/rest-api/shop/cart/create-cart' },
                          { text: 'Add a Product to the Cart', link: '/api/rest-api/shop/cart/add-to-cart' },
                          { text: 'Change the Quantity of a Cart Item', link: '/api/rest-api/shop/cart/update-cart-item' },
                          { text: 'Remove Cart Item', link: '/api/rest-api/shop/cart/remove-cart-item' },
                          { text: 'Apply a Coupon to the Cart', link: '/api/rest-api/shop/cart/apply-coupon' },
                          { text: 'Remove the Coupon from the Cart', link: '/api/rest-api/shop/cart/remove-coupon' },
                          { text: 'Merge a Guest Cart into the Customer Cart', link: '/api/rest-api/shop/cart/merge-cart' },
                          { text: 'Upload a File for a Customizable Option', link: '/api/rest-api/shop/cart/upload-customizable-file' },
                          { text: 'List Cross-Sell Products for the Current Cart', link: '/api/rest-api/shop/cart/cross-sells' },
                          { text: 'Estimate Shipping and Tax for the Cart', link: '/api/rest-api/shop/cart/estimate-shipping' },
                          { text: 'Move Cart Items to the Wishlist', link: '/api/rest-api/shop/cart/move-to-wishlist' },
                    ]
                  },
                  {
                    text: 'Checkout',
                    collapsed: true,
                    link: '/api/rest-api/shop/checkout/',
                    items: [
                          { text: 'Get the Billing and Shipping Addresses', link: '/api/rest-api/shop/checkout/get-addresses' },
                          { text: 'Get the Available Shipping Methods', link: '/api/rest-api/shop/checkout/get-shipping-methods' },
                          { text: 'Get the Available Payment Methods', link: '/api/rest-api/shop/checkout/get-payment-methods' },
                          { text: 'Save the Billing and Shipping Addresses', link: '/api/rest-api/shop/checkout/set-billing-address' },
                          { text: 'Select the Shipping Method', link: '/api/rest-api/shop/checkout/set-shipping-method' },
                          { text: 'Select the Payment Method', link: '/api/rest-api/shop/checkout/set-payment-method' },
                          { text: 'Place the Order', link: '/api/rest-api/shop/checkout/place-order' },
                          { text: 'Start Payment for an Online Payment Method', link: '/api/rest-api/shop/checkout/initiate-payment' },
                          { text: 'Confirm a Payment and Return Its Order', link: '/api/rest-api/shop/checkout/confirm-payment' },
                          { text: 'Generate the Checkout Success Message for a Placed Order', link: '/api/rest-api/shop/checkout/checkout-message' },
                    ]
                  },
                  {
                    text: 'Wishlist',
                    collapsed: true,
                    link: '/api/rest-api/shop/wishlist/',
                    items: [
                      { text: 'List the Customer\'s Wishlist Items', link: '/api/rest-api/shop/wishlist/list' },
                      { text: 'Create a Wishlist Item', link: '/api/rest-api/shop/wishlist/create' },
                      { text: 'Toggle a Product in Wishlist', link: '/api/rest-api/shop/wishlist/toggle' },
                      { text: 'Remove a Wishlist Item', link: '/api/rest-api/shop/wishlist/delete' },
                      { text: 'Delete All Wishlist Items', link: '/api/rest-api/shop/wishlist/delete-all' },
                      { text: 'Move a Wishlist Item to the Cart', link: '/api/rest-api/shop/wishlist/move-to-cart' },
                    ]
                  },
                  {
                    text: 'Compare',
                    collapsed: true,
                    link: '/api/rest-api/shop/compare/',
                    items: [
                      { text: 'List Compare Items', link: '/api/rest-api/shop/compare/list' },
                      { text: 'Get a Compare Item', link: '/api/rest-api/shop/compare/get' },
                      { text: 'Add a Product to Compare List', link: '/api/rest-api/shop/compare/create' },
                      { text: 'Remove a Compare Item', link: '/api/rest-api/shop/compare/delete' },
                      { text: 'Delete All Compare Items', link: '/api/rest-api/shop/compare/delete-all' },
                      { text: 'List the Comparable Attributes', link: '/api/rest-api/shop/compare/compare-attributes' },
                    ]
                  },
                  {
                    text: 'Contact Us',
                    collapsed: true,
                    link: '/api/rest-api/shop/contact-us/',
                    items: [
                      { text: 'Submit a Contact Us Inquiry', link: '/api/rest-api/shop/contact-us/submit-contact-us' },
                    ]
                  },
                  {
                    text: 'Newsletter',
                    collapsed: true,
                    link: '/api/rest-api/shop/newsletter/',
                    items: [
                      { text: 'Subscribe the Authenticated Customer to the Newsletter', link: '/api/rest-api/shop/newsletter/subscribe' },
                      { text: 'Unsubscribe Using a Newsletter Token', link: '/api/rest-api/shop/newsletter/unsubscribe' },
                    ]
                  },
                ]
              },
              {
                text: 'Admin API',
                collapsed: true,
                items: [
                  { text: 'Admin Authentication', link: '/api/rest-api/admin/authentication' },
                  {
                    text: 'Authentication Endpoints',
                    collapsed: true,
                    link: '/api/rest-api/admin/auth/',
                    items: [
                      { text: 'Log In with Email and Password', link: '/api/rest-api/admin/auth/login' },
                      { text: 'Finish a Login with a Two-Factor Code', link: '/api/rest-api/admin/auth/two-factor' },
                      { text: 'Refresh the Access Token', link: '/api/rest-api/admin/auth/refresh' },
                      { text: 'Log Out of the Current Session', link: '/api/rest-api/admin/auth/logout' },
                      { text: 'Log Out of Every Session', link: '/api/rest-api/admin/auth/logout-all' },
                      { text: 'Email a Password Reset Link', link: '/api/rest-api/admin/auth/forgot-password' },
                      { text: 'Reset a Password with the Emailed Token', link: '/api/rest-api/admin/auth/reset-password' },
                      { text: 'List My Active Sessions', link: '/api/rest-api/admin/auth/list-sessions' },
                      { text: 'Revoke One of My Sessions', link: '/api/rest-api/admin/auth/revoke-session' },
                    ]
                  },
                  {
                    text: 'Admin Profile',
                    link: '/api/rest-api/admin/profile/',
                    collapsed: true,
                    items: [
                      { text: 'Get My Account', link: '/api/rest-api/admin/profile/get-profile' },
                      { text: 'Update My Account', link: '/api/rest-api/admin/profile/update-account' },
                    ]
                  },
                  {
                    text: 'Navigation',
                    collapsed: true,
                    items: [
                      { text: 'Get the Admin Navigation Menu', link: '/api/rest-api/admin/navigation/menu' },
                      { text: 'Get the Permissions of the Authenticated Admin', link: '/api/rest-api/admin/navigation/permissions' },
                    ]
                  },
                  {
                    text: 'Catalog',
                    collapsed: true,
                    items: [
                      {
                        text: 'Products',
                        link: '/api/rest-api/admin/catalog/products/',
                        collapsed: true,
                        items: [
                          { text: 'List Catalog Products', link: '/api/rest-api/admin/catalog/products' },
                          { text: 'Search Products', link: '/api/rest-api/admin/catalog/products/list' },
                          { text: 'Get a Catalog Product', link: '/api/rest-api/admin/catalog/products/products-detail' },
                          { text: 'Create a Catalog Product', link: '/api/rest-api/admin/catalog/products/create' },
                          { text: 'Update a Catalog Product', link: '/api/rest-api/admin/catalog/products/update' },
                          { text: 'Delete a Catalog Product', link: '/api/rest-api/admin/catalog/products/delete' },
                          { text: 'Copy a Catalog Product', link: '/api/rest-api/admin/catalog/products/copy' },
                          { text: 'Mass Delete Catalog Products', link: '/api/rest-api/admin/catalog/products/mass-delete' },
                          { text: 'Mass Update Catalog Product Status', link: '/api/rest-api/admin/catalog/products/mass-update-status' },
                          { text: 'Export Products as CSV, XLS or XLSX', link: '/api/rest-api/admin/catalog/products/export' },
                          { text: 'Upload a Product Image', link: '/api/rest-api/admin/catalog/products/images-upload' },
                          { text: 'Update a Product Image', link: '/api/rest-api/admin/catalog/products/images-update' },
                          { text: 'Reorder Product Images', link: '/api/rest-api/admin/catalog/products/images-reorder' },
                          { text: 'Delete a Product Image', link: '/api/rest-api/admin/catalog/products/images-delete' },
                          { text: 'Upload Downloadable Link and Sample Files', link: '/api/rest-api/admin/catalog/products/downloadable-upload' },
                          { text: 'Download a Stored Downloadable File', link: '/api/rest-api/admin/catalog/products/downloadable-download' },
                          { text: 'Upload a Product Video', link: '/api/rest-api/admin/catalog/products/videos-upload' },
                          { text: 'Delete a Product Video', link: '/api/rest-api/admin/catalog/products/videos-delete' },
                          { text: 'List the Inventory of a Product per Source', link: '/api/rest-api/admin/catalog/products/inventories-list' },
                          { text: 'Update a Product\'s Inventory per Source', link: '/api/rest-api/admin/catalog/products/inventories-update' },
                          { text: 'List the Customer Group Prices of a Product', link: '/api/rest-api/admin/catalog/products/customer-group-prices-list' },
                          { text: 'Add a Customer-Group Price to a Product', link: '/api/rest-api/admin/catalog/products/customer-group-prices-create' },
                          { text: 'Update a Customer-Group Price Row', link: '/api/rest-api/admin/catalog/products/customer-group-prices-update' },
                          { text: 'Delete a Customer-Group Price Row', link: '/api/rest-api/admin/catalog/products/customer-group-prices-delete' },
                        ]
                      },
                      {
                        text: 'Categories',
                        link: '/api/rest-api/admin/catalog/categories/',
                        collapsed: true,
                        items: [
                          { text: 'List Categories', link: '/api/rest-api/admin/catalog/categories/categories-listing' },
                          { text: 'Get the Category Tree', link: '/api/rest-api/admin/catalog/categories/categories-tree' },
                          { text: 'Get a Category', link: '/api/rest-api/admin/catalog/categories/categories-detail' },
                          { text: 'Create a New Category', link: '/api/rest-api/admin/catalog/categories/categories-create' },
                          { text: 'Update a Category', link: '/api/rest-api/admin/catalog/categories/categories-update' },
                          { text: 'Delete a Category', link: '/api/rest-api/admin/catalog/categories/categories-delete' },
                          { text: 'Mass Delete Categories', link: '/api/rest-api/admin/catalog/categories/categories-mass-delete' },
                          { text: 'Mass Update Category Status', link: '/api/rest-api/admin/catalog/categories/categories-mass-update-status' },
                        ]
                      },
                      {
                        text: 'Attributes',
                        link: '/api/rest-api/admin/catalog/attributes/',
                        collapsed: true,
                        items: [
                          { text: 'List Attributes', link: '/api/rest-api/admin/catalog/attributes/attributes-listing' },
                          { text: 'Get an Attribute', link: '/api/rest-api/admin/catalog/attributes/attributes-detail' },
                          { text: 'Create a New Attribute', link: '/api/rest-api/admin/catalog/attributes/attributes-create' },
                          { text: 'Update an Attribute', link: '/api/rest-api/admin/catalog/attributes/attributes-update' },
                          { text: 'Delete an Attribute', link: '/api/rest-api/admin/catalog/attributes/attributes-delete' },
                          { text: 'Mass Delete Attributes', link: '/api/rest-api/admin/catalog/attributes/attributes-mass-delete' },
                          { text: 'Add, Update and Delete Attribute Options', link: '/api/rest-api/admin/catalog/attributes/attribute-options' },
                        ]
                      },
                      {
                        text: 'Attribute Families',
                        link: '/api/rest-api/admin/catalog/families/',
                        collapsed: true,
                        items: [
                          { text: 'List Attribute Families', link: '/api/rest-api/admin/catalog/families/families-listing' },
                          { text: 'Get an Attribute Family', link: '/api/rest-api/admin/catalog/families/families-detail' },
                          { text: 'Create a New Attribute Family', link: '/api/rest-api/admin/catalog/families/families-create' },
                          { text: 'Update an Attribute Family', link: '/api/rest-api/admin/catalog/families/families-update' },
                          { text: 'Delete an Attribute Family', link: '/api/rest-api/admin/catalog/families/families-delete' },
                        ]
                      }
                    ]
                  },
                  {
                    text: 'Appearance',
                    link: '/api/rest-api/admin/appearance/',
                    collapsed: true,
                    items: [
                      {
                        text: 'Themes',
                        link: '/api/rest-api/admin/appearance/themes/',
                        collapsed: true,
                        items: [
                          { text: 'List Themes', link: '/api/rest-api/admin/appearance/themes/list' },
                          { text: 'Get a Theme', link: '/api/rest-api/admin/appearance/themes/detail' },
                          { text: 'Preview the Impact of Activating a Theme', link: '/api/rest-api/admin/appearance/themes/impact' },
                          { text: 'Activate a Theme on Channels', link: '/api/rest-api/admin/appearance/themes/activate' },
                        ]
                      },
                      {
                        text: 'Sections',
                        link: '/api/rest-api/admin/appearance/sections/',
                        collapsed: true,
                        items: [
                          { text: 'List the Sections of a Theme', link: '/api/rest-api/admin/appearance/sections/list' },
                          { text: 'Get a Section', link: '/api/rest-api/admin/appearance/sections/detail' },
                          { text: 'Create a Section', link: '/api/rest-api/admin/appearance/sections/create' },
                          { text: 'Update a Section', link: '/api/rest-api/admin/appearance/sections/update' },
                          { text: 'Delete a Section', link: '/api/rest-api/admin/appearance/sections/delete' },
                          { text: 'Stage Edits for a Section', link: '/api/rest-api/admin/appearance/sections/draft' },
                          { text: 'Stage the Status of a Section', link: '/api/rest-api/admin/appearance/sections/status' },
                          { text: 'Stage a New Section Order', link: '/api/rest-api/admin/appearance/sections/reorder' },
                          { text: 'Copy a Section', link: '/api/rest-api/admin/appearance/sections/duplicate' },
                          { text: 'Publish Staged Section Edits', link: '/api/rest-api/admin/appearance/sections/publish' },
                          { text: 'Discard Staged Section Edits', link: '/api/rest-api/admin/appearance/sections/discard' },
                          { text: 'Get the Editable Fields of a Section', link: '/api/rest-api/admin/appearance/sections/fields' },
                          { text: 'Upload Media for a Section', link: '/api/rest-api/admin/appearance/sections/media' },
                          { text: 'Preview a Theme with Staged Edits Applied', link: '/api/rest-api/admin/appearance/sections/preview' },
                        ]
                      },
                    ]
                  },
                  {
                    text: 'CMS',
                    collapsed: true,
                    items: [
                      {
                        text: 'Pages',
                        link: '/api/rest-api/admin/cms/pages/',
                        collapsed: true,
                        items: [
                          { text: 'List CMS Pages', link: '/api/rest-api/admin/cms/pages-list' },
                          { text: 'Get a CMS Page', link: '/api/rest-api/admin/cms/pages-detail' },
                          { text: 'Create a New CMS Page', link: '/api/rest-api/admin/cms/pages-create' },
                          { text: 'Update a CMS Page', link: '/api/rest-api/admin/cms/pages-update' },
                          { text: 'Delete a CMS Page', link: '/api/rest-api/admin/cms/pages-delete' },
                          { text: 'Mass Delete CMS Pages', link: '/api/rest-api/admin/cms/pages-mass-delete' },
                          { text: 'Export CMS Pages as CSV, XLS or XLSX', link: '/api/rest-api/admin/cms/pages/export' },
                        ]
                      }
                    ]
                  },
                  {
                    text: 'Sales',
                    link: '/api/rest-api/admin/sales/',
                    collapsed: true,
                    items: [
                      {
                        text: 'Orders',
                        link: '/api/rest-api/admin/sales/orders/',
                        collapsed: true,
                        items: [
                          { text: 'List Orders', link: '/api/rest-api/admin/sales/orders/list-orders' },
                          { text: 'Get Order Detail', link: '/api/rest-api/admin/sales/orders/order-detail' },
                          { text: 'Reorder an Order', link: '/api/rest-api/admin/sales/orders/reorder' },
                          { text: 'Cancel an Order', link: '/api/rest-api/admin/sales/orders/cancel' },
                          { text: 'Add a Comment to an Order', link: '/api/rest-api/admin/sales/orders/add-comment' },
                          { text: 'List Comments on an Order', link: '/api/rest-api/admin/sales/orders/list-comments' },
                          { text: 'Create an Invoice for an Order', link: '/api/rest-api/admin/sales/orders/create-invoice' },
                          { text: 'Get Invoice Detail', link: '/api/rest-api/admin/sales/orders/get-invoice' },
                          { text: 'Download an Invoice as PDF', link: '/api/rest-api/admin/sales/orders/print-invoice' },
                          { text: 'Send a Duplicate Invoice Email', link: '/api/rest-api/admin/sales/orders/send-duplicate-invoice' },
                          { text: 'Create a Shipment for an Order', link: '/api/rest-api/admin/sales/orders/create-shipment' },
                          { text: 'Get Shipment Detail', link: '/api/rest-api/admin/sales/orders/get-shipment' },
                          { text: 'Create a Refund for an Order', link: '/api/rest-api/admin/sales/orders/create-refund' },
                          { text: 'Preview Refund Totals Without Saving', link: '/api/rest-api/admin/sales/orders/refund-preview' },
                          { text: 'Get Refund Detail', link: '/api/rest-api/admin/sales/orders/get-refund' },
                          { text: 'Export Orders as CSV, XLS or XLSX', link: '/api/rest-api/admin/sales/orders/export' },
                        ]
                      },
                      {
                        text: 'Carts',
                        collapsed: true,
                        items: [
                          { text: 'Get a Draft Cart', link: '/api/rest-api/admin/sales/carts/get-cart' },
                          { text: 'Add a Product to the Draft Cart', link: '/api/rest-api/admin/sales/carts/add-item' },
                          { text: 'Update Cart-Item Quantities', link: '/api/rest-api/admin/sales/carts/update-items' },
                          { text: 'Remove a Single Cart Item', link: '/api/rest-api/admin/sales/carts/remove-item' },
                          { text: 'Save the Billing and Shipping Addresses', link: '/api/rest-api/admin/sales/carts/save-address' },
                          { text: 'Apply a Coupon Code', link: '/api/rest-api/admin/sales/carts/apply-coupon' },
                          { text: 'Remove the Applied Coupon', link: '/api/rest-api/admin/sales/carts/remove-coupon' },
                          { text: 'List Available Shipping Rates for the Draft Cart', link: '/api/rest-api/admin/sales/carts/list-shipping-methods' },
                          { text: 'Select a Shipping Method for the Draft Cart', link: '/api/rest-api/admin/sales/carts/set-shipping-method' },
                          { text: 'List Supported Payment Methods for the Draft Cart', link: '/api/rest-api/admin/sales/carts/list-payment-methods' },
                          { text: 'Select a Payment Method for the Draft Cart', link: '/api/rest-api/admin/sales/carts/set-payment-method' },
                          { text: 'Place an Order from a Draft Cart', link: '/api/rest-api/admin/sales/carts/place-order' },
                        ]
                      },
                      {
                        text: 'Invoices (Datagrid)',
                        link: '/api/rest-api/admin/sales/invoices/',
                        collapsed: true,
                        items: [
                          { text: 'List Invoices', link: '/api/rest-api/admin/sales/invoices/list' },
                          { text: 'Get Invoice Detail', link: '/api/rest-api/admin/sales/orders/get-invoice' },
                          { text: 'Download an Invoice as PDF', link: '/api/rest-api/admin/sales/orders/print-invoice' },
                          { text: 'Send a Duplicate Invoice Email', link: '/api/rest-api/admin/sales/orders/send-duplicate-invoice' },
                          { text: 'Mass Update Invoice Status', link: '/api/rest-api/admin/sales/invoices/mass-update-status' },
                          { text: 'Export Invoices as CSV, XLS or XLSX', link: '/api/rest-api/admin/sales/invoices/export' },
                        ]
                      },
                      {
                        text: 'Shipments (Datagrid)',
                        link: '/api/rest-api/admin/sales/shipments/',
                        collapsed: true,
                        items: [
                          { text: 'List Shipments', link: '/api/rest-api/admin/sales/shipments/list' },
                          { text: 'Get Shipment Detail', link: '/api/rest-api/admin/sales/orders/get-shipment' },
                          { text: 'Export Shipments as CSV, XLS or XLSX', link: '/api/rest-api/admin/sales/shipments/export' },
                        ]
                      },
                      {
                        text: 'Refunds (Datagrid)',
                        link: '/api/rest-api/admin/sales/refunds/',
                        collapsed: true,
                        items: [
                          { text: 'List Refunds', link: '/api/rest-api/admin/sales/refunds/list' },
                          { text: 'Get Refund Detail', link: '/api/rest-api/admin/sales/orders/get-refund' },
                          { text: 'Export Refunds as CSV, XLS or XLSX', link: '/api/rest-api/admin/sales/refunds/export' },
                        ]
                      },
                      {
                        text: 'Returns (RMA)',
                        link: '/api/rest-api/admin/sales/returns/',
                        collapsed: true,
                        items: [
                          { text: 'List Return Requests', link: '/api/rest-api/admin/sales/returns/list-returns' },
                          { text: 'Get One RMA Request', link: '/api/rest-api/admin/sales/returns/get-return' },
                          { text: 'Create an RMA Request for a Customer Order', link: '/api/rest-api/admin/sales/returns/create-return' },
                          { text: 'Update the Status of an RMA Request', link: '/api/rest-api/admin/sales/returns/update-status' },
                          { text: 'Reopen an RMA Request', link: '/api/rest-api/admin/sales/returns/reopen-return' },
                          { text: 'List the Orders a Return Can Be Opened For', link: '/api/rest-api/admin/sales/returns/list-returnable-orders' },
                          { text: 'List the Returnable Items of an Order', link: '/api/rest-api/admin/sales/returns/list-returnable-items' },
                          { text: 'List Active Return Reasons for a Resolution Type', link: '/api/rest-api/admin/sales/returns/list-return-reasons' },
                          { text: 'List the Conversation Messages of an RMA Request', link: '/api/rest-api/admin/sales/returns/list-return-messages' },
                          { text: 'Send an Admin Message on an RMA Request', link: '/api/rest-api/admin/sales/returns/send-return-message' },
                          { text: 'Show an Image Attached to an RMA Request', link: '/api/rest-api/admin/sales/returns/get-return-image' },
                          { text: 'Download the Attachment of an RMA Message', link: '/api/rest-api/admin/sales/returns/get-return-message-attachment' },
                        ]
                      },
                      {
                        text: 'EU Withdrawal',
                        link: '/api/rest-api/admin/sales/eu-withdrawal/',
                        collapsed: true,
                        items: [
                          { text: 'List EU Right-of-Withdrawal Declarations', link: '/api/rest-api/admin/sales/eu-withdrawal/list-eu-withdrawals' },
                          { text: 'Get a Withdrawal Declaration', link: '/api/rest-api/admin/sales/eu-withdrawal/get-eu-withdrawal' },
                          { text: 'Decline a Withdrawal', link: '/api/rest-api/admin/sales/eu-withdrawal/decline' },
                          { text: 'Mark a Withdrawal as Refunded', link: '/api/rest-api/admin/sales/eu-withdrawal/mark-refunded' },
                          { text: 'Resend the Durable-Medium Confirmation Email', link: '/api/rest-api/admin/sales/eu-withdrawal/resend-confirmation' },
                        ]
                      },
                      {
                        text: 'Transactions',
                        collapsed: true,
                        items: [
                          { text: 'List Order Transactions', link: '/api/rest-api/admin/sales/transactions/list' },
                          { text: 'Get a Transaction by ID', link: '/api/rest-api/admin/sales/transactions/detail' },
                          { text: 'Record a Payment', link: '/api/rest-api/admin/sales/transactions/create' },
                          { text: 'Export Transactions as CSV, XLS or XLSX', link: '/api/rest-api/admin/sales/transactions/export' },
                        ]
                      },
                      {
                        text: 'Bookings',
                        link: '/api/rest-api/admin/sales/bookings/',
                        collapsed: true,
                        items: [
                          { text: 'List Bookings', link: '/api/rest-api/admin/sales/bookings/list' },
                          { text: 'Get a Booking by ID', link: '/api/rest-api/admin/sales/bookings/detail' },
                          { text: 'Export Bookings as CSV, XLS or XLSX', link: '/api/rest-api/admin/sales/bookings/export' },
                        ]
                      }
                    ]
                  },
                  {
                    text: 'Customers',
                    link: '/api/rest-api/admin/customers/',
                    collapsed: true,
                    items: [
                      { text: 'Customers', link: '/api/rest-api/admin/customers/main/' },
                      { text: 'List Customers', link: '/api/rest-api/admin/customers/main/list' },
                      { text: 'Get a Customer', link: '/api/rest-api/admin/customers/main/detail' },
                      { text: 'Create a New Customer', link: '/api/rest-api/admin/customers/main/create' },
                      { text: 'Update a Customer', link: '/api/rest-api/admin/customers/main/update' },
                      { text: 'Delete a Customer', link: '/api/rest-api/admin/customers/main/delete' },
                      { text: 'Mass Delete Customers', link: '/api/rest-api/admin/customers/main/mass-delete' },
                      { text: 'Mass Update Customer Status', link: '/api/rest-api/admin/customers/main/mass-update-status' },
                      {
                        text: 'Addresses',
                        link: '/api/rest-api/admin/customers/addresses/',
                        collapsed: true,
                        items: [
                          { text: 'Get a Customer\'s Saved Addresses', link: '/api/rest-api/admin/customers/addresses' },
                          { text: 'Get a Customer Address', link: '/api/rest-api/admin/customers/addresses/detail' },
                          { text: 'Create Address for a Customer', link: '/api/rest-api/admin/customers/addresses/create' },
                          { text: 'Update Address', link: '/api/rest-api/admin/customers/addresses/update' },
                          { text: 'Delete Address', link: '/api/rest-api/admin/customers/addresses/delete' },
                          { text: 'Set a Customer Address as the Default', link: '/api/rest-api/admin/customers/addresses/set-default' },
                        ]
                      },
                      {
                        text: 'Notes',
                        link: '/api/rest-api/admin/customers/notes/',
                        collapsed: true,
                        items: [
                          { text: 'Add a Note to a Customer', link: '/api/rest-api/admin/customers/notes/create' },
                          { text: 'List a Customer\'s Notes', link: '/api/rest-api/admin/customers/notes/list' },
                        ]
                      },
                      {
                        text: 'Customer API Sessions',
                        link: '/api/rest-api/admin/customers/api-sessions/',
                        collapsed: true,
                        items: [
                          { text: 'List Every Active Storefront Customer Session', link: '/api/rest-api/admin/customers/api-sessions/list' },
                          { text: "List a Customer's Active Storefront Sessions", link: '/api/rest-api/admin/customers/api-sessions/customer-sessions' },
                          { text: 'Revoke a Customer Session', link: '/api/rest-api/admin/customers/api-sessions/revoke' },
                          { text: 'End Every Storefront Session of a Customer', link: '/api/rest-api/admin/customers/api-sessions/revoke-all' },
                        ]
                      },
                      {
                        text: 'Customer Groups',
                        link: '/api/rest-api/admin/customers/groups/',
                        collapsed: true,
                        items: [
                          { text: 'List Customer Groups', link: '/api/rest-api/admin/customers/groups/list' },
                          { text: 'Get a Customer Group', link: '/api/rest-api/admin/customers/groups/detail' },
                          { text: 'Create a New Customer Group', link: '/api/rest-api/admin/customers/groups/create' },
                          { text: 'Update a Customer Group', link: '/api/rest-api/admin/customers/groups/update' },
                          { text: 'Delete a Customer Group', link: '/api/rest-api/admin/customers/groups/delete' },
                          { text: 'Mass Delete Customer Groups', link: '/api/rest-api/admin/customers/groups/mass-delete' },
                        ]
                      },
                      {
                        text: 'Reviews',
                        link: '/api/rest-api/admin/customers/reviews/',
                        collapsed: true,
                        items: [
                          { text: 'List Customer Reviews', link: '/api/rest-api/admin/customers/reviews/list' },
                          { text: 'Get a Product Review', link: '/api/rest-api/admin/customers/reviews/detail' },
                          { text: 'Get a Product Review with Images', link: '/api/rest-api/admin/customers/reviews/review-with-images' },
                          { text: 'Update Review Status', link: '/api/rest-api/admin/customers/reviews/update' },
                          { text: 'Delete a Review', link: '/api/rest-api/admin/customers/reviews/delete' },
                          { text: 'Mass Delete Reviews', link: '/api/rest-api/admin/customers/reviews/mass-delete' },
                          { text: 'Mass Update Review Status', link: '/api/rest-api/admin/customers/reviews/mass-update-status' },
                        ]
                      },
                      {
                        text: 'GDPR Requests',
                        link: '/api/rest-api/admin/customers/gdpr/',
                        collapsed: true,
                        items: [
                          { text: 'List GDPR Requests', link: '/api/rest-api/admin/customers/gdpr/list' },
                          { text: 'Get a GDPR Request', link: '/api/rest-api/admin/customers/gdpr/detail' },
                          { text: 'Update a GDPR Request', link: '/api/rest-api/admin/customers/gdpr/update' },
                          { text: 'Delete a GDPR Request', link: '/api/rest-api/admin/customers/gdpr/delete' },
                          { text: 'Process a GDPR Request', link: '/api/rest-api/admin/customers/gdpr/process' },
                          { text: 'Download a GDPR Data Export for a Customer', link: '/api/rest-api/admin/customers/gdpr/download-data' },
                        ]
                      },
                      {
                        text: 'Create-Order Helpers',
                        link: '/api/rest-api/admin/customers/create-order-helpers/',
                        collapsed: true,
                        items: [
                          { text: 'Get Items in a Customer\'s Active Cart', link: '/api/rest-api/admin/customers/active-cart-items' },
                          { text: 'Get a Customer\'s Wishlist', link: '/api/rest-api/admin/customers/wishlist-items' },
                          { text: 'Get a Customer\'s Compare List', link: '/api/rest-api/admin/customers/compare-items' },
                          { text: 'Get a Customer\'s Recent Order Items', link: '/api/rest-api/admin/customers/recent-order-items' },
                          { text: 'Create an Empty Draft Cart for a Customer', link: '/api/rest-api/admin/customers/create-draft-cart' },
                        ]
                      }
                    ]
                  },
                  {
                    text: 'Settings',
                    collapsed: true,
                    items: [
                      {
                        text: 'Locales',
                        collapsed: true,
                        items: [
                          { text: 'List Locales', link: '/api/rest-api/admin/settings/locales/list' },
                          { text: 'Get a Locale', link: '/api/rest-api/admin/settings/locales/detail' },
                          { text: 'Create a New Locale', link: '/api/rest-api/admin/settings/locales/create' },
                          { text: 'Update a Locale', link: '/api/rest-api/admin/settings/locales/update' },
                          { text: 'Delete a Locale', link: '/api/rest-api/admin/settings/locales/delete' },
                          { text: 'Mass Delete Locales', link: '/api/rest-api/admin/settings/locales/mass-delete' },
                        ]
                      },
                      {
                        text: 'Currencies',
                        collapsed: true,
                        items: [
                          { text: 'List Currencies', link: '/api/rest-api/admin/settings/currencies/list' },
                          { text: 'Get a Currency', link: '/api/rest-api/admin/settings/currencies/detail' },
                          { text: 'Create a New Currency', link: '/api/rest-api/admin/settings/currencies/create' },
                          { text: 'Update a Currency', link: '/api/rest-api/admin/settings/currencies/update' },
                          { text: 'Delete a Currency', link: '/api/rest-api/admin/settings/currencies/delete' },
                          { text: 'Mass Delete Currencies', link: '/api/rest-api/admin/settings/currencies/mass-delete' },
                        ]
                      },
                      {
                        text: 'Exchange Rates',
                        collapsed: true,
                        items: [
                          { text: 'List Exchange Rates', link: '/api/rest-api/admin/settings/exchange-rates/list' },
                          { text: 'Exchange Rate Detail', link: '/api/rest-api/admin/settings/exchange-rates/detail' },
                          { text: 'Create a New Exchange Rate', link: '/api/rest-api/admin/settings/exchange-rates/create' },
                          { text: 'Update an Exchange Rate', link: '/api/rest-api/admin/settings/exchange-rates/update' },
                          { text: 'Delete an Exchange Rate', link: '/api/rest-api/admin/settings/exchange-rates/delete' },
                          { text: 'Mass Delete Exchange Rates', link: '/api/rest-api/admin/settings/exchange-rates/mass-delete' },
                          { text: 'Update Exchange Rates from the Rate Provider', link: '/api/rest-api/admin/settings/exchange-rates/update-rates' },
                        ]
                      },
                      {
                        text: 'Inventory Sources',
                        collapsed: true,
                        items: [
                          { text: 'List Inventory Sources', link: '/api/rest-api/admin/settings/inventory-sources/list' },
                          { text: 'Get an Inventory Source', link: '/api/rest-api/admin/settings/inventory-sources/detail' },
                          { text: 'Create a New Inventory Source', link: '/api/rest-api/admin/settings/inventory-sources/create' },
                          { text: 'Update an Inventory Source', link: '/api/rest-api/admin/settings/inventory-sources/update' },
                          { text: 'Delete an Inventory Source', link: '/api/rest-api/admin/settings/inventory-sources/delete' },
                          { text: 'Mass Delete Inventory Sources', link: '/api/rest-api/admin/settings/inventory-sources/mass-delete' },
                        ]
                      },
                      {
                        text: 'Channels',
                        collapsed: true,
                        items: [
                          { text: 'List Channels', link: '/api/rest-api/admin/settings/channels/list' },
                          { text: 'Get a Channel', link: '/api/rest-api/admin/settings/channels/detail' },
                          { text: 'Create a New Channel', link: '/api/rest-api/admin/settings/channels/create' },
                          { text: 'Update a Channel', link: '/api/rest-api/admin/settings/channels/update' },
                          { text: 'Delete a Channel', link: '/api/rest-api/admin/settings/channels/delete' },
                        ]
                      },
                      {
                        text: 'Admin Users',
                        collapsed: true,
                        items: [
                          { text: 'List Admin Users', link: '/api/rest-api/admin/settings/users/list' },
                          { text: 'Get an Admin User', link: '/api/rest-api/admin/settings/users/detail' },
                          { text: 'Create a New Admin User', link: '/api/rest-api/admin/settings/users/create' },
                          { text: 'Update an Admin User', link: '/api/rest-api/admin/settings/users/update' },
                          { text: 'Delete an Admin User', link: '/api/rest-api/admin/settings/users/delete' },
                          { text: 'Delete My Account', link: '/api/rest-api/admin/settings/users/delete-self' },
                          { text: 'List Another Admin User\'s Active Sessions', link: '/api/rest-api/admin/settings/users/sessions' },
                          { text: 'Revoke Every Session of an Admin User', link: '/api/rest-api/admin/settings/users/revoke-sessions' },
                        ]
                      },
                      {
                        text: 'Roles',
                        collapsed: true,
                        items: [
                          { text: 'List Roles', link: '/api/rest-api/admin/settings/roles/list' },
                          { text: 'Get a Role', link: '/api/rest-api/admin/settings/roles/detail' },
                          { text: 'Create a New Role', link: '/api/rest-api/admin/settings/roles/create' },
                          { text: 'Update a Role', link: '/api/rest-api/admin/settings/roles/update' },
                          { text: 'Delete a Role', link: '/api/rest-api/admin/settings/roles/delete' },
                        ]
                      },
                      {
                        text: 'API Tokens',
                        collapsed: true,
                        link: '/api/rest-api/admin/settings/api-tokens/',
                        items: [
                          { text: 'List API Tokens', link: '/api/rest-api/admin/settings/api-tokens/list' },
                          { text: 'Get an API Token', link: '/api/rest-api/admin/settings/api-tokens/detail' },
                          { text: 'Revoke an API Token', link: '/api/rest-api/admin/settings/api-tokens/revoke' },
                        ]
                      },
                      {
                        text: 'API Sessions',
                        collapsed: true,
                        link: '/api/rest-api/admin/settings/api-sessions/',
                        items: [
                          { text: 'List Every Active Admin API Session', link: '/api/rest-api/admin/settings/api-sessions/' },
                        ]
                      },
                      {
                        text: 'Tax Categories',
                        collapsed: true,
                        items: [
                          { text: 'List Tax Categories', link: '/api/rest-api/admin/settings/tax-categories/list' },
                          { text: 'Get a Tax Category', link: '/api/rest-api/admin/settings/tax-categories/detail' },
                          { text: 'Create a Tax Category', link: '/api/rest-api/admin/settings/tax-categories/create' },
                          { text: 'Update a Tax Category', link: '/api/rest-api/admin/settings/tax-categories/update' },
                          { text: 'Delete a Tax Category', link: '/api/rest-api/admin/settings/tax-categories/delete' },
                        ]
                      },
                      {
                        text: 'Tax Rates',
                        collapsed: true,
                        items: [
                          { text: 'List Tax Rates', link: '/api/rest-api/admin/settings/tax-rates/list' },
                          { text: 'Get a Tax Rate', link: '/api/rest-api/admin/settings/tax-rates/detail' },
                          { text: 'Create a New Tax Rate', link: '/api/rest-api/admin/settings/tax-rates/create' },
                          { text: 'Update a Tax Rate', link: '/api/rest-api/admin/settings/tax-rates/update' },
                          { text: 'Delete a Tax Rate', link: '/api/rest-api/admin/settings/tax-rates/delete' },
                          { text: 'Export Tax Rates as CSV, XLS or XLSX', link: '/api/rest-api/admin/settings/tax-rates/export' },
                        ]
                      },
                      {
                        text: 'Return Reasons',
                        link: '/api/rest-api/admin/settings/return-reasons/',
                        collapsed: true,
                        items: [
                          { text: 'List RMA Reasons', link: '/api/rest-api/admin/settings/return-reasons/list' },
                          { text: 'Get an RMA Reason', link: '/api/rest-api/admin/settings/return-reasons/get' },
                          { text: 'Create an RMA Reason', link: '/api/rest-api/admin/settings/return-reasons/create' },
                          { text: 'Update an RMA Reason', link: '/api/rest-api/admin/settings/return-reasons/update' },
                          { text: 'Delete an RMA Reason', link: '/api/rest-api/admin/settings/return-reasons/delete' },
                          { text: 'Mass Delete RMA Reasons', link: '/api/rest-api/admin/settings/return-reasons/mass-delete' },
                          { text: 'Mass Update RMA Reason Status', link: '/api/rest-api/admin/settings/return-reasons/mass-update-status' },
                        ]
                      },
                      {
                        text: 'Return Rules',
                        link: '/api/rest-api/admin/settings/return-rules/',
                        collapsed: true,
                        items: [
                          { text: 'List RMA Rules', link: '/api/rest-api/admin/settings/return-rules/list' },
                          { text: 'Get an RMA Rule', link: '/api/rest-api/admin/settings/return-rules/get' },
                          { text: 'Create an RMA Rule', link: '/api/rest-api/admin/settings/return-rules/create' },
                          { text: 'Update an RMA Rule', link: '/api/rest-api/admin/settings/return-rules/update' },
                          { text: 'Delete an RMA Rule', link: '/api/rest-api/admin/settings/return-rules/delete' },
                          { text: 'Mass Delete RMA Rules', link: '/api/rest-api/admin/settings/return-rules/mass-delete' },
                          { text: 'Mass Update RMA Rule Status', link: '/api/rest-api/admin/settings/return-rules/mass-update-status' },
                        ]
                      },
                      {
                        text: 'Return Statuses',
                        link: '/api/rest-api/admin/settings/return-statuses/',
                        collapsed: true,
                        items: [
                          { text: 'List RMA Statuses', link: '/api/rest-api/admin/settings/return-statuses/list' },
                          { text: 'Get an RMA Status', link: '/api/rest-api/admin/settings/return-statuses/get' },
                          { text: 'Create an RMA Status', link: '/api/rest-api/admin/settings/return-statuses/create' },
                          { text: 'Update an RMA Status', link: '/api/rest-api/admin/settings/return-statuses/update' },
                          { text: 'Delete an RMA Status', link: '/api/rest-api/admin/settings/return-statuses/delete' },
                          { text: 'Mass Delete RMA Statuses', link: '/api/rest-api/admin/settings/return-statuses/mass-delete' },
                          { text: 'Mass Update RMA Status Active Flag', link: '/api/rest-api/admin/settings/return-statuses/mass-update-status' },
                        ]
                      },
                      {
                        text: 'Return Custom Fields',
                        link: '/api/rest-api/admin/settings/return-custom-fields/',
                        collapsed: true,
                        items: [
                          { text: 'List RMA Custom Fields', link: '/api/rest-api/admin/settings/return-custom-fields/list' },
                          { text: 'Get an RMA Custom Field', link: '/api/rest-api/admin/settings/return-custom-fields/get' },
                          { text: 'Create an RMA Custom Field', link: '/api/rest-api/admin/settings/return-custom-fields/create' },
                          { text: 'Update an RMA Custom Field', link: '/api/rest-api/admin/settings/return-custom-fields/update' },
                          { text: 'Delete an RMA Custom Field', link: '/api/rest-api/admin/settings/return-custom-fields/delete' },
                          { text: 'Mass Delete RMA Custom Fields', link: '/api/rest-api/admin/settings/return-custom-fields/mass-delete' },
                          { text: 'Mass Update RMA Custom Field Status', link: '/api/rest-api/admin/settings/return-custom-fields/mass-update-status' },
                        ]
                      },
                      {
                        text: 'Data Transfer Imports',
                        collapsed: true,
                        items: [
                          { text: 'List Imports', link: '/api/rest-api/admin/settings/data-transfer-imports/list' },
                          { text: 'Get an Import', link: '/api/rest-api/admin/settings/data-transfer-imports/detail' },
                          { text: 'Create an Import', link: '/api/rest-api/admin/settings/data-transfer-imports/create' },
                          { text: 'Update an Import', link: '/api/rest-api/admin/settings/data-transfer-imports/update' },
                          { text: 'Validate an Import', link: '/api/rest-api/admin/settings/data-transfer-imports/validate' },
                          { text: 'Start an Import Batch', link: '/api/rest-api/admin/settings/data-transfer-imports/start' },
                          { text: 'Link an Import Batch', link: '/api/rest-api/admin/settings/data-transfer-imports/link' },
                          { text: 'Index an Import Batch', link: '/api/rest-api/admin/settings/data-transfer-imports/index' },
                          { text: 'Get the Statistics of an Import', link: '/api/rest-api/admin/settings/data-transfer-imports/stats' },
                          { text: 'Download the Uploaded Import File', link: '/api/rest-api/admin/settings/data-transfer-imports/download' },
                          { text: 'Download the Import Error Report', link: '/api/rest-api/admin/settings/data-transfer-imports/download-error-report' },
                          { text: 'Download a Sample Import File', link: '/api/rest-api/admin/settings/data-transfer-imports/download-sample' },
                          { text: 'Delete an Import', link: '/api/rest-api/admin/settings/data-transfer-imports/delete' },
                          { text: 'Cancel a Running or Pending Import', link: '/api/rest-api/admin/settings/data-transfer-imports/cancel' },
                        ]
                      }
                    ]
                  },
                  {
                    text: 'Dashboard',
                    link: '/api/rest-api/admin/dashboard/',
                    collapsed: true,
                    items: [
                      { text: 'Get the Dashboard Statistics', link: '/api/rest-api/admin/dashboard/stats' },
                    ]
                  },
                  {
                    text: 'Reporting',
                    link: '/api/rest-api/admin/reporting/',
                    collapsed: true,
                    items: [
                      { text: 'Get the Reporting Overview', link: '/api/rest-api/admin/reporting/overview' },
                      { text: 'Reporting — Sales', link: '/api/rest-api/admin/reporting/sales' },
                      { text: 'Reporting — Customers', link: '/api/rest-api/admin/reporting/customers' },
                      { text: 'Reporting — Products', link: '/api/rest-api/admin/reporting/products' },
                    ]
                  },
                  {
                    text: 'Marketing',
                    link: '/api/rest-api/admin/marketing/',
                    collapsed: true,
                    items: [
                      {
                        text: 'Promotions',
                        link: '/api/rest-api/admin/marketing/promotions/',
                        collapsed: true,
                        items: [
                          {
                            text: 'Catalog Rules',
                            link: '/api/rest-api/admin/marketing/promotions/catalog-rules/',
                            collapsed: true,
                            items: [
                              { text: 'List Catalog Rules', link: '/api/rest-api/admin/marketing/promotions/catalog-rules-list' },
                              { text: 'Get a Catalog Rule', link: '/api/rest-api/admin/marketing/promotions/catalog-rules-detail' },
                              { text: 'Create a Catalog Rule', link: '/api/rest-api/admin/marketing/promotions/catalog-rules-create' },
                              { text: 'Update a Catalog Rule', link: '/api/rest-api/admin/marketing/promotions/catalog-rules-update' },
                              { text: 'Delete a Catalog Rule', link: '/api/rest-api/admin/marketing/promotions/catalog-rules-delete' },
                              { text: 'Mass Delete Catalog Rules', link: '/api/rest-api/admin/marketing/promotions/catalog-rules-mass-delete' },
                            ]
                          },
                          {
                            text: 'Cart Rules',
                            link: '/api/rest-api/admin/marketing/promotions/cart-rules/',
                            collapsed: true,
                            items: [
                              { text: 'List Cart Rules', link: '/api/rest-api/admin/marketing/promotions/cart-rules-list' },
                              { text: 'Get a Cart Rule', link: '/api/rest-api/admin/marketing/promotions/cart-rules-detail' },
                              { text: 'Copy a Cart Rule', link: '/api/rest-api/admin/marketing/promotions/cart-rules-copy' },
                              { text: 'Create a New Cart Rule', link: '/api/rest-api/admin/marketing/promotions/cart-rules-create' },
                              { text: 'Update a Cart Rule', link: '/api/rest-api/admin/marketing/promotions/cart-rules-update' },
                              { text: 'Delete a Cart Rule', link: '/api/rest-api/admin/marketing/promotions/cart-rules-delete' },
                              { text: 'Mass Delete Cart Rules', link: '/api/rest-api/admin/marketing/promotions/cart-rules-mass-delete' },
                            ]
                          },
                          {
                            text: 'Cart Rule Coupons',
                            link: '/api/rest-api/admin/marketing/promotions/cart-rule-coupons/',
                            collapsed: true,
                            items: [
                              { text: 'List Coupons for a Cart Rule', link: '/api/rest-api/admin/marketing/promotions/cart-rule-coupons-list' },
                              { text: 'Create a Single Coupon Code for a Cart Rule', link: '/api/rest-api/admin/marketing/promotions/cart-rule-coupons-create' },
                              { text: 'Generate Coupons for a Cart Rule', link: '/api/rest-api/admin/marketing/promotions/cart-rule-coupons-generate' },
                              { text: 'Delete a Coupon', link: '/api/rest-api/admin/marketing/promotions/cart-rule-coupons-delete' },
                              { text: 'Mass Delete Coupons for a Cart Rule', link: '/api/rest-api/admin/marketing/promotions/cart-rule-coupons-mass-delete' },
                            ]
                          },
                        ]
                      },
                      {
                        text: 'Communications',
                        link: '/api/rest-api/admin/marketing/communications/',
                        collapsed: true,
                        items: [
                          {
                            text: 'Email Templates',
                            link: '/api/rest-api/admin/marketing/communications/templates/',
                            collapsed: true,
                            items: [
                              { text: 'List Email Templates', link: '/api/rest-api/admin/marketing/communications/templates-list' },
                              { text: 'Get an Email Template', link: '/api/rest-api/admin/marketing/communications/templates-detail' },
                              { text: 'Create an Email Template', link: '/api/rest-api/admin/marketing/communications/templates-create' },
                              { text: 'Update an Email Template', link: '/api/rest-api/admin/marketing/communications/templates-update' },
                              { text: 'Delete an Email Template', link: '/api/rest-api/admin/marketing/communications/templates-delete' },
                            ]
                          },
                          {
                            text: 'Events',
                            link: '/api/rest-api/admin/marketing/communications/events/',
                            collapsed: true,
                            items: [
                              { text: 'List Marketing Events', link: '/api/rest-api/admin/marketing/communications/events-list' },
                              { text: 'Get a Marketing Event', link: '/api/rest-api/admin/marketing/communications/events-detail' },
                              { text: 'Create a Marketing Event', link: '/api/rest-api/admin/marketing/communications/events-create' },
                              { text: 'Update a Marketing Event', link: '/api/rest-api/admin/marketing/communications/events-update' },
                              { text: 'Delete a Marketing Event', link: '/api/rest-api/admin/marketing/communications/events-delete' },
                            ]
                          },
                          {
                            text: 'Campaigns',
                            link: '/api/rest-api/admin/marketing/communications/campaigns/',
                            collapsed: true,
                            items: [
                              { text: 'List Marketing Campaigns', link: '/api/rest-api/admin/marketing/communications/campaigns-list' },
                              { text: 'Get a Campaign', link: '/api/rest-api/admin/marketing/communications/campaigns-detail' },
                              { text: 'Create a Marketing Campaign', link: '/api/rest-api/admin/marketing/communications/campaigns-create' },
                              { text: 'Update a Marketing Campaign', link: '/api/rest-api/admin/marketing/communications/campaigns-update' },
                              { text: 'Delete a Marketing Campaign', link: '/api/rest-api/admin/marketing/communications/campaigns-delete' },
                              { text: 'Send a Marketing Campaign', link: '/api/rest-api/admin/marketing/communications/campaigns-send' },
                            ]
                          },
                          {
                            text: 'Newsletter Subscribers',
                            link: '/api/rest-api/admin/marketing/communications/subscribers/',
                            collapsed: true,
                            items: [
                              { text: 'List Newsletter Subscribers', link: '/api/rest-api/admin/marketing/communications/subscribers-list' },
                              { text: 'Get a Newsletter Subscription', link: '/api/rest-api/admin/marketing/communications/subscribers-detail' },
                              { text: 'Toggle a Newsletter Subscription', link: '/api/rest-api/admin/marketing/communications/subscribers-toggle' },
                              { text: 'Delete a Subscription', link: '/api/rest-api/admin/marketing/communications/subscribers-delete' },
                            ]
                          },
                        ]
                      },
                      {
                        text: 'Search SEO',
                        link: '/api/rest-api/admin/marketing/search-seo/',
                        collapsed: true,
                        items: [
                          {
                            text: 'URL Rewrites',
                            link: '/api/rest-api/admin/marketing/search-seo/url-rewrites/',
                            collapsed: true,
                            items: [
                              { text: 'List URL Rewrites', link: '/api/rest-api/admin/marketing/search-seo/url-rewrites-list' },
                              { text: 'Get a URL Rewrite', link: '/api/rest-api/admin/marketing/search-seo/url-rewrites-detail' },
                              { text: 'Create a URL Rewrite', link: '/api/rest-api/admin/marketing/search-seo/url-rewrites-create' },
                              { text: 'Update a URL Rewrite', link: '/api/rest-api/admin/marketing/search-seo/url-rewrites-update' },
                              { text: 'Delete a URL Rewrite', link: '/api/rest-api/admin/marketing/search-seo/url-rewrites-delete' },
                              { text: 'Mass Delete URL Rewrites', link: '/api/rest-api/admin/marketing/search-seo/url-rewrites-mass-delete' },
                            ]
                          },
                          {
                            text: 'Search Terms',
                            link: '/api/rest-api/admin/marketing/search-seo/search-terms/',
                            collapsed: true,
                            items: [
                              { text: 'List Search Terms', link: '/api/rest-api/admin/marketing/search-seo/search-terms-list' },
                              { text: 'Get a Search Term', link: '/api/rest-api/admin/marketing/search-seo/search-terms-detail' },
                              { text: 'Update a Search Term', link: '/api/rest-api/admin/marketing/search-seo/search-terms-update' },
                              { text: 'Delete a Search Term', link: '/api/rest-api/admin/marketing/search-seo/search-terms-delete' },
                              { text: 'Mass Delete Search Terms', link: '/api/rest-api/admin/marketing/search-seo/search-terms-mass-delete' },
                            ]
                          },
                          {
                            text: 'Search Synonyms',
                            link: '/api/rest-api/admin/marketing/search-seo/search-synonyms/',
                            collapsed: true,
                            items: [
                              { text: 'List Search Synonyms', link: '/api/rest-api/admin/marketing/search-seo/search-synonyms-list' },
                              { text: 'Get a Search Synonym', link: '/api/rest-api/admin/marketing/search-seo/search-synonyms-detail' },
                              { text: 'Create a Search Synonym', link: '/api/rest-api/admin/marketing/search-seo/search-synonyms-create' },
                              { text: 'Update a Search Synonym', link: '/api/rest-api/admin/marketing/search-seo/search-synonyms-update' },
                              { text: 'Delete a Search Synonym', link: '/api/rest-api/admin/marketing/search-seo/search-synonyms-delete' },
                              { text: 'Mass Delete Search Synonyms', link: '/api/rest-api/admin/marketing/search-seo/search-synonyms-mass-delete' },
                            ]
                          },
                          {
                            text: 'Sitemaps',
                            link: '/api/rest-api/admin/marketing/search-seo/sitemaps/',
                            collapsed: true,
                            items: [
                              { text: 'List Sitemaps', link: '/api/rest-api/admin/marketing/search-seo/sitemaps-list' },
                              { text: 'Get a Sitemap', link: '/api/rest-api/admin/marketing/search-seo/sitemaps-detail' },
                              { text: 'Create a Sitemap', link: '/api/rest-api/admin/marketing/search-seo/sitemaps-create' },
                              { text: 'Update a Sitemap', link: '/api/rest-api/admin/marketing/search-seo/sitemaps-update' },
                              { text: 'Delete a Sitemap', link: '/api/rest-api/admin/marketing/search-seo/sitemaps-delete' },
                              { text: 'Regenerate a Sitemap', link: '/api/rest-api/admin/marketing/search-seo/sitemaps-generate' },
                            ]
                          },
                        ]
                      },
                    ]
                  },
                  {
                    text: 'Configuration',
                    collapsed: true,
                    link: '/api/rest-api/admin/configuration/',
                    items: [
                      { text: 'Get the Configuration Menu', link: '/api/rest-api/admin/configuration/menu' },
                      { text: 'List the Configuration Slugs', link: '/api/rest-api/admin/configuration/slugs' },
                      { text: 'Get the Configuration Values of a Slug', link: '/api/rest-api/admin/configuration/values' },
                      { text: 'Update the Configuration Values of a Slug', link: '/api/rest-api/admin/configuration/update' },
                    ]
                  }
                ]
              },
              { text: 'Interactive Playground Guide', link: '/api/rest-api/playground' },
              { text: 'REST API Best Practices', link: '/api/rest-api/best-practices' },
              { text: 'Integration Guides', link: '/api/rest-api/integrations' },
            ]
          },
    ],

    outline: {
      level: 'deep'
    },

    footer: {
      message: 'Released under the <a href="https://opensource.org/licenses/mit" target="_blank" class="mit-license">MIT License</a>.',
      copyright: `Copyright © ${new Date().getFullYear()} Webkul`
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/bagisto/bagisto-api' }
    ],

    search: {
      provider: 'local'
    }
  },

  buildEnd(siteConfig: any) {
    const outDir = siteConfig.outDir

    Object.entries(redirects).forEach(([from, to]) => {
      if (from.includes('*')) {
        console.warn(`⚠️ Skipping wildcard redirect: ${from} -> ${to}`)
        return
      }

      let filePath

      if (from.endsWith('.html')) {
        filePath = path.join(outDir, from)
      } else {
        filePath = path.join(outDir, from, 'index.html')
      }

      fs.mkdirSync(path.dirname(filePath), { recursive: true })
      fs.writeFileSync(filePath, makeRedirectHtml(to), 'utf-8')
      console.log(`✅ Redirect created: ${from} -> ${to}`)
    })
  }
  })
})
