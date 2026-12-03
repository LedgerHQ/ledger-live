import { importAgentIntentIdentity } from "@domain/entity-agent-intent-identity";
import { getKey, hasBeenDecrypted } from "~/renderer/storage";
import { ThunkResult } from "./types";

export const fetchAgentIntentIdentity = (): ThunkResult<Promise<void>> => async dispatch => {
  const dataIsEncrypted = !(await hasBeenDecrypted());
  if (dataIsEncrypted) return;
  dispatch(importAgentIntentIdentity(await getKey("app", "agentIntentIdentity")));
};
