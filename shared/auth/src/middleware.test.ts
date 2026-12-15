import { configureStore, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { AuthIdentityChangedError, AuthProviderMissingError, AuthRefusedError } from "./errors";
import { createAuthMiddleware, getAuthProvider } from "./middleware";
import type { AuthProvider } from "./types";

const EXPECTED_TOKEN = { accessToken: "foo", tokenType: "Bearer" };

const authFeature = createSlice({
  name: "authFeature",
  initialState: { enabled: false },
  reducers: {
    setEnabled(state, { payload }: PayloadAction<boolean>) {
      state.enabled = payload;
    },
  },
});
const { setEnabled } = authFeature.actions;

type State = { authFeature: { enabled: boolean } };

const tokenOf = (state: State) => ({
  accessToken: state.authFeature.enabled ? "B" : "A",
  tokenType: "Bearer",
});

describe("createAuthMiddleware", () => {
  const withToken = jest.fn(({ queryFn }) => queryFn(EXPECTED_TOKEN));
  const createAuthProvider = jest.fn((_getState: () => State): AuthProvider => ({ withToken }));
  const queryFn = jest.fn();

  function createStore() {
    return configureStore({
      reducer: { authFeature: authFeature.reducer },
      middleware: getDefaultMiddleware =>
        getDefaultMiddleware().concat(
          createAuthMiddleware<State>({
            createAuthProvider,
            isFeatureEnabled: state => state.authFeature.enabled,
          }),
        ),
    });
  }

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should call queries without a token while the feature is disabled", async () => {
    const store = createStore();

    await getAuthProvider(store.dispatch).withToken({ queryFn });

    expect(withToken).not.toHaveBeenCalled();
    expect(queryFn).toHaveBeenCalledTimes(1);
    expect(queryFn).toHaveBeenNthCalledWith(1);
  });

  it("should delegate to the auth provider while the feature is enabled", async () => {
    const store = createStore();
    store.dispatch(setEnabled(true));

    await getAuthProvider(store.dispatch).withToken({ queryFn });

    expect(withToken).toHaveBeenCalledTimes(1);
    expect(queryFn).toHaveBeenCalledWith(EXPECTED_TOKEN);
  });

  it("should read the feature from the current state before every request", async () => {
    const store = createStore();
    const authProvider = getAuthProvider(store.dispatch);

    await authProvider.withToken({ queryFn });
    store.dispatch(setEnabled(true));
    await authProvider.withToken({ queryFn });
    store.dispatch(setEnabled(false));
    await authProvider.withToken({ queryFn });

    expect(withToken).toHaveBeenCalledTimes(1);
    expect(queryFn).toHaveBeenNthCalledWith(1);
    expect(queryFn).toHaveBeenNthCalledWith(2, EXPECTED_TOKEN);
    expect(queryFn).toHaveBeenNthCalledWith(3);
  });

  it("should create the auth provider once, with the store state", () => {
    const store = createStore();

    getAuthProvider(store.dispatch);
    getAuthProvider(store.dispatch);

    expect(createAuthProvider).toHaveBeenCalledTimes(1);
    const [getState] = createAuthProvider.mock.calls[0];
    expect(getState()).toBe(store.getState());
  });

  it("should create the auth provider again when the identity it signs in as changes", async () => {
    const store = configureStore({
      reducer: { authFeature: authFeature.reducer },
      middleware: getDefaultMiddleware =>
        getDefaultMiddleware().concat(
          createAuthMiddleware<State>({
            createAuthProvider,
            isFeatureEnabled: () => true,
            identityOf: state => (state.authFeature.enabled ? "B" : "A"),
          }),
        ),
    });
    const authProvider = getAuthProvider(store.dispatch);

    await authProvider.withToken({ queryFn });
    await authProvider.withToken({ queryFn });
    expect(createAuthProvider).toHaveBeenCalledTimes(1);

    store.dispatch(setEnabled(true));
    await authProvider.withToken({ queryFn });

    expect(createAuthProvider).toHaveBeenCalledTimes(2);
  });

  it("should refuse, not send the old token, when the identity changes while a request waits", async () => {
    let releaseFirst: () => void = () => undefined;
    let waiting = false;
    const oldToken = { accessToken: "old", tokenType: "Bearer" };
    const providers: AuthProvider[] = [
      {
        async withToken({ queryFn }) {
          await new Promise<void>(resolve => {
            releaseFirst = resolve;
            waiting = true;
          });
          return queryFn(oldToken);
        },
      },
      { withToken: ({ queryFn }) => queryFn(EXPECTED_TOKEN) },
    ];
    let created = 0;
    const createProvider = jest.fn((): AuthProvider => providers[created++]);
    const store = configureStore({
      reducer: { authFeature: authFeature.reducer },
      middleware: getDefaultMiddleware =>
        getDefaultMiddleware().concat(
          createAuthMiddleware<State>({
            createAuthProvider: createProvider,
            isFeatureEnabled: () => true,
            identityOf: state => (state.authFeature.enabled ? "B" : "A"),
          }),
        ),
    });

    const request = getAuthProvider(store.dispatch).withToken({ queryFn });
    while (created === 0 || !waiting) await Promise.resolve();
    store.dispatch(setEnabled(true));
    releaseFirst();
    await expect(request).rejects.toBeInstanceOf(AuthIdentityChangedError);
    expect(queryFn).not.toHaveBeenCalled();

    await getAuthProvider(store.dispatch).withToken({ queryFn });
    expect(createProvider).toHaveBeenCalledTimes(2);
    expect(queryFn).toHaveBeenCalledWith(EXPECTED_TOKEN, expect.any(Function));
  });

  it("should refuse, not let the caller go on without a token, when the sign-in fails after the identity changed", async () => {
    let failSignIn: (() => void) | undefined;
    const failure = new Error("sign-in failed");
    const createProvider = jest.fn((): AuthProvider => ({
      withToken: () =>
        new Promise((_, reject) => {
          failSignIn = () => reject(failure);
        }),
    }));
    const store = configureStore({
      reducer: { authFeature: authFeature.reducer },
      middleware: getDefaultMiddleware =>
        getDefaultMiddleware().concat(
          createAuthMiddleware<State>({
            createAuthProvider: createProvider,
            isFeatureEnabled: () => true,
            identityOf: state => (state.authFeature.enabled ? "B" : "A"),
          }),
        ),
    });

    const request = getAuthProvider(store.dispatch).withToken({ queryFn });
    store.dispatch(setEnabled(true));
    failSignIn?.();

    const refusal = await request.then(
      () => undefined,
      (error: unknown) => error,
    );
    expect(refusal).toBeInstanceOf(AuthIdentityChangedError);
    expect((refusal as Error).cause).toBe(failure);
    expect(queryFn).not.toHaveBeenCalled();
  });

  it("should not let a provider read the state of another identity", () => {
    const readers: (() => State)[] = [];
    const store = configureStore({
      reducer: { authFeature: authFeature.reducer },
      middleware: getDefaultMiddleware =>
        getDefaultMiddleware().concat(
          createAuthMiddleware<State>({
            createAuthProvider: getState => {
              readers.push(getState);
              return { withToken };
            },
            isFeatureEnabled: () => true,
            identityOf: state => (state.authFeature.enabled ? "B" : "A"),
          }),
        ),
    });
    const [readAsA] = readers;

    store.dispatch(setEnabled(true));
    expect(() => readAsA()).toThrow(AuthIdentityChangedError);
    store.dispatch(setEnabled(false));
    expect(readAsA()).toBe(store.getState());
  });

  it("should not sign in as B, and send B's token, when a sign-in of A reads the state while B is current", async () => {
    let releaseSignIn: (() => void) | undefined;
    let signInWaits: (() => void) | undefined;
    const signInWaiting = new Promise<void>(resolve => {
      signInWaits = resolve;
    });
    let signIns = 0;
    const createProvider = jest.fn((getState: () => State): AuthProvider => ({
      async withToken({ queryFn: send }) {
        if (signIns++ === 0) {
          await new Promise<void>(resolve => {
            releaseSignIn = resolve;
            signInWaits?.();
          });
        }
        return send(tokenOf(getState()));
      },
    }));
    const store = configureStore({
      reducer: { authFeature: authFeature.reducer },
      middleware: getDefaultMiddleware =>
        getDefaultMiddleware().concat(
          createAuthMiddleware<State>({
            createAuthProvider: createProvider,
            isFeatureEnabled: () => true,
            identityOf: state => (state.authFeature.enabled ? "B" : "A"),
          }),
        ),
    });

    const request = getAuthProvider(store.dispatch).withToken({ queryFn });
    await signInWaiting;
    store.dispatch(setEnabled(true));
    releaseSignIn?.();
    await expect(request).rejects.toBeInstanceOf(AuthIdentityChangedError);
    store.dispatch(setEnabled(false));
    await getAuthProvider(store.dispatch).withToken({ queryFn });

    expect(createProvider).toHaveBeenCalledTimes(1);
    expect(queryFn).toHaveBeenCalledTimes(1);
    expect(queryFn).toHaveBeenCalledWith(
      { accessToken: "A", tokenType: "Bearer" },
      expect.any(Function),
    );
  });

  it("should refuse, with the sign-in error as cause, when the sign-in fails for the same identity", async () => {
    const failure = new Error("sign-in failed");
    const store = configureStore({
      reducer: { authFeature: authFeature.reducer },
      middleware: getDefaultMiddleware =>
        getDefaultMiddleware().concat(
          createAuthMiddleware<State>({
            createAuthProvider: () => ({ withToken: () => Promise.reject(failure) }),
            isFeatureEnabled: () => true,
            identityOf: () => "A",
          }),
        ),
    });

    const refusal = await getAuthProvider(store.dispatch)
      .withToken({ queryFn })
      .then(
        () => undefined,
        (error: unknown) => error,
      );
    expect(refusal).toBeInstanceOf(AuthRefusedError);
    expect((refusal as Error).cause).toBe(failure);
    expect(queryFn).not.toHaveBeenCalled();
  });

  it("should refuse without signing in while there is no identity", async () => {
    const signIn = jest.fn();
    const store = configureStore({
      reducer: { authFeature: authFeature.reducer },
      middleware: getDefaultMiddleware =>
        getDefaultMiddleware().concat(
          createAuthMiddleware<State>({
            createAuthProvider: () => ({ withToken: signIn }),
            isFeatureEnabled: () => true,
            identityOf: () => undefined,
          }),
        ),
    });

    await expect(getAuthProvider(store.dispatch).withToken({ queryFn })).rejects.toBeInstanceOf(
      AuthRefusedError,
    );
    expect(signIn).not.toHaveBeenCalled();
    expect(queryFn).not.toHaveBeenCalled();
  });

  it("should pass on the error of the request itself", async () => {
    const failure = new Error("request failed");
    const store = configureStore({
      reducer: { authFeature: authFeature.reducer },
      middleware: getDefaultMiddleware =>
        getDefaultMiddleware().concat(
          createAuthMiddleware<State>({
            createAuthProvider: () => ({ withToken: ({ queryFn: send }) => send(EXPECTED_TOKEN) }),
            isFeatureEnabled: () => true,
            identityOf: () => "A",
          }),
        ),
    });
    queryFn.mockRejectedValueOnce(failure);

    await expect(getAuthProvider(store.dispatch).withToken({ queryFn })).rejects.toBe(failure);
  });

  it("should pass other actions on to the reducers", () => {
    const store = createStore();

    expect(store.dispatch(setEnabled(true))).toEqual(setEnabled(true));
    expect(store.getState().authFeature.enabled).toBe(true);
  });
});

