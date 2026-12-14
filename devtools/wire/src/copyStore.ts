import {
  COPY_STORE_REPLACE,
  createCopyStoreProtocol,
  replaceStoreAction,
  type CopyStoreMessages,
  type StoreActionListener,
} from "@devtools/protocols/copyStore";
import type { Role, TransportProtocol } from "@devtools/transport";

type ReduxStore = {
  getState(): unknown;
  dispatch(action: unknown): void;
};

export type CopyStorePrivacy = {
  privateSlices?: readonly string[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function buildCopyStoreProtocol(
  store: ReduxStore,
  listener: StoreActionListener,
  role: Role,
  { privateSlices = [] }: CopyStorePrivacy = {},
): TransportProtocol<CopyStoreMessages> {
  const isPrivateAction = (action: unknown) => {
    if (!isRecord(action) || typeof action.type !== "string") return false;
    const { type } = action;
    return (
      privateSlices.some(slice => type.startsWith(`${slice}/`)) ||
      (privateSlices.length > 0 && type === COPY_STORE_REPLACE)
    );
  };

  const withoutPrivateSlices = (state: Record<string, unknown>) =>
    Object.fromEntries(Object.entries(state).filter(([key]) => !privateSlices.includes(key)));

  const publicSnapshot = () => {
    const state = store.getState();
    return isRecord(state) ? withoutPrivateSlices(state) : state;
  };

  const keepingLocalPrivateSlices = (snapshot: Record<string, unknown>) => {
    const current = store.getState();
    if (!isRecord(current)) return snapshot;
    const local = privateSlices
      .filter(slice => slice in current)
      .map(slice => [slice, current[slice]]);
    return { ...withoutPrivateSlices(snapshot), ...Object.fromEntries(local) };
  };

  const setStoreState = (snapshot: unknown) => {
    if (privateSlices.length === 0) return store.dispatch(replaceStoreAction(snapshot));
    const snapshotWouldResetPrivateSlices = !isRecord(snapshot);
    if (snapshotWouldResetPrivateSlices) return;
    store.dispatch(replaceStoreAction(keepingLocalPrivateSlices(snapshot)));
  };

  return createCopyStoreProtocol({
    role,
    getSnapshot: publicSnapshot,
    dispatch: action => store.dispatch(action),
    setStoreState,
    listener,
    shouldRelay: action => !isPrivateAction(action),
  });
}
