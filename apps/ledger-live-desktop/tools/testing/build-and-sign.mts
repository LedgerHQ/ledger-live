import { parseArgs } from "util";
import { build, openApp, parseBump } from "./utils/builds.mts";
import { parsePrivateKey } from "./utils/crypto.mts";
import { signFeedWithNextKey } from "./utils/signFeed.mts";

const { values } = parseArgs({
  options: {
    bump: { type: "string" },
    dir: { type: "boolean", default: false },
    "rotate-key": { type: "boolean", default: false },
  },
});

const privateKey = process.env.EC_PRIV;
if (privateKey) parsePrivateKey(privateKey);
const rotateKey = values["rotate-key"];
if (rotateKey && !privateKey) {
  throw new Error("--rotate-key needs EC_PRIV, the key the app trusts, to sign the next key");
}

const { unpackedApp } = await build(parseBump(values.bump), { dir: values.dir, privateKey });
if (rotateKey && privateKey) signFeedWithNextKey(privateKey);
openApp(unpackedApp);
