import { useEffect, useMemo, useState } from "react";
import { CRYPTO_CURRENCIES_IDS } from "@domain/entity-currency-crypto";
import { computeAccountUUID } from "@domain/entity-account/descriptor";
import { AccountsList } from "../components/AccountsList/AccountsList";
import { GeneratorToolbar } from "../components/GeneratorToolbar/GeneratorToolbar";
import { mockDescriptors } from "../generate";
import { mockSource } from "../mockSource";
import { setOperationCount } from "../operationCounts";
import type { MockAccountsToolProps } from "../types";

const MAX_COUNT = 100;
const MAX_OPERATIONS = 10_000;

/** The integer typed, clamped to [min, max]; `undefined` when the field is empty or not a number. */
function parseBounded(value: string, min: number, max: number): number | undefined {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? undefined : Math.min(max, Math.max(min, parsed));
}

/** The families with their own mock first, then every network. */
const FEATURED = new Set(["bitcoin", "ethereum"]);
const NETWORK_ITEMS = [
  ...FEATURED,
  ...CRYPTO_CURRENCIES_IDS.filter(id => !FEATURED.has(id)).sort((a, b) => a.localeCompare(b)),
].map(id => ({ value: id, label: id }));

function MockAccounts({ accounts, onAdd, onRemove, addSource }: MockAccountsToolProps) {
  const [network, setNetwork] = useState("ethereum");
  const [count, setCount] = useState("1");
  const [operationCountInput, setOperationCountInput] = useState("");

  useEffect(() => {
    addSource(mockSource);
  }, [addSource]);

  const descriptors = useMemo(() => accounts.map(({ descriptor }) => descriptor), [accounts]);

  const generate = () => {
    const generated = mockDescriptors(network, parseBounded(count, 1, MAX_COUNT) ?? 1, descriptors);
    setOperationCount(
      generated.map(descriptor => computeAccountUUID(descriptor)),
      parseBounded(operationCountInput, 1, MAX_OPERATIONS),
    );
    onAdd(generated);
  };

  return (
    <div className="flex flex-col h-full overflow-hidden select-text">
      <GeneratorToolbar
        networks={NETWORK_ITEMS}
        network={network}
        onNetworkChange={setNetwork}
        count={count}
        maxCount={MAX_COUNT}
        onCountChange={setCount}
        operationCount={operationCountInput}
        maxOperations={MAX_OPERATIONS}
        onOperationCountChange={setOperationCountInput}
        onGenerate={generate}
      />
      <AccountsList accounts={accounts} onRemove={onRemove} />
    </div>
  );
}

export default MockAccounts;
