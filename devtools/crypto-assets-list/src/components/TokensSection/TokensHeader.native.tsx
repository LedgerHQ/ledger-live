import { Banner, Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { copy } from "../../crypto-assets-list/copy";
import type { ListModel } from "../../crypto-assets-list/useCryptoAssetsListViewModel";
import { Section } from "../Section/Section";

export function TokensHeader({ list }: Readonly<{ list: ListModel }>) {
  return (
    <Section title={`${copy.tokensTitle} (${list.count})`} description={copy.tokensDescription}>
      {list.expandedCount > 0 && (
        <Box lx={{ alignItems: "flex-start" }}>
          <Button appearance="gray" size="sm" onPress={list.collapseAll}>
            {copy.collapseAll}
          </Button>
        </Box>
      )}
      {list.error && <Banner appearance="error" title={copy.error} description={list.error} />}
      {list.isNotRead && (
        <Text typography="body3" lx={{ color: "muted" }}>
          {copy.notRead}
        </Text>
      )}
      {list.isEmpty && (
        <Text typography="body3" lx={{ color: "muted" }}>
          {copy.noTokens}
        </Text>
      )}
    </Section>
  );
}
