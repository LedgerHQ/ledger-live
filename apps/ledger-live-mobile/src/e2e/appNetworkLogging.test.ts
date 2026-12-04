import axios, { type AxiosAdapter } from "axios";
import { appNetworkLogStore, initAppNetworkLogging } from "./appNetworkLogStore";

const adapter: AxiosAdapter = async config => ({
  data: {},
  status: 200,
  statusText: "OK",
  headers: {},
  config,
});

it("records a fetch-routed axios request once, at the fetch layer", async () => {
  initAppNetworkLogging();
  appNetworkLogStore.clear();
  appNetworkLogStore.setFetchRoutedPrefixes(["https://routed.test/"]);

  await axios.get("https://routed.test/a", { adapter });
  await axios.get("https://other.test/a", { adapter });

  expect(appNetworkLogStore.getSummary().byHost).toEqual({ "other.test": 1 });
  expect(appNetworkLogStore.getNetworkLogs().map(log => log.url)).toEqual(["https://other.test/a"]);
});
