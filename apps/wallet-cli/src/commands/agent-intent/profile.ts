import { defineCommand, option } from "@bunli/core";
import { z } from "zod";
import { createAgentIntentClient, type AgentProfileRecord } from "@ledgerhq/agent-intent-sdk";
import {
  AgentIntentDescriptionSchema,
  AgentIntentDisplayNameSchema,
  Session,
  withSessionLock,
} from "../../session/session-store";
import { outputOption, resolveOutputFormat } from "../inputs";
import { PROFILE_ID_RE, PROFILE_ID_MESSAGE } from "../../agent-intent/profile-format";
import { requireEnrolledProfile } from "../../agent-intent/enrolled-profile";
import { loadProfileIdentity } from "../../agent-intent/profile-identity";
import { keycloakOverride } from "../../agent-intent/relay";
import {
  describeAgentIntentProfileError,
  redactServiceText,
} from "../../agent-intent/service-errors";
import { createCommandOutput } from "../../output";
import { stripControlChars, writeStderr } from "../../shared/ui";

export default defineCommand({
  name: "profile",
  description:
    "Read the profile the human saved for an enrolled Agent Intent profile, with the name and " +
    "description they gave the agent, and keep them as the local name and description (no device " +
    "required).",
  options: {
    profile: option(z.string().regex(PROFILE_ID_RE, PROFILE_ID_MESSAGE), {
      description: "Local id of the enrolled profile.",
    }),
    output: outputOption,
  },
  handler: async ({ flags }) => {
    const out = createCommandOutput(resolveOutputFormat(flags.output), {
      command: "agent-intent profile",
      network: "all",
      account: flags.profile,
    });
    await out.run(async () => {
      const profile = requireEnrolledProfile(await Session.read(), flags.profile);
      const client = createAgentIntentClient({
        bffBaseUrl: profile.bffBaseUrl,
        identity: await loadProfileIdentity(profile),
        trustchainId: profile.trustchainId,
        environment: profile.environment,
        ...keycloakOverride(profile.environment, profile.keycloakBaseUrl),
      });

      let record: AgentProfileRecord | undefined;
      try {
        record = await client.getOwnProfile();
      } catch (e) {
        throw describeAgentIntentProfileError(e, profile.profileId);
      }

      out.agentIntentOwnProfile({
        profileId: profile.profileId,
        localName: profile.displayName,
        savedProfile:
          record === undefined
            ? null
            : {
                name: record.profile.name,
                description: record.profile.description,
                source: record.profile.source,
                ...(record.profile.iconRef === undefined
                  ? {}
                  : { iconRef: record.profile.iconRef }),
                updatedAt: record.updatedAt,
              },
        savedLocally:
          record !== undefined && (await keepLocally(profile.profileId, profile.publicKey, record)),
      });
    });
  },
});

// The service keeps what the human typed; locally, values must pass what `enroll` and the recovery
// link accept, and `list` and `show` print them, so no control characters but a description's
// line breaks and tabs.
const hasControlChars = (value: string) => stripControlChars(value) !== value;

function isStorableLocally({ name, description }: AgentProfileRecord["profile"]): boolean {
  return (
    AgentIntentDisplayNameSchema.safeParse(name).success &&
    AgentIntentDescriptionSchema.safeParse(description).success &&
    name.trim().length > 0 &&
    description.trim().length > 0 &&
    !hasControlChars(name) &&
    !hasControlChars(description.replace(/[\t\n\r]/g, ""))
  );
}

async function keepLocally(
  profileId: string,
  publicKey: string,
  record: AgentProfileRecord,
): Promise<boolean> {
  if (!isStorableLocally(record.profile)) return false;
  const { name, description } = record.profile;
  try {
    return await withSessionLock(async () => {
      const session = await Session.read();
      const current = session.getAgentIntentProfile(profileId);
      // Another command may have replaced the profile since it was read.
      if (current?.publicKey !== publicKey) return false;
      if (current.displayName === name && current.description === description) return true;
      session.updateAgentIntentProfile(profileId, { displayName: name, description });
      session.write();
      return true;
    });
  } catch (e) {
    // The read succeeded, so report it; the local copy waits for the next run.
    writeStderr(
      `Could not keep the saved name and description locally (${redactServiceText(
        e instanceof Error ? e.message : String(e),
      )}); \`list\` and \`show\` keep the previous ones.\n`,
    );
    return false;
  }
}
