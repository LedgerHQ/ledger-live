import { useMemo } from "react";
import type { SettingsDeveloperLabels } from "./copy/useSettingsDeveloperLabels";
import type { LocalApp, LocalAppsListPort, SettingsDeveloperPort } from "./ports";
import type { SettingsDeveloperRowViewProps } from "./SettingsDeveloper.types";

type UseLocalAppRowsParams = Readonly<{
  port: SettingsDeveloperPort;
  labels: SettingsDeveloperLabels;
}>;

const ADD_LOCAL_APP_TEST_ID = "settings-developer-add-local-app";
const NO_LOCAL_APPS: readonly LocalApp[] = [];

function listRows(
  port: LocalAppsListPort,
  localApps: readonly LocalApp[],
  copy: SettingsDeveloperLabels["localApps"],
): readonly SettingsDeveloperRowViewProps[] {
  const { importLocalApps, createLocalApp, openLocalApp, exportLocalApp, removeLocalApp } = port;
  return [
    {
      id: "addLocalApp",
      title: copy.title,
      description: copy.description,
      trailing: {
        type: "actions",
        buttons: [
          {
            label: copy.browse,
            onSelect: importLocalApps,
            testID: `${ADD_LOCAL_APP_TEST_ID}-browse`,
          },
          {
            label: copy.create,
            onSelect: createLocalApp,
            appearance: "accent",
            testID: `${ADD_LOCAL_APP_TEST_ID}-create`,
          },
        ],
      },
      testID: ADD_LOCAL_APP_TEST_ID,
    },
    ...localApps.map((app): SettingsDeveloperRowViewProps => {
      const testID = `settings-developer-local-app-${app.id}`;
      return {
        id: `localApp-${app.id}`,
        title: app.name,
        description: app.url,
        trailing: {
          type: "actions",
          buttons: [
            {
              label: copy.open,
              onSelect: () => openLocalApp(app.id),
              appearance: "accent",
              testID: `${testID}-open`,
            },
          ],
          menu: {
            label: copy.more,
            items: [
              {
                label: copy.export,
                onSelect: () => exportLocalApp(app.id),
                testID: `${testID}-export`,
              },
              {
                label: copy.delete,
                onSelect: () => removeLocalApp(app.id),
                appearance: "red",
                testID: `${testID}-delete`,
              },
            ],
          },
        },
        testID,
      };
    }),
  ];
}

/**
 * The "Add a local app" row: with its local apps listed under it, or as one row that opens the
 * app's own local apps screen.
 */
export function useLocalAppRows({
  port,
  labels,
}: UseLocalAppRowsParams): readonly SettingsDeveloperRowViewProps[] {
  const localApps = port.values.localApps ?? NO_LOCAL_APPS;
  const copy = labels.localApps;

  return useMemo(() => {
    if ("openLocalApps" in port) {
      return [
        {
          id: "addLocalApp",
          title: copy.title,
          description: copy.description,
          trailing: { type: "chevron", onSelect: port.openLocalApps },
          testID: ADD_LOCAL_APP_TEST_ID,
        },
      ];
    }
    return listRows(port, localApps, copy);
  }, [port, localApps, copy]);
}
