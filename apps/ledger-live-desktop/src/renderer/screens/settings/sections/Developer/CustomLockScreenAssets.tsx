import React, { useCallback, useState } from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import { useNavigate } from "react-router";
import Box from "~/renderer/components/Box";
import { Flex, Theme, Text, Icons } from "@ledgerhq/react-ui";
import FramedPicture from "~/renderer/components/CustomImage/FramedPicture";
import Animation from "~/renderer/animations";
import Slider from "~/renderer/components/Slider";
import { getDeviceAnimation } from "~/renderer/components/DeviceAction/animations";
import source from "./sampleimage";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { CLSSupportedDeviceModelId } from "@ledgerhq/live-common/device/use-cases/isCustomLockScreenSupported";
import DeviceModelPicker from "~/renderer/components/CustomImage/DeviceModelPicker";
import useTheme from "~/renderer/hooks/useTheme";
import { AnimationWrapper } from "~/renderer/components/DeviceAction/rendering";

const CustomLockScreenAssets = () => {
  const navigate = useNavigate();

  const onBack = useCallback(() => {
    navigate("/settings/developer");
  }, [navigate]);

  const [deviceModelId, setDeviceModelId] = useState<CLSSupportedDeviceModelId>(DeviceModelId.stax);

  return (
    <Box grow shrink p={3}>
      <Flex justifyContent="space-between" alignItems="center" margin={4}>
        <Button
          size="sm"
          appearance="no-background"
          onClick={onBack}
          icon={() => <Icons.ArrowLeft size="S" />}
        >
          {"Back"}
        </Button>
        <Text variant="h2Inter" color="neutral.c100" margin={"0 auto"} fontSize={24} pr={50}>
          {"Custom lockscreen assets"}
        </Text>
      </Flex>
      <Box py={3}>
        <DeviceModelPicker deviceModelId={deviceModelId} onChange={setDeviceModelId} />
      </Box>
      <CustomLockScreenPreview deviceModelId={deviceModelId} />
    </Box>
  );
};

export function CustomLockScreenPreview({
  deviceModelId,
}: Readonly<{ deviceModelId: CLSSupportedDeviceModelId }>) {
  const type: Theme["theme"] = useTheme().theme;
  const [percentage, setPercentage] = useState(0);
  return (
    <>
      <Box horizontal alignItems="center" justifyContent="space-between" p={5} height={400}>
        <AnimationWrapper style={{ maxWidth: 300 }}>
          <Animation animation={getDeviceAnimation(deviceModelId, type, "allowManager")} />
        </AnimationWrapper>
        <FramedPicture
          deviceModelId={deviceModelId}
          source={source}
          loadingProgress={percentage / 100}
        />
        <AnimationWrapper style={{ marginLeft: 20 }}>
          <FramedPicture deviceModelId={deviceModelId} source={source} showConfirmationButton />
        </AnimationWrapper>
      </Box>
      <Box py={3} width={500} alignSelf={"center"}>
        <Slider value={percentage} onChange={setPercentage} steps={101} error={undefined} />
      </Box>
    </>
  );
}

export default CustomLockScreenAssets;
