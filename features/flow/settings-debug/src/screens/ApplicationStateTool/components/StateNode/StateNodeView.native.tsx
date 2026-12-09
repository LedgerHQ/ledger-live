import React, { type ReactNode } from "react";
import { Box, Divider, Pressable, Text } from "@ledgerhq/lumen-ui-rnative";
import { ChevronDown, ChevronRight, Code, PenEdit } from "@ledgerhq/lumen-ui-rnative/symbols";
import type { StateRowIcon, useStateNodeViewModel } from "./useStateNodeViewModel";

const ICONS = {
  edit: PenEdit,
  empty: Code,
  open: ChevronDown,
  closed: ChevronRight,
} as const satisfies Record<StateRowIcon, typeof Code>;

type StateNodeViewProps = ReturnType<typeof useStateNodeViewModel> &
  Readonly<{ renderChildren: (children: unknown, rowPath: string) => ReactNode }>;

export function StateNodeView({ rows, isNested, renderChildren }: StateNodeViewProps) {
  return (
    <Box>
      {rows.map(({ rowPath, label, valueType, valueText, icon, children, onPress }) => {
        const Icon = ICONS[icon];
        return (
          <Box
            key={rowPath}
            lx={isNested ? { borderStartWidth: "s2", borderColor: "muted" } : undefined}
          >
            <Pressable
              onPress={onPress}
              lx={{
                flexDirection: "row",
                alignItems: "center",
                gap: "s16",
                paddingHorizontal: "s16",
                paddingVertical: "s12",
              }}
            >
              <Icon size={20} />
              <Box lx={{ flex: 1, gap: "s4" }}>
                <Text typography="body2SemiBold" lx={{ color: "base" }}>
                  {label}
                </Text>
                {valueText !== undefined ? (
                  <>
                    <Text typography="body3" lx={{ color: "muted" }}>
                      {valueType}
                    </Text>
                    <Text typography="body2" selectable lx={{ color: "base" }}>
                      {valueText}
                    </Text>
                  </>
                ) : null}
              </Box>
            </Pressable>
            <Divider />
            {children ? renderChildren(children, rowPath) : null}
          </Box>
        );
      })}
    </Box>
  );
}
