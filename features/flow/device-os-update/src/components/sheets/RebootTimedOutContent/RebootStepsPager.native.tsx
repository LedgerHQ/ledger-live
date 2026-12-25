import React, { useState, type ReactNode } from "react";
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { Box, PageIndicator } from "@ledgerhq/lumen-ui-rnative";

type RebootStepsPagerProps = Readonly<{
  pages: readonly Readonly<{ id: string; content: ReactNode }>[];
  /** 1-based, as `PageIndicator` counts. */
  currentPage: number;
  onPageChange: (page: number) => void;
}>;

export function RebootStepsPager({ pages, currentPage, onPageChange }: RebootStepsPagerProps) {
  const [pageWidth, setPageWidth] = useState(0);

  const onLayout = (event: LayoutChangeEvent) => setPageWidth(event.nativeEvent.layout.width);
  const onMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (pageWidth === 0) return;
    onPageChange(Math.round(event.nativeEvent.contentOffset.x / pageWidth) + 1);
  };

  return (
    <Box lx={{ alignItems: "center", gap: "s16", width: "full" }}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        style={{ alignSelf: "stretch" }}
        onLayout={onLayout}
        onMomentumScrollEnd={onMomentumScrollEnd}
        testID="os-update-reboot-steps"
      >
        {pageWidth > 0
          ? pages.map(({ id, content }) => (
              <Box key={id} style={{ width: pageWidth }}>
                {content}
              </Box>
            ))
          : null}
      </ScrollView>
      <PageIndicator currentPage={currentPage} totalPages={pages.length} />
    </Box>
  );
}
