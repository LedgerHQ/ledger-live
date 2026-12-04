import {
  importAgentIntentIdentity,
  readStoredAgentIntentIdentity,
} from "@domain/entity-agent-intent-identity";
import { agentIntentIdentityStorage } from "~/renderer/agentIntentIdentityStorage";
import { hasBeenDecrypted } from "~/renderer/storage";
import { ThunkResult } from "./types";

export const fetchAgentIntentIdentity = (): ThunkResult<Promise<void>> => async dispatch => {
  const dataIsEncrypted = !(await hasBeenDecrypted());
  if (dataIsEncrypted) return;
  dispatch(
    importAgentIntentIdentity(await readStoredAgentIntentIdentity(agentIntentIdentityStorage)),
  );
};
