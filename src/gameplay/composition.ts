import type { CompositionNode } from "../physics/languageBody";

export function orderedMergeCandidates(a: string, ax: number, b: string, bx: number): [string, string] {
  return ax <= bx ? [`${a}${b}`, `${b}${a}`] : [`${b}${a}`, `${a}${b}`];
}

export function combineComposition(left: CompositionNode, right: CompositionNode, text: string): CompositionNode {
  return { text, children: [left, right] };
}

export function compositionParts(node: CompositionNode): CompositionNode[] | undefined {
  return node.children?.length ? node.children : undefined;
}
