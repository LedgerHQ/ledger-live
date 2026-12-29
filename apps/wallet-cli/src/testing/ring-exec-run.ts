import "../live-common-setup";
import { withCommandLifecycleAnalytics } from "../analytics/lifecycle-analytics";
import { runMain } from "../cli";
import { disposeWalletCliDmkTransportFully } from "../device/register-dmk-transport";
import { _setTestResolveAgentSecrets } from "../key-ring/agent-secrets";
import { SECRET_VALUE } from "./agent-secrets-fixture";

_setTestResolveAgentSecrets(async (_profileId, selectors) =>
  selectors.map(selector => {
    const name = "name" in selector ? selector.name : selector.id;
    if (name !== "TOKEN") throw new Error(`No granted secret is named "${name}".`);
    return { value: new TextEncoder().encode(SECRET_VALUE) };
  }),
);

const argv = ["ring", "exec", "--profile", "bot", ...process.argv.slice(2)];
try {
  process.exitCode = await withCommandLifecycleAnalytics(argv, () => runMain(argv));
} finally {
  await disposeWalletCliDmkTransportFully();
}
