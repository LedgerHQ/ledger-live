# @features/platform-device-intent-session

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

`useDeviceIntentSession` mounts the app's [Device Intent Executor](../device-intent/README.md) for one feature intent, so connect, open-app and the intent stay on one session.

It owns what every host of the executor repeats:

- builds the device initialization input (async) and reports when it is ready;
- remembers the last job state, so a user cancel can be mapped to an outcome;
- maps the reported result and a user cancel to an outcome, and calls `onExit` once;
- forwards job states and user cancel to a tracking callback.

It does not render anything and does not import an app. The flow package receives the app's `DeviceIntentExecutor` wrapper as an input and spreads the returned props on it, next to its `sourceFlow`.

## Usage

```tsx
const session = useDeviceIntentSession({
  buildSetupInput: () => buildDeviceInitializationInput(appRequest),
  intent: createIntent(definition, input),
  intentComponentExtraProps: undefined,
  outcomes: {
    fromResult: result => (result === "verified" ? "verified" : undefined),
    fromUserCancel: lastJobState => (lastJobState?.type === "mismatch" ? "mismatch" : "dismissed"),
    setupFailed: "initFailed",
  },
  onTrack: event => {
    /* "jobStateChanged" or "userCancelled" */
  },
  onExit: outcome => {
    /* runs once: when the job completes after a mapped result, on user cancel, or when the setup fails */
  },
});

if (!session) return null;

return <DeviceIntentExecutor sourceFlow="add-account" {...session} />;
```

`session` is `undefined` until `buildSetupInput` resolves.

## One session per mount

The hook reads `buildSetupInput` and `intent` once, on mount, and publishes them together. Changing them later has no effect, so the executor never runs an intent against a setup input that belongs to another one. To start a new session, remount the hook, for example with a React `key`.

## Behaviour

| Event                         | What the hook does                                                                       |
| ----------------------------- | ---------------------------------------------------------------------------------------- |
| Job starts                    | Forgets the outcome remembered by the previous attempt                                   |
| Job emits a state             | Tracks it with the last state, for a later user cancel                                   |
| Job reports a result          | Forwards it to the intent's own `onResult`, then remembers `outcomes.fromResult(result)`. A throw forgets the remembered outcome |
| Previous attempt reports      | Forwards it to the intent's own `onResult` and leaves the remembered outcome unchanged                  |
| Job completes                 | Exits with the remembered outcome. Without one, the session stays open for the user      |
| Job errors                    | Forgets the remembered outcome and stays open, so a retry starts without it              |
| User cancels                  | Tracks it with the last job state. Exits with `outcomes.fromUserCancel(lastState)`        |
| `buildSetupInput` rejects     | Exits with `outcomes.setupFailed`                                                        |
| Anything after the first exit | Ignored                                                                                  |

The outcome comes from the intent's `onResult`, not from the job state, as the [Device Intent README](../device-intent/README.md) requires. The hook exits on job completion, so the job finishes and reports its result before the host unmounts the executor.

The executor's `onUserCancel` does not receive the last job state yet. The hook keeps it until `onUserCancel` runs, and can drop that once the executor passes it.
