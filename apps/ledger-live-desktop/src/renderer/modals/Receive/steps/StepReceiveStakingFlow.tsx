import React, { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import styled from "styled-components";
import { Flex, Text, IconsLegacy, Link } from "@ledgerhq/react-ui";
import { useFeature } from "@features/platform-feature-flags";
import { StepProps } from "../Body";
import StakingIllustration from "../assets/StakingIllustration";
import { track } from "@shared/analytics";
import { openURL } from "~/renderer/linking";
import { withV3StyleProvider } from "~/renderer/styles/StyleProviderV3";
import Button from "~/renderer/components/ButtonV3";
import CheckBox from "~/renderer/components/CheckBox";
import { Account } from "@ledgerhq/types-live";
import { useLLDCoinFamily } from "~/renderer/families";
import { ManageAction } from "~/renderer/families/types";
import { getDefaultAccountName } from "@domain/entity-account-name";

export const LOCAL_STORAGE_KEY_PREFIX = "receive_staking_";

export const CheckBoxContainer: typeof Flex = styled(Flex)`
  & > div {
    column-gap: 15px;
  }
  & span {
    font-size: 14px;
    line-height: 18px;
  }
  border-radius: 8px;
  background-color: ${p => p.theme.colors.neutral.c30};
  &:hover {
    background-color: ${p => p.theme.colors.primary.c10};
  }
`;

const StepReceiveStakingFlow = (props: StepProps) => {
  const { t } = useTranslation();
  const receiveStakingFlowConfig = useFeature("receiveStakingFlowConfigDesktop");
  const { account } = props;
  const [doNotShowAgain, setDoNotShowAgain] = useState<boolean>(false);

  const id = account && "currency" in account ? account.currency?.id : undefined;
  const supportLink = id ? receiveStakingFlowConfig?.params?.[id]?.supportLink : undefined;
  const title = t(`receive.steps.staking.${id}.title`);
  const description = t(`receive.steps.staking.${id}.description`);

  const getTrackProperties = useCallback(() => {
    return {
      page: window.location.hash
        .split("/")
        .filter(e => e !== "#")
        .join("/"),
      modal: "receive",
      flow: "stake",
    };
  }, []);

  const openLink = useCallback(() => {
    track("button_clicked2", {
      button: "learn_more",
      ...getTrackProperties(),
      link: supportLink,
    });

    if (supportLink) {
      openURL(supportLink, "OpenURL", getTrackProperties());
    }
  }, [getTrackProperties, supportLink]);

  const onChange = useCallback(() => {
    const value = !doNotShowAgain;
    window.localStorage.setItem(`${LOCAL_STORAGE_KEY_PREFIX}${id}`, "" + value);
    setDoNotShowAgain(value);
    track("button_clicked2", {
      button: "not_show",
      ...getTrackProperties(),
      value,
    });
  }, [doNotShowAgain, getTrackProperties, id]);

  return (
    <Flex flexDirection="column" justifyContent="center" alignItems="center" px={10}>
      <StakingIllustration />
      <Text variant="large" mb={6} mt={12} fontWeight="semiBold" textAlign="center">
        {title}
      </Text>
      <Text variant="paragraph" color="neutral.c70" textAlign="center">
        {description}
      </Text>
      {supportLink && (
        <Link Icon={IconsLegacy.ExternalLinkMedium} onClick={openLink} mt={7} mb={7} type={"color"}>
          {t("receive.steps.staking.link")}
        </Link>
      )}
      <CheckBoxContainer p={6} borderRadius={8} borderWidth={0} width={"100%"} onClick={onChange}>
        <CheckBox isChecked={doNotShowAgain} label={t("receive.steps.staking.notShow")} />
      </CheckBoxContainer>
    </Flex>
  );
};

const providerName = "Ledger";

type StakeButtonProps = {
  action: ManageAction | undefined;
  getTrackProperties: () => Record<string, string | null | undefined>;
  closeModal: StepProps["closeModal"];
};

const StakeButton = ({ action, getTrackProperties, closeModal }: StakeButtonProps) => {
  const { t } = useTranslation();

  const onStake = useCallback(() => {
    if (action && "onClick" in action && action?.onClick) {
      track("button_clicked2", {
        button: "stake",
        ...getTrackProperties(),
      });

      closeModal();
      action.onClick();
    } else {
      closeModal();
    }
  }, [action, closeModal, getTrackProperties]);

  return (
    <Button variant="color" onClick={onStake}>
      {t("receive.steps.staking.footer.stake", {
        provider: providerName,
      })}
    </Button>
  );
};

type FamilyStakeButtonProps = Omit<StakeButtonProps, "action"> & {
  manage: (props: {
    account: Account;
    parentAccount: Account | null | undefined;
  }) => ManageAction[] | null | undefined;
  account: Account;
  parentAccount: Account | null | undefined;
};

const FamilyStakeButton = ({ manage, account, parentAccount, ...rest }: FamilyStakeButtonProps) => {
  const action = manage({ account, parentAccount })?.find(item => item.key === "Stake");
  return <StakeButton action={action} {...rest} />;
};

export const StepReceiveStakingFooter = (props: StepProps) => {
  const { t } = useTranslation();
  const { account, parentAccount, closeModal } = props;
  const specific = useLLDCoinFamily(
    account && account.type === "Account" ? account.currency.family : undefined,
  );
  const manage = specific?.accountHeaderManageActions;

  const getTrackProperties = useCallback(() => {
    return {
      page: window.location.hash
        .split("/")
        .filter(e => e !== "#")
        .join("/"),
      flow: "stake",
      currency: account && "currency" in account ? account?.currency?.name : undefined,
      provider: providerName,
      modal: "receive",
      account: account && getDefaultAccountName(account),
    };
  }, [account]);

  const onCloseModal = useCallback(() => {
    track("button_clicked2", {
      button: "skip",
      ...getTrackProperties(),
    });
    closeModal();
  }, [closeModal, getTrackProperties]);

  return (
    <>
      <Button onClick={onCloseModal}>{t("receive.steps.staking.footer.dismiss")}</Button>
      {manage && account?.type === "Account" ? (
        <FamilyStakeButton
          manage={manage}
          account={account}
          parentAccount={parentAccount}
          getTrackProperties={getTrackProperties}
          closeModal={closeModal}
        />
      ) : (
        <StakeButton
          action={undefined}
          getTrackProperties={getTrackProperties}
          closeModal={closeModal}
        />
      )}
    </>
  );
};
export default withV3StyleProvider(StepReceiveStakingFlow);
