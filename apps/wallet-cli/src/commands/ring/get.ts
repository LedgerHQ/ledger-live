import { defineCommand, option } from "@bunli/core";
import { z } from "zod";
import { readAgentSecret, type AgentSecretSelector } from "../../key-ring/agent-secrets";
import { trackRingSecretRead } from "../../analytics/ring-analytics";
import { createCommandOutput } from "../../output";
import { writeSecureFile } from "../../shared/secure-file";
import { writeStderr } from "../../shared/ui";
import { outputOption, resolveOutputFormat, resolveUserPath } from "../inputs";
import { agentProfileOption } from "./shared";

function requireSelector(name: string | undefined, id: string | undefined): AgentSecretSelector {
  if (name !== undefined && id === undefined) return { name };
  if (id !== undefined && name === undefined) return { id };
  throw new Error("Pass exactly one of --secret <name> and --id <id>.");
}

export default defineCommand({
  name: "get",
  description: "Decrypt one secret granted to an agent profile, to a file or stdout.",
  options: {
    profile: agentProfileOption,
    secret: option(z.string().min(1).optional(), {
      description: "Exact name of the secret, as shown by `ring secrets`",
    }),
    id: option(z.string().min(1).optional(), {
      description: "Id of the secret, when several share a name",
    }),
    out: option(z.string().min(1).optional(), {
      description: "Output file, created with 0600 permissions",
      short: "o",
    }),
    stdout: option(z.boolean().default(false), {
      description: "Print the secret to stdout instead of writing it to a file",
      argumentKind: "flag",
    }),
    output: outputOption,
  },
  handler: async ({ flags }) => {
    const format = resolveOutputFormat(flags.output);
    const out = createCommandOutput(format, { command: "ring get", network: "all" });
    await out.run(async () => {
      const selector = requireSelector(flags.secret, flags.id);
      if (format === "json" && !flags.out) {
        throw new Error("--output json requires --out <file>: the secret is never put in JSON.");
      }
      if (Boolean(flags.out) === flags.stdout) {
        throw new Error("Pass exactly one of --out <file> and --stdout.");
      }
      const { value, expiresOn } = await out.withActivity(
        "Reading agent secret…",
        "Agent secret read",
        () => readAgentSecret(flags.profile, selector),
      );
      if (flags.out) {
        const dest = resolveUserPath(flags.out);
        writeSecureFile(dest, value);
        out.ringSecretWritten({ dest, expiresOn });
      } else {
        if (expiresOn) writeStderr(`Expires on ${expiresOn}\n`);
        process.stdout.write(value);
      }
      trackRingSecretRead({
        selectedBy: "name" in selector ? "name" : "id",
        outputDest: flags.out ? "file" : "stdout",
      });
    });
  },
});
