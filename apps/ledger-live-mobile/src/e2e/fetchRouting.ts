import axios, { getAdapter } from "axios";
import { appNetworkLogStore } from "./appNetworkLogStore";

/**
 * MSW answers a mocked axios request through React Native's XMLHttpRequest, and that answer never
 * completes in the app, while an answer to a fetch does. Sending the requests of the mocked
 * endpoints through axios's fetch adapter makes them take the path that works.
 */
export function routeThroughFetch(urlPrefixes: readonly string[]): void {
  appNetworkLogStore.setFetchRoutedPrefixes(urlPrefixes);
  axios.defaults.adapter = config => {
    const url = `${config.baseURL ?? ""}${config.url ?? ""}`;
    const mocked = urlPrefixes.some(prefix => url.startsWith(prefix));
    return getAdapter(mocked ? "fetch" : "xhr")(config);
  };
}
