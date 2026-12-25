# @domain/api-account-portfolio

> [!CAUTION]
> **Status: UNSTABLE** — In active development; the Portfolio service contract may change.

Endpoints for the Portfolio service, injected into `portfolioApi` from `@shared/api-services`.

There is no `@domain/entity-portfolio`. Nothing stores this data yet, so the response schemas in this package are the service contract. Add the entity package when a feature owns the data, and depend on it from here.

## Ids

- `portfolioId` is the redacted `PortfolioId` of `@domain/entity-client-identity`, unwrapped only in [`src/api.ts`](./src/api.ts). Cache keys hold `[PortfolioId:REDACTED]` and a number given to each portfolio on first use, kept in memory only, so two portfolios never share a cache entry nor a request in flight. A new query taking a `portfolioId` sets `serializeQueryArgs: serializePortfolioArgs`.
- The `Portfolio` payload is kept as the service sent it, its `id` included.
- `PortfolioAccountId` is the service's account id, distinct from `AccountId` and `AccountUUID`. `PortfolioRegistrationId` names a registration to remove.
