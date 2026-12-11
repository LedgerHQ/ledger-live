/* eslint-disable @typescript-eslint/ban-ts-comment */

import React, { FormEvent, MouseEvent, useCallback, useMemo, useState } from "react";
import { Trans } from "react-i18next";
import Button from "~/renderer/components/Button";
import Modal, { ModalBody } from "~/renderer/components/Modal";
import { ScrollArea } from "~/renderer/components/Onboarding/ScrollArea";
import { Flex } from "@ledgerhq/react-ui";
import {
  LiveAppManifest,
  LiveAppManifestSchema,
  LiveAppManifestSchemaType,
} from "@ledgerhq/live-common/platform/types";
import { getDappFieldSchema, getDappNetworkFieldSchema } from "@ledgerhq/live-common/platform/dapp";
import Text from "~/renderer/components/Text";
import Switch from "~/renderer/components/Switch";
import FormLiveAppInput from "./FormLiveAppInput";
import NestedFormCategory from "./NestedFormCategory";
import updateObjectAtPath from "lodash/set";
import cloneDeep from "lodash/cloneDeep";
import FormLiveAppSelector from "./FormLiveAppSelector";
import FormLiveAppArrayInput from "./FormLiveAppArrayInput";
import { useCategories } from "@ledgerhq/live-common/wallet-api/react/useCategories";

import { useManifests } from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import FormLiveAppArraySelect from "./FormLiveAppArraySelect";
import { Separator } from "~/renderer/components/Onboarding/Screens/SelectUseCase/Separator";
import { DEFAULT_FORM, DEFAULT_VALUES } from "./defaultValues";

import { objectKeysType } from "@ledgerhq/live-common/helpers";
import { useLocalLiveAppContext } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";

function createLocalManifest() {
  return (
    <Modal
      width={600}
      name="MODAL_CREATE_LOCAL_APP"
      centered
      render={({ data, onClose }) => <FormLocalManifest data={data} onClose={onClose} />}
    />
  );
}

