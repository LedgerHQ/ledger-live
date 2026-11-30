import {
  Button,
  Checkbox,
  Subheader,
  SubheaderRow,
  SubheaderTitle,
  TextInput,
} from "@ledgerhq/lumen-ui-react";
import { copy } from "../../crypto-assets-list/copy";
import type { OptionsModel } from "../../crypto-assets-list/useCryptoAssetsListViewModel";
import { Choice } from "../Choice/Choice";
import { Section } from "../Section/Section";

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
      <div className="flex gap-8">
        <Button appearance="gray" size="sm" onClick={options.toggleOpen}>
          {options.isOpen ? copy.hideOptions : copy.showOptions}
        </Button>
        <Button appearance="gray" size="sm" onClick={options.reset}>
          {copy.reset}
        </Button>
        <Button appearance="accent" size="sm" disabled={isReadDisabled} onClick={onRead}>
          {readLabel}
        </Button>
      </div>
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
            inputMode="numeric"
            value={options.limit}
            onChange={event => options.setLimit(event.target.value)}
          />
          <TextInput
            label={copy.ref}
            placeholder={copy.refPlaceholder}
            value={options.ref}
            onChange={event => options.setRef(event.target.value)}
          />
          <div className="flex flex-col gap-8">
            <Subheader>
              <SubheaderRow>
                <SubheaderTitle as="span">
                  {`${copy.outputFields} (${options.selectedCount}/${options.fields.length})`}
                </SubheaderTitle>
              </SubheaderRow>
            </Subheader>
            <div className="flex gap-8">
              <Button appearance="gray" size="sm" onClick={options.selectAll}>
                {copy.selectAll}
              </Button>
              <Button appearance="gray" size="sm" onClick={options.selectNone}>
                {copy.selectNone}
              </Button>
            </div>
            <div className="flex flex-wrap gap-x-16 gap-y-8">
              {options.fields.map(field => (
                <label key={field.value} className="flex items-center gap-8">
                  <Checkbox checked={field.checked} onCheckedChange={field.toggle} />
                  <span className="body-3 text-base">{field.label}</span>
                </label>
              ))}
            </div>
          </div>
        </>
      )}
    </Section>
  );
}
