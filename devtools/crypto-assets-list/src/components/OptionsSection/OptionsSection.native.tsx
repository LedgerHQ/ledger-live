import {
  Box,
  Button,
  Checkbox,
  Subheader,
  SubheaderRow,
  SubheaderTitle,
  TextInput,
} from "@ledgerhq/lumen-ui-rnative";
import { copy } from "../../crypto-assets-list/copy";
import type { OptionsModel } from "../../crypto-assets-list/useCryptoAssetsListViewModel";
import { Choice } from "../Choice/Choice";
import { Section } from "../Section/Section";

const WRAP_LX = { flexDirection: "row", flexWrap: "wrap", gap: "s8" } as const;

export function OptionsSection({
  options,
  isReadDisabled,
  onRead,
  readLabel,
}: Readonly<{
  options: OptionsModel;
  isReadDisabled: boolean;
  onRead: () => void;
  readLabel: string;
}>) {
  return (
    <Section title={copy.optionsTitle} description={copy.optionsDescription}>
      <Box lx={WRAP_LX}>
        <Button appearance="gray" size="sm" onPress={options.toggleOpen}>
          {options.isOpen ? copy.hideOptions : copy.showOptions}
        </Button>
        <Button appearance="gray" size="sm" onPress={options.reset}>
          {copy.reset}
        </Button>
        <Button appearance="accent" size="sm" disabled={isReadDisabled} onPress={onRead}>
          {readLabel}
        </Button>
      </Box>
      {options.isOpen && (
        <>
          <Choice
            label={copy.family}
            options={options.families}
            value={options.family}
            onChange={options.setFamily}
          />
          <Choice
            label={copy.pageSize}
            options={options.pageSizes}
            value={options.pageSize}
            onChange={options.setPageSize}
          />
          <TextInput
            label={copy.limit}
            placeholder={copy.limitPlaceholder}
            keyboardType="numeric"
            value={options.limit}
            onChangeText={options.setLimit}
          />
          <TextInput
            label={copy.ref}
            placeholder={copy.refPlaceholder}
            autoCapitalize="none"
            autoCorrect={false}
            value={options.ref}
            onChangeText={options.setRef}
          />
          <Box lx={{ gap: "s8" }}>
            <Subheader>
              <SubheaderRow>
                <SubheaderTitle>
                  {`${copy.outputFields} (${options.selectedCount}/${options.fields.length})`}
                </SubheaderTitle>
              </SubheaderRow>
            </Subheader>
            <Box lx={WRAP_LX}>
              <Button appearance="gray" size="sm" onPress={options.selectAll}>
                {copy.selectAll}
              </Button>
              <Button appearance="gray" size="sm" onPress={options.selectNone}>
                {copy.selectNone}
              </Button>
            </Box>
            <Box lx={{ gap: "s8" }}>
              {options.fields.map(field => (
                <Checkbox
                  key={field.value}
                  label={field.label}
                  checked={field.checked}
                  onCheckedChange={field.toggle}
                />
              ))}
            </Box>
          </Box>
        </>
      )}
    </Section>
  );
}
