/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import type { ReactElement } from "react";
import type { ReactTestInstance, ReactTestRenderer } from "react-test-renderer";
import ts from "typescript";

const realReact = new URL("../node_modules/react/index.js", import.meta.url).href;

// The cards run on the real React, its stub having no state, and their JSX is compiled since Node only strips types
registerHooks({
  resolve: (specifier, context, nextResolve) =>
    "react" === specifier ? { url: realReact, format: "commonjs", shortCircuit: true } : nextResolve(specifier, context),
  load(url, context, nextLoad) {
    if (!new URL(url).pathname.endsWith(".tsx")) {
      return nextLoad(url, context);
    }
    const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
      fileName: fileURLToPath(url),
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext, inlineSourceMap: true },
    });

    return { format: "module", source: outputText, shortCircuit: true };
  },
});

// Loaded once the hooks are in place, or they would get the stub
const { act, create } = await import("react-test-renderer");
export const { createElement } = await import("react");
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

// Shows an element and lets its effects settle
export async function render(element: ReactElement): Promise<ReactTestRenderer> {
  let shown: ReactTestRenderer | undefined;
  await act(async () => {
    shown = create(element);
  });

  return shown!;
}

// Does something to what is shown, then lets it settle
export const during = (action: () => unknown): Promise<void> =>
  act(async () => {
    await action();
  });

// The words shown, in order
export const texts = (root: ReactTestInstance): unknown[] =>
  root.findAll((node) => "Text" === (node.type as unknown)).map((node) => node.props.children);

// The button carrying these words
export const button = (root: ReactTestInstance, words: string): ReactTestInstance =>
  root.find((node) => "Pressable" === (node.type as unknown) && texts(node).includes(words));
