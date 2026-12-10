import { lastValueFrom, Observable } from "rxjs";
import { AppInfos } from "@ledgerhq/live-e2e-shared/enum/AppInfos";
import type { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import {
  addEmptyAccountCommand,
  liveDataCommand,
} from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import { runCliStep } from "tests/utils/allureUtils";
import { cleanSpeculos, launchSpeculos } from "tests/utils/speculosUtils";

export type CliCommand = ((
  userdataPath?: string,
) => Observable<unknown> | Promise<unknown> | string) & {
  canUseGeneratedUserdata?: () => boolean;
};

async function executeCliCommand(cmd: CliCommand, userdataDestinationPath?: string) {
  // Factories tag commands via `named(...)`; treat the inferred "cmd" (from `const cmd = …`
  // factories) as unnamed so a missed factory degrades to "anonymous" (QAA-1433).
  const label = cmd.name && cmd.name !== "cmd" ? cmd.name : "anonymous";
  return runCliStep(label, async () => {
    const promise = await cmd(`${userdataDestinationPath}/app.json`);
    return promise instanceof Observable ? await lastValueFrom(promise) : await promise;
  });
}

const runInOrder = <T>(items: readonly T[], run: (item: T) => Promise<unknown>): Promise<void> =>
  items.reduce<Promise<void>>(
    (previous, item) => previous.then(() => run(item).then(() => undefined)),
    Promise.resolve(),
  );

export async function executeCliCommands(
  commands: CliCommand[] | undefined,
  userdataDestinationPath?: string,
) {
  if (!commands?.length) return;

  await runInOrder(commands, cmd => executeCliCommand(cmd, userdataDestinationPath));
}

const canUseGeneratedUserdata = (cmd: CliCommand) => cmd.canUseGeneratedUserdata?.() ?? false;

export function canSkipSpeculosLaunch(
  speculosForSetupOnly: boolean | undefined,
  cliCommands: CliCommand[] | undefined,
): boolean {
  return (
    !!speculosForSetupOnly && !!cliCommands?.length && cliCommands.every(canUseGeneratedUserdata)
  );
}

export type CliCommandOnApp = { app: AppInfos; cmd: CliCommand };

export const liveDataOnEachApp = (accounts: Account[]): [CliCommandOnApp[], { scope: "test" }] => [
  accounts.map(account => ({ app: account.currency.speculosApp, cmd: liveDataCommand(account) })),
  { scope: "test" },
];

export const emptyAccountOnEachApp = (
  accounts: Account[],
): [CliCommandOnApp[], { scope: "test" }] => [
  accounts.map(account => ({
    app: account.currency.speculosApp,
    cmd: addEmptyAccountCommand(account),
  })),
  { scope: "test" },
];

type RunCliCommandsOnLaunchedAppsOptions = {
  commands: CliCommandOnApp[];
  testTitle: string;
  userdataDestinationPath?: string;
};

/** Each app's Speculos is released once its commands ran: the test gets no device from here. */
export async function runCliCommandsOnLaunchedApps(
  options: RunCliCommandsOnLaunchedAppsOptions,
): Promise<void> {
  const { commands, testTitle, userdataDestinationPath } = options;
  const commandsByApp = new Map<string, { app: AppInfos; cmds: CliCommand[] }>();
  for (const { app, cmd } of commands) {
    const grouped = commandsByApp.get(app.name);
    if (grouped) {
      grouped.cmds.push(cmd);
    } else {
      commandsByApp.set(app.name, { app, cmds: [cmd] });
    }
  }

  await runInOrder([...commandsByApp.values()], async ({ app, cmds }) => {
    if (cmds.every(canUseGeneratedUserdata)) {
      await executeCliCommands(cmds, userdataDestinationPath);
      return;
    }
    const device = await launchSpeculos({ appName: app.name, testTitle });
    try {
      await executeCliCommands(cmds, userdataDestinationPath);
    } finally {
      await cleanSpeculos(device);
    }
  });
}
