import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  SectionList,
  type LayoutChangeEvent,
  type SectionListData,
  type SectionListRenderItemInfo,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Box, Spinner } from "@ledgerhq/lumen-ui-rnative";
import { useContactsListCopy } from "./copy/useContactsListCopy";
import type { ContactsListItem, ContactsListSection, ContactsPageSharedProps } from "./types";
import { createContactsListRowLayouts } from "./utils";
import { ContactsListHeader } from "./components/ListHeader/ContactsListHeader";
import { ContactsSearchNoResults } from "./components/ContactsList/Search/ContactsSearchNoResults";
import { ContactsSearchInput } from "./components/ContactsList/Search/ContactsSearchInput";
import { ContactsSavedContactListItem } from "./components/ContactsList/ListItems/ContactsSavedContactListItem";
import { ContactsSectionIndex } from "./components/ContactsList/Section/ContactsSectionIndex";
import { ContactsSectionHeader } from "./components/ContactsList/Section/ContactsSectionHeader";
import { useContactsSectionIndex } from "./components/ContactsList/Section/useContactsSectionIndex";

/**
 * Surface the list is painted on. `base` is the app canvas (full page), `canvasSheet` the bottom
 * sheet canvas. The list owns opaque backgrounds (root, pinned search bar, sticky section headers)
 * that must match their host, otherwise two different blacks are visible. It also tells the list who
 * owns the bottom safe area: `base` pads for it, `canvasSheet` leaves it to the sheet host.
 */
export type ContactsListSurface = "base" | "canvasSheet";

export type ContactsListViewNativeProps = ContactsPageSharedProps &
  Readonly<{
    onSearchQueryChange: (query: string) => void;
    surface?: ContactsListSurface;
    titleContext?: "contacts" | "selectContact";
  }>;

const noContactsListSections: readonly never[] = [];
const listContentPaddingBottom = 8;

