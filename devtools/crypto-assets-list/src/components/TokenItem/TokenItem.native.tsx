import {
  Box,
  Button,
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
  Tag,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import { copy } from "../../crypto-assets-list/copy";
import type { TokenRow } from "../../crypto-assets-list/useCryptoAssetsListViewModel";

export function TokenItem({ row }: Readonly<{ row: TokenRow }>) {
  return (
    <Box>
      <ListItem onPress={row.toggle} accessibilityState={{ expanded: row.isExpanded }}>
        <ListItemLeading>
          <ListItemContent>
            <ListItemTitle>{row.name}</ListItemTitle>
            <ListItemDescription>{row.ticker}</ListItemDescription>
          </ListItemContent>
        </ListItemLeading>
        <ListItemTrailing>
          <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s8" }}>
            {row.delisted && <Tag appearance="error" size="sm" label={copy.delisted} />}
            <Button appearance="gray" size="sm" onPress={row.copyId}>
              {copy.copy}
            </Button>
          </Box>
        </ListItemTrailing>
      </ListItem>
      {row.isExpanded && (
        <Box lx={{ gap: "s8", paddingHorizontal: "s16", paddingBottom: "s12" }}>
          {row.details.map(detail => (
            <Box key={detail.label} lx={{ gap: "s2" }}>
              <Text typography="body3SemiBold" lx={{ color: "base" }}>
                {detail.label}
              </Text>
              <Text typography="body3" lx={{ color: "muted" }} selectable>
                {detail.value}
              </Text>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}
