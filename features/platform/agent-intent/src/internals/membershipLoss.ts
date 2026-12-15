const NOT_A_MEMBER = /not a member of (?:the )?trustchain|you are not member/i;
const MEMBERSHIP_LOSS_NAMES: ReadonlySet<string> = new Set([
  "App18StreamClosedError",
  "TrustchainEjected",
  "TrustchainNotAllowed",
]);

export function isDefinitiveMembershipLoss(cause: unknown): boolean {
  if (!(cause instanceof Error)) return false;
  return MEMBERSHIP_LOSS_NAMES.has(cause.name) || NOT_A_MEMBER.test(cause.message);
}