export function ContactsListView({
  viewModel,
  onOpenContact,
  onAddContact,
  isLedgerSyncChecking,
  searchQuery,
  onSearchQueryChange,
  surface = "base",
  titleContext = "contacts",
}: ContactsListViewNativeProps): React.JSX.Element {
  const labels = useContactsListCopy(titleContext);
  const isPopulated = viewModel.displayMode === "populated";
  const hasNoResults = "status" in viewModel && viewModel.status === "no-results";
  const me = "me" in viewModel ? viewModel.me : undefined;
  const { meAvatarUrl } = viewModel;
  const { bottom: bottomSafeAreaInset } = useSafeAreaInsets();
  // The full page is drawn edge to edge, so the last row would sit under the Android navigation bar
  // or the iOS home indicator. A bottom sheet host already spaces itself off them, and padding here
  // too would leave dead space at the end of its list.
  const paddingBottom =
    surface === "base" ? listContentPaddingBottom + bottomSafeAreaInset : listContentPaddingBottom;
  const listRef = useRef<SectionList<ContactsListItem, ContactsListSection> | null>(null);
  const [listHeight, setListHeight] = useState(0);
  const [sectionHeaderHeight, setSectionHeaderHeight] = useState(0);
  const [contactRowHeight, setContactRowHeight] = useState(0);
  const sections = isPopulated ? viewModel.sections : noContactsListSections;
  const {
    activeSectionTitle,
    sectionIndexEntries,
    onSelectSection,
    onScrollToIndexFailed,
    onViewableItemsChanged,
    viewabilityConfig,
  } = useContactsSectionIndex({ sections, listRef });
  const onSectionHeaderLayout = useCallback((event: LayoutChangeEvent) => {
    const nextHeight = event.nativeEvent.layout.height;

    setSectionHeaderHeight(current => (current > 0 ? current : nextHeight));
  }, []);
  const onContactRowLayout = useCallback((event: LayoutChangeEvent) => {
    const nextHeight = event.nativeEvent.layout.height;

    setContactRowHeight(current => (current > 0 ? current : nextHeight));
  }, []);
  const renderContact = useCallback(
    ({ item }: SectionListRenderItemInfo<ContactsListItem, ContactsListSection>) => (
      <Box onLayout={onContactRowLayout}>
        <ContactsSavedContactListItem
          contact={item}
          meAvatarUrl={meAvatarUrl}
          addressCountLabel={labels.formatAddressCount(item.addressCount)}
          onOpen={onOpenContact}
        />
      </Box>
    ),
    [labels, meAvatarUrl, onContactRowLayout, onOpenContact],
  );
  const rowLayouts = useMemo(
    () => createContactsListRowLayouts(sections, sectionHeaderHeight, contactRowHeight),
    [contactRowHeight, sectionHeaderHeight, sections],
  );
  // Until the first header and row report their height the table would be all zeros, which is worse
  // than letting the list measure cells itself.
  const hasMeasuredRows = sectionHeaderHeight > 0 && contactRowHeight > 0;
  const getItemLayout = useMemo(
    () =>
      hasMeasuredRows
        ? (
            _data: SectionListData<ContactsListItem, ContactsListSection>[] | null,
            index: number,
          ) => ({
            length: rowLayouts[index]?.length ?? contactRowHeight,
            offset: rowLayouts[index]?.offset ?? 0,
            index,
          })
        : undefined,
    [contactRowHeight, hasMeasuredRows, rowLayouts],
  );

  const listHeader = (
    <ContactsListHeader
      me={me}
      meAvatarUrl={meAvatarUrl}
      labels={labels}
      showAddContact={!isPopulated && !hasNoResults}
      onOpenContact={onOpenContact}
      onAddContact={onAddContact}
    />
  );
  const onListLayout = useCallback((event: LayoutChangeEvent) => {
    const nextHeight = event.nativeEvent.layout.height;

    setListHeight(currentHeight => (currentHeight === nextHeight ? currentHeight : nextHeight));
  }, []);
  const sectionIndexVerticalCenter = listHeight / 2;

  let content: React.JSX.Element;

  if (isPopulated) {
    content = (
      <Box lx={{ flex: 1 }} onLayout={onListLayout}>
        <SectionList
          ref={listRef}
          testID="contacts-list"
          sections={sections}
          keyExtractor={contact => contact.contactId}
          renderItem={renderContact}
          renderSectionHeader={({ section }) => (
            <Box onLayout={onSectionHeaderLayout}>
              <ContactsSectionHeader title={section.title} surface={surface} />
            </Box>
          )}
          ItemSeparatorComponent={() => <Box lx={{ height: "s8" }} />}
          ListHeaderComponent={listHeader}
          getItemLayout={getItemLayout}
          onViewableItemsChanged={onViewableItemsChanged}
          onScrollToIndexFailed={onScrollToIndexFailed}
          viewabilityConfig={viewabilityConfig}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 8,
            paddingBottom,
          }}
          showsVerticalScrollIndicator={false}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
        />
        {listHeight > 0 ? (
          <ContactsSectionIndex
            sections={sectionIndexEntries}
            activeSectionTitle={activeSectionTitle}
            onSelectSection={onSelectSection}
            verticalCenterOffset={sectionIndexVerticalCenter}
          />
        ) : null}
      </Box>
    );
  } else if (hasNoResults) {
    content = (
      <Box lx={{ flex: 1, paddingHorizontal: "s16", paddingTop: "s8" }}>
        {listHeader}
        <ContactsSearchNoResults
          title={labels.searchNoResults}
          description={labels.searchNoResultsDescription}
        />
      </Box>
    );
  } else {
    content = <Box lx={{ paddingHorizontal: "s16", paddingTop: "s8" }}>{listHeader}</Box>;
  }

  return (
    <Box testID="contacts-screen" lx={{ flex: 1, backgroundColor: surface }}>
      <Box
        testID="contacts-content"
        lx={{ flex: 1, position: "relative" }}
        pointerEvents={isLedgerSyncChecking ? "none" : "auto"}
        importantForAccessibility={isLedgerSyncChecking ? "no-hide-descendants" : "auto"}
        accessibilityElementsHidden={isLedgerSyncChecking}
      >
        <Box testID="contacts-fixed-search-spacer" lx={{ height: "s64" }} />
        {content}
        <Box
          testID="contacts-fixed-search"
          lx={{
            position: "absolute",
            top: "s0",
            right: "s0",
            left: "s0",
            zIndex: 2,
            paddingHorizontal: "s16",
            paddingTop: "s8",
            paddingBottom: "s16",
            backgroundColor: surface,
          }}
        >
          <ContactsSearchInput
            placeholder={labels.searchPlaceholder}
            value={searchQuery}
            onSearchQueryChange={onSearchQueryChange}
          />
        </Box>
      </Box>
      {isLedgerSyncChecking ? (
        <Box
          testID="contacts-ledger-sync-loading"
          lx={{
            position: "absolute",
            top: "s0",
            right: "s0",
            bottom: "s0",
            left: "s0",
            alignItems: "center",
            justifyContent: "center",
          }}
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={labels.ledgerSyncCheckingAccessibilityLabel ?? labels.title}
          accessibilityState={{ busy: true }}
        >
          <Spinner testID="contacts-ledger-sync-spinner" />
        </Box>
      ) : null}
    </Box>
  );
}
