# @domain/api-agent-intent

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Agent Intent BFF endpoints Ledger Wallet calls to review an agent's intents, injected into
`agentIntentApi` from `@shared/api-services`. Values are validated with the schemas of
`@domain/entity-agent-intent`.

| Hook | Request |
| --- | --- |
| `useGetAgentIntentsInfiniteQuery` | `GET v1/intents`, page by page |
| `useGetAgentIntentQuery` | `GET v1/intents/{id}` |
| `useGetAgentIntentStatsQuery` | `GET v1/intents/stats` |
| `useCraftAgentIntentMutation` | `POST v1/intents/{id}/craft` |
| `useSubmitAgentIntentSignatureMutation` | `POST v1/intents/{id}/signature` |
| `useRejectAgentIntentMutation` | `POST v1/intents/{id}/reject` |
| `useGetAgentProfilesQuery` | `GET v1/agent-profiles` |
| `useGetAgentProfileQuery` | `GET v1/agent-profiles/{agentPubkey}` |
| `useCreateAgentProfileMutation`, `useUpdateAgentProfileMutation`, `useDeleteAgentProfileMutation` | `POST`, `PATCH`, `DELETE v1/agent-profiles/{agentPubkey}` |

A send crafts with no body. A swap passes `swap`: the router, calldata, native value and gas limit
from the Swap API, which the BFF crafts as they are. `amount` is a `bigint` sent as a decimal
string, since wei go past what a JSON number holds exactly.

## Swap transactions

`agentIntentSwapApi` adds two endpoints to the Swap API's `swapApi`, for a swap's craft parameters:
`buildAgentIntentDexSwap` posts to a native DEX's `/{provider}/swap` and
`requestAgentIntentSwapTransaction` to the aggregators' `/swap`. Both answers are read with integers
past 2^53 kept as digit strings, since a transaction's `value` in wei would lose its last digits as a
JSON number.

## Lists and counts

The intent list reads one page per request: the first carries the filters, each next page only the
cursor the BFF sent in `X-Ledger-Next`.

Each intent and each profile is parsed on its own. One that fails its schema is left out of the
list and reported in `unreadable` with its id and issues, so a single malformed record doesn't
hide the others.

The counts are all-time: `approved` counts the intents whose last status is signed, broadcast,
success or failed, and pending, cancelled and expired intents count in `total` only.

Pass `AGENT_INTENT_REFRESH_INTERVAL_MS` as `pollingInterval` to the counts and to the pending list,
which is one page in practice. Don't poll a long history: an infinite query refetches every page
it has loaded.

## Failures

`readAgentIntentFailure(error)` tells a caller what happened:

- `http`: the BFF's status, message and error type (`stale_revision`, `not_a_member`, …);
- `unreadable-response`: a 2xx whose body failed its schema, so the BFF acted on the request;
- `invalid-request`: the argument failed its schema and nothing was sent;
- `network`, `unknown`.

A failed signature submission can still have reached the BFF: a gateway's 502 or 504, or a network
failure, can come after the BFF took the signature. Read the intent again before asking the user to
sign again. Two `http` failures are already settled:

- `stale_revision`: the intent was crafted again since; craft again, once, and sign the new
  transaction;
- `broadcast_rejected`: the BFF took the signature and the network refused the transaction; the
  review ends there, so don't ask to sign again.

After `invalid-request`, nothing was sent.

`getAgentProfile` gives `null` when the agent has no profile. A 404 from a gateway stays an error.

## Store

The app registers `agentIntentApi` with `agentIntentService`, and a `createAuthMiddleware` whose
`key` is `AGENT_INTENT_AUTH_PROVIDER_KEY` (realm `agent-intent-customers`). Without that
middleware, requests go out without a token.

## Tests

`@domain/api-agent-intent/mock/agent-intent-api` has the BFF URLs, `listenToAgentIntentApi()`,
default handlers, `agentIntentErrorResponse()` in the BFF's error shape, the store's extra
argument and a test auth middleware.
