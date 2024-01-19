# api-contract-registry

Central store where teams publish and version OpenAPI/AsyncAPI contracts. Consumers subscribe and get notified of breaking changes before they hit production.

## What it does

Teams publish their API contracts (OpenAPI or AsyncAPI specs) through the registry. Every publish triggers a structural diff against the previous version — removed paths, removed methods, and schema changes are flagged as breaking. The version is bumped automatically (semver). Consumers subscribe to contracts and receive Kafka events on every publish, with breaking changes highlighted.

## Stack

- **Backend**: Node.js + Fastify + TypeScript, MongoDB, Kafka
- **Frontend**: React + TypeScript + Vite + Tailwind
- **Diffing**: Structural OpenAPI comparison with semver bump suggestion

## Running locally

```bash
docker-compose up mongodb -d

cd backend && npm install && npm run dev
cd frontend && npm install && npm run dev
```

Full stack including Kafka:
```bash
docker-compose up --build
```

UI at http://localhost:5173, API at http://localhost:3002.

## Publishing a contract via API

```bash
curl -X POST http://localhost:3002/api/v1/contracts \
  -H 'Content-Type: application/json' \
  -d '{"name":"payment-api","team":"billing","contractType":"openapi"}'

curl -X POST http://localhost:3002/api/v1/contracts/<id>/versions \
  -H 'Content-Type: application/json' \
  -d '{"spec":"<yaml>","publishedBy":"alice@example.com"}'
```

## Breaking change detection

The differ flags these as breaking:
- Removed paths
- Removed HTTP methods on existing paths
- (Extend `differ.ts` to add request/response schema comparison for production use)

Suggested semver bump is returned with every diff and auto-applied on publish.

## Kafka events

Two event types published to the `contract-events` topic:
- `contract.published` — any new version
- `contract.breaking_change` — version with one or more breaking changes

Kafka is optional — if no broker is reachable the publish still succeeds and a warning is logged.