describe("keyed auth providers", () => {
  const AGENT_TOKEN = { accessToken: "agent", tokenType: "Bearer" };
  const defaultWithToken = jest.fn(({ queryFn }) => queryFn(EXPECTED_TOKEN));
  const agentWithToken = jest.fn(({ queryFn }) => queryFn(AGENT_TOKEN));
  const queryFn = jest.fn();

  function createStore(order: "default first" | "keyed first", agentEnabled = true) {
    const defaultMiddleware = createAuthMiddleware<State>({
      createAuthProvider: () => ({ withToken: defaultWithToken }),
      isFeatureEnabled: () => true,
    });
    const agentMiddleware = createAuthMiddleware<State>({
      key: "agent-intent",
      createAuthProvider: () => ({ withToken: agentWithToken }),
      isFeatureEnabled: () => agentEnabled,
    });
    const middlewares =
      order === "default first"
        ? [defaultMiddleware, agentMiddleware]
        : [agentMiddleware, defaultMiddleware];
    return configureStore({
      reducer: { authFeature: authFeature.reducer },
      middleware: getDefaultMiddleware => getDefaultMiddleware().concat(...middlewares),
    });
  }

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each(["default first", "keyed first"] as const)(
    "should answer each key with its own provider, %s in the chain",
    async order => {
      const store = createStore(order);

      await getAuthProvider(store.dispatch).withToken({ queryFn });
      await getAuthProvider(store.dispatch, "agent-intent").withToken({ queryFn });

      expect(defaultWithToken).toHaveBeenCalledTimes(1);
      expect(agentWithToken).toHaveBeenCalledTimes(1);
      expect(queryFn).toHaveBeenNthCalledWith(1, EXPECTED_TOKEN);
      expect(queryFn).toHaveBeenNthCalledWith(2, AGENT_TOKEN);
    },
  );

  it("should gate each provider by its own feature", async () => {
    const store = createStore("default first", false);

    await getAuthProvider(store.dispatch).withToken({ queryFn });
    await getAuthProvider(store.dispatch, "agent-intent").withToken({ queryFn });

    expect(defaultWithToken).toHaveBeenCalledTimes(1);
    expect(agentWithToken).not.toHaveBeenCalled();
    expect(queryFn).toHaveBeenNthCalledWith(1, EXPECTED_TOKEN);
    expect(queryFn).toHaveBeenNthCalledWith(2);
  });
});

