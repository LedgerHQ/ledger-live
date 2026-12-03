import Share from "react-native-share";
import { File, Paths } from "expo-file-system";
import { leaveAppFor } from "LLM/features/AppLock/adapters/appVisibility";

// The live app cannot download its logs itself: react-native-webview ignores blob: downloads.
export async function exportLogs({ params }: { params?: { logs?: unknown } }) {
  if (typeof params?.logs !== "string") {
    throw new TypeError("custom.exportLogs expects a logs string");
  }

  const date = new Date().toISOString().split("T")[0];
  const file = new File(Paths.document, `ledgerwallet-swap-${date}-logs.txt`);
  file.create({ overwrite: true });
  file.write(params.logs);

  await leaveAppFor(() =>
    Share.open({ failOnCancel: false, saveToFiles: true, type: "text/plain", url: file.uri }),
  );
}
