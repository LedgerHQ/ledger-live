// Rationale and scope: support/lint/README.md#branded-strings.

const BRANDS = {
  accountId: "AccountId, AnyAccountId or WalletApiAccountId",
  fromAccountId: "AnyAccountId or WalletApiAccountId",
  toAccountId: "AnyAccountId or WalletApiAccountId",
  receiverAccountId: "AnyAccountId or WalletApiAccountId",
  mainAccountId: "AccountId",
  parentAccountId: "AccountId or WalletApiAccountId",
  currentAccountId: "AnyAccountId",
  defaultAccountId: "AnyAccountId",
  ledgerAccountId: "AccountId",
  subAccountId: "TokenAccountId or AnyAccountId",
  tokenAccountId: "TokenAccountId",
  feeCurrencyAccountId: "TokenAccountId",
  accountIds: "AccountId or AnyAccountId",
  operationId: "OperationId",
  walletAccountId: "WalletApiAccountId",
  walletApiAccountId: "WalletApiAccountId",
  xpub: "Xpub",
  xpubOrAddress: "Xpub",
};

const COLLECTIONS = new Set(["Array", "ReadonlyArray", "Set", "ReadonlySet"]);

function holdsPlainString(type) {
  switch (type?.type) {
    case "TSStringKeyword":
      return true;
    case "TSUnionType":
      return type.types.some(holdsPlainString);
    case "TSArrayType":
      return holdsPlainString(type.elementType);
    case "TSTypeOperator":
      return holdsPlainString(type.typeAnnotation);
    case "TSTypeReference":
      return COLLECTIONS.has(type.typeName.name) && holdsPlainString(type.typeArguments?.params[0]);
    default:
      return false;
  }
}

const noPlainId = {
  meta: {
    type: "problem",
    docs: { description: "Type an account id or an extended public key with its brand" },
    messages: {
      plainId:
        '"{{name}}" is typed as a plain string: use {{brands}} from @ledgerhq/types-live, or NonAccountString.',
    },
  },
  create(context) {
    function check(name, annotation, node) {
      if (!Object.hasOwn(BRANDS, name) || !holdsPlainString(annotation?.typeAnnotation)) return;
      context.report({ node, messageId: "plainId", data: { name, brands: BRANDS[name] } });
    }
    return {
      Identifier: node => {
        if (node.parent.type === "TSIndexSignature") return;
        check(node.name, node.typeAnnotation, node);
      },
      TSPropertySignature: node => check(node.key.name, node.typeAnnotation, node),
      PropertyDefinition: node => check(node.key.name, node.typeAnnotation, node),
    };
  },
};

export default {
  meta: { name: "branded-strings" },
  rules: { "no-plain-id": noPlainId },
};
