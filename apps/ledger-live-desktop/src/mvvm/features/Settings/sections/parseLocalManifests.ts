import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";

type LocalManifest = Readonly<{ id: string }> & Record<string, unknown>;

function isLocalManifest(value: unknown): value is LocalManifest {
  return (
    typeof value === "object" && value !== null && "id" in value && typeof value.id === "string"
  );
}

/**
 * The manifests of a local manifest file: one manifest or a list of them. Entries without an `id`
 * are dropped, as the list of local apps could not show them. Throws when the file is not JSON.
 */
export function parseLocalManifests(text: string): LocalManifest[] {
  const parsed: unknown = JSON.parse(text);
  const entries: unknown[] = Array.isArray(parsed) ? parsed : [parsed];
  return entries.filter(isLocalManifest);
}

/** A local manifest comes from a file: its name and URL may be missing. */
type StoredLocalManifest = Pick<LiveAppManifest, "id"> &
  Partial<Pick<LiveAppManifest, "name" | "url">>;

export function toLocalApp(manifest: StoredLocalManifest) {
  return {
    id: manifest.id,
    name: manifest.name ?? manifest.id,
    url: manifest.url?.toString() ?? "",
  };
}
