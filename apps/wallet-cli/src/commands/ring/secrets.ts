import { defineCommand } from "@bunli/core";
import { listAgentSecrets } from "../../key-ring/agent-secrets";
import { trackRingSecretsListed } from "../../analytics/ring-analytics";
import { createCommandOutput } from "../../output";
import { outputOption, resolveOutputFormat } from "../inputs";
import { agentProfileOption } from "./shared";

export default defineCommand({
  name: "secrets",
  description: "List the secrets granted to an agent profile (never shows their values).",
  options: {
    profile: agentProfileOption,
    output: outputOption,
  },
  handler: async ({ flags }) => {
    const out = createCommandOutput(resolveOutputFormat(flags.output), {
      command: "ring secrets",
      network: "all",
    });
    await out.run(async () => {
      const secrets = await out.withActivity("Reading agent secrets…", "Agent secrets read", () =>
        listAgentSecrets(flags.profile),
      );
      out.ringSecrets(secrets);
      trackRingSecretsListed({
        secretsCount: secrets.length,
        unavailableCount: secrets.filter(secret => secret.status !== "available").length,
      });
    });
  },
});
