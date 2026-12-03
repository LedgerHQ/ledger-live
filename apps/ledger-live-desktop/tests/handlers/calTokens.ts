import { http, HttpResponse } from "msw";

type CalToken = Readonly<{
  id: string;
  contractAddress: string;
  tokenType: string;
  name: string;
  ticker: string;
  units: readonly { name: string; code: string; magnitude: number }[];
  delisted?: boolean;
}>;

export const calTokensHandler = (tokens: readonly CalToken[]) =>
  http.get("*/v1/tokens", ({ request }) => {
    const id = new URL(request.url).searchParams.get("id");
    const token = tokens.find(candidate => candidate.id === id);
    return HttpResponse.json(
      token
        ? [
            {
              id: token.id,
              contract_address: token.contractAddress,
              standard: token.tokenType,
              decimals: token.units[0]?.magnitude ?? 0,
              delisted: token.delisted ?? false,
              name: token.name,
              ticker: token.ticker,
              units: token.units,
            },
          ]
        : [],
    );
  });
