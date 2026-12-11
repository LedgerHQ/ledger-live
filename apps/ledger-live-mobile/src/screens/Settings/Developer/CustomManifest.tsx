import React, { useState, useCallback, useLayoutEffect } from "react";
import { Alert, ScrollView } from "react-native";
import { CompositeScreenProps } from "@react-navigation/native";
import { useLocalLiveAppContext } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";
import {
  Box,
  Button,
  Card,
  CardContent,
  CardContentDescription,
  CardContentTitle,
  CardHeader,
  CardLeading,
  CardTrailing,
  IconButton,
  ListItem,
  ListItemContent,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
  Subheader,
  SubheaderRow,
  SubheaderTitle,
  TextInput,
} from "@ledgerhq/lumen-ui-rnative";
import { Download, Paste, Trash } from "@ledgerhq/lumen-ui-rnative/symbols";
import { ScreenName } from "~/const";
import KeyboardView from "~/components/KeyboardView";
import type { SettingsNavigatorStackParamList } from "~/components/RootNavigator/types/SettingsNavigator";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import AppIcon from "~/screens/Platform/AppIcon";
import { translateContent } from "@ledgerhq/live-common/platform/logic";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { useLocale } from "~/context/Locale";
import { LAGADO_MANIFEST, LAGADO_MANIFEST_BUST, LAGADO_MANIFEST_NOCACHE } from "./manifests/lagado";
import {
  ONEINCH_MANIFEST,
  ONEINCH_MANIFEST_BUST,
  ONEINCH_MANIFEST_NOCACHE,
  ONEINCH_MANIFEST_V3,
} from "./manifests/1inch";
import {
  HEADERS_MANIFEST,
  HEADERS_MANIFEST_BUST,
  HEADERS_MANIFEST_NOCACHE,
} from "./manifests/headerSniffer";
import { readClipboard } from "@shared/clipboard";

const EXAMPLE_MANIFESTS = [
  { label: "Lagado", manifest: LAGADO_MANIFEST },
  { label: "Lagado cachebust", manifest: LAGADO_MANIFEST_BUST },
  { label: "Lagado nocache", manifest: LAGADO_MANIFEST_NOCACHE },
  { label: "1inch", manifest: ONEINCH_MANIFEST },
  { label: "1inch v3", manifest: ONEINCH_MANIFEST_V3 },
  { label: "1inch cachebust", manifest: ONEINCH_MANIFEST_BUST },
  { label: "1inch nocache", manifest: ONEINCH_MANIFEST_NOCACHE },
  { label: "Headers Sniffer", manifest: HEADERS_MANIFEST },
  { label: "Headers Sniffer cachebust", manifest: HEADERS_MANIFEST_BUST },
  { label: "Headers Sniffer nocache", manifest: HEADERS_MANIFEST_NOCACHE },
];

function LoadedManifestCard({
  manifest,
  onOpen,
  onRemove,
}: {
  manifest: LiveAppManifest;
  onOpen: () => void;
  onRemove: () => void;
}) {
  const { locale } = useLocale();
  const description = translateContent(manifest.content?.shortDescription, locale);
  return (
    <Card type="interactive" onPress={onOpen}>
      <CardHeader>
        <CardLeading>
          <AppIcon size={48} name={manifest.name} icon={manifest.icon} />
          <CardContent>
            <CardContentTitle>{manifest.name}</CardContentTitle>
            <CardContentDescription numberOfLines={2}>{description}</CardContentDescription>
          </CardContent>
        </CardLeading>
        <CardTrailing>
          <IconButton
            appearance="no-background"
            size="sm"
            icon={Trash}
            accessibilityLabel="Remove"
            onPress={onRemove}
          />
        </CardTrailing>
      </CardHeader>
    </Card>
  );
}

type Props = CompositeScreenProps<
  StackNavigatorProps<SettingsNavigatorStackParamList, ScreenName.DeveloperCustomManifest>,
  StackNavigatorProps<BaseNavigatorStackParamList>
>;

export default function CustomManifest({ navigation }: Props) {
  const { state: list, addLocalManifest, removeLocalManifestById } = useLocalLiveAppContext();
  const [manifest, setManifest] = useState<string | null>(null);

  const onAdd = useCallback(() => {
    if (manifest === null) return;
    try {
      addLocalManifest(JSON.parse(manifest));
      setManifest(null);
    } catch {
      Alert.alert("Invalid JSON");
    }
  }, [addLocalManifest, manifest]);

  const onOpen = useCallback(
    (id: string) => {
      const params = {
        platform: id,
      };
      navigation.navigate({
        name: ScreenName.PlatformApp,
        params,
      });
    },
    [navigation],
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <IconButton
          appearance="no-background"
          size="sm"
          icon={Paste}
          accessibilityLabel="Paste from clipboard"
          onPress={async () => {
            setManifest(await readClipboard());
          }}
        />
      ),
    });
  }, [navigation]);

  const loadedManifests = list.length > 0 && (
    <>
      <Subheader lx={{ paddingHorizontal: "s8" }}>
        <SubheaderRow>
          <SubheaderTitle>Loaded Manifests</SubheaderTitle>
        </SubheaderRow>
      </Subheader>
      <Box lx={{ paddingHorizontal: "s8", gap: "s8", marginBottom: "s16" }}>
        {list.map(m => (
          <LoadedManifestCard
            key={m.id}
            manifest={m}
            onOpen={() => onOpen(m.id)}
            onRemove={() => removeLocalManifestById(m.id)}
          />
        ))}
      </Box>
    </>
  );

  return (
    <KeyboardView>
      <ScrollView
        key={list.length}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 64 }}
      >
        <Box lx={{ padding: "s8", gap: "s12", marginBottom: "s16" }}>
          <TextInput
            label="Manifest JSON"
            value={manifest ?? ""}
            onChangeText={setManifest}
            onClear={() => setManifest(null)}
            placeholder="Paste your manifest json"
            multiline
            minLines={3}
            maxLines={6}
            autoCorrect={false}
            autoCapitalize="none"
          />
          <Button appearance="base" size="md" isFull disabled={manifest === null} onPress={onAdd}>
            Add manifest
          </Button>
        </Box>
        {loadedManifests}
        <Subheader lx={{ paddingHorizontal: "s8" }}>
          <SubheaderRow>
            <SubheaderTitle>Example Manifests</SubheaderTitle>
          </SubheaderRow>
        </Subheader>
        {EXAMPLE_MANIFESTS.map(({ label, manifest: example }) => (
          <ListItem
            key={label}
            density="compact"
            lx={{ paddingVertical: "s4" }}
            onPress={() => setManifest(JSON.stringify(JSON.parse(example)))}
          >
            <ListItemLeading>
              <ListItemContent>
                <ListItemTitle>{label}</ListItemTitle>
              </ListItemContent>
            </ListItemLeading>
            <ListItemTrailing>
              <Download size={20} />
            </ListItemTrailing>
          </ListItem>
        ))}
      </ScrollView>
    </KeyboardView>
  );
}
