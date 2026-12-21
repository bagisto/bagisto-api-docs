---
outline: false
examples:
  - id: admin-cms-pages-mass-delete
    title: Mass Delete CMS Pages
    description: Bulk-delete CMS pages. Non-existent IDs are silently skipped.
    query: |
      mutation MassDeleteCmsPages($input: massDeleteAdminCmsPageInput!) {
        massDeleteAdminCmsPage(input: $input) {
          adminCmsPage {
            id
            deleted
            message
          }
        }
      }
    variables: |
      {
        "input": { "indices": [12, 18] }
      }
    response: |
      {
        "data": {
          "massDeleteAdminCmsPage": {
            "adminCmsPage": {
              "id": "/api/admin/cms/pages/0",
              "deleted": [12, 18],
              "message": "CMS pages deleted successfully."
            }
          }
        }
      }
---

# Mass Delete CMS Pages (GraphQL)

Equivalent to [`POST /api/admin/cms/pages/mass-delete`](/api/rest-api/admin/cms/pages-mass-delete).

## Operation

| Operation | Type |
|-----------|------|
| `massDeleteAdminCmsPage` | Mutation |

## Input

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `indices` | Iterable | yes | CMS page IDs to delete. Declared nullable in the schema; the API rejects a missing or empty list. |

## Behaviour

Bulk-deletes every page in `indices` in one call. **Non-existent IDs are silently skipped** — the operation does not fail the whole batch for a missing id. The response's `deleted` array lists the IDs actually removed; `message` is a human-readable summary. Each removed page also has its storefront redirects (url rewrites) cleaned up.

`deleted` is returned as a **plain array of IDs** over GraphQL.

## Errors

| Condition | Result |
|-----------|--------|
| `indices` empty or missing | validation error |
| Admin role lacks `cms.delete` | permission error |
