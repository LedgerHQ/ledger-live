import { getFirebaseProjectAppearance } from "./firebaseProjectAppearance";
import { Box, Tag, Text } from "@ledgerhq/lumen-ui-rnative";

export function FirebaseProjectTag({ project }: { readonly project?: string }) {
  if (!project) return null;
  return (
    <Box
      lx={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "s8",
      }}
    >
      <Text typography="body3" lx={{ color: "muted" }}>
        Firebase project
      </Text>
      <Tag size="sm" appearance={getFirebaseProjectAppearance(project)} label={project} />
    </Box>
  );
}
