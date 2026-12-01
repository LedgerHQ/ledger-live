import { Box, Button, Spinner } from "@ledgerhq/lumen-ui-rnative";
import { copy } from "../../crypto-assets-list/copy";
import type { ListModel } from "../../crypto-assets-list/useCryptoAssetsListViewModel";

export function TokensFooter({ list }: Readonly<{ list: ListModel }>) {
  if (!list.isLoading && !list.loadMore) return null;

  return (
    <Box lx={{ alignItems: "center", gap: "s12", paddingHorizontal: "s16", paddingBottom: "s16" }}>
      {list.isLoading && <Spinner size={24} accessibilityLabel={copy.loading} />}
      {list.loadMore && (
        <Button appearance="gray" size="sm" onPress={list.loadMore}>
          {copy.loadMore}
        </Button>
      )}
    </Box>
  );
}
