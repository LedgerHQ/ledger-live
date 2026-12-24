# @domain/api-account-portfolio

> [!CAUTION]
> **Status: UNSTABLE** — In active development; the Portfolio service contract may change.

Endpoints for the Portfolio service, injected into `portfolioApi` from `@shared/api-services`.

There is no `@domain/entity-portfolio`. Nothing stores this data yet, so the response schemas in this package are the service contract. Add the entity package when a feature owns the data, and depend on it from here.

## Ids

- `portfolioId` is the redacted `PortfolioId` of `@domain/entity-client-identity`, unwrapped only in [`src/api.ts`](./src/api.ts) to build the URL. Its cache key reads `[PortfolioId:REDACTED]`, so portfolios share one cache entry per endpoint and query. An install has one portfolio. Force a refetch when the store reads others, as the account-portfolio devtool does with a typed id, and never overlap two: even a forced read joins the one in flight and returns its portfolio.
- The `Portfolio` payload is kept as the service sent it, its `id` included.
- `PortfolioAccountId` is the service's account id, distinct from `AccountId` and `AccountUUID`. `PortfolioRegistrationId` names a registration to remove.
