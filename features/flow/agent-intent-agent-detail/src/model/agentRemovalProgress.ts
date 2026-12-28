export type AgentRemovalProgress =
  | Readonly<{ step: "access" }>
  | Readonly<{ step: "account-access-unknown"; confirmed: boolean }>
  | Readonly<{ step: "removing-access" }>
  | Readonly<{ step: "access-rejected" | "access-failed"; withoutAccountAccess: boolean }>
  | Readonly<{
      step: "finish" | "deleting-profile" | "profile-failed";
      accountAccessRemoved: boolean;
    }>
  | Readonly<{ step: "removed" }>;

export const ACCESS_STEP: AgentRemovalProgress = { step: "access" };

function isAccountAccessUnreadable(error: unknown): boolean {
  return error instanceof Error && error.name === "AgentApp16AccessError";
}

function isRefusedOnDevice(error: unknown): boolean {
  return error instanceof Error && error.name === "UserRefusedOnDevice";
}

export function progressAfterAccessFailure(
  error: unknown,
  withoutAccountAccess: boolean,
): AgentRemovalProgress {
  if (isAccountAccessUnreadable(error) && !withoutAccountAccess) {
    return { step: "account-access-unknown", confirmed: false };
  }
  return {
    step: isRefusedOnDevice(error) ? "access-rejected" : "access-failed",
    withoutAccountAccess,
  };
}

export function progressOnReopen(current: AgentRemovalProgress): AgentRemovalProgress {
  return "accountAccessRemoved" in current ? current : ACCESS_STEP;
}