function FormLocalManifest({
  onClose,
}: {
  data: { manifest?: LiveAppManifest };
  onClose: () => void;
}) {
  const { addLocalManifest } = useLocalLiveAppContext();
  // cloneDeep makes the object mutable at runtime, but TypeScript still sees it as readonly
  const [form, setForm] = useState<LiveAppManifest>(
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    cloneDeep(DEFAULT_FORM) as unknown as LiveAppManifest,
  );
  const [isDapp, setIsDapp] = useState("dapp" in form);

  const completeManifests = useManifests({ visibility: ["complete"] });
  const { categories } = useCategories(completeManifests);

  DEFAULT_VALUES.categories = categories.filter((category: string) => category !== "all");

  const handleSwitchEthDapp = () => {
    setIsDapp(prevState => !prevState);
    setForm((prevState: LiveAppManifest) => {
      if (!isDapp) {
        // cloneDeep makes the object mutable at runtime, but TypeScript still sees it as readonly
        // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
        prevState.dapp = cloneDeep(DEFAULT_FORM.dapp) as unknown as NonNullable<
          LiveAppManifest["dapp"]
        >;
      } else {
        delete prevState.dapp;
      }
      return prevState;
    });
  };

  const formIsValid = useMemo(() => LiveAppManifestSchema.safeParse(form).success, [form]);

  const handleChange = useCallback((path: string, value: unknown) => {
    setForm((prevState: LiveAppManifest) => {
      return updateObjectAtPath({ ...prevState }, path, value);
    });
  }, []);

  const submitHandler = (event: FormEvent<HTMLFormElement> | MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();

    if (!LiveAppManifestSchema.safeParse(form).success) return;

    addLocalManifest(form);
    onClose();
  };

  const contentInput = useCallback(() => {
    return objectKeysType(form.content).map(contentKey => {
      const value = form.content[contentKey]?.en;
      if (value === undefined) return <></>;

      const parseCheck = LiveAppManifestSchema.shape.content.shape[contentKey].safeParse({
        en: value,
      }).success;
      const optional =
        LiveAppManifestSchema.shape.content.shape[contentKey].safeParse(undefined).success;
      const path = `content.${contentKey}.en`;

      return (
        <FormLiveAppInput
          key={contentKey}
          type={typeof value}
          fieldName={contentKey}
          value={value}
          optional={optional}
          parseCheck={parseCheck}
          path={path}
          handleChange={handleChange}
        />
      );
    });
  }, [form.content, handleChange]);

  const dappInput = useCallback(
    (dapp: NonNullable<LiveAppManifest["dapp"]>) => {
      return (
        <>
          <Separator></Separator>
          <Text ff="Inter|Bold" fontSize={4}>
            {`ETH Dapp`}
          </Text>
          {objectKeysType(dapp).map(dappKey => {
            if (dappKey === "networks") {
              return dapp.networks.map((network, index: number) => {
                return (
                  <NestedFormCategory key={dappKey + index}>
                    <Text ff="Inter|Bold" fontSize={4}>
                      {`${dappKey} ${index + 1}`}
                    </Text>
                    {Object.entries(network).map(([networkKey, value]) => {
                      if (value === undefined) return <></>;

                      const networkKeySchema = getDappNetworkFieldSchema(dapp.provider, networkKey);

                      const optional = networkKeySchema?.safeParse(undefined).success ?? false;
                      const parseCheck = networkKeySchema?.safeParse(value).success ?? false;
                      const path = `dapp.${dappKey}.${index}.${networkKey}`;

                      return (
                        <FormLiveAppInput
                          key={networkKey}
                          type={typeof value}
                          fieldName={networkKey}
                          value={value}
                          optional={optional}
                          parseCheck={parseCheck}
                          path={path}
                          handleChange={handleChange}
                        />
                      );
                    })}
                  </NestedFormCategory>
                );
              });
            }

            const value = form.dapp![dappKey];
            const path = `dapp.${dappKey}`;
            const shape = getDappFieldSchema(dapp.provider, dappKey);
            const parseCheck = shape?.safeParse(value).success ?? false;
            const optional = shape?.safeParse(undefined).success ?? false;

            if (dappKey === "provider") {
              return (
                <FormLiveAppSelector
                  optional={optional}
                  fieldName={dappKey}
                  key={dappKey}
                  choices={[...DEFAULT_VALUES[dappKey]]}
                  path={path}
                  handleChange={handleChange}
                  multipleChoices={false}
                  initialValue={value}
                ></FormLiveAppSelector>
              );
            }

            return (
              <FormLiveAppInput
                key={dappKey}
                type={typeof value}
                fieldName={dappKey}
                value={value}
                optional={optional}
                parseCheck={parseCheck}
                path={path}
                handleChange={handleChange}
                autoFocus={false}
              />
            );
          })}

          <Flex columnGap={2} justifyContent={"center"}>
            <Button
              small
              primary
              onClick={() => {
                setForm((prevState): LiveAppManifest => {
                  if (!prevState.dapp) {
                    return prevState;
                  }
                  const networks = [
                    ...prevState.dapp.networks,
                    { ...DEFAULT_FORM.dapp.networks[0] },
                  ];
                  return updateObjectAtPath(
                    { ...prevState, dapp: { ...prevState.dapp } },
                    "dapp.networks",
                    networks,
                  );
                });
              }}
            >
              {<Trans i18nKey={`settings.developer.createLocalAppModal.addNetwork`} />}
            </Button>
            <Button
              small
              danger
              disabled={form.dapp?.networks.length === 1}
              onClick={() => {
                setForm(prevState => {
                  if (!prevState.dapp) {
                    return prevState;
                  }
                  return updateObjectAtPath(
                    { ...prevState, dapp: { ...prevState.dapp } },
                    "dapp.networks",
                    prevState.dapp.networks.slice(0, -1),
                  );
                });
              }}
            >
              {<Trans i18nKey={`settings.developer.createLocalAppModal.removeNetwork`} />}
            </Button>
          </Flex>
        </>
      );
    },
    [form.dapp, handleChange],
  );

  return (
    <form noValidate onSubmit={submitHandler} style={{ width: "90%", margin: "auto" }}>
      <ModalBody
        onClose={onClose}
        title={<Trans i18nKey={`settings.developer.createLocalAppModal.title.create`} />}
        render={() => (
          <>
            <ScrollArea>
              <Flex height={"65vh"} rowGap={15} flexDirection={"column"}>
                <Flex margin={"auto"} width={"max-content"} columnGap={2}>
                  <Text marginBottom={1} marginLeft={1} ff="Inter|Medium" fontSize={4}>
                    {`Wallet-API`}
                  </Text>
                  <Switch isChecked={isDapp} onChange={handleSwitchEthDapp} />
                  <Text marginBottom={1} marginLeft={1} ff="Inter|Medium" fontSize={4}>
                    {`ETH Dapp`}
                  </Text>
                </Flex>

                {objectKeysType(form).map((key, index) => {
                  if (key === "content") {
                    return contentInput();
                  }

                  if (key === "dapp") {
                    return dappInput(form.dapp!);
                  }

                  const value = form[key];
                  const isArray = Array.isArray(value);
                  const formKeySchema =
                    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
                    LiveAppManifestSchema.shape[key as keyof LiveAppManifestSchemaType];
                  const parseCheck = formKeySchema.safeParse(value).success;
                  const optional = formKeySchema.safeParse(undefined).success;
                  const path = `${key}`;

                  if (key === "platforms") {
                    return (
                      <FormLiveAppSelector
                        key={key}
                        optional={optional}
                        fieldName={key}
                        choices={[...DEFAULT_VALUES.platforms]}
                        path={path}
                        handleChange={handleChange}
                        multipleChoices={true}
                        initialValue={form[key]}
                      ></FormLiveAppSelector>
                    );
                  }

                  if (key === "apiVersion" || key === "manifestVersion") {
                    return <></>;
                  }

                  if (key === "visibility" || key === "branch") {
                    // Type narrowing: when key is "visibility" or "branch", value is a string
                    const stringValue: string = typeof value === "string" ? value : String(value);
                    return (
                      <FormLiveAppSelector
                        key={key}
                        optional={optional}
                        fieldName={key}
                        choices={[...DEFAULT_VALUES[key]]}
                        path={path}
                        handleChange={handleChange}
                        multipleChoices={false}
                        initialValue={stringValue}
                      ></FormLiveAppSelector>
                    );
                  }

                  if (key === "permissions" || key === "categories" || key === "currencies") {
                    // Type narrowing: when key is "permissions", "categories", or "currencies", value is string[]
                    const arrayValue: string[] = Array.isArray(value) ? value : [];
                    return (
                      <FormLiveAppArraySelect
                        key={key}
                        options={[...DEFAULT_VALUES[key]]}
                        fieldName={key}
                        initialValue={arrayValue}
                        optional={optional}
                        parseCheck={parseCheck}
                        path={path}
                        handleChange={handleChange}
                      ></FormLiveAppArraySelect>
                    );
                  }

                  //FROM HERE, key IS NOT MATCHING ANY SPECIFIC FIELD ANYMORE

                  if (isArray) {
                    return (
                      <FormLiveAppArrayInput
                        key={key}
                        fieldName={key}
                        initialValue={[...value]}
                        optional={optional}
                        parseCheck={parseCheck}
                        path={path}
                        handleChange={handleChange}
                      ></FormLiveAppArrayInput>
                    );
                  }

                  return (
                    <FormLiveAppInput
                      key={key}
                      type={typeof value}
                      fieldName={key}
                      value={value}
                      optional={optional}
                      parseCheck={parseCheck}
                      path={path}
                      handleChange={handleChange}
                      autoFocus={index === 0}
                    />
                  );
                })}
              </Flex>
            </ScrollArea>
            <Flex marginTop={4} width={"100%"} justifyContent={"center"}>
              <Flex width={"100%"} flexDirection={"row"} columnGap={3} justifyContent={"center"}>
                <Button
                  small
                  type="submit"
                  disabled={!formIsValid}
                  primary
                  onClick={submitHandler}
                  data-testid="create-local-manifest"
                >
                  {<Trans i18nKey={`settings.developer.createLocalAppModal.create`} />}
                </Button>
              </Flex>
            </Flex>
          </>
        )}
      />
    </form>
  );
}

export default createLocalManifest;
