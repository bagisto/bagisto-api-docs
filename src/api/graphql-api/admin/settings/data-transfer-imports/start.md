---
outline: false
examples:
  - id: gql
    title: Start Import
    description: Processes the next pending batch of rows. The field name follows API Platform naming — clients typically alias it. Runs against a validated import.
    query: |
      mutation StartImport($input: startAdminSettingsDataTransferImportInput!) {
        startAdminSettingsDataTransferImport(input: $input) {
          adminSettingsDataTransferImport {
            _id
            state
            processedRowsCount
            invalidRowsCount
            errorsCount
          }
        }
      }
    variables: |
      {
        "input": {
          "importId": 12
        }
      }
    response: |
      {
        "data": {
          "startAdminSettingsDataTransferImport": {
            "adminSettingsDataTransferImport": {
              "_id": 12,
              "state": "processing",
              "processedRowsCount": 10,
              "invalidRowsCount": 0,
              "errorsCount": 0
            }
          }
        }
      }
---

# Start Import (GraphQL)

Processes the **next pending batch** of rows. Call it repeatedly — each call advances the import — until [stats](./stats.md) reports `remaining: 0`. Runs only after the import has been [validated](./validate.md).

> This example runs against a **validated, mid-pipeline** import. A freshly-created import with validation errors returns `There is nothing to import.` instead.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `startAdminSettingsDataTransferImport` | Mutation | Process the next batch of rows |

## After processing

When all batches are processed, run the [link](./link.md) stage, then the [index](./index.md) stage to finish the import.

## Errors

The mutation reports an error when there is nothing left to import, when the import has not been validated, or when asynchronous processing is requested but the queue is not configured.

## Quirks

- The input takes the import's `importId` only. The `id` field these mutations used to require was dropped in v3.0.0-beta1; sending it is now a validation error.
- Select `_id` for the numeric import id; the payload `id` IRI does not resolve on mutation results.

The example uses an illustrative import. Replace it with a validated import in your store.

Permission: `settings.data_transfer.imports.edit`.
