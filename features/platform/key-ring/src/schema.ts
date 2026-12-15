import { z } from "zod";
import { KeyRingTreeIdSchema } from "@domain/entity-key-ring";

/** The public key of a member, branded so it is not mixed with other ids. */
export const KeyRingMemberIdSchema = z.string().brand<"KeyRingMemberId">();

/** An instance or agent of the key tree, as the key ring lists it. */
export const KeyRingMemberSchema = z.object({
  id: KeyRingMemberIdSchema,
  name: z.string(),
});

/** What joining the key tree of the device seed did. */
export const KeyRingActivationOutcomeSchema = z.enum(["created", "joined", "restored"]);

/** Where Cloud Sync stores the data of one key tree stream. Public: holds no key. */
export const KeyRingStreamRefSchema = z.object({
  treeId: KeyRingTreeIdSchema,
  streamPath: z.string(),
});

/** What the device must provide before a key ring device operation. */
export const KeyRingDeviceRequirementSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("app"), appName: z.string() }),
  z.object({
    kind: z.literal("os-feature"),
    feature: z.string(),
    minimumOsVersion: z.string(),
  }),
]);

/**
 * Why a key ring operation failed, the same for every protocol version. `classifyKeyRingError`
 * returns one; the `pairing-*` categories come from `acceptMembershipRequest` and
 * `requestMembership` only.
 *
 * `not-member`: the backend refuses a key that is not in the key tree. It differs from
 * `not-allowed`, a token without permission on the key tree, and from `member-removed`, this
 * instance removed or without a key tree.
 */
export const KeyRingErrorCategorySchema = z.enum([
  "member-removed",
  "not-allowed",
  "not-member",
  "tree-not-found",
  "no-tree-for-seed",
  "outdated",
  "already-member",
  "member-of-other-tree",
  "user-refused",
  "device-unsupported",
  "network",
  "pairing-closed",
  "pairing-invalid-code",
  "pairing-protocol",
  "pairing-outdated-qr-code",
  "pairing-newer-qr-code",
  "pairing-invalid-qr-code",
]);

/**
 * What `KeyRingLifecycle.subscribe` reports: the key rotated (`tree` is the new stream), a member
 * was removed, or this instance left the key tree (`reset`).
 */
export const KeyRingLifecycleEventSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("key-rotated"),
    /** The stream after the rotation: where Cloud Sync finds the data now. */
    tree: KeyRingStreamRefSchema,
  }),
  z.object({
    type: z.literal("member-removed"),
    /** The member removed from the key tree; compare it with `isCurrentKeyRingMember`. */
    memberId: KeyRingMemberIdSchema,
  }),
  z.object({
    /** This instance left the key tree: the app resets its state with `resetKeyRingState`. */
    type: z.literal("reset"),
  }),
]);

/** The health response of the key ring backend. */
export const KeyRingServiceStatusSchema = z.object({ name: z.string(), version: z.string() });
