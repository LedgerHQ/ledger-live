import Config from "react-native-config";
import { webviewLogStore } from "~/e2e/webviewLogStore";
import { recordContentProcessTermination } from "./contentProcessTermination";

const manifest = { id: "earn", url: "https://earn.example" };

describe("recordContentProcessTermination", () => {
  const initialDetox = Config.DETOX;

  beforeEach(() => webviewLogStore.clear());
  afterEach(() => Object.assign(Config, { DETOX: initialDetox }));

  it("records the termination as a webview load error under Detox", () => {
    Object.assign(Config, { DETOX: "1" });

    recordContentProcessTermination(manifest);

    expect(webviewLogStore.getLoadErrors()).toEqual([
      expect.objectContaining({
        source: "WalletAPIWebview",
        message: "WebView content process terminated",
        details: "manifestId=earn url=https://earn.example",
      }),
    ]);
  });

  it("records nothing outside Detox", () => {
    Object.assign(Config, { DETOX: undefined });

    recordContentProcessTermination(manifest);

    expect(webviewLogStore.getLoadErrors()).toEqual([]);
  });
});
