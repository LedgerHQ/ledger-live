import Share from "react-native-share";
import { File, Paths } from "expo-file-system";
import { leaveAppFor } from "LLM/features/AppLock/adapters/appVisibility";
import logger from "~/logger";

// The live app cannot download its logs itself: react-native-webview ignores blob: downloads.
export async function exportLogs({ params }: { params?: { logs?: unknown } }) {
  if (typeof params?.logs !== "string") {
    throw new TypeError("custom.exportLogs expects a logs string");
  }

  const date = new Date().toISOString().split("T")[0];
  // Not deleted after sharing: Android share targets can read it after the chooser closes.
  const file = new File(Paths.cache, `ledgerwallet-swap-${date}-logs.txt`);
  file.create({ overwrite: true });
  file.write(params.logs);

  try {
    await leaveAppFor(() =>
      Share.open({ failOnCancel: false, saveToFiles: true, type: "text/plain", url: file.uri }),
    );
  } catch (err) {
    // failOnCancel: false does not stop Share.open from rejecting when the user cancels.
    if ((err as { error?: { code?: string } })?.error?.code === "ECANCELLED500") return;
    logger.critical(err as Error);
    throw err;
  }
}