describe("getAuthProvider", () => {
  it("should throw when the store has no auth middleware", () => {
    const store = configureStore({ reducer: { authFeature: authFeature.reducer } });

    expect(() => getAuthProvider(store.dispatch)).toThrow(AuthProviderMissingError);
  });

  it("should name the key no auth middleware holds", () => {
    const store = configureStore({
      reducer: { authFeature: authFeature.reducer },
      middleware: getDefaultMiddleware =>
        getDefaultMiddleware().concat(
          createAuthMiddleware<State>({
            createAuthProvider: () => ({ withToken: jest.fn() }),
            isFeatureEnabled: () => true,
          }),
        ),
    });

    expect(() => getAuthProvider(store.dispatch, "agent-intent")).toThrow(
      'The store has no auth middleware for "agent-intent": add createAuthMiddleware with this key',
    );
  });

  it("should not answer the default request from a keyed middleware alone", () => {
    const store = configureStore({
      reducer: { authFeature: authFeature.reducer },
      middleware: getDefaultMiddleware =>
        getDefaultMiddleware().concat(
          createAuthMiddleware<State>({
            key: "agent-intent",
            createAuthProvider: () => ({ withToken: jest.fn() }),
            isFeatureEnabled: () => true,
          }),
        ),
    });

    expect(() => getAuthProvider(store.dispatch)).toThrow(AuthProviderMissingError);
  });
});
