import { getFirebaseProjectAppearance } from "./firebaseProjectAppearance";
import { Tag } from "@ledgerhq/lumen-ui-react";

export function FirebaseProjectTag({ project }: { readonly project?: string }) {
  if (!project) return null;
  return (
    <div className="flex items-center justify-between gap-8 px-16 pt-16">
      <span className="body-3 text-muted">Firebase project</span>
      <Tag size="sm" appearance={getFirebaseProjectAppearance(project)} label={project} />
    </div>
  );
}
