import {
  importAgentIntentIdentity,
  readStoredAgentIntentIdentity,
  selectIsAgentIntentIdentityHydrated,
} from "@domain/entity-agent-intent-identity";
import { agentIntentIdentityStorage } from "~/renderer/agentIntentIdentityStorage";
import logger from "~/renderer/logger";
import { hasBeenDecrypted } from "~/renderer/storage";
import { ThunkResult } from "./types";

export const fetchAgentIntentIdentity =
  (): ThunkResult<Promise<void>> => async (dispatch, getState) => {
    if (selectIsAgentIntentIdentityHydrated(getState())) return;
    let stored: unknown;
    try {
      const dataIsEncrypted = !(await hasBeenDecrypted());
      if (dataIsEncrypted) return;
      stored = await readStoredAgentIntentIdentity(agentIntentIdentityStorage);
    } catch (error) {
      // Left unread, so nothing writes over the stored value; the next unlock or start retries.
      logger.error("Agent Intent identity read failed", error);
      return;
    }
    if (typeof stored === "string") {
      // main kept a ciphertext it could not decrypt: Agent Intent stays unavailable until a reset.
      logger.error("Agent Intent identity unreadable after the unlock");
      return;
    }
    dispatch(importAgentIntentIdentity(stored));
  };
