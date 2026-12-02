import { useMemo } from "react";
import type { SettingsDeveloperLabels } from "./copy/useSettingsDeveloperLabels";
import type { SettingsDeveloperPort } from "./ports";
import type { SettingsDeveloperRowViewProps } from "./SettingsDeveloper.types";

type UseLocalAppRowsParams = Readonly<{
  port: SettingsDeveloperPort;
  labels: SettingsDeveloperLabels;
}>;

/** The "Add a local app" row, then one row per local app. */
export function useLocalAppRows({
  port,
  labels,
}: UseLocalAppRowsParams): readonly SettingsDeveloperRowViewProps[] {
  const { values, importLocalApps, createLocalApp, openLocalApp, exportLocalApp, removeLocalApp } =
    port;
  const { localApps } = values;
  const copy = labels.localApps;

  return useMemo(
    () => [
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
              testID: "settings-developer-add-local-app-browse",
            },
            {
              label: copy.create,
              onSelect: createLocalApp,
              appearance: "accent",
              testID: "settings-developer-add-local-app-create",
            },
          ],
        },
        testID: "settings-developer-add-local-app",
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
    ],
    [
      copy,
      localApps,
      importLocalApps,
      createLocalApp,
      openLocalApp,
      exportLocalApp,
      removeLocalApp,
    ],
  );
}
