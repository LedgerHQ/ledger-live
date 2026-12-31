import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { cloudSyncApi } from "./api";
import { selectIsCloudSyncOnline } from "./online";

describe("selectIsCloudSyncOnline", () => {
  it("is true without the Cloud Sync api in the state", () => {
    expect(selectIsCloudSyncOnline({})).toBe(true);
  });

  it("follows the network as setupListeners reports it", () => {
    const store = configureStore({
      reducer: { [cloudSyncApi.reducerPath]: cloudSyncApi.reducer },
      middleware: getDefaultMiddleware => getDefaultMiddleware().concat(cloudSyncApi.middleware),
    });
    const network = { goOffline: () => {} };
    const teardown = setupListeners(store.dispatch, (dispatch, actions) => {
      network.goOffline = () => dispatch(actions.onOffline());
      return () => {};
    });
    expect(selectIsCloudSyncOnline(store.getState())).toBe(true);

    network.goOffline();

    expect(selectIsCloudSyncOnline(store.getState())).toBe(false);
    teardown();
  });
});
