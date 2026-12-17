# @domain/api-cloud-sync-status

> [!CAUTION]
> **Status: UNSTABLE.** New package, not published yet.

The Cloud Sync service status: an RTK Query endpoint injected into `cloudSyncApi` of
[`@shared/api-services`](../../../shared/api-services/README.md). Only `@features/platform-wallet-sync`
reads it, as `useCloudSyncServiceStatus`: that package is the one door to Cloud Sync.

| Export | Use |
| --- | --- |
| `cloudSyncStatusApi` | The Cloud Sync api, typed with the endpoint below |
| `useGetCloudSyncServiceStatusQuery` | `GET <cloudSyncApiBaseUrl>/_info`, the response checked as `{ name, version }` (`responseSchema`); a malformed body is a query error, not sent again |

The endpoint takes the Cloud Sync base url as its argument, which each app resolves from its
configuration while it renders. A failed request is sent again 3 times, after 1, 2 and 4 seconds, by
the base query of the service, which waits for the network before each attempt. A body that does
not match the schema is checked once the request settled, so it is not sent again.

An app registers the service, not this package: list `cloudSyncService()` in `defineApiServices`
and call `setupListeners(store.dispatch)`.
