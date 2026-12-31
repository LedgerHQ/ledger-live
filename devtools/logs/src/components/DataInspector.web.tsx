import { useTheme } from "@ledgerhq/lumen-ui-react";
import { useMemo } from "react";
import { ObjectInspector } from "react-inspector";
import { withReadableErrors } from "../model/logEntry";

export function DataInspector({
  data,
  expandLevel,
}: Readonly<{ data: unknown; expandLevel?: number }>) {
  const { colorScheme } = useTheme();
  const readable = useMemo(() => withReadableErrors(data), [data]);
  return (
    <div className="[&_li]:[background:transparent]!">
      <ObjectInspector
        data={readable}
        expandLevel={expandLevel}
        theme={colorScheme === "dark" ? "chromeDark" : "chromeLight"}
      />
    </div>
  );
}
