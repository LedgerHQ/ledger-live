import Config from "react-native-config";
import { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { webviewLogStore } from "~/e2e/webviewLogStore";

export function recordContentProcessTermination(manifest: Pick<LiveAppManifest, "id" | "url">) {
  if (!Config.DETOX) return;
  webviewLogStore.addLoadError({
    timestamp: new Date().toISOString(),
    source: "WalletAPIWebview",
    message: "WebView content process terminated",
    details: `manifestId=${manifest.id} url=${manifest.url}`,
  });
}
