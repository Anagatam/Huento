# Contributing to Colopha

Contributions are welcome — especially keeping **Free vs. Paid stack tiers** and **search/LLM crawler registries** accurate and fresh.

## Updating Catalogs (`data/*.json`)

- Every entry in `data/stack-catalog.json` and `data/crawlers.json` **must** carry an ISO `lastVerified` date (`YYYY-MM-DD`) and an official documentation URL.
- Never invent pricing, quotas, or bot names — link directly to the vendor's official page.
- Run `node cli/index.mjs freshness` to find entries older than 90 days.

## Updating Agent Manifests

Edit `colopha.manifest.json` (the single source of truth), then regenerate every agent manifest:

```sh
node build/generate-manifests.mjs
```

## Verification Before Opening a PR

```sh
npm run check
```

All tests run with zero dependencies on Node 22+:

- Manifest sync check
- Catalog schema, uniqueness & freshness checks
- Symlink-safe write & traversal checks
- CLI end-to-end checks (`decide`, `direct`, `tokens`, `plan-pages`, `scaffold`, `search-kit`, `audit-search`, `audit-design`)
- MCP stdio JSON-RPC checks
