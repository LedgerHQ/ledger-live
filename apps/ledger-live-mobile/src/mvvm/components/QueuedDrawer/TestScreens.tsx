import React, { Dispatch, SetStateAction, useCallback, useState } from "react";
import QueuedDrawer from ".";
import { Box, Button as LumenButton, Tag, Text } from "@ledgerhq/lumen-ui-rnative";
import ModalLock from "~/components/ModalLock";
import { useSelector, useDispatch } from "~/context/hooks";
import { setDebugAppLevelDrawerOpened } from "~/actions/settings";
import { debugAppLevelDrawerOpenedSelector } from "~/reducers/settings";
import { useNavigation } from "@react-navigation/native";
import { SettingsNavigatorStackParamList } from "~/components/RootNavigator/types/SettingsNavigator";
import { ScreenName } from "~/const";
import { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import { useQueuedBottomSheetContext } from "@shared/ui-queued-bottom-sheet";

type DebugButtonProps = {
  title: string;
  onPress: () => void;
  testID?: string;
};

const Button = ({ title, onPress, testID }: DebugButtonProps) => (
  <LumenButton size="sm" onPress={onPress} testID={testID && `enabled-${testID}`}>
    {title}
  </LumenButton>
);

export enum TestIdPrefix {
  Main = "main",
  InDrawer1 = "in-drawer1",
  InDrawer2 = "in-drawer2",
  InDrawer3 = "in-drawer3",
  InDrawer4 = "in-drawer4",
}

export function testIds(testIdPrefix: TestIdPrefix) {
  return {
    closeAllBottomSheetsButton: `${testIdPrefix}_close-all-drawers-button`,
    drawer1Button: `${testIdPrefix}_drawer1-button`,
    drawer2Button: `${testIdPrefix}_drawer2-button`,
    drawer3Button: `${testIdPrefix}_drawer3-button`,
    drawer4ForcingButton: `${testIdPrefix}_drawer4-button`,
    lockDrawersButton: `${testIdPrefix}_lock-drawers-button`,
    debugAppLevelDrawerButton: `${testIdPrefix}_debug-app-level-drawer-button`,
    navigateToEmptyTestScreenButton: `${testIdPrefix}_navigate-to-empty-test-screen-button`,
    navigateToTestScreenWithDrawerRequestingToBeOpenedButton: `${testIdPrefix}_navigate-to-test-screen-with-drawer-requesting-to-be-opened-button`,
    navigateToTestScreenWithDrawerForcingToBeOpenedButton: `${testIdPrefix}_navigate-to-test-screen-with-drawer-forcing-to-be-opened-button`,
  };
}

type ButtonsProps = {
  testIdPrefix: TestIdPrefix;
  drawer1RequestingToBeOpened: boolean;
  drawer2RequestingToBeOpened: boolean;
  drawer3RequestingToBeOpened: boolean;
  drawer4ForcingToBeOpened: boolean;
  areBottomSheetsLocked: boolean;
  setDrawer1RequestingToBeOpened: Dispatch<SetStateAction<boolean>>;
  setDrawer2RequestingToBeOpened: Dispatch<SetStateAction<boolean>>;
  setDrawer3RequestingToBeOpened: Dispatch<SetStateAction<boolean>>;
  setDrawer4ForcingToBeOpened: Dispatch<SetStateAction<boolean>>;
  setAreBottomSheetsLocked: Dispatch<SetStateAction<boolean>>;
};

const Buttons: React.FC<ButtonsProps> = React.memo(props => {
  const { _clearQueueDIRTYDONOTUSE, closeAllBottomSheets } = useQueuedBottomSheetContext();

  // navigation
  const navigation = useNavigation<StackNavigatorNavigation<SettingsNavigatorStackParamList>>();
  const navigateToEmptyTestScreen = useCallback(() => {
    navigation.navigate(ScreenName.DebugQueuedDrawerScreen0);
  }, [navigation]);
  const navigateToTestScreenWithDrawerRequestingToBeOpened = useCallback(() => {
    navigation.navigate(ScreenName.DebugQueuedDrawerScreen1);
  }, [navigation]);
  const navigationToTestScreenWithDrawerForcingToBeOpened = useCallback(() => {
    navigation.navigate(ScreenName.DebugQueuedDrawerScreen2);
  }, [navigation]);

  // app level drawer
  const isDebugAppLevelDrawerOpened = useSelector(debugAppLevelDrawerOpenedSelector);
  const dispatch = useDispatch();
  const handleDebugAppLevelDrawerOpenedChange = useCallback(
    (val: boolean) => {
      dispatch(setDebugAppLevelDrawerOpened(val));
    },
    [dispatch],
  );
  return (
    <Box lx={{ gap: "s16" }}>
      <Button title={"_clearQueueDIRTYDONOTUSE"} onPress={_clearQueueDIRTYDONOTUSE} />
      <Button
        testID={testIds(props.testIdPrefix).closeAllBottomSheetsButton}
        title={"closeAllBottomSheets"}
        onPress={closeAllBottomSheets}
      />
      <Button
        testID={testIds(props.testIdPrefix).drawer1Button}
        title={
          props.drawer1RequestingToBeOpened
            ? "Cancel Request Open Drawer 1"
            : "Request Open Drawer 1"
        }
        onPress={() => props.setDrawer1RequestingToBeOpened(state => !state)}
      />
      <Button
        testID={testIds(props.testIdPrefix).drawer2Button}
        title={
          props.drawer2RequestingToBeOpened
            ? "Cancel Request Open Drawer 2"
            : "Request Open Drawer 2"
        }
        onPress={() => props.setDrawer2RequestingToBeOpened(state => !state)}
      />
      <Button
        testID={testIds(props.testIdPrefix).drawer3Button}
        title={
          props.drawer3RequestingToBeOpened
            ? "Cancel Request Open Drawer 3"
            : "Request Open Drawer 3"
        }
        onPress={() => props.setDrawer3RequestingToBeOpened(state => !state)}
      />
      <Button
        testID={testIds(props.testIdPrefix).drawer4ForcingButton}
        title={
          props.drawer4ForcingToBeOpened ? "Cancel Force Open Drawer 4" : "Force Open Drawer 4"
        }
        onPress={() => props.setDrawer4ForcingToBeOpened(state => !state)}
      />
      <Button
        testID={testIds(props.testIdPrefix).lockDrawersButton}
        title={props.areBottomSheetsLocked ? "Unlock Drawers" : "Lock Drawers"}
        onPress={() => props.setAreBottomSheetsLocked(!props.areBottomSheetsLocked)}
      />
      <Button
        testID={testIds(props.testIdPrefix).debugAppLevelDrawerButton}
        title={
          isDebugAppLevelDrawerOpened
            ? "Close Debug App Level Drawer"
            : "Open Debug App Level Drawer"
        }
        onPress={() => handleDebugAppLevelDrawerOpenedChange(!isDebugAppLevelDrawerOpened)}
      />
      <Button
        testID={testIds(props.testIdPrefix).navigateToEmptyTestScreenButton}
        title="Navigate to Empty Test Screen"
        onPress={navigateToEmptyTestScreen}
      />
      <Button
        testID={
          testIds(props.testIdPrefix).navigateToTestScreenWithDrawerRequestingToBeOpenedButton
        }
        title="Navigate to Test Screen with Drawer Requesting to be Opened"
        onPress={navigateToTestScreenWithDrawerRequestingToBeOpened}
      />
      <Button
        testID={testIds(props.testIdPrefix).navigateToTestScreenWithDrawerForcingToBeOpenedButton}
        title="Navigate to Test Screen with Drawer Forcing to be Opened"
        onPress={navigationToTestScreenWithDrawerForcingToBeOpened}
      />
    </Box>
  );
});

export const MainTestScreen = () => {
  const [drawer1RequestingToBeOpened, setDrawer1RequestingToBeOpened] = useState(false);
  const [drawer2RequestingToBeOpened, setDrawer2RequestingToBeOpened] = useState(false);
  const [drawer3RequestingToBeOpened, setDrawer3RequestingToBeOpened] = useState(false);
  const [drawer4ForcingToBeOpened, setDrawer4ForcingToBeOpened] = useState(false);

  const handleDrawer1Close = () => setDrawer1RequestingToBeOpened(false); // purposely not using useCallback to check if drawer behaves well when onClose prop changes
  const handleDrawer2Close = useCallback(() => setDrawer2RequestingToBeOpened(false), []);
  const handleDrawer3Close = useCallback(() => setDrawer3RequestingToBeOpened(false), []);
  const handleDrawer4Close = useCallback(() => setDrawer4ForcingToBeOpened(false), []);

  const [areBottomSheetsLocked, setAreBottomSheetsLocked] = useState(false);

  const mainButtonsProps: Omit<ButtonsProps, "testIdPrefix"> = {
    drawer1RequestingToBeOpened,
    drawer2RequestingToBeOpened,
    drawer3RequestingToBeOpened,
    drawer4ForcingToBeOpened,
    areBottomSheetsLocked,
    setDrawer1RequestingToBeOpened,
    setDrawer2RequestingToBeOpened,
    setDrawer3RequestingToBeOpened,
    setDrawer4ForcingToBeOpened,
    setAreBottomSheetsLocked,
  };

  return (
    <Box lx={{ gap: "s16", paddingHorizontal: "s24" }}>
      <Box lx={{ flexDirection: "row", gap: "s12", alignItems: "center", marginVertical: "s20" }}>
        <Text typography="body4" lx={{ color: "base" }}>
          {`Drawers requesting/forcing to be opened: `}
        </Text>
        {[
          drawer1RequestingToBeOpened,
          drawer2RequestingToBeOpened,
          drawer3RequestingToBeOpened,
          drawer4ForcingToBeOpened,
        ].map((drawerState, index) => (
          <Tag
            key={index}
            size="md"
            appearance={drawerState ? "success" : "error"}
            label={String(index + 1)}
          />
        ))}
      </Box>
      <Buttons {...mainButtonsProps} testIdPrefix={TestIdPrefix.Main} />
      <QueuedDrawer
        isRequestingToBeOpened={drawer1RequestingToBeOpened}
        onClose={handleDrawer1Close}
        title="Drawer 1"
      >
        <Buttons {...mainButtonsProps} testIdPrefix={TestIdPrefix.InDrawer1} />
      </QueuedDrawer>
      <QueuedDrawer
        isRequestingToBeOpened={drawer2RequestingToBeOpened}
        onClose={handleDrawer2Close}
        title="Drawer 2"
      >
        <Buttons {...mainButtonsProps} testIdPrefix={TestIdPrefix.InDrawer2} />
      </QueuedDrawer>
      <QueuedDrawer
        isRequestingToBeOpened={drawer3RequestingToBeOpened}
        onClose={handleDrawer3Close}
        title="Drawer 3"
      >
        <Buttons {...mainButtonsProps} testIdPrefix={TestIdPrefix.InDrawer3} />
      </QueuedDrawer>
      <QueuedDrawer
        isForcingToBeOpened={drawer4ForcingToBeOpened}
        onClose={handleDrawer4Close}
        title="Drawer 4"
      >
        <Buttons {...mainButtonsProps} testIdPrefix={TestIdPrefix.InDrawer4} />
      </QueuedDrawer>
      {areBottomSheetsLocked && <ModalLock />}
    </Box>
  );
};

const NavigateBackButton = () => {
  const navigate = useNavigation();
  return <Button title="Navigate Back" onPress={navigate.goBack} testID="navigate-back-button" />;
};

export const EmptyScreen = () => {
  return (
    <Box>
      <NavigateBackButton />
    </Box>
  );
};

export const TestScreenWithDrawerRequestingToBeOpened = () => {
  const [drawerRequestingToBeOpened, setDrawerRequestingToBeOpened] = useState(true);

  const handleDrawerClose = useCallback(() => setDrawerRequestingToBeOpened(false), []);

  const buttons = (
    <Box lx={{ gap: "s16" }}>
      <Button
        title={drawerRequestingToBeOpened ? "Cancel Request Open Drawer" : "Request Open Drawer"}
        onPress={() => setDrawerRequestingToBeOpened(state => !state)}
      />
    </Box>
  );

  return (
    <Box lx={{ gap: "s16", paddingHorizontal: "s24" }}>
      {buttons}
      <NavigateBackButton />
      <QueuedDrawer
        isRequestingToBeOpened={drawerRequestingToBeOpened}
        onClose={handleDrawerClose}
        title="Drawer on screen 1"
      >
        {buttons}
      </QueuedDrawer>
    </Box>
  );
};

export const TestScreenWithDrawerForcingToBeOpened = () => {
  const [drawerForcingToBeOpened, setDrawerForcingToBeOpened] = useState(true);

  const handleDrawerClose = useCallback(() => setDrawerForcingToBeOpened(false), []);

  const buttons = (
    <Box lx={{ gap: "s16" }}>
      <Button
        title={drawerForcingToBeOpened ? "Cancel Force Open Drawer" : "Force Open Drawer"}
        onPress={() => setDrawerForcingToBeOpened(state => !state)}
      />
    </Box>
  );

  return (
    <Box lx={{ gap: "s16", paddingHorizontal: "s24" }}>
      {buttons}
      <NavigateBackButton />
      <QueuedDrawer
        isForcingToBeOpened={drawerForcingToBeOpened}
        onClose={handleDrawerClose}
        title="Drawer on screen 2"
      >
        {buttons}
      </QueuedDrawer>
    </Box>
  );
};
