import ts from "typescript";

export type JsxElementNode = ts.JsxElement | ts.JsxSelfClosingElement;

export function openingOf(element: JsxElementNode): ts.JsxOpeningLikeElement {
  return ts.isJsxElement(element) ? element.openingElement : element;
}

export function lineOf(sourceFile: ts.SourceFile, node: ts.Node): number {
  return sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;
}

export function attributeName(attribute: ts.JsxAttribute): string {
  return ts.isIdentifier(attribute.name) ? attribute.name.text : attribute.name.getText();
}

export function literalValue(attribute: ts.JsxAttribute): number | string | undefined {
  const initializer = attribute.initializer;
  if (!initializer) return undefined;
  if (ts.isStringLiteral(initializer)) return initializer.text;
  if (!ts.isJsxExpression(initializer) || !initializer.expression) return undefined;

  let expression = initializer.expression;
  while (ts.isParenthesizedExpression(expression)) expression = expression.expression;
  if (ts.isNumericLiteral(expression)) return Number(expression.text);
  if (ts.isStringLiteral(expression) || ts.isNoSubstitutionTemplateLiteral(expression)) {
    return expression.text;
  }
  if (
    ts.isPrefixUnaryExpression(expression) &&
    expression.operator === ts.SyntaxKind.MinusToken &&
    ts.isNumericLiteral(expression.operand)
  ) {
    return -Number(expression.operand.text);
  }
  return undefined;
}

export function removalRange(
  sourceFile: ts.SourceFile,
  node: ts.Node,
): { start: number; end: number } {
  const text = sourceFile.text;
  let start = node.getStart(sourceFile);
  while (start > 0 && /\s/.test(text[start - 1])) start--;
  return { start, end: node.getEnd() };
}

export function attributesOf(element: JsxElementNode): readonly ts.JsxAttributeLike[] {
  return openingOf(element).attributes.properties;
}
