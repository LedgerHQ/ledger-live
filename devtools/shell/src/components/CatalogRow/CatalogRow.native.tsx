import {
  ListItem,
  ListItemLeading,
  Spot,
  ListItemContent,
  ListItemDescription,
  ListItemTitle,
  ListItemTrailing,
  Text,
  Box,
} from "@ledgerhq/lumen-ui-rnative";
import { ChevronRight } from "@ledgerhq/lumen-ui-rnative/symbols";
import type { ToolKind } from "@devtools/registry";
import type { IconComponent } from "../../categoryConfig";
import { KindTag } from "../KindTag/KindTag";

export interface CatalogRowProps {
  readonly title: string;
  readonly description?: string;
  readonly logo?: IconComponent;
  readonly count?: number;
  readonly kind?: ToolKind;
  readonly onPress?: () => void;
}

export function CatalogRow({ title, description, logo, count, kind, onPress }: CatalogRowProps) {
  return (
    <Box lx={{ paddingHorizontal: "s4" }}>
      <ListItem onPress={onPress} accessibilityLabel={[title, kind].filter(Boolean).join(", ")}>
        <ListItemLeading>
          {logo && <Spot icon={logo} />}
          <ListItemContent>
            <Box lx={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: "s4" }}>
              <ListItemTitle>{title}</ListItemTitle>
              {kind && <KindTag kind={kind} />}
            </Box>
            {description && <ListItemDescription>{description}</ListItemDescription>}
          </ListItemContent>
        </ListItemLeading>
        <ListItemTrailing>
          <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s4" }}>
            {count != null && count > 0 && <Text lx={{ color: "base" }}>{count}</Text>}
            <ChevronRight />
          </Box>
        </ListItemTrailing>
      </ListItem>
    </Box>
  );
}
