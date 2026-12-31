import { Box, Spot, Text } from "@ledgerhq/lumen-ui-rnative";
import { Search } from "@ledgerhq/lumen-ui-rnative/symbols";

export interface FlagListEmptyProps {
  readonly message?: string;
}

export function FlagListEmpty({ message = "No matching feature flags" }: FlagListEmptyProps) {
  return (
    <Box
      lx={{ alignItems: "center", justifyContent: "center", gap: "s12", paddingVertical: "s48" }}
    >
      <Spot appearance="muted" size={48} icon={Search} />
      <Text typography="body2" lx={{ color: "muted" }}>
        {message}
      </Text>
    </Box>
  );
}
