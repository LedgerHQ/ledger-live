import { PageHolder } from "tests/page/abstractClasses";

type OverrideNetworkPayloadOptions = {
  pageHolder: PageHolder;
  url: string;
  updatePayload: (json: any) => any;
};

export async function overrideNetworkPayload(options: OverrideNetworkPayloadOptions) {
  const { pageHolder, url, updatePayload } = options;
  await pageHolder.getPage().route(url, async route => {
    const response = await route.fetch();
    const payload = await response.json();
    const newPayload = updatePayload(payload);
    await route.fulfill({ response, json: newPayload });
  });
}
