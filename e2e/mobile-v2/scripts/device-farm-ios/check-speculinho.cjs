const dns = require("node:dns/promises");
const fs = require("node:fs");

const [place, urlFile] = process.argv.slice(2);
const TIMEOUT_MS = 10_000;
const ATTEMPTS = 2;

const isPrivate = address => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|f[cd])/i.test(address);

// Prints codes only: the address is a secret and error messages can contain it.
async function check(name, url) {
  const answer = await dns.lookup(new URL(url).hostname).catch(error => error);
  const network = answer.address
    ? `${isPrivate(answer.address) ? "private" : "public"} address`
    : `no address (${answer.code})`;
  let result;
  for (let attempt = 0; attempt < ATTEMPTS && !result?.startsWith("HTTP"); attempt++) {
    result = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), redirect: "manual" }).then(
      ({ status, headers }) => `HTTP ${status} ${headers.get("content-type") ?? ""}`.trim(),
      error => `no answer (${error.cause?.code ?? error.name})`,
    );
  }
  console.log(`ACCESS CHECK from ${place}: ${name}: ${network}, ${result}`);
}

async function main() {
  const speculinho = fs.readFileSync(urlFile, "utf8").trim().replace(/\/+$/, "");
  await check("internet", "https://aws.amazon.com/");
  await check("Speculinho", `${speculinho}/_version`);
}

main().catch(error =>
  console.log(`ACCESS CHECK from ${place}: failed (${error.code ?? error.name})`),
);
