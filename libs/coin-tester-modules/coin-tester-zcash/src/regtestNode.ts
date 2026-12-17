import path from "node:path";
import { readFileSync, writeFileSync } from "node:fs";
import { styleText } from "node:util";
import * as compose from "docker-compose";
import { toRegtestAddress } from "./regtestAddress";

export const ZEBRA_RPC_URL = "http://127.0.0.1:18232";
export const ZAINO_GRPC_URL = "http://127.0.0.1:8137";

// docker-compose.yml + its templates live at src/docker/, never copied by tsc
// (outDir only compiles .ts), so this always resolves there whether this
// module runs from src/ (ts-jest) or from its compiled lib/ counterpart --
// same pattern as coin-tester-cosmos's babylond.ts.
const DOCKER_DIR = path.resolve(__dirname, "..", "src", "docker");

export type RegtestNodeOptions = {
  /** Height at which zebra schedules NU7. Unscheduled when omitted. */
  nu7ActivationHeight?: number;
  /** Height at which zebra schedules NU8. Unscheduled when omitted. */
  nu8ActivationHeight?: number;
};

const activationLine = (name: string, height: number | undefined): string =>
  height === undefined ? "" : `${name} = ${height}`;

/**
 * Materializes `zebra.toml` from its template, substituting the tester's own
 * transparent address (re-encoded to its regtest form -- see
 * regtestAddress.ts; zebra's own config parser rejects a mainnet-encoded
 * address for `mining.miner_address` with "Not a Zcash address", empirically
 * confirmed) as zebra's mining target, so the account under test receives
 * every coinbase reward directly (no separate funding transaction step;
 * `should_allow_unshielded_coinbase_spends` makes it immediately spendable).
 *
 * `nu7ActivationHeight` and `nu8ActivationHeight` schedule NU7 and NU8 at
 * those heights; left undefined, each stays unscheduled, which is zebra's
 * Regtest default.
 */
export function writeZebraConfig(
  minerAddress: string,
  options: RegtestNodeOptions = {},
  dockerDir: string = DOCKER_DIR,
): void {
  const template = readFileSync(`${dockerDir}/zebra.toml.template`, "utf8");
  const regtestMinerAddress = toRegtestAddress(minerAddress);
  writeFileSync(
    `${dockerDir}/zebra.toml`,
    template
      .replace("{{MINER_ADDRESS}}", regtestMinerAddress)
      .replace("{{NU7_ACTIVATION}}", activationLine("NU7", options.nu7ActivationHeight))
      .replace("{{NU8_ACTIVATION}}", activationLine("NU8", options.nu8ActivationHeight)),
  );
}

export const spawnRegtestNode = async (
  minerAddress: string,
  options: RegtestNodeOptions = {},
): Promise<void> => {
  writeZebraConfig(minerAddress, options);

  console.log("Starting zebra + zaino regtest stack...");
  await compose.upAll({
    cwd: DOCKER_DIR,
    log: Boolean(process.env.DEBUG),
    env: process.env,
    commandOptions: ["--wait"],
  });

  console.log(styleText("bgBlueBright", " -  ZEBRA + ZAINO REGTEST READY ✅  - "));
};

export const killRegtestNode = async (): Promise<void> => {
  console.log("Stopping zebra + zaino regtest stack...");
  await compose.down({
    cwd: DOCKER_DIR,
    log: Boolean(process.env.DEBUG),
    env: process.env,
    commandOptions: ["--remove-orphans", "--volumes"],
  });
};
