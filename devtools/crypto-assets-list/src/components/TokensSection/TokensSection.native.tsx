import { Banner, Box, Button, Spinner, Text } from "@ledgerhq/lumen-ui-rnative";
import { copy } from "../../crypto-assets-list/copy";
import type { ListModel } from "../../crypto-assets-list/useCryptoAssetsListViewModel";
import { Section } from "../Section/Section";
import { TokenItem } from "../TokenItem/TokenItem";

export function TokensSection({ list }: Readonly<{ list: ListModel }>) {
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
      {list.isEmpty && (
        <Text typography="body3" lx={{ color: "muted" }}>
          {copy.noTokens}
        </Text>
      )}
      <Box>
        {list.rows.map(row => (
          <TokenItem key={row.id} row={row} />
        ))}
      </Box>
      {list.isLoading && (
        <Box lx={{ alignItems: "center" }}>
          <Spinner size={24} accessibilityLabel={copy.loading} />
        </Box>
      )}
      {list.loadMore && (
        <Box lx={{ alignItems: "center" }}>
          <Button appearance="gray" size="sm" onPress={list.loadMore}>
            {copy.loadMore}
          </Button>
        </Box>
      )}
    </Section>
  );
}
