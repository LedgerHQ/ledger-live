import { Spot, Tile, TileContent, TileTitle } from "@ledgerhq/lumen-ui-react";
import type { Tool, ToolId } from "@devtools/registry";
import { toolIcon } from "../../toolConfig";

/** The grid sits inside a surface card, so the tile is drawn one elevation up, on its container (the `card` appearance paints a surface button over it). */
const TILE_CLASSES = "bg-muted";

type ToolTilesProps = Readonly<{
  tools: readonly Tool[];
  onSelectTool: (id: ToolId) => void;
}>;

export function ToolTiles({ tools, onSelectTool }: ToolTilesProps) {
  return (
    <div className="grid grid-cols-3 gap-12 px-8 pb-8">
      {tools.map(tool => (
        <Tile key={tool.id} className={TILE_CLASSES} onClick={() => onSelectTool(tool.id)}>
          <Spot icon={toolIcon(tool.id, tool.category)} />
          <TileContent>
            <TileTitle>{tool.label}</TileTitle>
          </TileContent>
        </Tile>
      ))}
    </div>
  );
}
