import { Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { copy } from "../../wallet-features/copy";
import { Section } from "../Section/Section";

export function JsonSection({
  json,
  isShown,
  onToggle,
}: Readonly<{ json: string; isShown: boolean; onToggle: () => void }>) {
  return (
    <Section title={copy.jsonTitle} description={copy.jsonDescription}>
      <Box lx={{ gap: "s8", alignItems: "flex-start" }}>
        <Button appearance="gray" size="sm" onPress={onToggle}>
          {isShown ? copy.hideJson : copy.showJson}
        </Button>
        {isShown && (
          <Text typography="body3" lx={{ color: "muted" }}>
            {json}
          </Text>
        )}
      </Box>
    </Section>
  );
}
